// Four buying guides built from our own catalogue (prices read from the database when this runs):
// cheapest automatic cars, cheapest CNG cars, bikes under ₹1 lakh, and pickups / mini trucks / vans.
// Hyderabad on-road figures use lib/onroad-telangana.ts (estimates). Skips slugs that already exist.
// Usage: npx tsx --env-file .env prisma/seed-dec23-blogs.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { formatPrice } from "../lib/price";
import { onRoadHyderabad } from "../lib/onroad-telangana";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const LAKH = 100_000;

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const lakh = (n: number) => `₹${(n / LAKH).toFixed(2)} lakh`;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const NOTE = (what: string) => `<p><em>Prices are ex-showroom from our catalogue as of ${what}. Hyderabad on-road figures are our estimates for an individual buyer, including life tax, registration, road safety cess and insurance. Ask the dealer for the exact figure.</em></p>`;

type Var = { name: string; priceMin: number | null; transmission: string | null; fuelType: string | null; mileage: string | null; engine: string | null };
type Veh = { id: string; slug: string; name: string; type: string; isElectric: boolean; engine: string | null; priceMin: number | null; priceMax: number | null; featuredImage: string | null; availabilityStatus: string; brand: { name: string; slug: string }; variants: Var[] };
const SEL = { id: true, slug: true, name: true, type: true, isElectric: true, engine: true, priceMin: true, priceMax: true, featuredImage: true, availabilityStatus: true, brand: { select: { name: true, slug: true } }, variants: { where: { status: "PUBLISHED" as const, priceMin: { gt: 0 } }, select: { name: true, priceMin: true, transmission: true, fuelType: true, mileage: true, engine: true }, orderBy: { priceMin: "asc" as const } } };
const url = (v: Veh) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
const a = (v: Veh, text = `${v.brand.name} ${v.name}`) => `<a href="${url(v)}">${text}</a>`;
const vname = (v: Veh, x: Var) => x.name.replace(new RegExp("^" + v.name.replace(/\s+/g, "\\s*") + "\\s*", "i"), "").trim() || x.name;
const live = (v: Veh) => v.availabilityStatus !== "discontinued";

const isAuto = (t: string | null) => !!t && !/manual|\bmt\b|pmt|imt/i.test(t);
const gearbox = (t: string) =>
  /ags/i.test(t) ? "AMT (AGS)" : /amt|ez-shift/i.test(t) ? "AMT" : /ivt/i.test(t) ? "CVT (IVT)" : /cvt/i.test(t) ? "CVT" : /dct|dca|dsg|dual/i.test(t) ? "DCT" : /\d\s*-?\s*speed at|\bat\b|torque/i.test(t) ? "Torque converter" : "Automatic";
const kmpl = (m: string | null) => (m && /\d/.test(m) ? m.replace(/\*|\(|\)/g, "").replace(/\s+/g, " ").trim() : "–");

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; vehicleId?: string; body: string; quick: string; faqs: Faq[] };

async function automatics(): Promise<Post> {
  const cars = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", type: "CAR", isElectric: false }, select: SEL })) as Veh[]).filter(live);
  const rows = cars
    .map((v) => ({ v, x: v.variants.find((x) => isAuto(x.transmission) && !/electric/i.test(x.fuelType ?? "") && x.priceMin! <= 10 * LAKH) }))
    .filter((r): r is { v: Veh; x: Var } => !!r.x)
    .sort((p, q) => p.x.priceMin! - q.x.priceMin!);
  if (rows.length < 10) throw new Error(`only ${rows.length} automatics`);
  const evs = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", isElectric: true, type: { in: ["CAR", "EV"] }, priceMin: { lte: 10 * LAKH } }, select: SEL, orderBy: { priceMin: "asc" } })) as Veh[]).filter(live);
  const top = rows[0];
  const otr = (r: { v: Veh; x: Var }) => rupees(onRoadHyderabad(r.x.priceMin!, "car", { engine: r.x.engine ?? r.v.engine }).total);
  return {
    at: "2026-12-24T18:30:00+05:30", slug: "cheapest-automatic-cars-india-under-10-lakh-december-2026",
    title: `${rows.length} Cheapest Automatic Cars in India Under ₹10 Lakh (December 2026)`,
    excerpt: `The cheapest automatic car in our catalogue starts at ${lakh(top.x.priceMin!)}. We list every model with an automatic under ₹10 lakh, the gearbox type and Hyderabad on-road prices.`,
    tags: ["automatic cars", "AMT", "CVT", "budget cars", "Hyderabad"], cover: top.v.featuredImage, vehicleId: top.v.id,
    body: `
<p>An automatic gearbox no longer means a big jump in price. In our catalogue, ${rows.length} petrol models offer an automatic version for under ₹10 lakh (ex-showroom), starting at ${lakh(top.x.priceMin!)} for the ${a(top.v)}. Here is the cheapest automatic version of each.</p>
<h2>Cheapest automatic version of each car</h2>
${table(["Car", "Cheapest automatic variant", "Gearbox", "Ex-showroom", "Hyderabad on-road (est.)"], rows.map((r) => [a(r.v), r.x.name, gearbox(`${r.x.transmission} ${r.x.name}`), lakh(r.x.priceMin!), otr(r)]))}
${NOTE("23 December 2026")}
<h2>Which type of automatic?</h2>
<ul>
<li><strong>AMT</strong> (Maruti calls it AGS): a manual gearbox with a motor doing the clutch work. The cheapest and most fuel-efficient type, but gear changes can feel slow and jerky, especially when overtaking.</li>
<li><strong>CVT</strong> (Hyundai calls its version IVT): no fixed gears, so it is very smooth in traffic. It costs more than an AMT.</li>
<li><strong>Torque converter</strong>: the traditional automatic, smooth and strong, usually found on bigger engines.</li>
<li><strong>DCT</strong>: very quick gear changes, often paired with turbo engines. Usually above this price range.</li>
</ul>
<p>For Hyderabad's stop-and-go traffic, any of these is easier than a manual. If you mostly drive in the city and want the lowest price, an AMT makes sense. If smoothness matters more, look at a CVT.</p>
${evs.length ? `<h2>Electric cars are automatic too</h2>
<p>Every electric car is automatic. ${evs.slice(0, 4).map((v) => `${a(v)} (from ${lakh(v.priceMin!)})`).join(", ")} all start under ₹10 lakh. Telangana's road tax waiver for electric vehicles ends on 31 December 2026, so check the <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">waiver deadline</a> before you compare on-road prices.</p>` : ""}
<h2>Before you buy</h2>
<p>Drive the automatic and the manual back to back on a test drive, in traffic if you can. Ask whether the automatic is offered only on higher variants, as that can add more than the gearbox itself. Many brands raise prices in January, so compare December offers too. See our <a href="/blog/cheapest-new-cars-under-10-lakh-india">cars under ₹10 lakh</a> guide for manual options.</p>`,
    quick: `The cheapest automatic car in India in our catalogue is the ${top.v.brand.name} ${top.v.name} (${vname(top.v, top.x)}) at ${lakh(top.x.priceMin!)} (ex-showroom). ${rows.length} petrol models have an automatic under ₹10 lakh, most of them AMTs.`,
    faqs: [
      { question: "Which is the cheapest automatic car in India?", answer: `In our catalogue, the ${top.v.brand.name} ${top.v.name} (${vname(top.v, top.x)}) at ${lakh(top.x.priceMin!)} ex-showroom, about ${otr(top)} on-road in Hyderabad.` },
      { question: "Is an AMT a real automatic?", answer: "Yes, you drive it without a clutch pedal. It uses a manual gearbox with an electronic clutch, so gear changes are slower than in a CVT or torque converter automatic." },
      { question: "Is an automatic car less fuel-efficient?", answer: "Not always. AMTs usually match the manual's mileage. CVTs and torque converters can use a little more fuel, depending on the car." },
    ],
  };
}

async function cng(): Promise<Post> {
  const cars = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", type: "CAR" }, select: SEL })) as Veh[]).filter(live);
  const rows = cars
    .map((v) => ({ v, x: v.variants.find((x) => /cng/i.test(x.fuelType ?? "") && x.priceMin! <= 10 * LAKH) }))
    .filter((r): r is { v: Veh; x: Var } => !!r.x)
    .sort((p, q) => p.x.priceMin! - q.x.priceMin!);
  if (rows.length < 10) throw new Error(`only ${rows.length} CNG cars`);
  const top = rows[0];
  const otr = (r: { v: Veh; x: Var }) => rupees(onRoadHyderabad(r.x.priceMin!, "car", { engine: r.x.engine ?? r.v.engine }).total);
  const withAmt = rows.filter((r) => r.v.variants.some((x) => /cng/i.test(x.fuelType ?? "") && isAuto(x.transmission)));
  return {
    at: "2026-12-25T13:30:00+05:30", slug: "cheapest-cng-cars-india-under-10-lakh-december-2026",
    title: `${rows.length} Cheapest CNG Cars in India Under ₹10 Lakh (December 2026)`,
    excerpt: `CNG cars start at ${lakh(top.x.priceMin!)} in our catalogue. Here is the cheapest CNG version of every model under ₹10 lakh, with Hyderabad on-road prices and what to check.`,
    tags: ["CNG cars", "budget cars", "running costs", "Hyderabad"], cover: top.v.featuredImage, vehicleId: top.v.id,
    body: `
<p>A CNG car costs more than the petrol version to buy, but less to run. In our catalogue, ${rows.length} cars have a factory-fitted CNG version under ₹10 lakh (ex-showroom), starting at ${lakh(top.x.priceMin!)} for the ${a(top.v)}.</p>
<h2>Cheapest CNG version of each car</h2>
${table(["Car", "Cheapest CNG variant", "Ex-showroom", "Hyderabad on-road (est.)", "Claimed efficiency"], rows.map((r) => [a(r.v), r.x.name, lakh(r.x.priceMin!), otr(r), kmpl(r.x.mileage).replace(/\s*(kmpl|km\/l|km\/kg|km\/L)$/i, "").replace(/^([\d.]+)$/, "$1 km/kg")]))}
${NOTE("23 December 2026")}
<p>"–" means the maker's claimed figure for that variant is not in our catalogue. CNG efficiency is measured in km per kg, not km per litre.</p>
<h2>Is CNG right for you?</h2>
<ul>
<li><strong>It pays off when you drive a lot.</strong> The extra price over petrol is recovered faster the more kilometres you do each month. Cab drivers and long daily commutes benefit most.</li>
<li><strong>Boot space.</strong> The gas cylinder takes up boot space. Some makers, such as Tata and Hyundai, use twin smaller cylinders under the boot floor to leave more room. Open the boot at the showroom.</li>
<li><strong>Filling stations.</strong> Check that there are CNG stations on your daily routes, and expect queues at busy times.</li>
<li><strong>Automatic CNG.</strong> ${withAmt.length ? `${withAmt.slice(0, 4).map((r) => a(r.v, r.v.name)).join(", ")} offer CNG with an automatic gearbox in our catalogue.` : "Most CNG cars are manual only."}</li>
<li><strong>Power.</strong> Cars are a little slower on CNG. All of them can also run on petrol.</li>
</ul>
<h2>Before you buy</h2>
<p>Factory-fitted CNG keeps the full warranty, unlike an aftermarket kit. Ask about the cylinder's test schedule and where the nearest authorised service centre for CNG is. Compare with our list of <a href="/blog/cheapest-new-cars-under-10-lakh-india">cars under ₹10 lakh</a> if you mostly drive short distances.</p>`,
    quick: `The cheapest CNG car in our catalogue is the ${top.v.brand.name} ${top.v.name} at ${lakh(top.x.priceMin!)} (ex-showroom, ${vname(top.v, top.x)} variant). ${rows.length} models have a factory CNG version under ₹10 lakh.`,
    faqs: [
      { question: "Which is the cheapest CNG car in India?", answer: `In our catalogue, the ${top.v.brand.name} ${top.v.name} (${vname(top.v, top.x)}) at ${lakh(top.x.priceMin!)} ex-showroom, about ${otr(top)} on-road in Hyderabad.` },
      { question: "Is a CNG car worth it?", answer: "Usually, if you drive a lot every month. The higher purchase price is recovered through lower fuel costs, and faster the more you drive." },
      { question: "Can a CNG car run on petrol?", answer: "Yes. Factory CNG cars have both a petrol tank and a CNG cylinder, and you can switch between them." },
    ],
  };
}

async function bikes(): Promise<Post> {
  const list = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", type: "BIKE", priceMin: { gt: 0, lte: 1 * LAKH } }, select: SEL, orderBy: { priceMin: "asc" } })) as Veh[]).filter(live);
  if (list.length < 8) throw new Error(`only ${list.length} bikes`);
  const top = list[0];
  const cls = (v: Veh) => (v.isElectric ? "Electric" : /125|raider|glamour|super-splendor|xtreme-125|sp-125/.test(v.slug) ? "125cc" : /star-city/.test(v.slug) ? "110cc" : "100cc");
  const otr = (v: Veh) => rupees(onRoadHyderabad(v.priceMin!, "two-wheeler", { electric: v.isElectric, engine: v.engine, now: new Date("2027-01-02") }).total);
  const groups = ["100cc", "110cc", "125cc", "Electric"].map((g) => [g, list.filter((v) => cls(v) === g)] as const).filter(([, l]) => l.length);
  return {
    at: "2026-12-26T13:30:00+05:30", slug: "best-bikes-under-1-lakh-india-price-list-december-2026",
    title: `Bikes Under ₹1 Lakh in India: ${list.length} Models With Hyderabad On-Road Prices (December 2026)`,
    excerpt: `From the ${top.brand.name} ${top.name} at ${rupees(top.priceMin!)}, here is every motorcycle under ₹1 lakh in our catalogue, grouped by engine size, with Hyderabad on-road prices.`,
    tags: ["bikes under 1 lakh", "commuter bikes", "125cc", "Hyderabad"], cover: top.featuredImage, vehicleId: top.id,
    body: `
<p>There are ${list.length} motorcycles under ₹1 lakh (ex-showroom) in our catalogue, from the ${a(top)} at ${rupees(top.priceMin!)}. Most are 100cc to 125cc commuter bikes, the kind bought for daily office runs and deliveries.</p>
${groups.map(([g, l]) => `<h2>${g === "Electric" ? "Electric" : g} bikes</h2>
${table(["Bike", "Starting price", "Hyderabad on-road (est.)"], l.map((v) => [a(v), rupees(v.priceMin!), otr(v)]))}`).join("\n")}
${NOTE("23 December 2026")}
<h2>100cc or 125cc?</h2>
<ul>
<li><strong>100cc to 110cc</strong> bikes are the cheapest to buy and run, and are fine for city riding with one person.</li>
<li><strong>125cc</strong> bikes cost a little more but have more pull with a pillion and on flyovers, and usually come with better features such as a digital meter and disc brake options.</li>
</ul>
<h2>Telangana tax on bikes</h2>
<p>Telangana charges life tax on two-wheelers by price: 12% for bikes between ₹50,000 and ₹1 lakh, and 15% from ₹1 lakh. A bike priced just over ₹1 lakh pays the higher rate on its whole price, so a slightly cheaper variant can save more than the price difference suggests.${list.some((v) => v.isElectric) ? " Electric bikes are exempt from life tax only until 31 December 2026, so the on-road prices above for electric bikes include the tax that applies from January." : ""}</p>
<h2>Before you buy</h2>
<p>Ask the dealer whether the price includes a disc brake or alloy wheels, as the cheapest variant often has neither. Check which variant has the self-start and digital meter you want. For scooters, see our <a href="/blog/scooters-under-1-lakh-india-petrol-electric">scooters under ₹1 lakh</a> guide.</p>`,
    quick: `The cheapest bike in our catalogue is the ${top.brand.name} ${top.name} at ${rupees(top.priceMin!)} (ex-showroom), about ${otr(top)} on-road in Hyderabad. ${list.length} motorcycles start under ₹1 lakh.`,
    faqs: [
      { question: "Which is the cheapest bike in India?", answer: `In our catalogue, the ${top.brand.name} ${top.name} at ${rupees(top.priceMin!)} ex-showroom, about ${otr(top)} on-road in Hyderabad.` },
      { question: "Which 125cc bikes cost under ₹1 lakh?", answer: `${list.filter((v) => cls(v) === "125cc").map((v) => `${v.brand.name} ${v.name}`).join(", ")}, by starting ex-showroom price.` },
      { question: "How much is road tax on a bike in Telangana?", answer: "Life tax is 9% up to ₹50,000, 12% from ₹50,000 to ₹1 lakh, 15% from ₹1 lakh to ₹2 lakh and 18% above that, on the ex-showroom price." },
    ],
  };
}

async function commercial(): Promise<Post> {
  const list = ((await prisma.vehicle.findMany({ where: { status: "PUBLISHED", type: "COMMERCIAL", priceMin: { gt: 0 } }, select: SEL, orderBy: { priceMin: "asc" } })) as Veh[]).filter(live);
  const KIND: Record<string, string> = {
    "tata-ace-gold": "Mini truck", "mahindra-jeeto": "Mini truck", "maruti-suzuki-super-carry": "Mini truck", "mahindra-supro": "Mini truck", "maruti-suzuki-eeco-cargo": "Cargo van",
    "tata-intra-v30": "Pickup", "ashok-leyland-dost-plus": "Pickup", "ashok-leyland-bada-dost": "Pickup", "mahindra-bolero-maxx-pik-up": "Pickup", "mahindra-bolero-pik-up": "Pickup", "tata-yodha": "Pickup",
    "tata-winger": "Passenger van", "force-traveller": "Passenger van", "force-urbania": "Passenger van",
  };
  const missing = list.filter((v) => !KIND[v.slug]);
  if (missing.length) throw new Error(`no type for ${missing.map((v) => v.slug)}`);
  const fuels = (v: Veh) => [...new Set(v.variants.map((x) => (x.fuelType ?? "").replace(/\s*\(.*\)/, "").replace("CNG + Petrol", "CNG")).filter(Boolean))].join(", ") || "–";
  const range = (v: Veh) => (v.priceMax && v.priceMax > v.priceMin! ? `${lakh(v.priceMin!)} – ${lakh(v.priceMax)}` : lakh(v.priceMin!));
  const group = (k: string[]) => list.filter((v) => k.includes(KIND[v.slug]));
  const mini = group(["Mini truck", "Cargo van"]), pick = group(["Pickup"]), vans = group(["Passenger van"]);
  const sec = (rows: Veh[]) => table(["Vehicle", "Type", "Fuel options listed", "Ex-showroom price"], rows.map((v) => [a(v), KIND[v.slug], fuels(v), range(v)]));
  return {
    at: "2026-12-27T09:30:00+05:30", slug: "pickups-mini-trucks-vans-price-list-india-small-business-2026",
    title: "Pickups, Mini Trucks and Vans for Small Business: Price List and How to Choose (2026)",
    excerpt: `From the ${list[0].brand.name} ${list[0].name} at ${lakh(list[0].priceMin!)} to passenger vans, here are prices for ${list.length} small commercial vehicles and what to check before you buy one for your business.`,
    tags: ["commercial vehicles", "pickup", "mini truck", "small business", "Tata Ace"], cover: pick.find((v) => v.featuredImage)?.featuredImage ?? list[0].featuredImage, vehicleId: list[0].id,
    body: `
<p>Buying a vehicle for a shop, delivery service or transport business is different from buying a car. The right choice depends on how much you carry, how far you go each day and what fuel is easy to get. Here are prices for the ${list.length} small commercial vehicles in our catalogue, grouped by type.</p>
<h2>Mini trucks and cargo vans</h2>
<p>For short city deliveries of light loads: groceries, gas cylinders, parcels and shop supplies.</p>
${sec(mini)}
<h2>Pickups</h2>
<p>For heavier loads and longer routes, such as building material, farm produce and wholesale goods.</p>
${sec(pick)}
<h2>Passenger vans</h2>
<p>For staff transport, school runs, tour operators and ambulances.</p>
${sec(vans)}
<p><em>Ex-showroom prices from our catalogue as of 23 December 2026. Commercial registration, permit and insurance costs are extra and differ from private vehicles, so ask the dealer for a full on-road quote.</em></p>
<h2>How to choose</h2>
<ul>
<li><strong>Payload first.</strong> Work out your heaviest regular load, then choose a vehicle rated above it. Overloading is unsafe, wears out the vehicle and can lead to fines.</li>
<li><strong>Body length.</strong> Bulky but light goods, such as furniture or plastic crates, need deck length more than payload.</li>
<li><strong>Fuel.</strong> CNG is cheapest to run in the city if there are stations on your routes. Diesel suits long distances and heavy loads. Petrol models cost less to buy.</li>
<li><strong>Chassis or full body.</strong> Many pickups are sold as a cab-chassis (CBC) so you can build a custom body. That body is an extra cost.</li>
<li><strong>Service network.</strong> A vehicle off the road costs you business. Check the nearest service centre and how quickly parts are available.</li>
</ul>
<h2>Before you buy</h2>
<p>Ask for the payload, deck size and fuel efficiency of the exact variant in writing. Compare loan offers from the dealer and your bank. Tata and Ashok Leyland have both announced price increases from January 2027, so check our report on <a href="/news/tata-motors-ashok-leyland-truck-price-hike-january-2027">commercial vehicle price rises</a> before you decide when to buy.</p>`,
    quick: `The cheapest small commercial vehicle in our catalogue is the ${list[0].brand.name} ${list[0].name} from ${lakh(list[0].priceMin!)} (ex-showroom). Pickups such as the Bolero Pik-Up and Bada Dost cost about ₹8 to ₹11 lakh.`,
    faqs: [
      { question: "Which is the cheapest mini truck in India?", answer: `In our catalogue, the ${mini[0].brand.name} ${mini[0].name} from ${lakh(mini[0].priceMin!)} ex-showroom.` },
      { question: "Should I buy a CNG or diesel pickup?", answer: "CNG is usually cheaper to run for city deliveries if you have CNG stations on your routes. Diesel suits long distances and heavy loads." },
      { question: "What extra costs are there on a commercial vehicle?", answer: "Commercial registration, permit, commercial insurance and any custom load body. Ask the dealer for a full on-road quote." },
    ],
  };
}

(async () => {
  const posts = await Promise.all([automatics(), cng(), bikes(), commercial()]);
  for (const p of posts) {
    const content = withAnswers(p.body.trim(), p.quick, p.faqs);
    if (articleFaqs(sanitizeArticleHtml(content)).length !== p.faqs.length) throw new Error(`FAQ check failed: ${p.slug}`);
    for (const m of content.matchAll(/href="\/(news|blog)\/([^"]+)"/g)) {
      const hit = m[1] === "news" ? await prisma.news.findUnique({ where: { slug: m[2] } }) : await prisma.blog.findUnique({ where: { slug: m[2] } });
      if (!hit) throw new Error(`broken link ${m[0]} in ${p.slug}`);
    }
    const exists = await prisma.blog.findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${p.cover ? "y" : "n"} | ${p.slug}`);
    if (!APPLY && process.env.SHOW) console.log(content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 2500), "\n");
    if (exists || !APPLY) continue;
    await prisma.blog.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: p.cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), vehicleId: p.vehicleId, type: "guide" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})();
