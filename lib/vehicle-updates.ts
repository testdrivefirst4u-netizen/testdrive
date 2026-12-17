// AI catalogue watcher: keeps vehicle prices current and spots new Indian launches.
// Findings go into VehicleUpdate for an admin to apply or dismiss (Admin → Vehicle Updates).
// Price changes taken from the manufacturer's own website can be applied automatically
// (setting vehicle_auto_apply_prices = "true"). New vehicles are always created as DRAFT listings.
import type { Prisma, VehicleType } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ask, extractJson, getSetting, oemImage } from "@/lib/ai-writer";
import { formatPrice } from "@/lib/price";
import { slugify } from "@/lib/slugify";

type Source = { title: string; url: string };
const TYPES: VehicleType[] = ["CAR", "BIKE", "SCOOTER", "EV", "COMMERCIAL"];
const httpsOnly = (s: unknown): Source[] =>
  (Array.isArray(s) ? s : []).filter((x): x is Source => !!x && typeof x.url === "string" && x.url.startsWith("https://")).slice(0, 5);
const isOfficial = (url: string | null | undefined, brand: string) => {
  try {
    const token = brand.toLowerCase().replace(/[^a-z]/g, "").slice(0, 6);
    return !!token && new URL(url ?? "").hostname.replace(/[^a-z]/g, "").includes(token);
  } catch {
    return false;
  }
};
export const priceRange = (min: number | null, max: number | null) =>
  !min ? null : max && max !== min ? `${formatPrice(min)} - ${formatPrice(max)}` : formatPrice(min);

// ───────────────────────────── price check ─────────────────────────────

export type PriceData = { oldMin: number | null; oldMax: number | null; priceMin: number; priceMax: number | null; official: boolean };

const PRICE_SYSTEM = `Task: check current Indian ex-showroom prices for vehicles in TestDriveFirst's catalogue.
For each vehicle, find the current ex-showroom price of its cheapest and most expensive variant in India.
- Prefer the manufacturer's official India website. Otherwise use at least two reliable Indian sources from the last 60 days that agree.
- Use Delhi or national ex-showroom prices, not on-road prices, not introductory prices that have expired.
- Prices in rupees as whole numbers (₹10.71 lakh = 1071000; ₹1.2 crore = 12000000).
- If you cannot confirm a price, set confident to false. Never guess.
Reply with only <json>{"results":[{"slug":"...","priceMin":1071000,"priceMax":1920000,"confident":true,"sourceUrl":"https://...","sourceTitle":"...","note":"one short line"}]}</json>`;

type PriceResult = { slug: string; priceMin: number | null; priceMax: number | null; confident: boolean; sourceUrl?: string; sourceTitle?: string; note?: string };

export async function checkPrices(opts: { count?: number; apply?: boolean } = {}) {
  const count = opts.count ?? Number(await getSetting("vehicle_price_checks_per_day", "10"));
  const apply = opts.apply ?? true;
  const autoApply = (await getSetting("vehicle_auto_apply_prices", "false")) === "true";
  // Oldest-checked first; never-checked vehicles (no priceCheckedAt) sort first in MongoDB.
  const vehicles = await prisma.vehicle.findMany({
    where: { status: "PUBLISHED", isUpcoming: false },
    select: { id: true, slug: true, name: true, type: true, priceMin: true, priceMax: true, brand: { select: { name: true } } },
    orderBy: [{ priceCheckedAt: "asc" }, { updatedAt: "asc" }],
    take: count,
  });
  const batches: (typeof vehicles)[] = [];
  for (let i = 0; i < vehicles.length; i += 5) batches.push(vehicles.slice(i, i + 5));

  const out = { checked: 0, changes: [] as string[], applied: [] as string[], failed: [] as string[] };
  await Promise.all(batches.map(async (batch) => {
    let results: PriceResult[];
    try {
      const list = batch.map((v) => `${v.slug} | ${v.brand.name} ${v.name} | ${v.type} | our price: ${priceRange(v.priceMin, v.priceMax) ?? "none"}`).join("\n");
      const reply = await ask(PRICE_SYSTEM, `Today is ${new Date().toISOString().slice(0, 10)}. Vehicles:\n${list}`, { web: true, maxSearches: 10, effort: "medium" });
      results = extractJson<{ results: PriceResult[] }>(reply).results ?? [];
    } catch (e) {
      out.failed.push(...batch.map((v) => `${v.slug}: ${(e as Error).message}`));
      return;
    }
    for (const v of batch) {
      out.checked++;
      if (apply) await prisma.vehicle.update({ where: { id: v.id }, data: { priceCheckedAt: new Date() } });
      const r = results.find((x) => x.slug === v.slug);
      if (!r?.confident || !r.priceMin || r.priceMin < 10000) continue;
      const max = r.priceMax && r.priceMax >= r.priceMin ? r.priceMax : null;
      const diff = (a: number | null, b: number | null) => (!a || !b ? !!a !== !!b : Math.abs(a - b) / b > 0.01);
      if (!diff(r.priceMin, v.priceMin) && !diff(max, v.priceMax)) continue;
      // A swing this large is far more likely a wrong match (other variant, other market) than a real change.
      if (v.priceMin && (r.priceMin / v.priceMin > 1.6 || r.priceMin / v.priceMin < 0.6)) continue;

      const official = isOfficial(r.sourceUrl, v.brand.name);
      const data: PriceData = { oldMin: v.priceMin, oldMax: v.priceMax, priceMin: r.priceMin, priceMax: max, official };
      const title = `${v.brand.name} ${v.name}: ${priceRange(v.priceMin, v.priceMax) ?? "no price"} → ${priceRange(r.priceMin, max)}`;
      out.changes.push(title);
      if (!apply) continue;
      await prisma.vehicleUpdate.deleteMany({ where: { vehicleId: v.id, kind: "price", status: "pending" } });
      const upd = await prisma.vehicleUpdate.create({
        data: {
          kind: "price", vehicleId: v.id, title, summary: r.note?.slice(0, 300) ?? null, data: data as unknown as Prisma.InputJsonValue,
          sources: r.sourceUrl ? [{ title: r.sourceTitle || new URL(r.sourceUrl).hostname, url: r.sourceUrl }] : [],
        },
      });
      if (autoApply && official) {
        await applyUpdate(upd.id);
        out.applied.push(title);
      }
    }
  }));
  return out;
}

// ───────────────────────────── new launches ─────────────────────────────

export type NewVehicleData = {
  brand: string; name: string; type: VehicleType; bodyType?: string; segment?: string;
  priceMin: number; priceMax?: number | null; launchDate?: string; isElectric?: boolean;
  engine?: string; power?: string; torque?: string; mileage?: string; transmission?: string;
  batteryCapacity?: string; range?: string; motorPower?: string; motorTorque?: string; seatingCapacity?: number;
  shortDescription?: string; officialUrl?: string;
};

const LAUNCH_SYSTEM = `Task: find vehicles newly launched in India for TestDriveFirst's catalogue.
Search the web for vehicles launched in India (with ex-showroom prices announced) in the last 21 days: cars, SUVs, MPVs, motorcycles, scooters, electric two- and four-wheelers, and commercial vehicles (pickups, vans, small trucks).
Leave out: anything already in our catalogue (including facelifts and new variants of a model we list), colour or special editions, models only revealed or unveiled without prices, concepts, off-road-only or non-road-legal machines, and vehicles sold outside India only.
For each launch, give only facts confirmed by the manufacturer or at least two reliable Indian sources. Omit any field you cannot confirm; never guess.
- type: CAR for petrol/diesel/CNG/hybrid cars; EV for electric cars AND electric two-wheelers; BIKE for motorcycles; SCOOTER for petrol scooters; COMMERCIAL for goods vehicles.
- Prices in rupees as whole numbers (₹10.71 lakh = 1071000), ex-showroom.
- shortDescription: one factual sentence under 160 characters in your own words.
- officialUrl: the model's page on the manufacturer's own India website, if it exists.
Reply with only <json>{"launches":[{"brand":"","name":"","type":"CAR","bodyType":"SUV","segment":"","priceMin":0,"priceMax":0,"launchDate":"YYYY-MM-DD","isElectric":false,"engine":"","power":"","torque":"","mileage":"","transmission":"","batteryCapacity":"","range":"","motorPower":"","motorTorque":"","seatingCapacity":5,"shortDescription":"","officialUrl":"","sources":[{"title":"","url":""}]}]}</json>
Return at most 8 launches, the most significant first. An empty list is fine.`;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export async function findLaunches(opts: { apply?: boolean } = {}) {
  const apply = opts.apply ?? true;
  const [catalogue, suggested] = await Promise.all([
    prisma.vehicle.findMany({ select: { name: true, brand: { select: { name: true } } } }),
    prisma.vehicleUpdate.findMany({ where: { kind: "new_vehicle" }, select: { title: true }, orderBy: { createdAt: "desc" }, take: 300 }),
  ]);
  const known = new Set([...catalogue.map((v) => norm(`${v.brand.name}${v.name}`)), ...catalogue.map((v) => norm(v.name)), ...suggested.map((s) => norm(s.title))]);
  const listing = catalogue.map((v) => `${v.brand.name} ${v.name}`).sort().join("; ");
  const already = suggested.map((s) => s.title).join("; ");

  const reply = await ask(
    LAUNCH_SYSTEM,
    `Today is ${new Date().toISOString().slice(0, 10)}.\nOur catalogue: ${listing}\nAlready suggested earlier (skip these too): ${already || "none"}`,
    { web: true, maxSearches: 12, effort: "medium" },
  );
  const launches = (extractJson<{ launches: (NewVehicleData & { sources?: Source[] })[] }>(reply).launches ?? [])
    .filter((l) => l?.brand && l.name && TYPES.includes(l.type) && Number(l.priceMin) > 10000);

  const out = { found: [] as string[], skipped: [] as string[] };
  for (const l of launches) {
    const title = `${l.brand} ${l.name}`.replace(new RegExp(`^(${esc(l.brand)})\\s+\\1\\b`, "i"), "$1");
    if (known.has(norm(title)) || known.has(norm(l.name))) { out.skipped.push(`${title} (already listed or suggested)`); continue; }
    known.add(norm(title));
    out.found.push(`${title} (${priceRange(l.priceMin, l.priceMax ?? null)})`);
    if (!apply) continue;
    const { sources, ...data } = l;
    await prisma.vehicleUpdate.create({
      data: {
        kind: "new_vehicle", title, summary: l.shortDescription?.slice(0, 300) ?? null,
        data: data as unknown as Prisma.InputJsonValue, sources: httpsOnly(sources) as unknown as Prisma.InputJsonValue,
      },
    });
  }
  return out;
}

// ───────────────────────────── apply / dismiss ─────────────────────────────

async function uniqueVehicleSlug(base: string) {
  const root = slugify(base).slice(0, 80).replace(/-+$/, "");
  for (let i = 0; i < 20; i++) {
    const slug = i ? `${root}-${i + 1}` : root;
    if (!(await prisma.vehicle.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
  return `${root}-${Date.now()}`;
}

/** Applies a pending update. Returns the affected vehicle id. */
export async function applyUpdate(id: string): Promise<{ vehicleId: string }> {
  const u = await prisma.vehicleUpdate.findUnique({ where: { id } });
  if (!u || u.status !== "pending") throw new Error("Update not found or already handled");

  if (u.kind === "price") {
    const d = u.data as unknown as PriceData;
    if (!u.vehicleId) throw new Error("Update has no vehicle");
    await prisma.vehicle.update({
      where: { id: u.vehicleId },
      data: { priceMin: d.priceMin, priceMax: d.priceMax ?? d.priceMin, priceDisplay: priceRange(d.priceMin, d.priceMax), priceCheckedAt: new Date() },
    });
    await prisma.vehicleUpdate.update({ where: { id }, data: { status: "applied" } });
    return { vehicleId: u.vehicleId };
  }

  if (u.kind === "new_vehicle") {
    const d = u.data as unknown as NewVehicleData;
    const brandSlug = slugify(d.brand);
    let brand = await prisma.brand.findFirst({ where: { OR: [{ slug: brandSlug }, { name: { equals: d.brand, mode: "insensitive" } }] } });
    if (!brand) brand = await prisma.brand.create({ data: { name: d.brand, slug: brandSlug, status: "PUBLISHED" } });

    // Reuse the category of a similar vehicle (same type and body style), else any category of that type.
    const similar = (d.bodyType && await prisma.vehicle.findFirst({ where: { type: d.type, bodyType: { equals: d.bodyType, mode: "insensitive" } }, select: { categoryId: true } }))
      || await prisma.vehicle.findFirst({ where: { type: d.type }, select: { categoryId: true } });
    const categoryId = similar?.categoryId ?? (await prisma.category.findFirst({ where: { type: d.type } }))?.id;
    if (!categoryId) throw new Error(`No category for type ${d.type}`);

    const name = d.name.replace(new RegExp(`^${esc(d.brand)}\\s+`, "i"), "");
    const slug = await uniqueVehicleSlug(`${brand.slug}-${name}`);
    const featuredImage = await oemImage(d.officialUrl, brand.name, slug);
    const electric = d.isElectric ?? d.type === "EV";
    const v = await prisma.vehicle.create({
      data: {
        name, slug, brandId: brand.id, categoryId, type: d.type, status: "DRAFT", isNew: true, isElectric: electric,
        priceMin: d.priceMin, priceMax: d.priceMax ?? d.priceMin, priceDisplay: priceRange(d.priceMin, d.priceMax ?? null),
        launchDate: d.launchDate && !isNaN(Date.parse(d.launchDate)) ? new Date(d.launchDate) : new Date(),
        bodyType: d.bodyType || null, segment: d.segment || null, shortDescription: d.shortDescription || null,
        engine: d.engine || null, power: d.power || null, torque: d.torque || null, mileage: d.mileage || null,
        batteryCapacity: d.batteryCapacity || null, range: d.range || null, motorPower: d.motorPower || null, motorTorque: d.motorTorque || null,
        seatingCapacity: d.seatingCapacity || null, featuredImage, priceCheckedAt: new Date(),
      },
    });
    await prisma.vehicleUpdate.update({ where: { id }, data: { status: "applied", vehicleId: v.id } });
    return { vehicleId: v.id };
  }
  throw new Error(`Unknown update kind ${u.kind}`);
}

export async function dismissUpdate(id: string) {
  await prisma.vehicleUpdate.update({ where: { id }, data: { status: "dismissed" } });
}
