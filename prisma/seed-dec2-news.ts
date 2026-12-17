// Mid-December 2026 news + Top 10 blogs (week of 10-17 Dec). Facts come from the launch / sales reports
// linked in each article; catalogue prices and Hyderabad on-road figures are pulled from the database at
// run time so they match the vehicle and Hyderabad pages. Skips slugs that already exist. Dry run by default.
// Usage: npx tsx --env-file .env prisma/seed-dec2-news.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { formatPrice } from "../lib/price";
import { vehicleTypeToPath } from "../lib/indexnow";
import { onRoadHyderabad, kindForType } from "../lib/onroad-telangana";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const L = (n: number) => formatPrice(n);
const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][]) => `<p class="sources"><em>Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;

type Veh = { id: string; slug: string; name: string; type: string; isElectric: boolean; engine: string | null; priceMin: number | null; priceMax: number | null; featuredImage: string | null; brand: { name: string; slug: string }; images: { url: string }[] };
const SEL = { id: true, slug: true, name: true, type: true, isElectric: true, engine: true, priceMin: true, priceMax: true, featuredImage: true, brand: { select: { name: true, slug: true } }, images: { select: { url: true }, orderBy: { sortOrder: "asc" as const }, take: 1 } };
const get = (slug: string) => prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: SEL }) as Promise<Veh | null>;
const url = (v: Veh) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
const hyd = (v: Veh) => `${url(v)}/on-road-price-hyderabad`;
const a = (v: Veh | null, text?: string) => (v ? `<a href="${url(v)}">${text ?? `${v.brand.name} ${v.name}`}</a>` : text ?? "");
const cover = (v: Veh | null) => v?.images[0]?.url ?? v?.featuredImage ?? null;
const ev = (v: Veh) => v.type === "EV" || v.isElectric;
const onroad = (v: Veh, ex: number) => onRoadHyderabad(ex, kindForType(v.type), { electric: ev(v), engine: v.engine }).total;
const AR = (t: string, u: string): [string, string] => [`Autocar India, ${t}`, u];
const RL = (t: string, u: string): [string, string] => [`RushLane, ${t}`, u];

type Post = { kind: "news" | "blog"; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; content: string; vehicleId?: string; brandId?: string; when: "now" | number };

// ───────────────────────────── NEWS ─────────────────────────────

async function virtus(): Promise<Post> {
  const v = await get("volkswagen-virtus");
  const [slavia, city, verna] = await Promise.all(["skoda-slavia", "honda-city", "hyundai-verna"].map(get));
  return {
    kind: "news", when: "now", slug: "volkswagen-virtus-facelift-revealed-bookings-open-adas-8-speed-automatic",
    title: "Volkswagen Virtus Facelift Revealed: ADAS, New 8-Speed Automatic, Bookings Open at ₹11,000",
    excerpt: "The updated Virtus gets Level 2 ADAS, a 10.25-inch digital driver display, rear seat massage and a new 8-speed automatic for the 1.0 TSI. Prices are due shortly; deliveries start in January 2027.",
    tags: ["Volkswagen", "Virtus", "sedan", "facelift", "ADAS"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Volkswagen has shown the facelifted ${a(v, "Virtus")} in full and opened pre-bookings at <strong>₹11,000</strong>. Production started on 3 December at the Chakan plant near Pune, and deliveries begin in <strong>January 2027</strong>. Prices have not been announced yet; the current Virtus sells for ₹10.71 lakh to ₹19.20 lakh (ex-showroom), and a small increase is expected.</p>
<h2>What's new on the outside</h2>
<p>The changes are subtle: a diamond-pattern mesh grille, LED projector fog lamps in place of the old halogen units, new 16-inch alloy wheels and diamond-pattern detailing on the rear bumper. The headlamps and tail-lamps are unchanged. There are ten colours to choose from.</p>
<h2>Cabin and features</h2>
<ul>
<li>10.25-inch digital driver display, replacing the 7-inch unit</li>
<li>Updated software on the 10.1-inch touchscreen</li>
<li>Massage function for the two outer rear seats</li>
<li>Carried over: ventilated powered front seats, sunroof, wireless charging, automatic climate control and rear AC vents</li>
</ul>
<h2>Safety: ADAS arrives</h2>
<p>The top trim gets a <strong>Level 2 ADAS</strong> suite, along with a 360-degree camera and front parking sensors. The 1.5 TSI versions now have rear disc brakes. Six airbags and electronic stability control remain standard on every Virtus.</p>
<h2>Engines and mileage</h2>
${table(["Engine", "Power", "Gearbox", "Claimed mileage (ARAI)"], [["1.0 TSI, 3-cylinder", "115 hp", "6-speed manual / new 8-speed automatic", "19.93 km/l (8AT)"], ["1.5 TSI, 4-cylinder", "150 hp", "7-speed DCT", "19.06 km/l"]])}
<p>The new 8-speed torque-converter automatic replaces the old 6-speed unit and improves claimed mileage from 18.70 km/l. Both engines are E25 compliant. The standard warranty is 4 years/1,00,000 km, extendable to 7 years.</p>
<h2>Variants</h2>
<p>Comfortline, Highline, Highline Plus, Topline, the new Topline Tech and GT Line use the 1.0 TSI. The 1.5 TSI comes in GT Plus Chrome and GT Plus Sport, each with a new Tech version that adds ADAS.</p>
<p>The Virtus competes with the ${a(slavia, "Skoda Slavia")}, which shares its parts and gets the same updates, as well as the ${a(city, "Honda City")} and ${a(verna, "Hyundai Verna")}.${v ? ` See current <a href="${hyd(v)}">Virtus on-road prices in Hyderabad</a>.` : ""}</p>
${src([AR("Volkswagen Virtus facelift revealed in full, bookings commence (11 Dec 2026)", "https://www.autocarindia.com/car-news/volkswagen-virtus-facelift-revealed-in-full-bookings-commence-441555")])}`,
  };
}

async function marutiHike(): Promise<Post> {
  const [swift, dzire, fronx, brezza] = await Promise.all(["maruti-suzuki-swift", "maruti-suzuki-dzire", "maruti-suzuki-fronx", "maruti-suzuki-brezza"].map(get));
  const c = swift ?? dzire ?? fronx ?? brezza;
  return {
    kind: "news", when: "now", slug: "maruti-suzuki-price-hike-january-2027-up-to-rs-30000",
    title: "Maruti Suzuki to Raise Prices by Up to ₹30,000 From January 2027",
    excerpt: "Maruti Suzuki will increase prices on select models by up to ₹30,000 from January 2027, its fifth price revision this year, citing higher input costs.",
    tags: ["Maruti Suzuki", "price hike", "January 2027"], cover: cover(c), vehicleId: c?.id,
    content: `
<p>Maruti Suzuki will raise prices by up to <strong>₹30,000</strong> on select models from <strong>January 2027</strong>. The company blames higher input costs. It has not said which models or variants are affected, or by how much each will go up.</p>
<p>This is Maruti's fifth price revision of 2026. It follows similar January increases announced by other carmakers, which we covered in our <a href="/news/car-price-hike-january-2027-mahindra-kia-audi">January 2027 price hike round-up</a>.</p>
<h2>Should you buy before January?</h2>
<p>If you have already chosen a Maruti such as the ${a(swift, "Swift")}, ${a(dzire, "Dzire")}, ${a(fronx, "Fronx")} or ${a(brezza, "Brezza")}, an invoice dated in December avoids the increase. Dealers are also offering year-end discounts on 2026-built stock. The trade-off is that a car bought in December is registered as a 2026 model, which slightly lowers its resale value. Our guide <a href="/blog/buy-car-december-2026-or-january-2027">Buy in December 2026 or January 2027?</a> explains the maths.</p>
<h2>Maruti's November numbers</h2>
<p>Maruti sold 1,89,123 cars in India in November 2026, up 10.6% on last year, for a 42.7% share of the market. Exports fell 23.3% to 35,319 units.</p>
<p><a href="/cars?brand=maruti-suzuki">See all Maruti Suzuki cars and prices</a> or <a href="/offers">check current offers</a>.</p>
${src([AR("Maruti to hike prices by up to Rs 30,000 in January 2027 (16 Dec 2026)", "https://www.autocarindia.com/car-news/maruti-to-hike-prices-by-up-to-rs-30000-in-january-2027-441599"), RL("Maruti 2027 price hike up to Rs 30,000 announced (16 Dec 2026)", "https://www.rushlane.com/maruti-2027-price-hike-up-to-rs-30000-announced-details-12563510.html")])}`,
  };
}

async function absRule(): Promise<Post> {
  const [splendor, hf, shine, activa, jupiter] = await Promise.all(["hero-motocorp-splendor-plus", "hero-motocorp-hf-deluxe", "honda-shine-100", "honda-activa-110", "tvs-jupiter"].map(get));
  return {
    kind: "news", when: "now", slug: "abs-two-helmets-mandatory-two-wheelers-april-2028-draft-rule",
    title: "ABS and Two Helmets Could Be Mandatory on All New Two-Wheelers From April 2028",
    excerpt: "A draft rule from the transport ministry proposes ABS on every new bike and scooter above 50cc or 4 kW from April 2028, plus two helmets with each purchase. Commuter bikes are likely to cost more.",
    tags: ["two-wheeler", "ABS", "road safety", "rules", "helmet"], cover: cover(splendor), vehicleId: splendor?.id,
    content: `
<p>The Ministry of Road Transport and Highways (MoRTH) has issued a draft amendment to the Central Motor Vehicles Rules that would make <strong>ABS compulsory on all new two-wheelers made from 1 April 2028</strong>. It is a draft, not a final rule: the ministry will take feedback from the industry and the public before notifying it.</p>
<h2>What the draft proposes</h2>
<ul>
<li><strong>ABS on every L2 two-wheeler</strong>: bikes and scooters with engines above 50cc, or electric motors above 4 kW. Brakes must stop both wheels locking up, tested on slippery surfaces.</li>
<li><strong>Two helmets with every new two-wheeler</strong> at the time of purchase.</li>
<li><strong>Side reflectors</strong> on all two-wheelers, including low-speed electric scooters.</li>
</ul>
<p>Today, ABS is required only above 125cc. Smaller bikes and scooters use a combined braking system (CBS). The new rule would bring ABS to the 100-125cc commuters that make up most of India's sales. The change was first planned for January 2026 but was pushed back after manufacturers said there were not enough ABS parts available.</p>
<h2>What it means for prices</h2>
<p>No official cost estimate has been given. ABS hardware and a second helmet will add to the price, and the increase will be felt most on 100-110cc models. These include India's best-sellers: the ${a(splendor, "Hero Splendor Plus")}, ${a(hf, "HF Deluxe")}, ${a(shine, "Honda Shine 100")}, ${a(activa, "Honda Activa 110")} and ${a(jupiter, "TVS Jupiter")}.</p>
<p>The rule would apply only to new vehicles made after the deadline, so you would not need to change anything on a bike you already own. If you're buying a commuter bike in Hyderabad now, compare <a href="/bikes">two-wheeler prices</a> and remember that Telangana's life tax on two-wheelers is 9% below ₹50,000 and 12% from ₹50,000 to ₹1 lakh. A small price increase can push a bike into the next tax slab.</p>
${src([AR("Government proposes mandatory ABS for L2 two-wheelers from April 2028 (14 Dec 2026)", "https://www.autocarindia.com/bike-news/government-proposes-mandatory-abs-for-l2-two-wheelers-from-april-2028-441572"), RL("Dual ABS, twin helmets mandatory with all 2W from April 2028 – govt plans (15 Dec 2026)", "https://www.rushlane.com/dual-abs-twin-helmets-mandatory-with-all-2w-from-april-2028-govt-plans-12563442.html")])}`,
  };
}

async function tiger900(): Promise<Post> {
  const [himalayan, ktm] = await Promise.all(["royal-enfield-himalayan-450", "ktm-390-adventure"].map(get));
  return {
    kind: "news", when: "now", slug: "triumph-tiger-900-2027-india-prices-gt-gt-pro-rally-pro",
    title: "2027 Triumph Tiger 900 India Prices Announced: From ₹14.75 Lakh, More Power and Radar Tech",
    excerpt: "Triumph has priced the updated Tiger 900 GT, GT Pro and Rally Pro at ₹14.75-17.95 lakh. The 888cc triple now makes 109 hp, and the Pro models get radar-based rider aids.",
    tags: ["Triumph", "Tiger 900", "adventure bike", "motorcycle"], cover: null,
    content: `
<p>Triumph has announced Indian prices for the updated 2027 Tiger 900 range, starting at <strong>₹14.75 lakh</strong> (ex-showroom). There are three versions: the road-focused GT and GT Pro, and the off-road Rally Pro. Triumph has not yet said when bookings or deliveries start in India; the bikes reach UK dealers in February 2027.</p>
<h2>Prices (ex-showroom)</h2>
${table(["Variant", "Price", "Kerb weight"], [["Tiger 900 GT", "₹14.75 lakh", "219 kg"], ["Tiger 900 GT Pro", "₹16.95 lakh", "222 kg"], ["Tiger 900 Rally Pro", "₹17.95 lakh", "228 kg"]])}
<p>These prices are for the base colours. Other colours add ₹25,000, and matt green adds ₹40,000.</p>
<h2>What's new</h2>
<ul>
<li>888cc three-cylinder engine with 109 hp at 9,750 rpm and 93 Nm at 6,750 rpm</li>
<li>7-inch TFT display with wireless Android Auto and Apple CarPlay</li>
<li>Radar-based rider aids on the Pro models: adaptive cruise control, blind-spot warning and forward collision warning</li>
<li>Electronically adjustable rear suspension on the Pro models</li>
<li>21-inch front wheel on the Rally Pro for off-road riding; 20-litre fuel tank on all three</li>
</ul>
<p>At this price, the Tiger 900 sits well above India's popular adventure bikes such as the ${a(himalayan, "Royal Enfield Himalayan 450")}${ktm ? ` and ${a(ktm, "KTM 390 Adventure")}` : ""}. Its real rivals are the BMW F 900 GS and Ducati DesertX.</p>
<p>Planning to buy a premium bike in Hyderabad? Telangana charges 18% life tax on two-wheelers above ₹2 lakh, so expect to pay about ₹2.7 lakh in tax on the GT alone, before insurance and registration.</p>
${src([AR("2027 Triumph Tiger 900 range launched from Rs 14.75 lakh (16 Dec 2026)", "https://www.autocarindia.com/bike-news/2027-triumph-tiger-900-range-revealed-441590"), RL("Updated Triumph Tiger 900 debuts – new tech, ADAS, more power (16 Dec 2026)", "https://www.rushlane.com/updated-triumph-tiger-900-debuts-new-tech-adas-more-power-12563512.html")])}`,
  };
}

async function tvsColours(): Promise<Post> {
  const [ronin, iqube] = await Promise.all(["tvs-ronin", "tvs-iqube"].map(get));
  return {
    kind: "news", when: "now", slug: "tvs-ronin-pangong-teal-apache-rtx-dolomite-beige-motosoul-2026",
    title: "TVS Ronin and Apache RTX Get New Colours at MotoSoul 2026; TR 300R Rally Bike Revealed",
    excerpt: "TVS has launched a Pangong Teal Ronin at ₹1.66 lakh and a Dolomite Beige Apache RTX at ₹2.22 lakh at MotoSoul 6.0 in Goa, and showed the TR 300R race bike.",
    tags: ["TVS", "Ronin", "Apache RTX", "MotoSoul", "new colours"], cover: cover(ronin), vehicleId: ronin?.id,
    content: `
<p>TVS used the first day of its MotoSoul 6.0 festival in Goa to launch two new colours and show a rally bike.</p>
<h2>New colours and prices (ex-showroom)</h2>
${table(["Model", "New colour", "Price", "Premium over other colours"], [["TVS Ronin (top variant)", "Pangong Teal", "₹1,65,670", "₹670"], ["TVS Apache RTX 300", "Dolomite Beige", "₹2,21,500", "₹2,500"]])}
<p>The Apache RTX also gets a front beak and a USB charger with the new colour. Mechanically, both bikes are unchanged.</p>
<h2>TR 300R race bike</h2>
<p>TVS also revealed the TR 300R, a competition-only rally bike based on the Apache RTX 300. Its engine makes a claimed 42.5 hp and 32.2 Nm, up from 36 hp and 28.5 Nm on the road bike, and it weighs around 140 kg. It is not for sale to the public.</p>
<p>TVS also showed a new top version of the ${a(iqube, "iQube")} electric scooter with Android Auto; its price has not been announced.</p>
${ronin ? `<p>See the ${a(ronin, "TVS Ronin's variants and specs")} or its <a href="${hyd(ronin)}">on-road price in Hyderabad</a>.</p>` : ""}
${src([RL("TVS Ronin Pangong Teal, Apache RTX Dolomite Beige launched from Rs 1.66 lakh (13 Dec 2026)", "https://www.rushlane.com/tvs-ronin-pangong-teal-apache-rtx-dolomite-beige-launch-12563370.html"), AR("TVS TR 300R revealed, Apache RTX 300 and Ronin get new colours (14 Dec 2026)", "https://www.autocarindia.com/bike-news/tvs-tr300r-revealed-apache-rtx-300-and-ronin-get-new-colours-441571")])}`,
  };
}

async function tromox(): Promise<Post> {
  return {
    kind: "news", when: "now", slug: "tromox-mc10-electric-dirt-bike-launched-price-range",
    title: "Tromox MC10 Electric Dirt Bike Launched at ₹2.5 Lakh: Up to 140 km Range",
    excerpt: "The Tromox MC10 is an off-road-only electric dirt bike with an 11 kW motor and one or two removable batteries, priced at ₹2.5-3 lakh. Deliveries start in January 2027.",
    tags: ["Tromox", "MC10", "electric bike", "dirt bike", "off-road"], cover: null,
    content: `
<p>Tromox has launched the MC10 electric dirt bike in India at an introductory <strong>₹2,49,999</strong> (ex-showroom) with one battery, or <strong>₹2,99,999</strong> with two. Bookings cost ₹9,999, and deliveries start in the first week of January 2027 through more than 22 MotoHaus outlets.</p>
<p><strong>Important:</strong> the MC10 is <strong>not road-legal</strong> in India. It is meant for private off-road tracks and trails and can't be registered for use on public roads.</p>
<h2>Specifications</h2>
${table(["", "Single battery", "Dual battery"], [["Price (ex-showroom)", "₹2,49,999", "₹2,99,999"], ["Battery", "72V 29Ah removable", "about 4.18 kWh"], ["Claimed range", "up to 70 km", "up to 140 km"]])}
<ul>
<li>11 kW (about 15 PS) peak motor and 320 Nm of torque at the wheel, chain drive</li>
<li>90 km/h top speed</li>
<li>About 6 hours to charge the dual-battery version on a 10A charger</li>
<li>Optional fully adjustable Trail-X suspension for ₹25,000</li>
<li>Warranty: 1 year/25,000 km on the bike, 3 years/25,000 km on the battery</li>
</ul>
<p>Looking for an electric two-wheeler you can ride on the road? Browse <a href="/ev">electric bikes and scooters</a> instead.</p>
${src([RL("Tromox MC10 electric dirt bike launch price Rs 2.5 lakh (11 Dec 2026)", "https://www.rushlane.com/tromox-mc10-electric-dirt-bike-launch-price-rs-2-5-lakh-12563318.html")])}`,
  };
}

async function qc3(): Promise<Post> {
  const [activaE, iqube, chetak] = await Promise.all(["honda-activa-e", "tvs-iqube", "bajaj-chetak"].map(get));
  return {
    kind: "news", when: "now", slug: "honda-qc3-electric-scooter-reaches-showrooms-deliveries-soon",
    title: "Honda QC3 Electric Scooter Reaches Showrooms: ₹1.35 Lakh, 145 km Range, Deliveries Soon",
    excerpt: "Honda's QC3 electric scooter has started arriving at dealers ahead of deliveries. It costs ₹1.35 lakh, has a 3 kWh battery and a certified 145 km range.",
    tags: ["Honda", "QC3", "electric scooter", "EV"], cover: null,
    content: `
<p>The Honda QC3 electric scooter, launched in September at <strong>₹1.35 lakh</strong> (ex-showroom, Delhi), has started arriving at dealerships. Deliveries are expected soon, though Honda has not given a date. Bookings cost ₹5,000.</p>
<p>The first cities are Delhi, Agra, Cuttack, Surat and Kollam. <strong>Hyderabad is not on the first list</strong>, so buyers here will have to wait for a wider rollout.</p>
<h2>Specifications</h2>
<ul>
<li><strong>Battery:</strong> 3 kWh, fixed (not removable)</li>
<li><strong>Range:</strong> 145 km certified (Honda's brochure quotes 151 km in Econ mode)</li>
<li><strong>Motor:</strong> 4 kW peak hub motor, 68 km/h top speed</li>
<li><strong>Charging:</strong> 950 W portable charger, 0-80% in 2 hours 40 minutes, full in about 4 hours</li>
<li><strong>Practicality:</strong> 32-litre under-seat storage, smart key, 770 mm seat height, 114 kg</li>
<li><strong>Display:</strong> 5-inch TFT with RoadSync navigation</li>
<li><strong>Warranty:</strong> 3 years or 50,000 km</li>
</ul>
<h2>Rivals</h2>
<p>The QC3 goes up against the ${a(chetak, "Bajaj Chetak")} and ${a(iqube, "TVS iQube")}, India's two best-selling electric scooters. Honda also sells the ${a(activaE, "Activa e:")}, which uses swappable batteries.</p>
<p>See our <a href="/blog/top-10-best-selling-electric-scooters-india-november-2026">top 10 electric scooters for November</a> to see what's selling.</p>
${src([RL("Honda QC3 electric scooter reach showroom – deliveries soon (16 Dec 2026)", "https://www.rushlane.com/honda-qc3-electric-scooter-reach-showroom-deliveries-soon-12563539.html")])}`,
  };
}

async function mahindraSales(): Promise<Post> {
  const [scorpio, xuv3xo, bolero, xuv7xo, roxx, thar, xev9s, xev9e, be6] = await Promise.all(
    ["mahindra-scorpio-n", "mahindra-xuv-3xo", "mahindra-bolero", "mahindra-xuv-7xo", "mahindra-thar-roxx", "mahindra-thar", "mahindra-xev-9s", "mahindra-xev-9e", "mahindra-be-6"].map(get));
  const row = (v: Veh | null, name: string, units: number) => [a(v, name), units.toLocaleString("en-IN")];
  return {
    kind: "news", when: "now", slug: "mahindra-sales-november-2026-model-wise-scorpio-xuv-3xo-thar",
    title: "Mahindra Sales November 2026: Scorpio Leads, Electric SUVs Up 159%",
    excerpt: "Mahindra sold 56,424 SUVs in November 2026. The Scorpio family led with 14,135 units, and its electric SUVs grew 159% year on year to 7,092 units.",
    tags: ["Mahindra", "sales", "November 2026", "Scorpio", "XUV 3XO"], cover: cover(scorpio), vehicleId: scorpio?.id,
    content: `
<p>Mahindra sold <strong>56,424 SUVs</strong> in India in November 2026, almost the same as a year ago (up 0.2%) but 23% lower than October's festive-season total of 73,338. The standout was its electric range, which grew <strong>159%</strong> year on year to 7,092 units.</p>
<h2>Model-wise sales, November 2026</h2>
${table(["Model", "Units"], [row(scorpio, "Scorpio (N and Classic)", 14135), row(xuv3xo, "XUV 3XO", 9749), row(bolero, "Bolero family", 8116), row(xuv7xo, "XUV 7XO", 7689), row(roxx, "Thar Roxx", 5396), row(thar, "Thar (3-door)", 4226), row(xev9s, "XEV 9S", 3960), row(xev9e, "XEV 9e", 1646), row(be6, "BE 6", 1486)])}
<h2>What stands out</h2>
<p>The Scorpio is still Mahindra's best-seller by a clear margin, with the compact XUV 3XO second. Together, the two Thars sold 9,622 units, more than the Bolero. The XEV 9S, Mahindra's three-row electric SUV, outsold the XEV 9e and BE 6 combined.</p>
<p>The XEV 9e has just been updated as the Stiluxe with a bigger battery. Read the <a href="/news/mahindra-xev-9e-stiluxe-launched-price-range">XEV 9e Stiluxe launch details</a>.</p>
<p><strong>Buying a Mahindra EV in Hyderabad?</strong> Telangana's road-tax waiver on electric vehicles is due to end on 31 December 2026. <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">Here's how much it could add</a>.</p>
${src([RL("Mahindra sales breakup Nov 2026 (16 Dec 2026)", "https://www.rushlane.com/mahindra-sales-breakup-nov-2026-scorpio-xuv-3xo-bolero-xuv7xo-12563519.html")])}`,
  };
}

// ───────────────────────────── TOP 10 ─────────────────────────────

type TopRow = { rank: number; name: string; slug: string | null; units: number; note: string };

async function topTen(rows: TopRow[]) {
  let html = table(["Rank", "Model", "Units sold"], rows.map((r) => [r.rank, r.name, r.units.toLocaleString("en-IN")]));
  let coverImg: string | null = null;
  let firstId: string | undefined;
  for (const r of rows) {
    const v = r.slug ? await get(r.slug) : null;
    if (v && !coverImg) { coverImg = cover(v); firstId = v.id; }
    html += `<h2>${r.rank}. ${v ? `<a href="${url(v)}">${r.name}</a>` : r.name}: ${r.units.toLocaleString("en-IN")} units</h2>`;
    const img = cover(v);
    if (v && img) html += `<figure><img src="${img}" alt="${v.brand.name} ${v.name}" loading="lazy" /></figure>`;
    html += `<p>${r.note}</p>`;
    if (v?.priceMin) {
      html += `<p><strong>Price:</strong> from ${L(v.priceMin)} (ex-showroom) · about ${rupees(onroad(v, v.priceMin))} on-road in Hyderabad · <a href="${hyd(v)}">see the breakdown</a></p>`;
    }
  }
  return { html, coverImg, firstId };
}

async function top10TwoWheelers(): Promise<Post> {
  const t = await topTen([
    { rank: 1, name: "Hero Splendor", slug: "hero-motocorp-splendor-plus", units: 334801, note: "The Splendor outsold the next model by more than 42,000 units. Its 97cc engine is simple, cheap to run and easy to get serviced in any town, which keeps it on top month after month." },
    { rank: 2, name: "Honda Activa", slug: "honda-activa-110", units: 292186, note: "India's favourite scooter, sold in 110 and 125 versions. Families like its reliability, comfortable seat and strong resale value." },
    { rank: 3, name: "Honda Shine", slug: "honda-shine-125", units: 160460, note: "These figures combine the Shine 100 and the Shine 125. The 125 is one of the smoothest commuters in its class; the 100 takes on the Splendor on price." },
    { rank: 4, name: "TVS Jupiter", slug: "tvs-jupiter", units: 130814, note: "A practical family scooter with a big floorboard and useful storage, and the closest challenger to the Activa." },
    { rank: 5, name: "Bajaj Pulsar", slug: "bajaj-pulsar-150", units: 80761, note: "Sales cover the whole Pulsar family, from the 125 to the NS400Z. It remains the default choice for young riders who want a sportier bike than a commuter." },
    { rank: 6, name: "Hero HF Deluxe", slug: "hero-motocorp-hf-deluxe", units: 80383, note: "One of the cheapest motorcycles on sale, with excellent fuel economy. It is very popular in smaller towns and as a delivery bike." },
    { rank: 7, name: "Suzuki Access", slug: "suzuki-access-125", units: 64352, note: "A 125cc scooter known for its refined engine and good mileage. It's a strong pick if you want more performance than a 110." },
    { rank: 8, name: "Bajaj Chetak", slug: "bajaj-chetak", units: 56688, note: "The only electric scooter in the top 10, and India's best-selling electric two-wheeler. It is solidly built and has a wide service network." },
    { rank: 9, name: "TVS Apache", slug: "tvs-apache-rtr-160-4v", units: 51366, note: "Sales cover all Apache models, from the RTR 160 to the RR 310. The 160 4V is the most popular, thanks to sharp handling and lots of features." },
    { rank: 10, name: "TVS XL100", slug: null, units: 44416, note: "A no-frills moped that can carry heavy loads. It is a workhorse for small traders and rural buyers." },
  ]);
  return {
    kind: "blog", when: 1, slug: "top-10-best-selling-two-wheelers-india-november-2026",
    title: "Top 10 Best-Selling Two-Wheelers in India: November 2026",
    excerpt: "The Hero Splendor was India's best-selling two-wheeler again in November 2026 with 3.35 lakh units, ahead of the Honda Activa and Honda Shine. Here's the full top 10 with prices.",
    tags: ["Top 10", "best-selling two-wheelers", "November 2026", "sales"], cover: t.coverImg, vehicleId: t.firstId,
    content: `
<p>India's two-wheeler makers sold <strong>19,48,757 units</strong> in November 2026, almost the same as November 2025 (down 0.3%). After the festive rush in October, commuter bikes and family scooters still dominated, and only one electric scooter made the top 10.</p>
${t.html}
<h2>What this means for buyers</h2>
<p>Popular commuters like the Splendor, Shine and Activa rarely carry big discounts, but they're easy to finance, cheap to maintain and hold their resale value well. Many brands raise prices in January, so a December invoice can save you a little.</p>
<p>Also note a draft government rule that would make <a href="/news/abs-two-helmets-mandatory-two-wheelers-april-2028-draft-rule">ABS mandatory on all new two-wheelers from April 2028</a>. When it arrives, it is likely to make 100-125cc models more expensive.</p>
<p>Not sure which one suits you? <a href="/bikes/compare">Compare bikes side by side</a> or <a href="/test-drive">book a free test ride</a>.</p>
${src([RL("Top 10 two wheelers Nov 2026 (15 Dec 2026)", "https://www.rushlane.com/top-10-two-wheelers-nov-2026-splendor-activa-shine-jupiter-pulsar-12563504.html")])}`,
  };
}

async function top10EScooters(): Promise<Post> {
  const t = await topTen([
    { rank: 1, name: "Bajaj Chetak", slug: "bajaj-chetak", units: 56688, note: "Bajaj's metal-bodied Chetak led the market again. Buyers trust the brand's service network, and there's a version for most budgets." },
    { rank: 2, name: "TVS iQube", slug: "tvs-iqube", units: 43025, note: "The iQube comes in several battery sizes, from city-only versions to long-range ones. It's comfortable, well finished and backed by TVS dealers." },
    { rank: 3, name: "Hero Vida", slug: "hero-motocorp-vida-v2", units: 24708, note: "Vida's removable batteries mean you can charge them indoors, which helps if you live in an apartment without a parking charger." },
    { rank: 4, name: "Ather Rizta", slug: "ather-rizta", units: 20759, note: "Ather's family scooter has a big seat, plenty of storage and the brand's excellent software. It is Ather's best-seller." },
    { rank: 5, name: "TVS Orbiter", slug: null, units: 14185, note: "TVS's more affordable electric scooter, aimed at buyers switching from petrol 110cc scooters." },
    { rank: 6, name: "Ampere Magnus", slug: null, units: 10852, note: "A low-cost, practical scooter from Greaves Electric that is popular with budget buyers." },
    { rank: 7, name: "River Indie", slug: null, units: 7387, note: "An SUV-style scooter with a large floorboard and lots of storage. River is a newer brand that is expanding steadily." },
    { rank: 8, name: "Ather 450", slug: "ather-450x", units: 7039, note: "Ather's sporty scooter, quick and fun to ride, for buyers who care more about performance than practicality." },
    { rank: 9, name: "Ather Konarc", slug: null, units: 6175, note: "Ather's newest and most affordable model, built to reach buyers who found the 450 and Rizta too expensive." },
    { rank: 10, name: "Honda QC1", slug: null, units: 1490, note: "Honda's entry-level electric scooter for short city trips. The new, longer-range <a href=\"/news/honda-qc3-electric-scooter-reaches-showrooms-deliveries-soon\">QC3</a> is about to reach buyers." },
  ]);
  return {
    kind: "blog", when: 2, slug: "top-10-best-selling-electric-scooters-india-november-2026",
    title: "Top 10 Best-Selling Electric Scooters in India: November 2026",
    excerpt: "Electric scooter sales grew 59% to 1.97 lakh units in November 2026. The Bajaj Chetak led, ahead of the TVS iQube and Hero Vida. Full top 10 with Hyderabad on-road prices.",
    tags: ["Top 10", "electric scooters", "November 2026", "EV", "sales"], cover: t.coverImg, vehicleId: t.firstId,
    content: `
<p>Indians bought <strong>1,97,297 electric scooters</strong> in November 2026, up <strong>59%</strong> on last year. Electric models now make up 23% of all scooter sales, nearly one in four. Bajaj, TVS, Hero and Ather together took the top four places.</p>
${t.html}
<h2>What this means for Hyderabad buyers</h2>
<p>Telangana currently charges no life tax or registration fee on electric two-wheelers, but that waiver is due to end on <strong>31 December 2026</strong>. If it isn't extended, a ₹1.2 lakh scooter would pay 15% life tax, around ₹18,000 more. Registering before the end of the month makes a real difference. <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">Read our guide to the EV tax deadline</a>.</p>
<p><a href="/ev">Browse all electric scooters</a> or <a href="/test-drive">book a free test ride</a>.</p>
${src([RL("Top 10 electric scooters Nov 2026 (16 Dec 2026)", "https://www.rushlane.com/top-10-electric-scooters-nov-2026-chetak-iqube-vida-rizta-orbiter-12563557.html")])}`,
  };
}

(async () => {
  const posts = [await virtus(), await marutiHike(), await absRule(), await tiger900(), await tvsColours(), await tromox(), await qc3(), await mahindraSales(), await top10TwoWheelers(), await top10EScooters()];
  // Scheduled blogs: when=1 → 18 Dec 09:30 IST, when=2 → 19 Dec 09:30 IST.
  const base = new Date("2026-12-17T04:00:00Z");
  const only = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;
  for (const p of posts) {
    if (only && !only.has(p.slug)) continue;
    const publishedAt = p.when === "now" ? new Date() : new Date(base.getTime() + p.when * 86400000);
    const model = p.kind === "news" ? prisma.news : prisma.blog;
    const exists = await (model as typeof prisma.blog).findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = p.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    const links = [...p.content.matchAll(/<a href="(\/[^"]+)">/g)].length;
    console.log(`${exists ? "SKIP (exists)" : APPLY ? "create" : "would create"} | ${p.kind} | ${publishedAt.toISOString().slice(0, 16)}Z | ${words} words | links:${links} | cover:${p.cover ? "y" : "n"} | /${p.kind}/${p.slug}`);
    if (exists || !APPLY) continue;
    const data = { title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content.trim(), coverImage: p.cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED" as const, publishedAt, vehicleId: p.vehicleId };
    if (p.kind === "news") await prisma.news.create({ data: { ...data, type: "news", brandId: p.brandId } });
    else await prisma.blog.create({ data: { ...data, type: "guide" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
})().finally(() => prisma.$disconnect());
