// Imports OEM-extracted data (prisma/data/oem/<brand>.json, see CONTRACT.md) into the catalogue:
// images + colour images are re-hosted on ImageKit, colours/variants/specs are created, and gaps
// are filled. Never overwrites a value that is already set (except vehicle price range, which is
// replaced by the OEM's own ex-showroom prices when found — previous values are logged).
//
//   npx tsx --env-file .env prisma/import-oem.ts                 # dry run (no writes, no uploads)
//   npx tsx --env-file .env prisma/import-oem.ts --apply         # import
//   npx tsx --env-file .env prisma/import-oem.ts --apply --only hyundai,kia
//   npx tsx --env-file .env prisma/import-oem.ts --rollback prisma/data/oem/import-log-<stamp>.json
import { readFileSync, readdirSync, writeFileSync } from "fs";
import { execFileSync } from "child_process";
import { PrismaClient } from "@prisma/client";
import ImageKit from "imagekit";

const prisma = new PrismaClient();
const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY!,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY!,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT!,
});

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const ROLLBACK = args.includes("--rollback") ? args[args.indexOf("--rollback") + 1] : null;
const ONLY = args.includes("--only") ? new Set(args[args.indexOf("--only") + 1].split(",")) : null;
const DIR = "prisma/data/oem";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const MAX_GALLERY = 12;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const SPEC_GROUPS: Record<string, string[]> = {
  "Performance": ["Engine Displacement", "Max Power", "Max Torque", "Transmission", "Fuel Type", "Mileage", "Top Speed", "Drivetrain", "Emission Standard"],
  "Battery & Range": ["Battery Capacity", "Claimed Range", "DC Fast Charging Time", "AC Charging Time", "Motor Power", "Motor Torque"],
  "Dimensions": ["Length", "Width", "Height", "Wheelbase", "Ground Clearance", "Boot Space", "Fuel Tank Capacity", "Kerb Weight", "Seating Capacity", "Tyre Size", "Seat Height", "Payload Capacity", "Gross Vehicle Weight"],
  "Safety": ["Airbags", "ABS", "Electronic Stability Control", "NCAP Rating", "ADAS", "Rear Camera", "ISOFIX", "Traction Control"],
  "Comfort & Convenience": ["Sunroof", "Climate Control", "Ventilated Seats", "Cruise Control", "Keyless Entry", "Push Button Start", "Power Seats"],
  "Infotainment": ["Touchscreen Size", "Apple CarPlay / Android Auto", "Speakers", "Connected Car Tech", "Instrument Cluster", "Navigation"],
};

type OemVehicle = {
  slug: string; found: boolean; sourceUrl?: string; notes?: string;
  images?: { url: string; type?: string; alt?: string; sourcePage?: string }[];
  colours?: { name: string; hex?: string; imageUrl?: string }[];
  variants?: { name: string; priceExShowroom?: number | null; fuelType?: string | null; transmission?: string | null; engine?: string | null; power?: string | null; torque?: string | null; mileage?: string | null; range?: string | null }[];
  specs?: Record<string, Record<string, string>>;
};

type Log = {
  startedAt: string;
  created: { images: string[]; colours: string[]; variants: string[]; specGroups: string[]; specValues: string[]; specItems: string[] };
  updated: { model: "vehicle" | "colour" | "variant"; id: string; before: Record<string, unknown> }[];
  imagekitFileIds: string[];
  provenance: { vehicle: string; url: string; source: string; sourcePage?: string }[];
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const lakh = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Crore` : `₹${(n / 1e5).toFixed(2)} Lakh`);
const priceRange = (min: number, max: number) => (min === max ? lakh(min) : `${lakh(min)} - ${lakh(max)}`);
const isBlank = (v: unknown) => v === null || v === undefined || v === "";
const HEX = /^#[0-9a-f]{6}$/i;

const stats = { vehicles: 0, notFound: 0, images: 0, imageFails: 0, colours: 0, colourUpdates: 0, variants: 0, variantUpdates: 0, specValues: 0, priceUpdates: 0 };

// Identify an image by its magic bytes: some OEM CDNs (TVS, Bajaj Chetak) send application/octet-stream.
function sniffImage(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  const brand = b.subarray(4, 12).toString();
  if (brand === "ftypavif" || brand === "ftypavis") return "avif";
  if (b.subarray(0, 3).toString() === "GIF") return "gif";
  return null;
}

async function fetchImage(url: string, referer?: string): Promise<{ buf: Buffer; ext: string } | null> {
  let buf: Buffer | null = null;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/avif,image/webp,image/*,*/*;q=0.8", ...(referer ? { Referer: referer } : {}) }, signal: AbortSignal.timeout(30000) });
    if (res.ok) buf = Buffer.from(await res.arrayBuffer());
  } catch { /* fall through to curl */ }
  if (!buf) {
    // Some OEM sites (e.g. tvsmotor.com) reject Node's fetch but serve curl.
    try {
      buf = execFileSync("curl", ["-sL", "--fail", "--max-time", "30", "-A", UA, ...(referer ? ["-e", referer] : []), url], { maxBuffer: MAX_IMAGE_BYTES + 1024 });
    } catch { return null; }
  }
  if (buf.length < 2048 || buf.length > MAX_IMAGE_BYTES) return null; // skip pixels/placeholders and huge files
  const ext = sniffImage(buf);
  return ext ? { buf, ext } : null;
}

async function rehost(url: string, slug: string, name: string, brand: string, log: Log, referer?: string): Promise<{ url: string; fileId: string } | null> {
  if (!APPLY) return { url, fileId: "dry-run" };
  const img = await fetchImage(url, referer);
  if (!img) return null;
  try {
    const up = await imagekit.upload({
      file: img.buf,
      fileName: `${slugify(name).slice(0, 60) || "image"}.${img.ext}`,
      folder: `/walley/vehicles/${slug}`,
      useUniqueFileName: true,
      tags: ["oem-import", brand],
    });
    log.imagekitFileIds.push(up.fileId);
    log.provenance.push({ vehicle: slug, url: up.url, source: url });
    return { url: up.url, fileId: up.fileId };
  } catch (e) {
    console.warn(`   upload failed ${url}: ${(e as Error).message}`);
    return null;
  }
}

async function ensureSpecItems(log: Log) {
  const map = new Map<string, { groupId: string; itemId: string }>(); // "Group|Item"
  for (const [gi, [groupName, items]] of Object.entries(SPEC_GROUPS).entries()) {
    let group = await prisma.specGroup.findFirst({ where: { name: groupName } });
    if (!group) {
      if (!APPLY) { items.forEach((it) => map.set(`${groupName}|${it}`, { groupId: "dry", itemId: "dry" })); continue; }
      group = await prisma.specGroup.create({ data: { name: groupName, slug: slugify(groupName), sortOrder: gi } });
    }
    const existing = await prisma.specItem.findMany({ where: { groupId: group.id } });
    for (const [ii, itemName] of items.entries()) {
      let item = existing.find((e) => e.name.toLowerCase() === itemName.toLowerCase());
      if (!item && APPLY) {
        item = await prisma.specItem.create({ data: { groupId: group.id, name: itemName, slug: slugify(itemName), sortOrder: ii } });
        log.created.specItems.push(item.id);
      }
      map.set(`${groupName}|${itemName}`, { groupId: group.id, itemId: item?.id ?? "dry" });
    }
  }
  return map;
}

async function importVehicle(brand: string, ov: OemVehicle, specMap: Map<string, { groupId: string; itemId: string }>, log: Log) {
  const v = await prisma.vehicle.findFirst({
    where: { slug: ov.slug },
    select: {
      id: true, name: true, featuredImage: true, priceMin: true, priceMax: true, priceDisplay: true,
      brand: { select: { name: true } },
      images: { select: { id: true } },
      colours: { select: { id: true, name: true, hexCode: true, imageUrl: true } },
      variants: { select: { id: true, name: true, priceMin: true, priceMax: true, priceDisplay: true, fuelType: true, transmission: true, engine: true, power: true, torque: true, mileage: true, range: true } },
      specGroups: { select: { id: true, groupId: true, specValues: { select: { specItemId: true } } } },
    },
  });
  if (!v) { console.log(` ? ${ov.slug}: not in database, skipped`); return; }
  if (!ov.found) { stats.notFound++; console.log(` - ${ov.slug}: not found on OEM site (${ov.notes ?? "no reason"})`); return; }
  stats.vehicles++;
  const full = `${v.brand.name} ${v.name}`;
  const line: string[] = [];

  // ── Gallery images (only if the vehicle has fewer than 3) ──
  if (v.images.length < 3 && ov.images?.length) {
    const seen = new Set<string>();
    const ordered = [...ov.images].sort((a, b) => (a.type === "exterior" ? 0 : a.type === "interior" ? 1 : 2) - (b.type === "exterior" ? 0 : b.type === "interior" ? 1 : 2));
    let sort = v.images.length;
    let added = 0;
    for (const img of ordered) {
      if (added >= MAX_GALLERY || seen.has(img.url)) continue;
      seen.add(img.url);
      const hosted = await rehost(img.url, ov.slug, `${full} ${img.type ?? "photo"} ${added + 1}`, brand, log, img.sourcePage ?? ov.sourceUrl);
      if (!hosted) { stats.imageFails++; continue; }
      const type = ["exterior", "interior"].includes(img.type ?? "") ? img.type! : "gallery";
      if (APPLY) {
        const rec = await prisma.vehicleImage.create({ data: { vehicleId: v.id, url: hosted.url, fileId: hosted.fileId, alt: img.alt || `${full} ${type} image`, type, sortOrder: sort++ } });
        log.created.images.push(rec.id);
        if (!v.featuredImage && added === 0) {
          log.updated.push({ model: "vehicle", id: v.id, before: { featuredImage: v.featuredImage } });
          await prisma.vehicle.update({ where: { id: v.id }, data: { featuredImage: hosted.url, featuredFileId: hosted.fileId } });
          v.featuredImage = hosted.url;
        }
      }
      added++; stats.images++;
    }
    line.push(`${added} img`);
  }

  // ── Colours: fill hex/image on existing (matched by name), create the rest ──
  let colourSort = v.colours.length;
  for (const c of ov.colours ?? []) {
    if (!c.name?.trim()) continue;
    const hex = c.hex && HEX.test(c.hex) ? c.hex.toUpperCase() : null;
    const existing = v.colours.find((e) => e.name.trim().toLowerCase() === c.name.trim().toLowerCase());
    const needsImage = c.imageUrl && (!existing || isBlank(existing.imageUrl));
    const hosted = needsImage ? await rehost(c.imageUrl!, ov.slug, `${full} ${c.name}`, brand, log, ov.sourceUrl) : null;
    if (needsImage && !hosted) stats.imageFails++;
    if (existing) {
      const data: Record<string, unknown> = {};
      if (hex && isBlank(existing.hexCode)) data.hexCode = hex;
      if (hosted) { data.imageUrl = hosted.url; data.fileId = hosted.fileId; }
      if (Object.keys(data).length) {
        stats.colourUpdates++;
        if (APPLY) {
          log.updated.push({ model: "colour", id: existing.id, before: { hexCode: existing.hexCode, imageUrl: existing.imageUrl } });
          await prisma.vehicleColour.update({ where: { id: existing.id }, data });
        }
      }
    } else {
      stats.colours++;
      if (APPLY) {
        const rec = await prisma.vehicleColour.create({ data: { vehicleId: v.id, name: c.name.trim(), hexCode: hex, imageUrl: hosted?.url ?? null, fileId: hosted?.fileId ?? null, sortOrder: colourSort++ } });
        log.created.colours.push(rec.id);
      }
    }
  }

  // ── Variants: fill blanks on existing (matched by name), create the rest ──
  let varSort = v.variants.length;
  const prices: number[] = [];
  for (const ov2 of ov.variants ?? []) {
    if (!ov2.name?.trim()) continue;
    const price = typeof ov2.priceExShowroom === "number" && ov2.priceExShowroom > 10000 ? Math.round(ov2.priceExShowroom) : null;
    if (price) prices.push(price);
    const fields = { fuelType: ov2.fuelType, transmission: ov2.transmission, engine: ov2.engine, power: ov2.power, torque: ov2.torque, mileage: ov2.mileage, range: ov2.range };
    const existing = v.variants.find((e) => e.name.trim().toLowerCase() === ov2.name.trim().toLowerCase());
    if (existing) {
      const data: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(fields)) if (!isBlank(val) && isBlank((existing as any)[k])) data[k] = val;
      if (price && isBlank(existing.priceMin)) Object.assign(data, { priceMin: price, priceMax: price, priceDisplay: lakh(price) });
      if (Object.keys(data).length) {
        stats.variantUpdates++;
        if (APPLY) {
          log.updated.push({ model: "variant", id: existing.id, before: Object.fromEntries(Object.keys(data).map((k) => [k, (existing as any)[k] ?? null])) });
          await prisma.variant.update({ where: { id: existing.id }, data });
        }
      }
    } else {
      stats.variants++;
      if (APPLY) {
        const clean = Object.fromEntries(Object.entries(fields).filter(([, val]) => !isBlank(val)));
        const rec = await prisma.variant.create({
          data: {
            vehicleId: v.id, name: ov2.name.trim(), slug: slugify(ov2.name), sortOrder: varSort++,
            ...(price ? { priceMin: price, priceMax: price, priceDisplay: lakh(price) } : {}),
            ...clean,
          },
        });
        log.created.variants.push(rec.id);
      }
    }
  }
  if ((ov.variants?.length ?? 0) > 0) line.push(`${ov.variants!.length} var`);

  // ── Vehicle price range from the OEM's own ex-showroom prices ──
  if (prices.length) {
    const min = Math.min(...prices), max = Math.max(...prices);
    if (min !== v.priceMin || max !== v.priceMax) {
      stats.priceUpdates++;
      line.push(`price ${lakh(min)}–${lakh(max)}`);
      if (APPLY) {
        log.updated.push({ model: "vehicle", id: v.id, before: { priceMin: v.priceMin, priceMax: v.priceMax, priceDisplay: v.priceDisplay } });
        await prisma.vehicle.update({ where: { id: v.id }, data: { priceMin: min, priceMax: max, priceDisplay: priceRange(min, max) } });
      }
    }
  }

  // ── Specs: create values that don't exist yet ──
  let specCount = 0;
  for (const [groupName, items] of Object.entries(ov.specs ?? {})) {
    for (const [itemName, value] of Object.entries(items ?? {})) {
      if (isBlank(value)) continue;
      const key = [...specMap.keys()].find((k) => k.toLowerCase() === `${groupName}|${itemName}`.toLowerCase());
      if (!key) continue; // non-contract key: ignored
      const { groupId, itemId } = specMap.get(key)!;
      let vsg = v.specGroups.find((g) => g.groupId === groupId);
      if (vsg?.specValues.some((sv) => sv.specItemId === itemId)) continue;
      specCount++;
      if (!APPLY) continue;
      if (!vsg) {
        const rec = await prisma.vehicleSpecGroup.create({ data: { vehicleId: v.id, groupId } });
        log.created.specGroups.push(rec.id);
        vsg = { id: rec.id, groupId, specValues: [] };
        v.specGroups.push(vsg);
      }
      const sv = await prisma.vehicleSpecValue.create({ data: { vehicleSpecGroupId: vsg.id, specItemId: itemId, value: String(value).slice(0, 300) } });
      log.created.specValues.push(sv.id);
      vsg.specValues.push({ specItemId: itemId });
    }
  }
  stats.specValues += specCount;
  if (specCount) line.push(`${specCount} specs`);

  console.log(` ✓ ${ov.slug}: ${line.join(", ") || "nothing new"}`);
}

async function rollback(file: string) {
  const log: Log = JSON.parse(readFileSync(file, "utf8"));
  console.log(`Rolling back ${file}`);
  await prisma.vehicleSpecValue.deleteMany({ where: { id: { in: log.created.specValues } } });
  await prisma.vehicleSpecGroup.deleteMany({ where: { id: { in: log.created.specGroups } } });
  await prisma.variant.deleteMany({ where: { id: { in: log.created.variants } } });
  await prisma.vehicleColour.deleteMany({ where: { id: { in: log.created.colours } } });
  await prisma.vehicleImage.deleteMany({ where: { id: { in: log.created.images } } });
  for (const u of [...log.updated].reverse()) {
    const m = u.model === "vehicle" ? prisma.vehicle : u.model === "colour" ? prisma.vehicleColour : prisma.variant;
    await (m as any).update({ where: { id: u.id }, data: u.before }).catch(() => {});
  }
  await prisma.specItem.deleteMany({ where: { id: { in: log.created.specItems }, specValues: { none: {} } } });
  for (let i = 0; i < log.imagekitFileIds.length; i += 100) {
    try { await imagekit.bulkDeleteFiles(log.imagekitFileIds.slice(i, i + 100)); }
    catch (e) { console.warn("ImageKit delete:", (e as Error).message); }
  }
  console.log("Rollback complete.");
}

async function main() {
  if (ROLLBACK) return rollback(ROLLBACK);
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json") && f !== "manifest.json" && !f.startsWith("import-log"));
  const log: Log = { startedAt: new Date().toISOString(), created: { images: [], colours: [], variants: [], specGroups: [], specValues: [], specItems: [] }, updated: [], imagekitFileIds: [], provenance: [] };
  const logFile = `${DIR}/import-log-${log.startedAt.replace(/[:.]/g, "-")}.json`;
  const specMap = await ensureSpecItems(log);
  console.log(`${APPLY ? "IMPORTING" : "DRY RUN"} from ${files.length} brand files\n`);

  try {
    for (const f of files) {
      const brand = f.replace(/\.json$/, "");
      if (ONLY && !ONLY.has(brand)) continue;
      let data: { vehicles: OemVehicle[] };
      try { data = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8")); } catch (e) { console.log(`!! ${f}: invalid JSON (${(e as Error).message})`); continue; }
      console.log(`── ${brand} (${data.vehicles?.length ?? 0})`);
      for (const ov of data.vehicles ?? []) {
        try { await importVehicle(brand, ov, specMap, log); }
        catch (e) { console.log(` !! ${ov.slug}: ${(e as Error).message}`); }
        if (APPLY) writeFileSync(logFile, JSON.stringify(log, null, 1)); // save progress continuously
      }
    }
  } finally {
    if (APPLY) writeFileSync(logFile, JSON.stringify(log, null, 1));
  }
  console.log(`\n${JSON.stringify(stats)}`);
  console.log(APPLY ? `Log (for --rollback): ${logFile}` : "Dry run only. Re-run with --apply.");
}

main().finally(() => prisma.$disconnect());
