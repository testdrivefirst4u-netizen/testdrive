// Late-December 2026 news + blogs covering four-wheelers, two-wheelers, three-wheelers and commercial vehicles.
// Every figure comes from the sources linked in the article (sales: FADA's own November 2026 PDF); catalogue
// prices and Hyderabad on-road figures are read from the database at run time. Skips existing slugs.
// Usage: npx tsx --env-file .env prisma/seed-dec3-content.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { formatPrice } from "../lib/price";
import { vehicleTypeToPath } from "../lib/indexnow";
import { onRoadHyderabad, kindForType } from "../lib/onroad-telangana";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const num = (n: number) => n.toLocaleString("en-IN");
const rupees = (n: number) => `₹${num(Math.round(n))}`;
const pct = (now: number, then: number) => { const p = ((now - then) / then) * 100; return `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`; };
const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][]) => `<p class="sources"><em>Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;

type Veh = { id: string; slug: string; name: string; type: string; isElectric: boolean; engine: string | null; priceMin: number | null; priceMax: number | null; featuredImage: string | null; brand: { name: string; slug: string }; images: { url: string }[] };
const SEL = { id: true, slug: true, name: true, type: true, isElectric: true, engine: true, priceMin: true, priceMax: true, featuredImage: true, brand: { select: { name: true, slug: true } }, images: { select: { url: true }, orderBy: { sortOrder: "asc" as const }, take: 1 } };
const missing = new Set<string>();
const get = async (slug: string) => {
  const v = (await prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: SEL })) as Veh | null;
  if (!v) missing.add(slug);
  return v;
};
const url = (v: Veh) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
const a = (v: Veh | null, text: string) => (v ? `<a href="${url(v)}">${text}</a>` : text);
const cover = (v: Veh | null) => v?.images[0]?.url ?? v?.featuredImage ?? null;
const fig = (v: Veh | null, alt: string) => (cover(v) ? `<figure><img src="${cover(v)}" alt="${alt}" loading="lazy" /></figure>` : "");

const FADA: [string, string] = ["FADA, November 2026 vehicle retail data (7 Dec 2026)", "https://fada.in/images/press-release/16b1629a8e2526FADA%20Releases%20November%202026%20Vehicle%20Retail%20Data.pdf"];
const NO_TS = "FADA's three-wheeler and commercial vehicle figures for November leave out Telangana, because the state's registration data wasn't available.";

type Post = { kind: "news" | "blog"; at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; vehicleId?: string; content: string };

// ───────────── NEWS: four-wheelers ─────────────

async function mercedes(): Promise<Post> {
  const [g, s, c, glc] = await Promise.all(["mercedes-benz-g-class", "mercedes-benz-s-class", "mercedes-benz-c-class", "mercedes-benz-glc"].map(get));
  return {
    kind: "news", at: "2026-12-21T11:00:00+05:30", slug: "mercedes-benz-price-cut-december-2026-amg-maybach-up-to-65-lakh",
    title: "Mercedes-Benz Cuts Prices of Imported AMG and Maybach Models by up to ₹65 Lakh",
    excerpt: "Nine fully imported Mercedes models are cheaper from 18 December, including the AMG G 63 at ₹3.40 crore. Locally built cars get dearer in January.",
    tags: ["Mercedes-Benz", "AMG", "Maybach", "price cut", "luxury cars"], cover: cover(g), vehicleId: g?.id,
    content: `
<p>Mercedes-Benz India has cut the prices of nine fully imported models by between ₹7.5 lakh and ₹65 lakh. The new prices took effect on 18 December 2026. The biggest reduction is on the Maybach SL 680 Monogram Series, while the AMG G 63 drops by ₹40 lakh to ₹3.40 crore.</p>
<h2>New Mercedes prices (ex-showroom)</h2>
${table(["Model", "Old price", "New price", "Cut"], [["AMG A 45 4MATIC", "₹87.5 lakh", "₹80 lakh", "₹7.5 lakh"], ["CLE 300 Cabriolet", "₹1.16 crore", "₹1.04 crore", "₹12 lakh"], ["AMG CLE 53 4MATIC+", "₹1.34 crore", "₹1.25 crore", "₹9 lakh"], ["AMG GT 63 4MATIC+", "₹3.05 crore", "₹2.75 crore", "₹30 lakh"], ["AMG GT 63 4MATIC+ Pro", "₹3.65 crore", "₹3.25 crore", "₹40 lakh"], ["AMG G 63", "₹3.80 crore", "₹3.40 crore", "₹40 lakh"], ["AMG G 63 Offroad Pro", "₹3.80 crore", "₹3.40 crore", "₹40 lakh"], ["Maybach S 680", "₹3.45 crore", "₹3.25 crore", "₹20 lakh"], ["Maybach SL 680 Monogram Series", "₹4.40 crore", "₹3.75 crore", "₹65 lakh"]])}
<h2>Why now</h2>
<p>India and the European Union signed their free trade agreement on 16 December. The lower import duties are only expected to start around the middle of 2027, so Mercedes is passing on part of the benefit early. The company also points to a stronger rupee, and warns that currency swings could push prices back up. Our <a href="/news/india-eu-fta-signed-import-duty-on-european-cars-to-fall-to-10-but-not-yet">India-EU trade deal explainer</a> covers how the duty cuts will work.</p>
<h2>Which cars are not cheaper</h2>
<p>Cars that Mercedes assembles in India are not part of this. That includes the ${a(c, "C-Class")}, ${a(glc, "GLC")}, E-Class, GLE, GLS and the regular ${a(s, "S-Class")}. Electric cars and plug-in hybrids are also left out. Locally built models will in fact cost up to 2.5% more from 1 January 2027.</p>
<p>So the timing advice depends on the car. For a locally built Mercedes, billing in December avoids the increase. For an imported AMG or Maybach, the new lower price already applies, and more cuts are possible once the trade deal takes effect, though Mercedes has not promised any.</p>
<h2>What it saves in Hyderabad</h2>
<p>Telangana charges 21% life tax on cars above ₹50 lakh, and the tax is worked out on the ex-showroom price. A ₹40 lakh cut on the AMG G 63 therefore takes about ₹8.4 lakh off the life tax as well. See the ${a(g, "Mercedes G-Class")} page for the wider range.</p>
${src([["CarWale, Mercedes-Benz cars get cheaper by up to Rs 65 lakh (18 Dec 2026)", "https://www.carwale.com/news/mercedes-benz-cars-get-cheaper-by-up-to-rs-65-lakh-following-india-eu-fta/"], ["CarDekho, G-Wagon gets Rs 40 lakh price cut (18 Dec 2026)", "https://www.cardekho.com/news/price-updates/mercedesbenz-gwagon-gets-rs-40-lakh-price-cut-massive-price-cuts-after-indiaeu-fta-deal-37142.htm"], ["RushLane, Mercedes CBU model price cut (19 Dec 2026)", "https://www.rushlane.com/mercedes-cbu-model-price-cut-up-to-rs-65-lakh-heres-why-12563660.html"]])}`,
  };
}

async function priceRise(): Promise<Post> {
  const [nexon, punch, kylaq, kushaq, creta, sealion] = await Promise.all(["tata-nexon", "tata-punch", "skoda-kylaq", "skoda-kushaq", "hyundai-creta", "byd-sealion-7"].map(get));
  return {
    kind: "news", at: "2026-12-21T16:00:00+05:30", slug: "tata-skoda-hyundai-price-hike-january-2027-full-list",
    title: "Tata, Skoda and Hyundai to Raise Car Prices in January 2027: Brand-by-Brand List",
    excerpt: "Tata cars will cost up to ₹35,000 more from January 2027, and Skoda and Hyundai up to ₹30,000 more. Here is what each brand has announced so far.",
    tags: ["price hike", "January 2027", "Tata", "Skoda", "Hyundai"], cover: cover(nexon), vehicleId: nexon?.id,
    content: `
<p>Tata Motors will raise car prices by up to ₹35,000 from January 2027, and Skoda has followed with increases of up to ₹30,000. They join Hyundai, MG, Renault, BMW and several others that have already announced New Year price rises.</p>
<h2>What each brand has announced</h2>
${table(["Brand", "Increase from January 2027", "Applies to"], [["Tata", "Up to ₹35,000", "Petrol, diesel, CNG and electric models"], ["Skoda", "Up to 3%, capped at ₹30,000", "From 1 January; about 1% on average"], ["Hyundai", "Up to ₹30,000", "Varies by model"], ["Maruti Suzuki", "Up to ₹30,000", "Select models"], ["MG", "Up to 5%", "Varies by model"], ["Renault", "Up to 3.5%", "About 1.5% on average"], ["BMW and Mini", "Up to 3%", "Varies by model"], ["Citroen", "Up to 3%", "Varies by model"], ["Jeep", "Up to 2%", "Varies by model"], ["BYD", "Up to 5%", "Sealion 7 Dynamic only"]])}
<p>These are upper limits. Most brands have not published model-wise figures, so ask the dealer for the exact January price of the variant you want. Mahindra, Kia and Audi are covered in our <a href="/news/car-price-hike-january-2027-mahindra-kia-audi">earlier report</a>.</p>
<h2>Tata: nearly every model affected</h2>
<p>Tata says the increase covers both engine-powered and electric cars and will differ by variant. That puts popular models such as the ${a(nexon, "Nexon")} and ${a(punch, "Punch")} in line for a rise. It comes soon after an average 0.5% increase on 1 December, according to Autocar India.</p>
<h2>Skoda and BYD</h2>
<p>Skoda last raised prices in October, by up to 1.2%. Reports differ on whether the January change covers its whole range, including the ${a(kylaq, "Kylaq")} and ${a(kushaq, "Kushaq")}, or only selected models. BYD's increase is limited to one version of the ${a(sealion, "Sealion 7")}, whose introductory price of ₹41.90 lakh ends on 31 December.</p>
<h2>Is it worth buying in December?</h2>
<p>If you have already chosen a car such as the ${a(creta, "Hyundai Creta")} and the dealer has it in stock, billing this month avoids the increase. Loans have become dearer too: the RBI raised its repo rate by half a percentage point to 6% in early December. On the other side, a car registered in December becomes a year older on paper within days, which hurts its resale value. Dealers were still holding about six weeks of stock at the end of November, so there is room to bargain.</p>
<p>We compare both options with worked figures in <a href="/blog/buy-car-december-2026-or-january-2027">Buy a car in December 2026 or January 2027?</a></p>
${src([["Autocar India, Every carmaker that announced a price hike for January 2027 (20 Dec 2026)", "https://www.autocarindia.com/car-news/every-carmaker-that-announced-a-price-hike-for-january-2027-441626"], ["RushLane, Tata Motors January 2027 price hike (17 Dec 2026)", "https://www.rushlane.com/tata-motors-january-2027-price-hike-12563598.html"], ["CarDekho, Skoda announces price hike (18 Dec 2026)", "https://www.cardekho.com/news/price-updates/skoda-announces-price-hike-for-select-models-from-january-2027-prices-to-go-up-by-rs-30000-37141.htm"], FADA])}`,
  };
}

async function beacon(): Promise<Post> {
  const [xev9e, be6, emax] = await Promise.all(["mahindra-xev-9e", "mahindra-be-6", "byd-emax-7"].map(get));
  return {
    kind: "news", at: "2026-12-22T11:00:00+05:30", slug: "mahindra-beacon-electric-suv-be-07-unveil-11-january-2027",
    title: "Mahindra Beacon Is the Name of Its New Flagship Electric SUV; Unveil on 11 January",
    excerpt: "The production version of Mahindra's BE.07 concept will be called the Beacon. It is over 4.7 metres long, seats seven and will be shown on 11 January 2027.",
    tags: ["Mahindra", "Beacon", "BE.07", "electric SUV", "upcoming cars"], cover: null,
    content: `
<p>Mahindra has named its next electric SUV the Beacon and will unveil it on 11 January 2027. It is the production version of the BE.07 concept and will sit at the top of the company's electric range.</p>
<h2>What Mahindra has confirmed</h2>
<ul>
<li>The name, Beacon, and that it is based on the BE.07 concept</li>
<li>It uses the INGLO electric platform, like the ${a(be6, "BE 6")} and ${a(xev9e, "XEV 9e")}</li>
<li>It is more than 4.7 metres long and has seven seats</li>
<li>The unveiling is on 11 January 2027</li>
</ul>
<h2>What we don't know yet</h2>
<p>Mahindra has not released the battery size, range, power, charging speed, price or booking dates. Publications disagree in their predictions. CarWale and CarDekho expect the 70 kWh and 79 kWh batteries used in Mahindra's other electric SUVs, while RushLane expects 80 kWh or more. CarDekho estimates a price of around ₹29 lakh. None of this is official.</p>
<p>Reports also differ on whether 11 January is a full launch with prices or only an unveiling, so don't count on prices that day.</p>
<h2>Should you wait for it?</h2>
<p>If you need a seven-seat electric car, it makes sense to hold off for three weeks and see what Mahindra shows. Mahindra's own XEV 9S and the ${a(emax, "BYD eMAX 7")} are the alternatives on sale today.</p>
<p>Hyderabad buyers have one more date to consider. Telangana's road tax and registration fee waiver for electric vehicles ends on 31 December 2026, and no extension has been announced. The Beacon can't be bought before then, but the cars already on sale can. <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">See how much the waiver is worth</a>.</p>
${src([["CarWale, Mahindra BE.07 has been officially named the Beacon (18 Dec 2026)", "https://www.carwale.com/news/mahindra-be07-has-been-officially-named-the-beacon/"], ["MotorBeam, Mahindra Beacon to be unveiled on 11 January 2027 (18 Dec 2026)", "https://www.motorbeam.com/mahindra-beacon-electric-suv-to-be-unveiled-on-11-january-2027/"], ["CarDekho, Meet the Beacon (18 Dec 2026)", "https://www.cardekho.com/news/general/mahindra-be07-gets-a-new-name-meet-the-beacon-unveiling-on-january-11-37144.htm"], ["RushLane, New Mahindra Beacon electric SUV teased (18 Dec 2026)", "https://www.rushlane.com/new-mahindra-beacon-electric-suv-teased-premium-flagship-over-4-7m-launch-11-jan-2027-12563647.html"]])}`,
  };
}

// ───────────── NEWS: two-wheelers ─────────────

async function adv160(): Promise<Post> {
  const aerox = await get("yamaha-aerox-155");
  const otr = onRoadHyderabad(170000, "two-wheeler", { electric: false, engine: "157 cc" }).total;
  return {
    kind: "news", at: "2026-12-21T13:30:00+05:30", slug: "honda-adv160-deliveries-begin-india-price-features",
    title: "Honda ADV160 Deliveries Begin in India: ₹1.70 Lakh Adventure Scooter Explained",
    excerpt: "Honda has started delivering the ADV160 in parts of India, four months after launch. It costs ₹1.70 lakh ex-showroom and has a 157cc liquid-cooled engine.",
    tags: ["Honda", "ADV160", "scooter", "deliveries"], cover: null,
    content: `
<p>Honda has begun handing over the ADV160 to customers in some parts of India. The adventure-style scooter was launched on 25 August 2026 at ₹1.70 lakh (ex-showroom), but deliveries slipped from the original October target. Bookings are open at ₹5,000.</p>
<p>Honda has not published a list of cities where deliveries have started, so check with your local dealer before you plan around a date.</p>
<h2>Honda ADV160 at a glance</h2>
${table(["Item", "Detail"], [["Engine", "156.93cc, liquid-cooled, CVT automatic"], ["Power and torque", "16.32 PS and 14.9 Nm"], ["Brakes", "Discs front and rear, single-channel ABS"], ["Ground clearance", "175 mm"], ["Weight", "137 kg"], ["Under-seat storage", "27 litres"], ["Fuel tank", "8.1 litres"], ["Wheels", "14-inch front, 13-inch rear"], ["Price", "₹1.70 lakh (ex-showroom), one variant"]])}
<h2>What you get</h2>
<p>There is only one variant, in four colours. It has a 5-inch colour display with Honda's RoadSync phone connection, keyless ignition, traction control you can switch off, and a USB-C charging port. The engine is approved for petrol with 20% to 85% ethanol.</p>
<p>The higher ground clearance and larger front wheel should suit broken city roads better than a regular scooter. It is still a road scooter with an adventure look, not a substitute for a trail bike.</p>
<h2>Rivals</h2>
<p>The closest alternatives are the ${a(aerox, "Yamaha Aerox 155")}, Hero Xoom 160 and Aprilia SXR GT 175. BikeWale puts the ADV160 at about ₹20,000 more than its nearest competitors, so ride both before paying the extra.</p>
<h2>Expected on-road price in Hyderabad</h2>
<p>At ₹1.70 lakh, the ADV160 falls in Telangana's 15% life tax slab for two-wheelers costing ₹1 lakh to ₹2 lakh. We estimate about ${rupees(otr)} on the road in Hyderabad, including life tax, registration and typical insurance. Ex-showroom prices can vary slightly by city, so ask the dealer for a written quote.</p>
${src([["BikeWale, Honda ADV 160 deliveries commence in India (17 Dec 2026)", "https://www.bikewale.com/news/honda-adv-160-deliveries-commence-in-india/"], ["autoX, Honda ADV 160: deliveries start after dealership arrivals (17 Dec 2026)", "https://www.autox.com/news/bike-news/honda-adv-160-deliveries-start-after-dealership-arrivals-125270/"], ["RushLane, Honda ADV160 arrives at dealer showroom (5 Dec 2026)", "https://www.rushlane.com/honda-adv160-arrives-at-dealer-showroom-deliveries-to-start-soon-12562878.html"]])}`,
  };
}

async function harley(): Promise<Post> {
  const cb = await get("honda-cb350-h-ness");
  return {
    kind: "news", at: "2026-12-22T13:30:00+05:30", slug: "harley-davidson-x350t-india-launch-january-2027",
    title: "Harley-Davidson X350T Set for India in January 2027: What We Know So Far",
    excerpt: "The X350T, built with Hero MotoCorp, is expected around 12 January 2027 and should become the most affordable Harley-Davidson sold in India.",
    tags: ["Harley-Davidson", "X350T", "Hero MotoCorp", "upcoming bikes"], cover: null,
    content: `
<p>Harley-Davidson is getting ready to bring the X350T to India, with an event expected around 12 January 2027. The bike is being built with Hero MotoCorp and should become the cheapest Harley-Davidson on sale in the country. The price has not been announced.</p>
<h2>When is the launch?</h2>
<p>Reports don't fully agree. BikeWale and Cartoq say the bike will be launched on 12 January in Bengaluru. Autocar India says that date is a first ride for the media, with the launch to follow shortly after. Either way, prices should be known in January.</p>
<h2>Expected specifications</h2>
<p>These details come from media reports, not from Harley-Davidson:</p>
<ul>
<li>349cc air and oil-cooled single-cylinder engine with a 6-speed gearbox</li>
<li>About 22 hp and 30 Nm</li>
<li>Road and Rain riding modes, with traction control you can switch off</li>
<li>Dual-channel ABS and a 3.5-inch colour display</li>
</ul>
<h2>How much could it cost?</h2>
<p>Estimates range from about ₹2 lakh to ₹2.20 lakh (ex-showroom). For comparison, the bigger Harley-Davidson X440 costs ₹2.35 lakh and the X440 T costs ₹2.86 lakh.</p>
<p>Engine size matters for the tax. Motorcycles up to 350cc attract 18% GST, while larger ones attract 40%. That gives a 349cc Harley a clear price advantage over the X440.</p>
<h2>Rivals and a Hyderabad tax note</h2>
<p>The X350T will face the Royal Enfield Classic 350, ${a(cb, "Honda CB350")} and Triumph Bonneville T40. If you live in Telangana, watch the final price closely: life tax is 15% for two-wheelers between ₹1 lakh and ₹2 lakh, but 18% above ₹2 lakh. A bike priced just over that line costs noticeably more to register.</p>
<p>In no hurry? Wait for the January prices. If you want something now, <a href="/bikes">compare bikes on sale today</a>.</p>
${src([["Autocar India, Harley-Davidson X350 T to be launched in the first half of January 2027 (18 Dec 2026)", "https://www.autocarindia.com/bike-news/harley-davidson-x350-t-to-be-launched-in-the-first-half-of-january-2027-441622"], ["BikeWale, Harley-Davidson X350T launch date announced (17 Dec 2026)", "https://www.bikewale.com/news/harley-davidson-x350t-launch-date-announced/"], ["Cartoq, India's most affordable Harley-Davidson launching in January (18 Dec 2026)", "https://www.cartoq.com/bike-news/harley-davidson-x350t-launch-india-january-2027/"]])}`,
  };
}

// ───────────── NEWS: three-wheelers and commercial ─────────────

async function threeWheelerSales(): Promise<Post> {
  const makers: [string, number, number][] = [["Bajaj Auto", 45839, 47198], ["Mahindra", 14724, 11668], ["Piaggio", 8811, 9536], ["TVS", 8048, 5599], ["Atul Auto", 3320, 3522], ["YC Electric", 2460, 3455], ["Saera Electric", 1635, 2270], ["Dilli Electric", 1626, 2056], ["Mini Metro", 1473, 1382], ["J.S. Auto", 1300, 1402]];
  return {
    kind: "news", at: "2026-12-21T18:30:00+05:30", slug: "three-wheeler-sales-november-2026-bajaj-mahindra-tvs-electric-autos",
    title: "Three-Wheeler Sales November 2026: Autos Up 21%, E-Rickshaws Halve, Bajaj Leads",
    excerpt: "India registered 1,28,376 three-wheelers in November 2026, down 6.75%. Passenger autos and cargo models grew strongly, but e-rickshaw sales fell by more than half.",
    tags: ["three-wheelers", "auto rickshaw", "Bajaj", "Mahindra", "TVS", "sales"], cover: null,
    content: `
<p>India registered 1,28,376 three-wheelers in November 2026, down 6.75% from a year earlier, according to dealer body FADA. The overall fall hides two very different stories. Regular passenger autos grew by almost 21%, while passenger e-rickshaws dropped by more than half.</p>
<h2>Sales by type</h2>
${table(["Type", "Nov 2026", "Nov 2025", "Change"], ([["Passenger autos", 80380, 66473], ["Cargo three-wheelers", 18686, 14077], ["Passenger e-rickshaws", 23152, 48826], ["Cargo e-rickshaws", 6000, 8146], ["Personal use", 158, 147]] as [string, number, number][]).map(([n, x, y]) => [n, num(x), num(y), pct(x, y)]))}
<p>Autos and cargo three-wheelers together added more than 18,000 units. E-rickshaws lost almost 28,000, which pulled the total down.</p>
<h2>Top 10 three-wheeler makers</h2>
${table(["Rank", "Maker", "Nov 2026", "Nov 2025", "Change"], makers.map(([n, x, y], i) => [i + 1, n, num(x), num(y), pct(x, y)]))}
<p>Bajaj sold more than one in every three three-wheelers registered in the country, although its sales slipped slightly. TVS had the strongest growth among the large makers, and Mahindra also gained ground.</p>
<h2>Nearly two in three are electric</h2>
<p>Electric models made up 63.9% of three-wheeler registrations, up from 61.1% a year earlier. CNG and LPG models accounted for 22.1% and diesel for 13.8%. Among electric three-wheelers alone, Bajaj led with 14,823 units, just ahead of Mahindra at 13,881. TVS sold 4,892.</p>
<h2>A note for Telangana readers</h2>
<p>${NO_TS} Hyderabad's autos are therefore not counted above.</p>
<p>Planning to buy one? Read our <a href="/blog/best-electric-autos-india-2026-price-range-hyderabad-permit">guide to electric autos: prices, range and Hyderabad permit rules</a>.</p>
${src([FADA, ["Truck Junction, FADA electric three-wheeler retail sales November 2026 (8 Dec 2026)", "https://trucks.tractorjunction.com/en/news/fada-electric-3w-retail-sales-november-2026-82040-units"]])}`,
  };
}

async function cvPrices(): Promise<Post> {
  const [ace, intra, yodha, dost, bada] = await Promise.all(["tata-ace-gold", "tata-intra-v30", "tata-yodha", "ashok-leyland-dost-plus", "ashok-leyland-bada-dost"].map(get));
  return {
    kind: "news", at: "2026-12-22T09:00:00+05:30", slug: "tata-motors-ashok-leyland-truck-price-hike-january-2027",
    title: "Tata and Ashok Leyland Trucks to Cost More From January 2027",
    excerpt: "Tata Motors will raise truck, bus and pickup prices by up to 2% from 1 January 2027, and Ashok Leyland by up to 2.5%. Here is what it means if you are about to buy.",
    tags: ["commercial vehicles", "Tata Motors", "Ashok Leyland", "price hike", "trucks"], cover: cover(ace), vehicleId: ace?.id,
    content: `
<p>Trucks, pickups and buses from India's two best-known commercial vehicle makers will cost more in the New Year. Tata Motors will raise prices by up to 2% from 1 January 2027. Ashok Leyland has announced increases of up to 2.5% from January.</p>
<h2>What has been announced</h2>
${table(["Maker", "Increase", "From", "Covers"], [["Tata Motors", "Up to 2%", "1 January 2027", "Trucks, buses and pickups"], ["Ashok Leyland", "Up to 2.5%", "January 2027", "Light, medium and heavy vehicles"]])}
<p>Both companies blame higher commodity and input costs. Neither has published a model-wise list, and both figures are upper limits, so some models will go up by less.</p>
<h2>Tata's fifth increase since January 2026</h2>
<p>Tata raised commercial vehicle prices four times during 2026: 1% in January, up to 1.5% in April, up to 2.5% in July and up to 1% in October. The new change will be the fifth in just over a year.</p>
<h2>What it means in rupees</h2>
<p>On a vehicle costing ₹8 lakh, a full 2% increase adds ₹16,000, and 2.5% adds ₹20,000. On a ₹40 lakh truck, the same increases come to ₹80,000 and ₹1 lakh. Insurance is linked to the vehicle's price as well, so the final bill can rise a little more.</p>
<h2>If you are buying now</h2>
<p>Small operators looking at the ${a(ace, "Tata Ace Gold")}, ${a(intra, "Intra V30")}, ${a(yodha, "Yodha")}, ${a(dost, "Ashok Leyland Dost+")} or ${a(bada, "Bada Dost")} should ask the dealer one question in writing: is the price fixed on the booking date, the invoice date or the delivery date? Tata's announcement does not say. If the vehicle won't be delivered until January, a December booking alone may not protect you.</p>
<p>We found no similar announcement from Eicher, or from Mahindra for its pickups, as of 21 December. That could still change. <a href="/commercial">See all commercial vehicles</a>.</p>
${src([["Free Press Journal, Tata Motors to raise commercial vehicle prices (11 Dec 2026)", "https://www.freepressjournal.in/business/tata-motors-to-raise-commercial-vehicle-prices-hike-of-up-to-2-from-january-1"], ["IANS via Hi India, Ashok Leyland to hike prices by up to 2.5% (7 Dec 2026)", "https://hiindia.com/ashok-leyland-to-hike-commercial-vehicle-prices-by-up-to-2-5-pc-from-jan-2027/"], ["Free Press Journal, Tata Motors July 2026 price rise", "https://www.freepressjournal.in/business/tata-motors-to-raise-commercial-vehicle-prices-by-up-to-25-from-july-1"], ["Free Press Journal, Tata Motors October 2026 price rise", "https://www.freepressjournal.in/business/tata-motors-commercial-vehicles-announces-up-to-1-price-hike-from-october-1-amid-rising-input-costs"]])}`,
  };
}

async function eicher(): Promise<Post> {
  return {
    kind: "news", at: "2026-12-22T16:00:00+05:30", slug: "eicher-pro-7000-heavy-duty-truck-range-launched-india",
    title: "Eicher Pro 7000 Heavy-Duty Trucks Launched With 325 hp Engine and Standard ADAS",
    excerpt: "Eicher's new Pro 7000 range has four heavy trucks from 47.5 to 55 tonnes, a 325 hp engine, a wider sleeper cab and driver-assistance features as standard.",
    tags: ["Eicher", "Pro 7000", "trucks", "commercial vehicles", "ADAS"], cover: null,
    content: `
<p>Eicher has launched a new range of heavy-duty trucks called the Pro 7000. There are four models for long-distance haulage, all using a 325 hp engine and fitted with driver-assistance technology as standard. The reports we have seen do not give prices.</p>
<h2>Eicher Pro 7000 models</h2>
${table(["Model", "Type", "Rated weight"], [["Pro 7048", "Rigid truck, 16 tyres", "47.5 tonnes (GVW)"], ["Pro 7049", "Rigid truck", "49 tonnes (GVW)"], ["Pro 7055 4x2", "Tractor", "55 tonnes (GCW)"], ["Pro 7055 6x4", "Tractor", "55 tonnes (GCW)"]])}
<p>GVW is the maximum weight of the truck with its load. GCW is the maximum for a tractor and trailer together.</p>
<h2>Engine and cab</h2>
<p>All four use a 7.7-litre VEDX8 diesel engine making 325 hp and 1,250 Nm, with a 9-speed manual gearbox. The new sleeper cab is 2.4 metres wide. Advanced driver assistance (ADAS) and a driver-monitoring system come as standard, which matters on overnight routes where tiredness is a real danger.</p>
<h2>What Eicher claims</h2>
<ul>
<li>Up to 5% better fuel efficiency</li>
<li>Savings of up to ₹3 lakh a year</li>
<li>70 lakh km of testing with customers</li>
</ul>
<p>These are the company's own figures. Actual savings depend on load, route and driving style, so ask for a trial run on your regular route before ordering several trucks.</p>
<h2>Where it fits</h2>
<p>The Pro 7000 replaces the haulage trucks in the older Pro 6000 series. Pro 6000 tippers stay on sale. Eicher's parent, VE Commercial Vehicles, registered 7,880 vehicles in India in November 2026, up 6.5% on the year, which made it the fourth-largest commercial vehicle maker.</p>
<p>Need something smaller for city deliveries? <a href="/commercial">Browse small trucks, pickups and vans</a>.</p>
${src([["Truck Junction, Eicher launches new Pro 7000 series trucks (9 Dec 2026)", "https://trucks.tractorjunction.com/en/news/eicher-launches-new-pro-7000-series-trucks"], FADA])}`,
  };
}

// ───────────── BLOGS ─────────────

async function eAutoGuide(): Promise<Post> {
  return {
    kind: "blog", at: "2026-12-21T14:30:00+05:30", slug: "best-electric-autos-india-2026-price-range-hyderabad-permit",
    title: "Best Electric Autos in India 2026: Price, Range and Hyderabad Permit Rules",
    excerpt: "We compare passenger electric autos from Bajaj, Mahindra, TVS and Piaggio on price, range, charging and warranty, and explain the permit and tax rules in Hyderabad.",
    tags: ["electric auto", "three-wheelers", "Bajaj WEGO", "Mahindra UDO", "Hyderabad", "buying guide"], cover: null,
    content: `
<p>An electric auto costs more to buy than most people expect, and far less to run. Which one suits you depends on how many kilometres you drive in a day, where you can charge, and whether you can get a permit. This guide compares the main passenger models from the big four makers and covers the rules that apply in Hyderabad.</p>
<p><strong>Buying in Telangana? Check the date first.</strong> The state's full road tax and registration fee waiver for electric vehicles, autos included, ends on 31 December 2026. No extension had been announced as of 21 December. To be safe, the auto should be <em>registered</em>, not just booked, by that date.</p>
<h2>Electric autos compared</h2>
${table(["Model", "Battery", "Certified range", "Charging time", "Price (ex-showroom, approx.)"], [["Bajaj WEGO P5009", "9.2 kWh", "213 km", "4 h 30 min", "₹3.17 lakh"], ["Bajaj WEGO P5012", "12.1 kWh", "272 km", "Ask dealer", "₹3.69 lakh"], ["Bajaj WEGO P7012", "12.1 kWh", "259 km", "About 5 h 30 min", "₹3.67 lakh"], ["Bajaj WEGO P9018", "17.7 kWh", "296 km", "About 6 h", "₹4.41 to ₹4.58 lakh"], ["TVS King EV Max", "9.2 kWh", "179 km", "3 h 30 min", "₹3.28 lakh"], ["Mahindra UDO", "11.7 kWh", "265 km", "About 5 h", "₹4.00 lakh"], ["Piaggio Ape E-City Ultra", "10.2 kWh", "236 km", "3 h 45 min", "₹3.88 lakh"]])}
<p>Prices come from vehicle listing sites checked on 21 December 2026 and vary by state and dealer. Sources differ most on the WEGO P9018. Get a written quote before you decide.</p>
<h2>How much range do you really need?</h2>
<p>Certified range is measured in a test. On the road, with passengers, heat and traffic, you will get less. Mahindra itself says the UDO covers about 200 km in real use against its 265 km certified figure. For the Ape E-City Ultra, the real-world figure is about 205 km against 236 km.</p>
<p>A simple rule: take three-quarters of the certified range and see if it covers your busiest day. If you drive 120 km a day, almost any auto here will do. If you drive 180 km or more, look at the bigger batteries or plan a midday charge.</p>
<h2>Which one suits you</h2>
<ul>
<li><strong>Lowest price with good range:</strong> Bajaj WEGO P5009. It has a 213 km certified range at just over ₹3 lakh.</li>
<li><strong>Quickest charging:</strong> TVS King EV Max. It charges from empty to 80% in about 2 hours 15 minutes, which helps if you top up at lunch.</li>
<li><strong>Longest range:</strong> Bajaj WEGO P9018, at 296 km certified. It is also the most expensive.</li>
<li><strong>Longest battery cover by distance:</strong> Piaggio Ape E-City Ultra, with a warranty of 5 years or 2.25 lakh km.</li>
<li><strong>Strong all-rounder:</strong> Mahindra UDO, with 10 kW of peak power and a battery warranty of 6 years or 1.5 lakh km.</li>
</ul>
<h2>There is no central subsidy on these autos now</h2>
<p>Don't believe a dealer who promises a PM E-Drive subsidy on a new passenger auto of this class. The government closed the scheme for L5 electric three-wheelers, the category these autos are normally sold in, on 26 December 2025 after the target was met. Only e-rickshaws and e-carts still qualify, for up to ₹12,500 per vehicle.</p>
<h2>Permit rules in Hyderabad</h2>
<p>You can't simply buy an auto and start driving inside the Outer Ring Road (ORR). In June 2025, Telangana opened a fixed number of new permits for cleaner autos:</p>
<ul>
<li>20,000 for new electric autos</li>
<li>10,000 for CNG autos and 10,000 for LPG autos</li>
<li>25,000 for converting existing petrol and diesel autos</li>
</ul>
<p>New petrol and diesel autos don't get permits inside the ORR, and each person can hold only one permit. We could not find an official count of how many electric permits are left. <strong>Confirm with the RTO that you can get a permit before you pay for the vehicle.</strong></p>
<h2>Help for owners of old autos</h2>
<p>In August 2026 the Telangana cabinet approved a ₹200 crore scheme for 18,766 petrol and diesel autos. It offers up to ₹1.5 lakh for an electric conversion kit, or ₹1.5 lakh towards a new electric auto when the old one is surrendered. We could not confirm whether payments have started, so ask the transport department before relying on it.</p>
<h2>Checklist before you pay</h2>
<ol>
<li>Permit confirmed with the RTO</li>
<li>On-road price in writing, with tax, insurance and charger shown separately</li>
<li>Battery warranty in years <em>and</em> kilometres, and what battery health it guarantees</li>
<li>Nearest service centre, and how long a battery repair takes</li>
<li>Loan interest rate and down payment compared from at least two lenders</li>
<li>A test drive with passengers on board, including a flyover</li>
</ol>
${src([["Bajaj Auto, WEGO range", "https://www.bajajauto.com/three-wheelers/wego"], ["Motoroids, Bajaj WEGO launch prices (15 Apr 2026)", "https://www.motoroids.com/news/bajaj-launches-wego-electric-3-wheelers-range-in-india/"], ["Mahindra Last Mile Mobility, UDO", "https://mahindralastmilemobility.com/blogs/mahindra-udo/"], ["TVS Motor, King EV Max", "https://www.tvsmotor.com/three-wheelers/king-ev-max"], ["Mobility Outlook, Piaggio Ape E-City Ultra (24 Jul 2025)", "https://www.mobilityoutlook.com/news/piaggio-expands-ev-portfolio-with-ape-e-city-ultra-fx-maxx/"], ["PM E-Drive portal", "https://pmedrive.heavyindustries.gov.in/"], ["Telangana Today, green auto permits inside ORR (7 Jun 2025)", "https://telanganatoday.com/hyderabad-govt-relaxes-norms-allows-more-green-autos-to-ply-inside-orr"], ["The Hans India, auto conversion scheme (28 Aug 2026)", "https://www.thehansindia.com/news/cities/hyderabad/govt-gives-autos-an-electric-makeover-1114809"], ["Deccan Chronicle, EV tax exemption ends on Dec 31 (14 Dec 2026)", "https://www.deccanchronicle.com/southern-states/telangana/telangana-seeks-public-feedback-on-ev-policy-as-100-tax-exemption-ends-on-dec-31-2013697"]])}`,
  };
}

async function topCars(): Promise<Post> {
  const rows: [string, string, number, number, string][] = [
    ["Maruti Suzuki Dzire", "maruti-suzuki-dzire", 20853, 21082, "The Dzire returned to first place after four months and is the only sedan in the list. It suits families who want a proper boot without paying SUV money. Its rivals are the Hyundai Aura, Honda Amaze and Tata Aeris."],
    ["Maruti Suzuki Swift", "maruti-suzuki-swift", 20414, 19733, "Just 439 units separated the Swift from the top spot. It is easy to drive and park, and there is a service centre almost everywhere. Look at the Hyundai Grand i10 Nios and Tata Tiago too."],
    ["Maruti Suzuki Wagon R", "maruti-suzuki-wagon-r", 19907, 14619, "The biggest gainer in the top 10. The tall body makes getting in and out easy, which older passengers appreciate, and it has the lowest starting price here."],
    ["Maruti Suzuki Ertiga", "maruti-suzuki-ertiga", 19186, 16197, "India's best-selling MPV has climbed from tenth to fourth in two months. It remains the default choice for a seven-seater on a budget, with the Kia Carens as its main rival."],
    ["Maruti Suzuki Brezza", "maruti-suzuki-brezza", 18368, 13947, "The best-selling SUV of the month, only 48 units ahead of the Nexon. Compare it with the Hyundai Venue, Kia Sonet and Mahindra XUV 3XO before you decide."],
    ["Tata Nexon", "tata-nexon", 18320, 22434, "Sales fell from last year's very high level, but no other car here offers petrol, diesel, CNG and electric versions. The total includes the Nexon EV."],
    ["Maruti Suzuki Fronx", "maruti-suzuki-fronx", 17250, 15058, "A Baleno-based crossover with regular petrol, turbo-petrol and CNG options. The Nissan Magnite and Renault Kiger cost less to start with."],
    ["Tata Punch", "tata-punch", 16864, 18753, "A small SUV-style car with a high seating position, sold with petrol, CNG and electric power. The Hyundai Exter is its closest competitor."],
    ["Maruti Suzuki Baleno", "maruti-suzuki-baleno", 15319, 13784, "A roomier, better-equipped hatchback than the Swift, sold through Nexa showrooms. Rivals are the Hyundai i20, Tata Altroz and Toyota Glanza."],
    ["Mahindra Scorpio", "mahindra-scorpio-n", 14135, 15616, "The largest SUV in the list and the most expensive model to start with. The figure combines the Scorpio N and the older Scorpio Classic."],
  ];
  const vs = await Promise.all(rows.map((r) => get(r[1])));
  const sections = rows.map(([name, , now, then, note], i) => {
    const v = vs[i];
    const otr = v?.priceMin ? onRoadHyderabad(v.priceMin, kindForType(v.type), { electric: false, engine: v.engine }).total : null;
    return `<h2>${i + 1}. ${a(v, name)}</h2>${fig(v, name)}<p>${note}</p>${v?.priceMin && otr ? `<p><strong>Price:</strong> ${formatPrice(v.priceMin)} to ${formatPrice(v.priceMax)} (ex-showroom) · base version about ${rupees(otr)} on-road in Hyderabad · <a href="${url(v)}/on-road-price-hyderabad">see the breakdown</a></p>` : ""}<p><strong>November sales:</strong> ${num(now)} units, ${pct(now, then)} compared with November 2025.</p>`;
  }).join("\n");
  return {
    kind: "blog", at: "2026-12-23T09:30:00+05:30", slug: "top-10-best-selling-cars-india-november-2026",
    title: "Top 10 Best-Selling Cars in India: November 2026",
    excerpt: "The Maruti Suzuki Dzire was India's best-selling car in November 2026 with 20,853 units. See the full top 10 with prices and Hyderabad on-road costs.",
    tags: ["Top 10", "best-selling cars", "November 2026", "sales"], cover: cover(vs[0]), vehicleId: vs[0]?.id,
    content: `
<p>The Maruti Suzuki Dzire was India's best-selling car in November 2026, with the Swift close behind. Maruti took the first five places and seven of the ten. Together, the top 10 sold 1,80,616 units, up 5.5% on November 2025.</p>
${table(["Rank", "Model", "Nov 2026", "Nov 2025", "Change"], rows.map(([n, , x, y], i) => [i + 1, n, num(x), num(y), pct(x, y)]))}
<p>These are the numbers of cars companies sent to dealers, not customer registrations, so they can differ from month to month depending on stock.</p>
${sections}
<h2>What this means if you are buying</h2>
<p>Dealers have plenty of stock. FADA, the dealers' association, says showrooms were holding 41 to 43 days of cars at the end of November, about double the level it recommends. That gives you room to negotiate, especially on models whose sales have slowed.</p>
<p>Prices are due to rise in January at Maruti, Tata and Mahindra, the only three brands in this list. See the <a href="/news/tata-skoda-hyundai-price-hike-january-2027-full-list">brand-by-brand list of January increases</a>. A best-seller is a safe choice for service and resale, but it is not automatically the right one for you, so <a href="/compare">compare your shortlist</a> and <a href="/test-drive">book a test drive</a>.</p>
${src([["Autocar India, 10 bestselling cars in November 2026 (15 Dec 2026)", "https://www.autocarindia.com/industry/10-bestselling-cars-in-november-2026-dzire-leads-maruti-takes-top-five-441589"], ["Best Selling Cars Blog, India November 2026 (14 Dec 2026)", "https://bestsellingcarsblog.com/2026/12/india-november-2026-maruti-suzuki-monopolises-top-5-dzire-back-to-1/"], FADA])}`,
  };
}

async function topCv(): Promise<Post> {
  const [ace, pikup, dost, carry, trav] = await Promise.all(["tata-ace-gold", "mahindra-bolero-pik-up", "ashok-leyland-dost-plus", "maruti-suzuki-super-carry", "force-traveller"].map(get));
  const makers: [string, number, number, string][] = [["Tata Motors", 33367, 33392, "33.4%"], ["Mahindra", 29901, 29086, "30.0%"], ["Ashok Leyland", 17768, 16440, "17.8%"], ["VE Commercial Vehicles (Eicher)", 7880, 7400, "7.9%"], ["Maruti Suzuki", 4013, 4640, "4.0%"], ["Daimler India (BharatBenz)", 1957, 1670, "2.0%"], ["Force Motors", 1800, 1564, "1.8%"], ["SML Mahindra", 934, 949, "0.9%"]];
  return {
    kind: "blog", at: "2026-12-24T09:30:00+05:30", slug: "best-selling-commercial-vehicle-brands-india-november-2026",
    title: "Best-Selling Commercial Vehicle Brands in India: November 2026",
    excerpt: "Tata Motors led India's commercial vehicle market in November 2026 with a 33% share, followed by Mahindra and Ashok Leyland. Full ranking and what small buyers should know.",
    tags: ["commercial vehicles", "trucks", "pickups", "November 2026", "sales"], cover: cover(pikup), vehicleId: pikup?.id,
    content: `
<p>India registered 99,769 commercial vehicles in November 2026, up 3.5% from a year earlier and the best November on record, according to dealer body FADA. Tata Motors stayed in front, but Mahindra and Ashok Leyland both moved closer.</p>
<h2>Commercial vehicle makers ranked</h2>
${table(["Rank", "Maker", "Nov 2026", "Nov 2025", "Change", "Share"], makers.map(([n, x, y, s], i) => [i + 1, n, num(x), num(y), pct(x, y), s]))}
<p>FADA publishes figures by maker, not by model, so this is a ranking of brands. ${NO_TS}</p>
<h2>Which types are growing</h2>
${table(["Type", "Nov 2026", "Nov 2025", "Change"], ([["Light (small trucks, pickups, vans)", 61071, 59264], ["Medium", 7627, 7440], ["Heavy (large trucks and buses)", 31020, 29640]] as [string, number, number][]).map(([n, x, y]) => [n, num(x), num(y), pct(x, y)]))}
<p>Six in ten commercial vehicles sold are light ones, the type most small businesses buy. Heavy trucks grew fastest. Dealers put that down to steady freight, infrastructure work and owners replacing old trucks. Rural areas grew 5.4%, ahead of cities at 1.8%.</p>
<h2>The main brands for a small business</h2>
<h3>Tata Motors</h3>
${fig(ace, "Tata Ace Gold")}
<p>Tata covers almost every size, from the ${a(ace, "Ace Gold")} mini-truck to heavy trailers. Sales were flat in November, but its large service network is a real advantage if your vehicle earns your living.</p>
<h3>Mahindra</h3>
${fig(pikup, "Mahindra Bolero Pik-Up")}
<p>Mahindra's strength is pickups. The ${a(pikup, "Bolero Pik-Up")} is a common sight on rural roads and in vegetable markets because it copes with heavy loads and poor surfaces.</p>
<h3>Ashok Leyland</h3>
${fig(dost, "Ashok Leyland Dost+")}
<p>Best known for heavy trucks and buses, it also sells the ${a(dost, "Dost+")} for city and short-distance deliveries. It grew 8.1% in November, faster than Tata or Mahindra.</p>
<h3>Maruti Suzuki and Force Motors</h3>
<p>Maruti sells the ${a(carry, "Super Carry")}, a light petrol and CNG mini-truck suited to city work. Its registrations fell 13.5%. Force is a specialist in people carriers such as the ${a(trav, "Traveller")}, popular with schools, staff transport and tour operators, and grew 15.1%.</p>
<h2>Electric trucks and buses are still a small part</h2>
<p>Buyers registered 4,066 electric commercial vehicles in November, or 4.1% of the total. That is more than double the 1,769 of a year earlier. Tata led with 1,433, followed by Euler Motors with 961. An electric small truck can work well if it runs a fixed daily route and returns to the same place to charge.</p>
<h2>Before you buy</h2>
<ul>
<li><strong>Prices rise in January.</strong> Tata will charge up to 2% more and Ashok Leyland up to 2.5%. <a href="/news/tata-motors-ashok-leyland-truck-price-hike-january-2027">Read the details</a>.</li>
<li><strong>Buy for your usual load,</strong> not the heaviest one you might ever carry. An oversized truck costs you fuel every day.</li>
<li><strong>Loans are getting dearer.</strong> The RBI raised its repo rate to 6% in early December, so compare offers from more than one lender.</li>
</ul>
<p><a href="/commercial">Browse all commercial vehicles</a> with photos and details.</p>
${src([FADA, ["Truck Junction, FADA CV retail sales November 2026 (7 Dec 2026)", "https://trucks.tractorjunction.com/en/news/fada-cv-retail-sales-november-2026"], ["Truck Junction, FADA electric CV retail sales November 2026 (8 Dec 2026)", "https://trucks.tractorjunction.com/en/news/fada-electric-cv-retail-sales-november-2026"]])}`,
  };
}

async function twoWheelerBrands(): Promise<Post> {
  const [splendor, activa, jupiter, pulsar, him, access, fz, rizta] = await Promise.all(["hero-motocorp-splendor-plus", "honda-activa-110", "tvs-jupiter", "bajaj-pulsar-150", "royal-enfield-himalayan-450", "suzuki-access-125", "yamaha-fz-s-fi", "ather-rizta"].map(get));
  const makers: [string, number, number, string][] = [["Hero MotoCorp", 1194438, 899822, "35.3%"], ["Honda", 857634, 639634, "25.3%"], ["TVS", 619922, 462759, "18.3%"], ["Bajaj Auto", 291951, 270908, "8.6%"], ["Royal Enfield", 119304, 122887, "3.5%"], ["Suzuki", 116159, 111195, "3.4%"], ["Yamaha", 90459, 73323, "2.7%"], ["Ather Energy", 32818, 22180, "1.0%"], ["Greaves Electric (Ampere)", 12680, 5893, "0.4%"], ["Ola Electric", 8775, 8889, "0.3%"]];
  return {
    kind: "blog", at: "2026-12-25T09:30:00+05:30", slug: "top-10-two-wheeler-brands-india-november-2026-record-sales",
    title: "Top 10 Two-Wheeler Brands in India: November 2026 Was the Biggest Month Ever",
    excerpt: "Indians registered a record 33.85 lakh two-wheelers in November 2026. Hero, Honda and TVS took nearly 79% of the market. See the top 10 brands and who is growing.",
    tags: ["Top 10", "two-wheelers", "Hero", "Honda", "TVS", "November 2026"], cover: cover(splendor), vehicleId: splendor?.id,
    content: `
<p>November 2026 was the biggest month India's two-wheeler market has ever had. Buyers registered 33,85,408 bikes and scooters, up 28% on the year, according to dealer body FADA. Diwali fell in November this time instead of October, which moved most of the festive buying into one month.</p>
<h2>Top 10 two-wheeler brands</h2>
${table(["Rank", "Brand", "Nov 2026", "Nov 2025", "Change", "Share"], makers.map(([n, x, y, s], i) => [i + 1, n, num(x), num(y), pct(x, y), s]))}
<p>These are vehicles registered by customers. Our <a href="/blog/top-10-best-selling-two-wheelers-india-november-2026">top 10 models list</a> uses the numbers sent to dealers, so the totals don't match.</p>
<h2>The big four</h2>
${fig(splendor, "Hero Splendor Plus")}
<p><strong>Hero MotoCorp</strong> sold more than one in three two-wheelers in the country. Villages and small towns drove the month, with rural sales up 34% against 20% in cities. Its best-known model is the ${a(splendor, "Splendor Plus")}.</p>
<p><strong>Honda</strong> grew 34% and took a quarter of the market, led by the ${a(activa, "Activa")}. <strong>TVS</strong> grew just as fast, helped by a wide range that runs from the ${a(jupiter, "Jupiter")} to the iQube electric scooter. <strong>Bajaj</strong>, maker of the ${a(pulsar, "Pulsar")} and Chetak, grew by a more modest 8% and lost share.</p>
<h2>The enthusiast and scooter brands</h2>
<p><strong>Royal Enfield</strong> was one of only two brands in the top 10 to slip, down 3%, though it still registered over a lakh bikes. Its range includes the ${a(him, "Himalayan 450")}. <strong>Suzuki</strong>, which relies heavily on the ${a(access, "Access 125")}, grew 4.5%, and <strong>Yamaha</strong>, known for the ${a(fz, "FZ-S")} and R15, grew 23%.</p>
<h2>Electric brands</h2>
<p><strong>Ather</strong> grew 48% and is now the largest company in the list that makes only electric scooters, with the ${a(rizta, "Rizta")} as its family model. <strong>Greaves</strong>, which sells Ampere scooters, more than doubled its sales. <strong>Ola Electric</strong> was slightly down. Overall, 6.6% of two-wheelers registered in November were electric. The share was higher in October, at 9.7%, because the Diwali rush was mostly for petrol models.</p>
<h2>What it means for you</h2>
<ul>
<li><strong>The rush is over.</strong> Dealers told FADA that showroom visits have slowed since Diwali. That is usually a better time to ask for free accessories or a lower-cost loan.</li>
<li><strong>Check waiting time by colour and variant.</strong> A popular model may be in stock in one version and not another.</li>
<li><strong>Want an electric scooter in Hyderabad?</strong> Telangana's road tax waiver ends on 31 December 2026 and no extension has been announced. <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">See what it saves you</a>.</li>
</ul>
<p><a href="/bikes">Browse bikes and scooters</a> or <a href="/bikes/compare">compare two side by side</a>.</p>
${src([FADA])}`,
  };
}

async function eCars(): Promise<Post> {
  const v = await Promise.all(["tata-punch-ev", "mahindra-be-6", "mg-windsor-ev", "kia-carens-clavis-ev", "maruti-suzuki-e-vitara", "byd-atto-3", "hyundai-creta-electric", "bmw-ix1-lwb"].map(get));
  const [punch, be6, windsor, clavis, evit, atto, creta, ix1] = v;
  const makers: [string, number][] = [["Tata", 13749], ["Mahindra", 7796], ["MG", 5671], ["Kia", 2132], ["VinFast", 1704], ["Maruti Suzuki", 1231], ["BYD", 731], ["Hyundai", 608], ["BMW", 473], ["Tesla", 310]];
  const total = 34746;
  const start = (x: Veh | null) => (x?.priceMin ? ` It starts at ${formatPrice(x.priceMin)} (ex-showroom).` : "");
  return {
    kind: "blog", at: "2026-12-26T09:30:00+05:30", slug: "top-10-electric-car-brands-india-november-2026",
    title: "Top 10 Electric Car Brands in India: November 2026",
    excerpt: "Electric car sales almost doubled to 34,746 in November 2026. Tata sold about four in every ten. See the top 10 brands and the model to consider from each.",
    tags: ["Top 10", "electric cars", "Tata", "Mahindra", "MG", "November 2026"], cover: cover(punch), vehicleId: punch?.id,
    content: `
<p>Indians registered 34,746 electric cars in November 2026, almost double the 17,638 of a year earlier. About one in every 14 cars sold is now electric. Tata remains well ahead, with Mahindra and MG filling the next two places.</p>
<h2>Electric car brands ranked</h2>
${table(["Rank", "Brand", "Cars registered", "Share of electric cars"], makers.map(([n, x], i) => [i + 1, n, num(x), `${((x / total) * 100).toFixed(1)}%`]))}
<p>These are FADA's customer registration figures, reported by Autocar Professional. They are published by brand, not by model. The shares are our own calculation.</p>
<h2>1. Tata</h2>
${fig(punch, "Tata Punch EV")}
<p>Tata has the widest choice of affordable electric cars, from the Tiago EV to the Harrier EV. For most first-time buyers the ${a(punch, "Punch EV")} is the sensible place to start.${start(punch)}</p>
<h2>2. Mahindra</h2>
${fig(be6, "Mahindra BE 6")}
<p>Mahindra sells larger, more expensive electric SUVs. The ${a(be6, "BE 6")} is the entry point.${start(be6)} A new seven-seat flagship, the <a href="/news/mahindra-beacon-electric-suv-be-07-unveil-11-january-2027">Beacon</a>, will be shown on 11 January.</p>
<h2>3. MG</h2>
${fig(windsor, "MG Windsor EV")}
<p>The ${a(windsor, "Windsor EV")} is MG's family electric car, with a roomy back seat.${start(windsor)} MG also offers a battery rental plan on some models, which lowers the purchase price but adds a cost for every kilometre. Work out both options for your own monthly running.</p>
<h2>4. Kia</h2>
${fig(clavis, "Kia Carens Clavis EV")}
<p>Kia registered about four times as many electric cars as a year ago. The ${a(clavis, "Carens Clavis EV")} is a good fit for larger families because it has three rows of seats.${start(clavis)}</p>
<h2>5. VinFast</h2>
<p>The Vietnamese brand is new to India and already ahead of several established names. Check how close the nearest service centre is before you book.</p>
<h2>6. Maruti Suzuki</h2>
${fig(evit, "Maruti Suzuki e Vitara")}
<p>Maruti's first electric car is the ${a(evit, "e Vitara")}.${start(evit)} Ask whether your nearest Maruti workshop is set up to service electric cars.</p>
<h2>7 to 10. BYD, Hyundai, BMW and Tesla</h2>
<p>BYD's range opens with the ${a(atto, "Atto 3")}, and Hyundai's main electric model is the ${a(creta, "Creta Electric")}. Among luxury brands, BMW, whose range includes the ${a(ix1, "iX1")}, registered 473 cars and Tesla 310.</p>
<h2>If you live in Telangana, act before 31 December</h2>
<p>The state charges no road tax or registration fee on electric cars until 31 December 2026, and has not announced an extension. If normal rates return, a car priced between ₹10 lakh and ₹20 lakh would attract 18% life tax. That is ₹2.7 lakh on a ₹15 lakh car. The car must be registered, not just booked, before the deadline. <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">Read the full guide</a>.</p>
<p><a href="/ev">Browse all electric cars</a> or <a href="/test-drive">book a test drive</a>.</p>
${src([["Autocar Professional, India EV retail crosses 10% share (8 Dec 2026)", "https://www.autocarpro.in/news/india-ev-retail-crosses-10-percent-share-in-january-november-2026-136441"], FADA])}`,
  };
}

(async () => {
  const posts = await Promise.all([mercedes(), adv160(), priceRise(), threeWheelerSales(), cvPrices(), beacon(), harley(), eicher(), eAutoGuide(), topCars(), topCv(), twoWheelerBrands(), eCars()]);
  if (missing.size) console.log("not in catalogue (left as plain text):", [...missing].join(", "));
  for (const p of posts.sort((x, y) => x.at.localeCompare(y.at))) {
    const model = (p.kind === "news" ? prisma.news : prisma.blog) as typeof prisma.blog;
    const exists = await model.findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = p.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.kind} | ${p.at.slice(0, 16)} IST | ${words}w | cover:${p.cover ? "y" : "n"} | title ${p.title.length} | excerpt ${p.excerpt.length} | ${p.slug}`);
    if (exists || !APPLY) continue;
    const data = { title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content.trim(), coverImage: p.cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED" as const, publishedAt: new Date(p.at), vehicleId: p.vehicleId };
    if (p.kind === "news") await prisma.news.create({ data: { ...data, type: "news" } });
    else await prisma.blog.create({ data: { ...data, type: "guide" } });
  }
  // Every internal link must point at something real: a catalogue page, a site section, or a post that exists or is in this batch.
  const own = new Set(posts.map((p) => `/${p.kind}/${p.slug}`));
  const links = new Set(posts.flatMap((p) => [...p.content.matchAll(/href="(\/(?:blog|news)\/[^"]+)"/g)].map((m) => m[1])));
  for (const l of links) {
    if (own.has(l)) continue;
    const [, kind, slug] = l.split("/");
    const hit = kind === "news" ? await prisma.news.findUnique({ where: { slug } }) : await prisma.blog.findUnique({ where: { slug } });
    if (!hit) console.log("BROKEN LINK", l);
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
})().finally(() => prisma.$disconnect());
