// Electric vehicle buying guides built from our catalogue (prices and ranges read from the database when this runs).
// Hyderabad on-road figures use lib/onroad-telangana.ts (estimates), before and after the EV waiver ends on 31 Dec 2026.
// Usage: npx tsx --env-file .env prisma/seed-ev-blogs.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { onRoadHyderabad } from "../lib/onroad-telangana";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const LAKH = 100_000;
const BEFORE = new Date("2026-12-30T12:00:00+05:30"), AFTER = new Date("2027-01-02T12:00:00+05:30");

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

type Var = { name: string; priceMin: number | null; range: string | null };
type Veh = { id: string; slug: string; name: string; type: string; priceMin: number | null; range: string | null; featuredImage: string | null; availabilityStatus: string; brand: { name: string; slug: string }; variants: Var[] };
const SEL = { id: true, slug: true, name: true, type: true, priceMin: true, range: true, featuredImage: true, availabilityStatus: true, brand: { select: { name: true, slug: true } }, variants: { where: { status: "PUBLISHED" as const }, select: { name: true, priceMin: true, range: true }, orderBy: { priceMin: "asc" as const } } };
const url = (v: Veh) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
const a = (v: Veh) => `<a href="${url(v)}">${v.brand.name} ${v.name}</a>`;
const km = (r: string | null) => (r ? +(r.match(/(\d{2,4})\s*\+?\s*km/i)?.[1] ?? NaN) : NaN);
const kwh = (n: string) => n.match(/(\d+(?:\.\d+)?)\s*kwh/i)?.[1];

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; vehicleId?: string; body: string; quick: string; faqs: Faq[] };

async function twoWheelers(): Promise<Post> {
  const list = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", isElectric: true, type: { in: ["SCOOTER", "BIKE"] }, priceMin: { gt: 0 } }, select: SEL, orderBy: { priceMin: "asc" } })) as Veh[]).filter((v) => v.availabilityStatus !== "discontinued");
  const rows = list.map((v) => {
    const ranges = v.variants.map((x) => km(x.range)).filter((n) => !isNaN(n));
    const bats = [...new Set(v.variants.map((x) => kwh(x.name)).filter(Boolean).map(Number))].sort((p, q) => p - q);
    const lo = Math.min(...ranges), hi = Math.max(...ranges);
    const from = v.variants.find((x) => (x.priceMin ?? 0) > 0)?.priceMin ?? v.priceMin!;
    const otr = (now: Date) => onRoadHyderabad(from, "two-wheeler", { electric: true, now }).total;
    const best = v.variants.find((x) => km(x.range) === hi)!;
    return { v, from, lo, hi, best, bats, before: otr(BEFORE), after: otr(AFTER) };
  });
  const bad = rows.filter((r) => !isFinite(r.hi)); if (rows.length < 6 || bad.length) throw new Error("missing two-wheeler range data: " + bad.map((r) => r.v.slug + "=" + JSON.stringify(r.v.variants)).join(" "));
  const top = rows[0];
  const far = [...rows].sort((p, q) => q.hi - p.hi);
  const rng = (r: (typeof rows)[number]) => (r.lo === r.hi ? `${r.hi} km` : `${r.lo}–${r.hi} km`);
  const bat = (r: (typeof rows)[number]) => (r.bats.length ? (r.bats.length > 1 ? `${r.bats[0]}–${r.bats.at(-1)} kWh` : `${r.bats[0]} kWh`) : "–");
  const saving = top.after - top.before;
  return {
    at: "2026-12-28T13:30:00+05:30", slug: "electric-scooters-bikes-india-price-range-list-december-2026",
    title: `Electric Scooters and Bikes in India: Price, Range and Hyderabad On-Road (Dec 2026)`,
    excerpt: `Every electric scooter and motorcycle in our catalogue, with battery sizes, claimed range and Hyderabad on-road prices before and after the EV tax waiver ends.`,
    tags: ["electric scooters", "electric bikes", "EV range", "Hyderabad", "EV road tax"], cover: far[0].v.featuredImage ?? top.v.featuredImage, vehicleId: top.v.id,
    body: `
<p>Electric scooters now cover every budget, from the ${a(top.v)} at ${rupees(top.from)} to premium models near ₹2 lakh. Here are all ${rows.length} electric two-wheelers in our catalogue, with their battery options, claimed range and what they cost on the road in Hyderabad.</p>
<p>Prices change on 1 January 2027 for one reason: Telangana's exemption from life tax and registration fees for electric vehicles ends on 31 December 2026. The table shows both figures.</p>
<h2>Price and range of every electric two-wheeler</h2>
${table(["Model", "Battery options", "Claimed range", "Starts at (ex-showroom)", "On-road if registered by 31 Dec (est.)", "On-road from 1 Jan 2027 (est.)"], rows.map((r) => [a(r.v), bat(r), rng(r), rupees(r.from), rupees(r.before), rupees(r.after)]))}
<p><em>Prices are ex-showroom starting prices from our catalogue as of 23 December 2026. Range is the maker's claimed figure, mostly on the IDC test, for the variants we list. Hyderabad on-road figures are our estimates for an individual buyer, including tax, registration and insurance, for the cheapest variant. Ask the dealer for the exact figure.</em></p>
<h2>Longest claimed range</h2>
<ol>
${far.slice(0, 5).map((r) => `<li>${a(r.v)}: up to ${r.hi} km (${r.best.name}${r.best.priceMin ? `, ${rupees(r.best.priceMin)} ex-showroom` : ""})</li>`).join("\n")}
</ol>
<p>Claimed range is measured on a slow, steady test. In daily riding, especially with a pillion, at higher speeds or in a sport mode, expect noticeably less. A useful habit: divide the claimed figure by how far you ride in a day, and buy a battery that gives you at least two days between charges.</p>
<h2>How to choose</h2>
<ul>
<li><strong>Battery size matters more than the brand.</strong> Most makers sell the same scooter with two or three batteries. The smaller battery is cheaper but has less range and often less top speed.</li>
<li><strong>Charging at home.</strong> Check where you will park and charge. A normal home socket is usually enough, but ask whether the price includes the charger and what it costs to add a faster one.</li>
<li><strong>Service and warranty.</strong> Ask how long the battery warranty is, in years and kilometres, and where the nearest service centre is.</li>
<li><strong>Test ride with a pillion</strong> if you usually ride with one, and try a flyover.</li>
</ul>
<h2>Should you buy before 31 December?</h2>
<p>On the cheapest model in this list, registering by 31 December saves about ${rupees(saving)} in tax and fees, and more on pricier scooters. If you have chosen a scooter and the dealer can deliver and register it in time, buying now saves money. If delivery would slip into January, the waiver will not apply. See our guide to the <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">EV road tax waiver</a> for details, and the <a href="/blog/top-10-best-selling-electric-scooters-india-november-2026">best-selling electric scooters</a> for what other buyers chose.</p>`,
    quick: `The cheapest electric two-wheeler in our catalogue is the ${top.v.brand.name} ${top.v.name} at ${rupees(top.from)} (ex-showroom). The longest claimed range is ${far[0].hi} km on the ${far[0].v.brand.name} ${far[0].v.name}. Hyderabad on-road prices rise from 1 January 2027, when the EV tax waiver ends.`,
    faqs: [
      { question: "Which is the cheapest electric scooter in India?", answer: `In our catalogue, the ${top.v.brand.name} ${top.v.name} at ${rupees(top.from)} ex-showroom, about ${rupees(top.before)} on-road in Hyderabad if registered by 31 December 2026, or about ${rupees(top.after)} from January.` },
      { question: "Which electric two-wheeler has the longest range?", answer: `The ${far[0].v.brand.name} ${far[0].v.name} (${far[0].best.name}) claims up to ${far[0].hi} km. Real-world range is usually lower than the claimed figure.` },
      { question: "Is there road tax on electric scooters in Telangana?", answer: "Not until 31 December 2026: electric vehicles are exempt from life tax and registration fees until then. From 1 January 2027 the normal two-wheeler life tax applies unless the government extends the waiver." },
    ],
  };
}

const clean = (n: string) => n.replace(/\s*\((No|[\d.]+ kW) Charger\)/i, "");
const price = (n: number) => (n >= 100 * LAKH ? `₹${(n / (100 * LAKH)).toFixed(2)} crore` : `₹${(n / LAKH).toFixed(2)} lakh`);
const live = (v: Veh) => v.availabilityStatus !== "discontinued";

async function cars(): Promise<Post> {
  const list = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", isElectric: true, type: { in: ["CAR", "EV"] }, priceMin: { gt: 0 } }, select: SEL, orderBy: { priceMin: "asc" } })) as Veh[]).filter(live);
  const rows = list.map((v) => {
    const vr = v.variants.map((x) => ({ x, k: km(x.range) })).filter((r) => !isNaN(r.k));
    const fall = [...(v.range ?? "").matchAll(/(\d{3})\s*km/gi)].map((m) => +m[1]);
    const ks = vr.length ? vr.map((r) => r.k) : fall;
    const lo = ks.length ? Math.min(...ks) : NaN, hi = ks.length ? Math.max(...ks) : NaN;
    const bestV = vr.find((r) => r.k === hi)?.x;
    const cycle = (bestV?.range ?? v.range ?? "").match(/\(([^)]*(?:ARAI|MIDC|WLTP|NEDC)[^)]*)\)/i)?.[1]?.replace(/,.*$/, "").replace(/\s*\+\s*/g, "+") ?? "";
    const from = v.variants.find((x) => (x.priceMin ?? 0) > 0)?.priceMin ?? v.priceMin!;
    const otr = (now: Date) => onRoadHyderabad(from, "car", { electric: true, now }).total;
    const gaps = vr.length > 0 && vr.length < v.variants.length;
    return { v, from, lo, hi, cycle, bestV, gaps, before: otr(BEFORE), after: otr(AFTER) };
  });
  const rng = (r: (typeof rows)[number]) => (isNaN(r.hi) ? "–" : `${r.gaps && r.lo === r.hi ? "up to " : ""}${r.lo === r.hi ? r.hi : `${r.lo}–${r.hi}`} km${r.cycle ? ` (${r.cycle})` : ""}`);
  const sec = (l: typeof rows) => table(["Car", "Claimed range", "Starts at (ex-showroom)", "On-road if registered by 31 Dec (est.)", "On-road from 1 Jan 2027 (est.)"], l.map((r) => [a(r.v), rng(r), price(r.from), rupees(r.before), rupees(r.after)]));
  const band = (lo: number, hi: number) => rows.filter((r) => r.from >= lo * LAKH && r.from < hi * LAKH);
  const bands: [string, typeof rows][] = [["Under ₹15 lakh", band(0, 15)], ["₹15 lakh to ₹25 lakh", band(15, 25)], ["₹25 lakh to ₹50 lakh", band(25, 50)], ["₹50 lakh to ₹1 crore", band(50, 100)], ["Above ₹1 crore", band(100, 1e9)]];
  const known = rows.filter((r) => !isNaN(r.hi));
  const longest = (l: typeof rows) => [...l].filter((r) => !isNaN(r.hi)).sort((p, q) => q.hi - p.hi).slice(0, 5);
  const li = (r: (typeof rows)[number]) => `<li>${a(r.v)}: up to ${r.hi} km${r.cycle ? ` (${r.cycle})` : ""}${r.bestV ? `, ${clean(r.bestV.name)}${r.bestV.priceMin ? ` at ${price(r.bestV.priceMin)}` : ""}` : ""}</li>`;
  const under25 = longest(rows.filter((r) => r.from < 25 * LAKH));
  const missing = rows.filter((r) => isNaN(r.hi)).map((r) => `${r.v.brand.name} ${r.v.name}`);
  const top = rows[0];
  if (rows.length < 20 || known.length < 20) throw new Error("too little EV data");
  return {
    at: "2026-12-29T09:30:00+05:30", slug: "electric-cars-india-price-list-range-december-2026",
    title: `All ${rows.length} Electric Cars in India: Price, Range and Hyderabad On-Road (Dec 2026)`,
    excerpt: `Every electric car on sale in our catalogue, from ${price(top.from)}, with claimed range and Hyderabad on-road prices before and after the EV tax waiver ends.`,
    tags: ["electric cars", "EV price list", "EV range", "Hyderabad", "EV road tax"], cover: under25[0]?.v.featuredImage ?? top.v.featuredImage, vehicleId: under25[0]?.v.id ?? top.v.id,
    body: `
<p>India now has an electric car for almost every budget. Our catalogue lists ${rows.length} electric cars on sale, from the ${a(top.v)} at ${price(top.from)} to luxury models above ₹1 crore. Here is each one with its claimed range and what it costs on the road in Hyderabad.</p>
<p>Telangana does not charge life tax or registration fees on electric vehicles until 31 December 2026. From 1 January 2027 the normal car tax applies, so the tables show both on-road figures.</p>
${bands.filter(([, l]) => l.length).map(([h, l]) => `<h2>Electric cars ${h.toLowerCase().startsWith("under") || h.startsWith("Above") ? h.toLowerCase() : `from ${h}`}</h2>\n${sec(l)}`).join("\n")}
<p><em>Prices are ex-showroom starting prices from our catalogue as of 23 December 2026. Range is the maker's claimed figure for the variants we list, with the test cycle in brackets where known. Hyderabad on-road figures are our estimates for an individual buyer, including tax, registration and insurance, for the cheapest variant. Ask the dealer for the exact figure.</em></p>
<h2>Longest claimed range under ₹25 lakh</h2>
<ol>
${under25.map(li).join("\n")}
</ol>
<h2>Longest claimed range overall</h2>
<ol>
${longest(rows).map(li).join("\n")}
</ol>
<p><strong>Range figures are not all measured the same way.</strong> Indian makers quote ARAI or MIDC figures, and Tata and Mahindra now quote the newer MIDC "P1 + P2" cycle. Imported cars often quote European WLTP or Chinese NEDC figures. NEDC is generally the most optimistic. Whatever the test, expect noticeably less in real driving, especially at highway speeds with the AC on.${missing.length ? ` We do not yet list a confirmed claimed range for the ${missing.join(", ")}.` : ""}</p>
<h2>How to choose</h2>
<ul>
<li><strong>Work out your real daily distance.</strong> If you drive 40 km a day in the city, a smaller battery is enough and costs much less. Pay for a bigger battery only if you take regular highway trips.</li>
<li><strong>Home charging.</strong> Check that you can install a wall charger where you park. In an apartment, ask the association and the electricity supplier about a separate meter.</li>
<li><strong>Fast-charging speed.</strong> On highway trips the DC charging speed matters as much as range. Ask for the claimed 10 to 80% or 20 to 80% time.</li>
<li><strong>Battery warranty.</strong> Compare the years and kilometres covered, and whether the warranty transfers to the next owner.</li>
</ul>
<h2>Before you buy</h2>
<p>If you have chosen a car and the dealer can register it by 31 December 2026, you avoid the life tax. See our guide to the <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">EV road tax waiver</a>, our list of <a href="/blog/most-affordable-electric-cars-india-under-20-lakh">electric cars under ₹20 lakh</a> and our <a href="/blog/honda-alpha-vs-creta-electric-vs-e-vitara-vs-curvv-ev-vs-be-6">electric SUV comparison</a>.</p>`,
    quick: `The cheapest electric car in our catalogue is the ${top.v.brand.name} ${top.v.name} at ${price(top.from)} (ex-showroom). Under ₹25 lakh, the longest claimed range is ${under25[0].hi} km on the ${under25[0].v.brand.name} ${under25[0].v.name}. Hyderabad on-road prices rise from 1 January 2027, when the EV tax waiver ends.`,
    faqs: [
      { question: "Which is the cheapest electric car in India?", answer: `In our catalogue, the ${top.v.brand.name} ${top.v.name} at ${price(top.from)} ex-showroom, about ${rupees(top.before)} on-road in Hyderabad if registered by 31 December 2026, or about ${rupees(top.after)} from January.` },
      { question: "Which electric car has the longest range under ₹25 lakh?", answer: `The ${under25[0].v.brand.name} ${under25[0].v.name}${under25[0].bestV ? ` (${clean(under25[0].bestV.name)})` : ""} claims up to ${under25[0].hi} km${under25[0].cycle ? ` on the ${under25[0].cycle} test` : ""}. Real-world range is lower.` },
      { question: "How much road tax is there on an electric car in Telangana?", answer: "None until 31 December 2026: electric vehicles are exempt from life tax and registration fees. From 1 January 2027 the normal car life tax applies unless the government extends the waiver." },
    ],
  };
}

// Running-cost inputs (checked 23 Dec 2026). Petrol: GoodReturns, Upstox, BankBazaar (₹115.7–116.7).
// Home tariff: TGSPDCL domestic LT-I(B), FY 2025-26 rates retained for 2026-27 (The Hans India, Mercom).
// Public chargers: TG REDCO tender, ₹13/unit + GST (Telangana Today).
const PETROL = 116, HOME = 9.0, HOME_LOW = 7.7, PUBLIC = 13 * 1.18;
const CAR_KMPL = 15, CAR_KM_PER_UNIT = 6.5, SC_KMPL = 45, SC_KM_PER_UNIT = 30, KM = 1000;

async function runningCost(): Promise<Post> {
  const get = async (slug: string) => (await prisma.vehicle.findUnique({ where: { slug }, select: SEL })) as Veh | null;
  const pairs: [string, string, "car" | "two-wheeler"][] = [["tata-tiago", "tata-tiago-ev", "car"], ["tata-punch", "tata-punch-ev", "car"], ["tata-nexon", "tata-nexon-ev", "car"], ["honda-activa-110", "honda-activa-e", "two-wheeler"]];
  const perKm = { car: { petrol: PETROL / CAR_KMPL, home: HOME / CAR_KM_PER_UNIT, pub: PUBLIC / CAR_KM_PER_UNIT }, "two-wheeler": { petrol: PETROL / SC_KMPL, home: HOME / SC_KM_PER_UNIT, pub: PUBLIC / SC_KM_PER_UNIT } };
  const rows = [];
  for (const [p, e, kind] of pairs) {
    const pv = await get(p), ev = await get(e);
    if (!pv || !ev) throw new Error("missing pair " + p);
    const pFrom = pv.variants.find((x) => (x.priceMin ?? 0) > 0)?.priceMin ?? pv.priceMin!, eFrom = ev.variants.find((x) => (x.priceMin ?? 0) > 0)?.priceMin ?? ev.priceMin!;
    const pOn = onRoadHyderabad(pFrom, kind, { now: AFTER }).total;
    const eBefore = onRoadHyderabad(eFrom, kind, { electric: true, now: BEFORE }).total, eAfter = onRoadHyderabad(eFrom, kind, { electric: true, now: AFTER }).total;
    const save = (perKm[kind].petrol - perKm[kind].home) * KM;
    rows.push({ pv, ev, kind, pOn, eBefore, eAfter, save, mBefore: Math.max(0, eBefore - pOn) / save, mAfter: Math.max(0, eAfter - pOn) / save });
  }
  const r2 = (n: number) => `₹${n.toFixed(2)}`;
  const yrs = (m: number) => (m < 12 ? `about ${Math.round(m)} months` : `about ${(m / 12).toFixed(1)} years`);
  const car = perKm.car, sc = perKm["two-wheeler"];
  const nexon = rows.find((r) => r.ev.slug === "tata-nexon-ev")!;
  return {
    at: "2026-12-30T09:30:00+05:30", slug: "electric-vs-petrol-running-cost-hyderabad-2026",
    title: "Electric vs Petrol Running Cost in Hyderabad: How Much Does an EV Really Save? (2026)",
    excerpt: `With petrol near ₹${PETROL} a litre in Hyderabad, we work out the cost per km of electric and petrol cars and scooters, and how long an EV takes to pay back its higher price.`,
    tags: ["EV running cost", "electric vs petrol", "Hyderabad", "electricity tariff", "petrol price"], cover: nexon.ev.featuredImage, vehicleId: nexon.ev.id,
    body: `
<p>An electric car or scooter costs more to buy but much less to run. How much less depends on what you pay for electricity and how far you drive. Here is the calculation for Hyderabad, using local petrol and electricity prices.</p>
<h2>Cost per kilometre</h2>
${table(["", "Petrol", "EV charged at home", "EV at a public charger"], [["Car", `${r2(car.petrol)}/km`, `${r2(car.home)}/km`, `${r2(car.pub)}/km`], ["Scooter", `${r2(sc.petrol)}/km`, `${r2(sc.home)}/km`, `${r2(sc.pub)}/km`]])}
<p>For ${KM.toLocaleString("en-IN")} km a month, a petrol car costs about ${rupees(car.petrol * KM)} in fuel, and an electric car charged at home about ${rupees(car.home * KM)}: a saving of about ${rupees((car.petrol - car.home) * KM)} a month, or ${rupees((car.petrol - car.home) * KM * 12)} a year. For a scooter the saving is about ${rupees((sc.petrol - sc.home) * KM)} a month.</p>
<h2>The figures we used</h2>
<ul>
<li><strong>Petrol:</strong> about ₹${PETROL} a litre in Hyderabad (₹115.70 to ₹116.70 on 23 December 2026, depending on the source).</li>
<li><strong>Home electricity:</strong> ₹${HOME.toFixed(2)} a unit, the TGSPDCL domestic rate for 301 to 400 units a month. Driving 1,000 km a month adds about ${Math.round(KM / CAR_KM_PER_UNIT)} units to a household bill, which pushes many homes into this slab for the extra units. Smaller homes in the 201 to 300 unit slab pay ₹${HOME_LOW.toFixed(2)}. TGERC kept these rates unchanged for 2026-27.</li>
<li><strong>Public charging:</strong> ₹13 a unit plus GST (about ${r2(PUBLIC)}), the user price set in TG REDCO's tender for new public charging stations. Private fast chargers on apps such as Tata Power EZ Charge and ChargeZone usually cost more, so check the price in the app.</li>
<li><strong>Efficiency:</strong> a compact petrol car at ${CAR_KMPL} km a litre and a petrol scooter at ${SC_KMPL} km a litre in real city use. A compact electric car at ${CAR_KM_PER_UNIT} km and an electric scooter at ${SC_KM_PER_UNIT} km per unit of electricity from the wall, which includes charging losses.</li>
</ul>
<h2>How long does an EV take to pay back?</h2>
<p>We compared the cheapest petrol and electric versions of the same model, using Hyderabad on-road prices from our calculator and ${KM.toLocaleString("en-IN")} km a month with home charging. The base versions differ in features, so treat this as a rough guide.</p>
${table(["Petrol model", "On-road", "Electric model", "On-road if registered by 31 Dec", "On-road from 1 Jan 2027", "Pays back (from 1 Jan)"], rows.map((r) => [a(r.pv), rupees(r.pOn), a(r.ev), rupees(r.eBefore), rupees(r.eAfter), r.mAfter === 0 ? "Immediately" : yrs(r.mAfter)]))}
<p><em>On-road figures are our estimates for an individual buyer, from catalogue prices as of 23 December 2026. Ask the dealer for the exact figure.</em></p>
<p>The more you drive, the faster an EV pays back. At 2,000 km a month, the payback time roughly halves. If you drive less than 500 km a month, an EV may take many years to recover its extra price. Registering an EV before Telangana's tax waiver ends on 31 December 2026 shortens the payback a lot: for the ${nexon.ev.brand.name} ${nexon.ev.name}, it is ${yrs(nexon.mBefore)} instead of ${yrs(nexon.mAfter)}.</p>
<h2>Other costs to consider</h2>
<ul>
<li><strong>Servicing:</strong> EVs have fewer moving parts and no oil changes, so routine service usually costs less.</li>
<li><strong>Home charger:</strong> a wall charger and wiring may cost extra. Some makers include one in the price.</li>
<li><strong>Insurance:</strong> EVs often cost more to insure because the car's value is higher.</li>
<li><strong>Resale and battery:</strong> check the battery warranty in years and kilometres.</li>
</ul>
<p>See every <a href="/blog/electric-cars-india-price-list-range-december-2026">electric car with price and range</a>, all <a href="/blog/electric-scooters-bikes-india-price-range-list-december-2026">electric scooters and bikes</a>, and our guide to the <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">EV road tax waiver</a>.</p>`,
    quick: `In Hyderabad, a compact electric car charged at home costs about ${r2(car.home)} per km against about ${r2(car.petrol)} for a petrol car. At ${KM.toLocaleString("en-IN")} km a month, that saves about ${rupees((car.petrol - car.home) * KM)} a month.`,
    faqs: [
      { question: "How much does it cost to charge an electric car at home in Hyderabad?", answer: `At ₹${HOME.toFixed(2)} a unit (the TGSPDCL domestic rate for 301 to 400 units a month), about ${r2(car.home)} per km for a compact electric car, or about ${rupees(car.home * KM)} for ${KM.toLocaleString("en-IN")} km.` },
      { question: "Is an electric scooter cheaper to run than a petrol scooter?", answer: `Yes. About ${r2(sc.home)} per km charged at home against about ${r2(sc.petrol)} per km for a petrol scooter, with petrol at ₹${PETROL} a litre.` },
      { question: "How long does an electric car take to pay back its higher price?", answer: `It depends on how far you drive. At ${KM.toLocaleString("en-IN")} km a month with home charging, the ${nexon.ev.brand.name} ${nexon.ev.name} pays back its extra on-road price over the petrol ${nexon.pv.name} in ${yrs(nexon.mAfter)} if bought from January 2027, or ${yrs(nexon.mBefore)} if registered by 31 December 2026.` },
    ],
  };
}

(async () => {
  const only = process.env.ONLY?.split(",");
  const makers: Record<string, () => Promise<Post>> = { twoWheelers, cars, runningCost };
  const posts = await Promise.all(Object.entries(makers).filter(([k]) => !only || only.includes(k)).map(([, f]) => f()));
  for (const p of posts) {
    const content = withAnswers(p.body.trim(), p.quick, p.faqs);
    if (articleFaqs(sanitizeArticleHtml(content)).length !== p.faqs.length) throw new Error(`FAQ check failed: ${p.slug}`);
    for (const m of content.matchAll(/href="\/(news|blog)\/([^"]+)"/g)) {
      const batch = m[1] === "blog" && posts.some((q) => q.slug === m[2]);
      const hit = batch || (m[1] === "news" ? await prisma.news.findUnique({ where: { slug: m[2] } }) : await prisma.blog.findUnique({ where: { slug: m[2] } }));
      if (!hit) throw new Error(`broken link ${m[0]} in ${p.slug}`);
    }
    const exists = await prisma.blog.findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${p.cover ? "y" : "n"} | ${p.slug}`);
    if (!APPLY && process.env.SHOW) console.log(content.replace(/<\/(tr|h2|p|li)>/g, "\n").replace(/<\/td>/g, " | ").replace(/<[^>]+>/g, "").replace(/\n\s*\n/g, "\n"));
    if (exists || !APPLY) continue;
    await prisma.blog.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: p.cover, author: "TestDriveFirst Editorial", tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), vehicleId: p.vehicleId, type: "guide" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
