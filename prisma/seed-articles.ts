// Creates a batch of data-driven articles (prices/specs pulled from the catalogue at run time, so
// they match the vehicle pages) and schedules them. Scheduled = PUBLISHED with a future publishedAt;
// /api/cron/publish-scheduled takes each one live at its time and pings search engines.
// Skips any article whose slug already exists. Dry run by default.
// Usage: npx tsx --env-file .env prisma/seed-articles.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { formatPrice } from "../lib/price";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const MONTH = "December 2026";

type V = {
  slug: string; name: string; type: string; bodyType: string | null; priceMin: number | null; priceMax: number | null;
  featuredImage: string | null; range: string | null; batteryCapacity: string | null;
  brand: { name: string; slug: string }; _count: { variants: number };
};
const SEL = {
  slug: true, name: true, type: true, bodyType: true, priceMin: true, priceMax: true, featuredImage: true,
  range: true, batteryCapacity: true, brand: { select: { name: true, slug: true } }, _count: { select: { variants: true } },
} as const;
const LIVE = { status: "PUBLISHED" as const, availabilityStatus: { not: "discontinued" } };

const url = (v: { type: string; slug: string; brand: { slug: string } }) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
const link = (v: V) => `<a href="${url(v)}">${v.brand.name} ${v.name}</a>`;
const range = (v: V) => (v.priceMax && v.priceMax !== v.priceMin ? `${formatPrice(v.priceMin)} – ${formatPrice(v.priceMax)}` : formatPrice(v.priceMin));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const table = (head: string[], rows: string[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const priceNote = `<p><em>Prices are ex-showroom, taken from each manufacturer's official website in ${MONTH}. On-road prices are higher and vary by city. Check the model page for the latest price and variant list.</em></p>`;
const cta = `<p><strong>Shortlisted a few?</strong> <a href="/compare">Compare them side by side</a> or <a href="/test-drive">book a free test drive</a> before you decide.</p>`;

type Article = { slug: string; title: string; excerpt: string; type: string; tags: string[]; cover: string | null; content: string; vehicleSlug?: string };

async function cheapestCars(): Promise<Article> {
  const cars = (await prisma.vehicle.findMany({ where: { ...LIVE, type: "CAR", isElectric: false, priceMin: { gt: 0, lte: 1000000 } }, select: SEL, orderBy: { priceMin: "asc" } })) as V[];
  const byBody = (b: string) => cars.filter((c) => (c.bodyType ?? "").toLowerCase() === b.toLowerCase());
  const pick = (list: V[], n: number) => list.slice(0, n).map((v) => `<li>${link(v)}: from ${formatPrice(v.priceMin)}</li>`).join("");
  return {
    slug: "cheapest-new-cars-under-10-lakh-india",
    title: `Cheapest New Cars in India Under ₹10 Lakh (${MONTH} Prices)`,
    excerpt: `Every new petrol, CNG and diesel car you can buy in India with a starting ex-showroom price under ₹10 lakh: ${cars.length} models, sorted from cheapest up, with official prices.`,
    type: "guide",
    tags: ["budget cars", "cars under 10 lakh", "hatchback", "compact SUV", "price list"],
    cover: cars[0]?.featuredImage ?? null,
    content: `
<p>Under ₹10 lakh is where most new cars in India are bought. The good news is that you have plenty of choice. We counted <strong>${cars.length} models</strong> whose base variant starts below ₹10 lakh ex-showroom. They range from entry-level hatchbacks to compact SUVs and seven-seat MPVs.</p>
<p>The list below is sorted by starting price, from the cheapest up. The price range covers each model's base and top variants. Many top variants cross ₹10 lakh, so check the variant you actually want.</p>
<h2>All cars under ₹10 lakh, cheapest first</h2>
${table(["Car", "Body type", "Ex-showroom price", "Variants"], cars.map((v) => [link(v), esc(v.bodyType ?? "—"), range(v), String(v._count.variants || "—")]))}
${priceNote}
<h2>Quick picks by body type</h2>
<h3>Cheapest hatchbacks</h3><ul>${pick(byBody("Hatchback"), 5)}</ul>
<h3>Cheapest compact SUVs</h3><ul>${pick(byBody("SUV"), 5)}</ul>
<h3>Cheapest sedans</h3><ul>${pick(byBody("Sedan"), 4)}</ul>
<h3>Cheapest MPVs and seven-seaters</h3><ul>${pick(byBody("MUV"), 4)}</ul>
<h2>How to choose</h2>
<ul>
<li><strong>Look at the variant you will actually buy.</strong> The headline price is the base variant. Features most buyers want, such as a touchscreen, an automatic gearbox or six airbags, usually arrive a few variants up.</li>
<li><strong>Petrol, CNG or diesel?</strong> If you drive a lot in the city, a factory-fitted CNG variant costs less to run but gives up some boot space. Several cars in this list offer one.</li>
<li><strong>Budget for on-road costs.</strong> Registration, road tax and insurance add a meaningful amount on top of the ex-showroom price. Read our guide to <a href="/blog/ex-showroom-vs-on-road-price-explained">ex-showroom vs on-road price</a>.</li>
<li><strong>Drive before you decide.</strong> Two cars at the same price can feel very different. Use our <a href="/blog/test-drive-checklist-what-to-check">test drive checklist</a>.</li>
</ul>
${cta}`,
  };
}

async function xuv7xo(): Promise<Article | null> {
  const v = await prisma.vehicle.findUnique({ where: { slug: "mahindra-xuv-7xo" }, select: { ...SEL, variants: { select: { name: true, priceMin: true, fuelType: true, transmission: true }, orderBy: { priceMin: "asc" } }, colours: { select: { name: true } } } });
  if (!v) return null;
  const vv = v as unknown as V & { variants: { name: string; priceMin: number | null; fuelType: string | null; transmission: string | null }[]; colours: { name: string }[] };
  const trims = ["AX", "AX3", "AX5", "AX7", "AX7T", "AX7L"].map((t) => {
    const list = vv.variants.filter((x) => x.name.split(" ")[0] === t && x.priceMin);
    return list.length ? [t, formatPrice(Math.min(...list.map((x) => x.priceMin!))), String(list.length)] : null;
  }).filter(Boolean) as string[][];
  return {
    slug: "mahindra-xuv-7xo-price-variants-engines-features",
    title: "Mahindra XUV 7XO: Price, Variants, Engines and Features Explained",
    excerpt: `The XUV 7XO replaces the XUV700 in Mahindra's line-up. Ex-showroom prices run ${range(vv)} across ${vv.variants.length} versions. Here are its trims, engines and key features.`,
    type: "article",
    tags: ["Mahindra", "XUV 7XO", "XUV700", "SUV", "7-seater"],
    cover: vv.featuredImage,
    vehicleSlug: vv.slug,
    content: `
<p>Mahindra's seven-seat flagship SUV is now sold as the <strong>${link(vv)}</strong>. Mahindra's website no longer lists the XUV700, and the XUV 7XO takes its place in the line-up. It keeps the familiar 2.0-litre turbo-petrol and 2.2-litre diesel engines. The range now spans six trims, with 6- and 7-seat layouts and an all-wheel-drive option at the top.</p>
<h2>XUV 7XO price</h2>
<p>Ex-showroom prices start at <strong>${formatPrice(vv.priceMin)}</strong> and go up to <strong>${formatPrice(vv.priceMax)}</strong>. Mahindra lists ${vv.variants.length} versions. Here is the starting price of each trim:</p>
${table(["Trim", "Starts at", "Versions"], trims)}
${priceNote}
<h2>Engines and gearboxes</h2>
${table(["", "Petrol", "Diesel"], [
  ["Engine", "2.0L mStallion turbo-petrol, 1997 cc", "2.2L mHawk diesel, 2184 cc"],
  ["Power", "147 kW (about 200 PS) @ 5000 rpm", "137 kW (about 186 PS) @ 3500 rpm"],
  ["Torque", "380 Nm", "420 Nm (manual) / 450 Nm (automatic)"],
  ["Gearbox", "6-speed manual or 6-speed automatic", "6-speed manual or 6-speed automatic"],
  ["AWD", "No", "Yes, on AX7T and AX7L diesel automatic"],
])}
<h2>Size and seating</h2>
<p>The XUV 7XO is 4695 mm long, 1890 mm wide and 1755 mm tall, with a 2750 mm wheelbase and a 60-litre fuel tank. The AX7T and AX7L trims offer a 6-seat version with second-row captain seats as well as the 7-seat layout.</p>
<h2>Key features (top AX7L trim)</h2>
<ul>
<li>Three-screen "coast-to-coast" dashboard with wireless Apple CarPlay and Android Auto</li>
<li>Level 2 ADAS, including adaptive cruise control, autonomous emergency braking, lane-keep assist and blind-spot monitoring</li>
<li>Seven airbags including a driver's knee airbag, plus a 540° camera</li>
<li>Panoramic sunroof, dual-zone climate control, and ventilated front and rear seats</li>
<li>16-speaker Harman Kardon sound system and electric front seats with driver memory</li>
</ul>
<p>The base AX trim has six airbags, ESC, cruise control and a manual AC. Check the <a href="${url(vv)}">full variant list</a> to see exactly what each trim adds.</p>
<h2>Colours</h2>
<p>${vv.colours.length} colours are listed: ${vv.colours.map((c) => esc(c.name)).join(", ")}.</p>
<h2>Should you buy one?</h2>
<p>If you were shortlisting the XUV700, the XUV 7XO is the model to look at now: the engines are familiar and the line-up is wider. Compare it with rivals such as the <a href="/cars/tata">Tata Safari</a> and <a href="/cars/hyundai">Hyundai Alcazar</a>, then drive the trim you are considering, because ride and equipment change noticeably across the range.</p>
${cta}`,
  };
}

async function aeris(): Promise<Article | null> {
  const v = await prisma.vehicle.findUnique({ where: { slug: "tata-aeris" }, select: { ...SEL, variants: { select: { name: true, priceMin: true, fuelType: true, transmission: true }, orderBy: { priceMin: "asc" } }, colours: { select: { name: true } } } });
  if (!v) return null;
  const vv = v as unknown as V & { variants: { name: string; priceMin: number | null; fuelType: string | null; transmission: string | null }[]; colours: { name: string }[] };
  return {
    slug: "tata-aeris-price-variants-petrol-cng-amt",
    title: "Tata Aeris Price and Variants: Petrol, CNG and AMT Line-up Explained",
    excerpt: `The Tata Aeris is the compact sedan that replaced the Tigor. It costs ${range(vv)} ex-showroom across ${vv.variants.length} petrol and CNG versions, with manual and AMT gearboxes.`,
    type: "article",
    tags: ["Tata", "Aeris", "Tigor", "sedan", "CNG"],
    cover: vv.featuredImage,
    vehicleSlug: vv.slug,
    content: `
<p>Tata's compact sedan is now sold as the <strong>${link(vv)}</strong>. The old Tigor page on Tata's website now leads to the Aeris. It uses a 1.2-litre three-cylinder petrol engine. Every trim is also offered with factory-fitted CNG, and every trim above the base Smart is available with an AMT.</p>
<h2>Every Aeris variant and price</h2>
${table(["Variant", "Fuel", "Gearbox", "Ex-showroom (Delhi)"], vv.variants.map((x) => [esc(x.name), esc((x.fuelType ?? "").replace(" (Petrol + CNG bi-fuel)", "")), esc((x.transmission ?? "").replace(/ \(.*\)/, "")), formatPrice(x.priceMin)]))}
${priceNote}
<h2>Engine</h2>
<ul>
<li><strong>Petrol:</strong> 1199 cc, 86 PS and 113 Nm</li>
<li><strong>CNG:</strong> same engine, 75.5 PS and 96.5 Nm on CNG, with a 70-litre (water capacity) CNG tank</li>
<li><strong>Gearboxes:</strong> 5-speed manual or 5-speed AMT, on both petrol and CNG</li>
</ul>
<h2>Size and practicality</h2>
<p>The Aeris is 3995 mm long with a 2450 mm wheelbase and 170 mm of ground clearance. Petrol versions have a 419-litre boot.</p>
<h2>Safety and features</h2>
<ul>
<li>Six airbags, ESP with traction control, ABS with EBD and ISOFIX across the range</li>
<li>360° camera, automatic climate control and keyless entry with push-button start from the Creative trim</li>
<li>26 cm touchscreen with wireless Apple CarPlay and Android Auto from Creative (20 cm on Pure+)</li>
<li>Ventilated front seats on the top Accomplished trim</li>
</ul>
<h2>Colours</h2>
<p>${vv.colours.map((c) => esc(c.name)).join(", ")}.</p>
<h2>Which variant makes sense?</h2>
<p>The Pure+ is the lowest trim with a touchscreen and cruise control. The Creative adds the 360° camera, automatic AC and keyless entry. If you drive mainly in the city, a CNG AMT version saves running costs without giving up a two-pedal gearbox.</p>
${cta}`,
  };
}

async function cheapestEVs(): Promise<Article> {
  const evs = (await prisma.vehicle.findMany({ where: { ...LIVE, isElectric: true, type: { in: ["CAR", "EV"] }, priceMin: { gt: 0, lte: 2000000 } }, select: SEL, orderBy: { priceMin: "asc" } })) as V[];
  return {
    slug: "most-affordable-electric-cars-india-under-20-lakh",
    title: `Most Affordable Electric Cars in India: Every EV Under ₹20 Lakh (${MONTH})`,
    excerpt: `${evs.length} electric cars start below ₹20 lakh ex-showroom in India. Here is the full list, sorted by price, plus what to check before you buy an EV.`,
    type: "guide",
    tags: ["electric cars", "EV", "budget EV", "price list"],
    cover: evs[0]?.featuredImage ?? null,
    content: `
<p>Electric cars in India are no longer limited to one or two models. There are now <strong>${evs.length} EVs</strong> whose base variant starts below ₹20 lakh ex-showroom. They range from city runabouts to family SUVs.</p>
<h2>Every electric car under ₹20 lakh, cheapest first</h2>
${table(["Electric car", "Ex-showroom price", "Variants"], evs.map((v) => [link(v), range(v), String(v._count.variants || "—")]))}
${priceNote}
<p>Most EVs are sold with more than one battery size. Cheaper variants have a smaller battery and less range, so compare the variant you would actually buy. Each model page lists the battery and claimed range per variant where the manufacturer publishes it.</p>
<h2>What to check before buying an EV</h2>
<ul>
<li><strong>Real-world range, not just the claim.</strong> Claimed figures come from standard test cycles. Highway speeds, air-conditioning and hot weather all reduce range, so ask owners or test it on your own route.</li>
<li><strong>Where you will charge.</strong> Daily charging at home or at work is what makes EV ownership easy. Check whether your parking spot can take a home charger before you book.</li>
<li><strong>Fast-charging support.</strong> DC fast charging matters if you take intercity trips. Check the car's maximum DC charging rate and the chargers on routes you actually drive.</li>
<li><strong>Battery warranty.</strong> Battery packs carry their own warranty, usually longer than the car's. Read its terms, including any kilometre limit.</li>
</ul>
<p>Browse all <a href="/ev">electric cars and scooters</a> to see the full range above ₹20 lakh too.</p>
${cta}`,
  };
}

async function scooters(): Promise<Article> {
  const s = (await prisma.vehicle.findMany({ where: { ...LIVE, type: "SCOOTER", priceMin: { gt: 0, lte: 100000 } }, select: { ...SEL, isElectric: true }, orderBy: { priceMin: "asc" } })) as (V & { isElectric: boolean })[];
  const petrol = s.filter((x) => !x.isElectric), electric = s.filter((x) => x.isElectric);
  return {
    slug: "scooters-under-1-lakh-india-petrol-electric",
    title: `Scooters Under ₹1 Lakh in India: Petrol and Electric Options (${MONTH})`,
    excerpt: `${s.length} scooters start below ₹1 lakh ex-showroom, including ${electric.length} electric models. A full price list, plus how to choose between 110cc, 125cc and electric.`,
    type: "guide",
    tags: ["scooters", "two-wheelers", "under 1 lakh", "electric scooter"],
    cover: s[0]?.featuredImage ?? null,
    content: `
<p>A scooter is still the most practical way to get around most Indian cities. If your budget is ₹1 lakh ex-showroom, you can choose from <strong>${s.length} models</strong>: ${petrol.length} petrol and ${electric.length} electric.</p>
<h2>Petrol scooters under ₹1 lakh</h2>
${table(["Scooter", "Ex-showroom price"], petrol.map((v) => [link(v), range(v)]))}
<h2>Electric scooters starting under ₹1 lakh</h2>
${electric.length ? table(["Scooter", "Ex-showroom price"], electric.map((v) => [link(v), range(v)])) : "<p>No electric scooter currently starts below ₹1 lakh in our catalogue.</p>"}
<p>For electric scooters, the starting price usually buys the smallest battery. Higher variants with more range can cost well over ₹1 lakh.</p>
${priceNote}
<h2>110cc, 125cc or electric?</h2>
<ul>
<li><strong>110cc:</strong> the cheapest to buy and run, and fine for short city trips with one rider.</li>
<li><strong>125cc:</strong> a little more power for carrying a pillion or riding on flyovers and short highway stretches, usually with more features.</li>
<li><strong>Electric:</strong> very low running costs and quiet, smooth riding. It suits you best if you can charge at home and your daily distance sits well within the real-world range.</li>
</ul>
<p>See every <a href="/bikes">bike and scooter</a> we list, or compare two models side by side.</p>
${cta}`,
  };
}

async function royalEnfield(): Promise<Article> {
  const re = (await prisma.vehicle.findMany({ where: { ...LIVE, brand: { slug: "royal-enfield" } }, select: SEL, orderBy: { priceMin: "asc" } })) as V[];
  const cls = (v: V) => (/650/.test(v.name) ? "650cc twins" : /450|440/.test(v.name) ? "440–450cc" : "350cc");
  const groups = ["350cc", "440–450cc", "650cc twins"].map((g) => [g, re.filter((v) => cls(v) === g)] as const);
  return {
    slug: "royal-enfield-bikes-price-list-every-model",
    title: `Royal Enfield Price List: Every Model From Hunter 350 to Super Meteor 650 (${MONTH})`,
    excerpt: `All ${re.length} Royal Enfield motorcycles on sale in India, grouped by engine size with official ex-showroom prices from ${formatPrice(re[0]?.priceMin)}.`,
    type: "comparison",
    tags: ["Royal Enfield", "motorcycles", "350cc", "650cc", "price list"],
    cover: re[0]?.featuredImage ?? null,
    content: `
<p>Royal Enfield now sells <strong>${re.length} motorcycles</strong> in India, built around three engine families: the 350cc J-series single, the 440/450cc singles, and the 650cc parallel twin. Here is the whole range with official ex-showroom prices.</p>
${groups.map(([g, list]) => list.length ? `<h2>${g}</h2>${table(["Motorcycle", "Ex-showroom price", "Versions"], list.map((v) => [link(v), range(v), String(v._count.variants || "—")]))}` : "").join("\n")}
${priceNote}
<p><em>Royal Enfield lists prices by colour and city. Most prices here are Delhi figures, and a few models only publish Chennai prices. See each model page for details.</em></p>
<h2>Which Royal Enfield suits you?</h2>
<ul>
<li><strong>City riding on a budget:</strong> the Hunter 350 is the most affordable way into the brand.</li>
<li><strong>Classic looks:</strong> the Bullet 350 and Classic 350 share their engine and differ mainly in style and equipment.</li>
<li><strong>Touring in comfort:</strong> the Meteor 350 and Super Meteor 650 are cruisers with a relaxed riding position.</li>
<li><strong>Adventure and bad roads:</strong> the Himalayan 450 and Scram 440 are built for rough roads and light off-road riding.</li>
<li><strong>Highway performance:</strong> the 650 twins (Interceptor, Continental GT, Classic 650, Shotgun, Super Meteor) have the most power and the smoothest cruising.</li>
</ul>
${cta}`,
  };
}

function onRoadGuide(): Article {
  return {
    slug: "ex-showroom-vs-on-road-price-explained",
    title: "Ex-Showroom vs On-Road Price: What You Actually Pay for a New Car in India",
    excerpt: "Why the on-road price of a new car is higher than the advertised ex-showroom price, what each extra charge is for, and which charges you can question.",
    type: "guide",
    tags: ["car buying", "on-road price", "RTO", "insurance", "buying guide"],
    cover: null,
    content: `
<p>The price in an advertisement, or on our vehicle pages, is the <strong>ex-showroom price</strong>. The amount you actually pay to drive the car home is the <strong>on-road price</strong>, and it is always higher. Knowing what makes up the difference helps you compare quotes and spot charges you can push back on.</p>
<h2>What the ex-showroom price includes</h2>
<p>The ex-showroom price is what the car costs at the dealer before it can legally go on the road. It includes the manufacturer's price, GST and any applicable cess, and the dealer's margin.</p>
<h2>What gets added to reach the on-road price</h2>
<h3>1. Registration and road tax (RTO charges)</h3>
<p>Every new vehicle must be registered with the Regional Transport Office. Road tax is set by each state and is usually a percentage of the vehicle's price. The rate often depends on the price band, the fuel type and whether the owner is an individual or a company. This is usually the biggest addition, and it is why the same car costs different amounts on-road in different states. Many states charge reduced or zero road tax on electric vehicles.</p>
<h3>2. Insurance</h3>
<p>Third-party insurance is compulsory by law. Most buyers take a comprehensive policy that also covers damage to their own car. The dealer will offer a policy, but you are free to buy one elsewhere, so compare the dealer's quote with an online quote.</p>
<h3>3. TCS on cars above ₹10 lakh</h3>
<p>When a car's price exceeds ₹10 lakh, the seller collects Tax Collected at Source (TCS) of 1%. This is not an extra cost in the long run: it is credited against your income tax, and you can claim it when you file your return.</p>
<h3>4. FASTag and smaller charges</h3>
<p>A FASTag is needed for highway tolls. Some states also charge small fees for things like the high-security number plate.</p>
<h2>Optional extras that often appear on quotes</h2>
<ul>
<li><strong>Extended warranty:</strong> optional, and often worth it on cars with expensive electronics, but it should never be forced on you.</li>
<li><strong>Accessories packs:</strong> mats, mud flaps, seat covers and similar. These are optional. Ask for them to be listed separately and removed if you don't want them.</li>
<li><strong>"Handling" or "logistics" charges:</strong> ask what these cover. Many buyers successfully get them waived.</li>
</ul>
<h2>How to get a fair on-road quote</h2>
<ol>
<li>Ask every dealer for an <strong>itemised</strong> quote that separates the ex-showroom price, RTO, insurance and optional items.</li>
<li>Compare the insurance part with an independent quote.</li>
<li>Remove accessories and extended warranties you don't want before you compare dealers.</li>
<li>Ask about current offers: cash discounts, exchange bonuses and corporate offers are separate from the on-road price.</li>
</ol>
<p>Use our <a href="/emi-calculator">EMI calculator</a> to work out monthly payments on the on-road amount, and <a href="/test-drive">book a test drive</a> once you have narrowed down your list.</p>`,
  };
}

function testDriveChecklist(): Article {
  return {
    slug: "test-drive-checklist-what-to-check",
    title: "Test Drive Checklist: What to Check Before You Buy a New Car",
    excerpt: "A practical checklist for your next test drive: what to look at before you start, what to test on the road, and the questions to ask the dealer afterwards.",
    type: "tips",
    tags: ["test drive", "car buying", "checklist", "buying guide"],
    cover: null,
    content: `
<p>A test drive is the only way to find out whether a car suits you. Specifications and reviews can't tell you if the seat fits your back or if the gearbox feels right in your traffic. Most test drives last 10 to 15 minutes, so go in with a plan. Use this checklist.</p>
<h2>Before you start the engine</h2>
<ul>
<li><strong>Driving position:</strong> adjust the seat and steering fully. Can you find a comfortable position with good visibility over the bonnet?</li>
<li><strong>Visibility:</strong> check the blind spots and the view out of the rear window, and how thick the front pillars are at junctions.</li>
<li><strong>Getting in and out:</strong> try it from the front and the back, especially if older family members will ride with you.</li>
<li><strong>Rear seat:</strong> sit behind your own driving position. Check knee room, headroom and under-thigh support.</li>
<li><strong>Boot:</strong> will your regular luggage, stroller or work bag fit? Is there a full-size spare wheel?</li>
<li><strong>Controls:</strong> connect your phone, and try the touchscreen and the climate controls. Can you use them without looking away for long?</li>
</ul>
<h2>On the road</h2>
<ul>
<li><strong>Drive your kind of roads:</strong> ask to include stop-go traffic, a speed breaker, a bad patch of road and, if possible, a stretch where you can reach 60–80 km/h.</li>
<li><strong>Low-speed driveability:</strong> in a manual, check the clutch weight and whether the car crawls easily in second gear. In an automatic, note how smoothly it moves off and creeps in traffic.</li>
<li><strong>Overtaking:</strong> check how quickly it picks up from 40 to 80 km/h. That matters more in daily driving than the 0–100 time.</li>
<li><strong>Ride and noise:</strong> how does it handle bumps? How much engine, tyre and wind noise comes into the cabin?</li>
<li><strong>Brakes and steering:</strong> are the brakes progressive? Is the steering light enough for parking but steady at speed?</li>
<li><strong>Air-conditioning:</strong> on a hot day, see how quickly the cabin cools, including the rear seat.</li>
<li><strong>Parking:</strong> try to park it. Check the turning radius, the camera quality and the sensors.</li>
</ul>
<h2>Questions to ask afterwards</h2>
<ul>
<li>Which variant did I just drive? (Dealers often use top variants for test drives, so ask whether the one you plan to buy has the same engine, gearbox and features.)</li>
<li>What is the waiting period for my variant and colour?</li>
<li>What is the itemised on-road price? (See our guide to <a href="/blog/ex-showroom-vs-on-road-price-explained">ex-showroom vs on-road price</a>.)</li>
<li>What does servicing cost for the first three years, and what does the warranty cover?</li>
</ul>
<h2>Drive more than one car</h2>
<p>If you can, test drive your top two or three choices on the same day. Back-to-back drives make the differences obvious. With TestDriveFirst you can <a href="/test-drive">book test drives</a> with authorised dealers, and <a href="/compare">compare specs</a> before you go.</p>`,
  };
}

async function discontinued(): Promise<Article> {
  const gone = (await prisma.vehicle.findMany({ where: { availabilityStatus: "discontinued" }, select: SEL, orderBy: [{ type: "asc" }, { name: "asc" }] })) as V[];
  const succ: Record<string, string> = {
    "tata-tigor": "tata-aeris", "mahindra-xuv700": "mahindra-xuv-7xo", "mg-gloster": "mg-majestor",
    "mg-hector-plus": "mg-hector", "bmw-3-series-lwb": "bmw-m340i", "volkswagen-tiguan-r-line": "volkswagen-tayron",
  };
  const succV = new Map<string, V>();
  for (const s of new Set(Object.values(succ))) {
    const v = await prisma.vehicle.findUnique({ where: { slug: s }, select: SEL });
    if (v) succV.set(s, v as V);
  }
  return {
    slug: "cars-bikes-no-longer-sold-india-2026-replacements",
    title: "Cars and Bikes No Longer Sold in India in 2026, and What Replaced Them",
    excerpt: `${gone.length} cars and bikes have disappeared from manufacturers' Indian websites this year. Here is the full list, with the replacement model where there is one.`,
    type: "article",
    tags: ["discontinued", "new launches", "2026", "replacements"],
    cover: succV.get("mahindra-xuv-7xo")?.featuredImage ?? null,
    content: `
<p>Model line-ups change every year. Some cars get a new name and update, while others are quietly dropped. The models below are <strong>no longer listed on their manufacturer's Indian website</strong> as of ${MONTH}. Where a direct replacement exists, we name it.</p>
${table(["Model", "Status", "Replacement"], gone.map((v) => {
  const r = succ[v.slug] ? succV.get(succ[v.slug]) : undefined;
  return [`${v.brand.name} ${v.name}`, "No longer listed", r ? link(r) : "—"];
}))}
<h2>Renamed and replaced</h2>
<ul>
<li><strong>Tata Tigor → Tata Aeris:</strong> Tata's Tigor page now leads to the Aeris compact sedan. Read our <a href="/blog/tata-aeris-price-variants-petrol-cng-amt">Aeris price and variants guide</a>.</li>
<li><strong>Mahindra XUV700 → XUV 7XO:</strong> the seven-seat SUV continues under a new name with the same engine families. See the <a href="/blog/mahindra-xuv-7xo-price-variants-engines-features">XUV 7XO guide</a>.</li>
<li><strong>MG Gloster → MG Majestor:</strong> MG's large SUV is now the Majestor.</li>
<li><strong>MG Hector Plus → MG Hector:</strong> the Hector now covers the 5-, 6- and 7-seat versions that the Hector Plus used to offer.</li>
<li><strong>BMW 3 Series LWB:</strong> BMW India now lists only the M340i in the 3 Series range.</li>
<li><strong>Volkswagen Tiguan R-Line:</strong> Volkswagen's large SUV in India is now the Tayron.</li>
</ul>
<h2>Buying a discontinued model</h2>
<p>Dealers sometimes still have unsold stock of a discontinued model, often at a discount. Before you buy one, check the manufacturing date, how long spare parts and service support will continue, and how the model's resale value may be affected.</p>
<p>See what's new on our <a href="/new-car-launches">new launches</a> page.</p>`,
  };
}

(async () => {
  const articles = (await Promise.all(// Guides that other articles link to go first, so no link points at a not-yet-published post.
    [Promise.resolve(onRoadGuide()), Promise.resolve(testDriveChecklist()), cheapestCars(), xuv7xo(), aeris(), cheapestEVs(), scooters(), royalEnfield(), discontinued()])).filter(Boolean) as Article[];

  // Three go live immediately; the rest one per day at 09:30 IST (04:00 UTC).
  const firstDay = new Date(); firstDay.setUTCHours(4, 0, 0, 0);
  if (firstDay.getTime() <= Date.now()) firstDay.setUTCDate(firstDay.getUTCDate() + 1);

  for (const [i, a] of articles.entries()) {
    const publishedAt = i < 3 ? new Date() : new Date(firstDay.getTime() + (i - 3) * 86400000);
    const exists = await prisma.blog.findUnique({ where: { slug: a.slug }, select: { id: true } });
    const words = a.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP (exists)" : APPLY ? "create" : "would create"} | ${publishedAt.toISOString().slice(0, 16)}Z | ${words} words | /blog/${a.slug}`);
    if (exists || !APPLY) continue;
    const vehicle = a.vehicleSlug ? await prisma.vehicle.findUnique({ where: { slug: a.vehicleSlug }, select: { id: true } }) : null;
    await prisma.blog.create({
      data: {
        title: a.title, slug: a.slug, excerpt: a.excerpt, content: a.content.trim(), coverImage: a.cover,
        author: AUTHOR, tags: a.tags, type: a.type, vehicleId: vehicle?.id, status: "PUBLISHED", publishedAt,
      },
    });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
})().finally(() => prisma.$disconnect());
