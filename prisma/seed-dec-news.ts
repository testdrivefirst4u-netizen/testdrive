// December 2026 news + blogs. Launch facts come from manufacturer launch reports (sources linked in each
// article); catalogue prices/specs and Hyderabad on-road figures are pulled from the database at run time
// so they match the vehicle and Hyderabad pages. Skips slugs that already exist. Dry run by default.
// Usage: npx tsx --env-file .env prisma/seed-dec-news.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { formatPrice } from "../lib/price";
import { vehicleTypeToPath } from "../lib/indexnow";
import { onRoadHyderabad, kindForType } from "../lib/onroad-telangana";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const AFTER_WAIVER = new Date("2027-01-05T00:00:00+05:30");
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
const onroad = (v: Veh, ex: number, now?: Date) => onRoadHyderabad(ex, kindForType(v.type), { electric: ev(v), engine: v.engine, now }).total;

async function spec(v: Veh, item: string) {
  const r = await prisma.vehicleSpecValue.findFirst({ where: { specItem: { name: item }, vehicleSpecGroup: { vehicleId: v.id } }, select: { value: true } });
  return r?.value ?? "—";
}

type Post = { kind: "news" | "blog"; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; content: string; vehicleId?: string; brandId?: string; when: "now" | number };

// ───────────────────────────── NEWS ─────────────────────────────

async function hondaAlpha(): Promise<Post> {
  const v = await get("honda-alpha");
  const [creta, be6, curvv, evitara] = await Promise.all(["hyundai-creta-electric", "mahindra-be-6", "tata-curvv-ev", "maruti-suzuki-e-vitara"].map(get));
  const core = 1_899_000;
  const now = v ? onroad(v, core) : null;
  const jan = v ? onroad(v, core, AFTER_WAIVER) : null;
  return {
    kind: "news", when: "now", slug: "honda-alpha-launched-price-range-features-hyderabad",
    title: "Honda Alpha Launched at ₹18.99 Lakh: Prices, 502 km Range and Hyderabad On-Road Cost",
    excerpt: "Honda's first electric car for India, the Alpha midsize SUV, starts at ₹18.99 lakh with a 51.3 kWh battery and 502 km ARAI range. Deliveries begin in January 2027.",
    tags: ["Honda", "Honda Alpha", "electric SUV", "EV launch", "Hyderabad"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Honda has launched the ${a(v, "Alpha")}, its first electric car for India, at an introductory price of <strong>₹18.99 lakh</strong> (ex-showroom). The midsize electric SUV is built at Honda's Tapukara plant in Rajasthan. Bookings are open and deliveries start in <strong>January 2027</strong>.</p>
<h2>Honda Alpha price</h2>
${table(["Variant", "Ex-showroom", "With battery rental (BaaS)"], [["Core", "₹18.99 lakh", "₹10.89 lakh + ₹3.89/km"], ["Pro", "₹19.99 lakh", "₹11.89 lakh + ₹3.89/km"], ["Ultra", "₹20.99 lakh", "₹12.89 lakh + ₹3.89/km"]])}
<p>With Battery-as-a-Service (BaaS), you buy the car without the battery and pay ₹3.89 for every kilometre you drive instead.</p>
<h2>Battery, range and charging</h2>
<ul>
<li><strong>Battery:</strong> 51.3 kWh LFP, liquid-cooled</li>
<li><strong>Claimed range:</strong> 502 km (ARAI)</li>
<li><strong>Motor:</strong> single front motor, 165 hp and 196 Nm</li>
<li><strong>DC fast charging:</strong> 90 kW, 15–80% in about 32 minutes</li>
<li><strong>Home charging:</strong> 3.3 kW portable charger included; 7.4 kW and 11 kW wall boxes optional</li>
</ul>
<h2>Features</h2>
<p>Every Alpha gets a 12.9-inch touchscreen, a 10.25-inch digital driver display, six airbags and ADAS. The Pro adds a 360-degree camera; the top Ultra adds ventilated front seats and a powered tailgate. Three years of Honda Connect are included.</p>
<h2>Rivals</h2>
<p>The Alpha takes on the ${a(creta)}, ${a(be6)}, ${a(curvv)} and ${a(evitara)}. See how they compare on price, battery and range in our <a href="/compare">comparison tool</a>.</p>
${now && jan ? `<h2>Honda Alpha on-road price in Hyderabad</h2>
<p>Telangana currently charges no life tax or registration fee on electric vehicles, but that waiver is due to end on <strong>31 December 2026</strong>. Because Alpha deliveries only begin in January, most buyers will register after the deadline. If the waiver is not extended, the base Alpha Core costs about <strong>${rupees(jan)}</strong> on-road in Hyderabad instead of about ${rupees(now)}, a difference of roughly ${rupees(jan - now)}. <a href="${hyd(v!)}">See the full Honda Alpha Hyderabad price breakdown</a>.</p>` : ""}
<p><a href="/test-drive">Book a free test drive</a> once dealer demo cars arrive.</p>
${src([["Autocar India, Honda Alpha launched at Rs 18.99 lakh (2 Dec 2026)", "https://www.autocarindia.com/car-news/honda-alpha-launched-at-rs-19-lakh-441472"]])}`,
  };
}

async function hycross(gslf: string): Promise<Post> {
  const v = await get("toyota-innova-hycross");
  return {
    kind: "news", when: "now", slug: "toyota-innova-hycross-facelift-launched-price-changes",
    title: "Toyota Innova Hycross Facelift Launched: Hybrid Now Much Cheaper, New Design and Features",
    excerpt: "The updated Innova Hycross starts at ₹19.59 lakh for the petrol and brings a new entry-level strong-hybrid G-SLF variant, plus a fresh face and a 12.3-inch touchscreen.",
    tags: ["Toyota", "Innova Hycross", "MPV", "hybrid", "facelift"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Toyota has launched the facelifted ${a(v, "Innova Hycross")} MPV. The petrol version starts at <strong>₹19.59 lakh</strong> (ex-showroom), and the biggest news is a cheaper way into the strong hybrid: a new <strong>G-SLF</strong> hybrid variant at ${gslf}, well below the old entry hybrid (the VX, last at ₹26.76 lakh).</p>
<h2>Innova Hycross facelift price (ex-showroom)</h2>
${table(["Variant", "Petrol", "Strong hybrid"], [["G-SLF", "—", gslf], ["GX (7/8-seat)", "₹19.59 / ₹19.64 lakh", "₹23.99 / ₹24.04 lakh"], ["VX (7/8-seat)", "—", "₹28.79 / ₹28.84 lakh"], ["ZX", "—", "₹31.99 lakh"]])}
<h2>What's new</h2>
<ul>
<li>New LED projector headlamps and DRLs, a squarer grille and revised tail-lights</li>
<li>Soft-touch dashboard, 12.3-inch touchscreen and 12.3-inch driver display</li>
<li>Rear tray tables and ambient lighting</li>
<li>Six airbags, ADAS, 360-degree camera and tyre-pressure monitoring</li>
</ul>
<h2>Engines</h2>
<p>The strong hybrid pairs a 2.0-litre petrol engine with an electric motor for 197 hp and 206 Nm through an e-CVT, and can run on E20 to E85 fuel. Toyota claims 22.58 km/l on E20. The petrol-only GX makes 173 hp with a CVT.</p>
<p>Warranty is 3 years/1,00,000 km (extendable to 5 years/2,20,000 km), and the hybrid battery is covered for 8 years/1,60,000 km.</p>
${v ? `<p>Check the <a href="${url(v)}">full variant list and specs</a> or the <a href="${hyd(v)}">Innova Hycross on-road price in Hyderabad</a>.</p>` : ""}
${src([["Autocar India, Toyota Innova Hycross facelift launched at Rs 19.59 lakh (25 Nov 2026)", "https://www.autocarindia.com/car-news/toyota-innova-hycross-facelift-launched-at-rs-1959-lakh-441417"]])}`,
  };
}

async function xev9e(): Promise<Post> {
  const v = await get("mahindra-xev-9e");
  const be6 = await get("mahindra-be-6");
  return {
    kind: "news", when: "now", slug: "mahindra-xev-9e-stiluxe-launched-price-range",
    title: "Mahindra XEV 9e Stiluxe Launched at ₹22.75 Lakh: New 70 kWh Battery, Up to 676 km Range",
    excerpt: "Mahindra has updated and renamed the XEV 9e as the Stiluxe, dropping the 59 kWh battery for a new 70 kWh pack and adding a Gemini-based assistant. Deliveries begin January 2027.",
    tags: ["Mahindra", "XEV 9e", "electric SUV", "EV"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Mahindra has launched the ${a(v, "XEV 9e Stiluxe")}, an updated and renamed version of its flagship electric coupe-SUV, from <strong>₹22.75 lakh</strong> (ex-showroom). The 59 kWh battery is gone; buyers now choose between a new 70 kWh pack and the existing 79 kWh pack. Order books are open and deliveries start in January 2027.</p>
<h2>XEV 9e Stiluxe price (ex-showroom)</h2>
${table(["Variant", "70 kWh", "79 kWh"], [["One", "₹22.75 lakh", "₹23.85 lakh"], ["Two", "₹25.50 lakh", "₹26.60 lakh"], ["Three", "₹27.45 lakh", "₹28.55 lakh"], ["Four", "₹29.35 lakh", "₹30.45 lakh"]])}
<p>The entry price is ₹85,000 higher than before, while the top variant is ₹5,000 cheaper. With battery rental, prices start at ₹13.65 lakh plus ₹3.75/km.</p>
<h2>Battery and range</h2>
${table(["", "70 kWh", "79 kWh"], [["Claimed range (MIDC)", "626 km", "676 km"], ["Power / torque", "245 hp / 360 Nm", "286 hp / 380 Nm"], ["DC fast charging", "160 kW", "180 kW"], ["20–80% charge", "about 20 min", "about 20 min"]])}
<h2>New features</h2>
<p>A Gemini-based voice assistant, Dolby Vision, ventilated rear seats, a rear wireless charger, a powered co-driver seat with Boss Mode, a 16-speaker Harman Kardon system with Dolby Atmos, an AR head-up display, a 540-degree camera and Level 2+ ADAS. There's a new tan-and-black cabin, new 19-inch alloys and two new colours, Blu Velluto and Graphite Storm.</p>
<p>Want something smaller? The ${a(be6)} uses the same platform from a lower price.</p>
${v ? `<p><strong>Buying in Hyderabad?</strong> Deliveries start after Telangana's EV road-tax waiver is due to end on 31 December 2026. <a href="${hyd(v)}">See the XEV 9e on-road price in Hyderabad</a>.</p>` : ""}
${src([["Autocar India, Mahindra XEV 9e Stiluxe launched at Rs 22.75 lakh (8 Dec 2026)", "https://www.autocarindia.com/car-news/mahindra-xev-9e-stiluxe-launched-at-rs-2275-lakh-441526"]])}`,
  };
}

async function combat(): Promise<Post> {
  const v = await get("jsw-combat");
  const est = v ? onroad(v, 4_099_000) : null;
  return {
    kind: "news", when: "now", slug: "jsw-combat-phev-suv-launched-price-range",
    title: "JSW Combat Plug-in Hybrid SUV Launched at ₹40.99 Lakh: 359 hp, 89 km Electric Range",
    excerpt: "JSW Motors enters the car market with the Combat, a plug-in hybrid SUV with 359 hp, an 89 km electric-only range and over 1,100 km total range. Deliveries from mid-January 2027.",
    tags: ["JSW", "JSW Combat", "plug-in hybrid", "PHEV", "SUV"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>JSW Motors has entered India's passenger car market with the ${a(v, "Combat")}, a five-seat plug-in hybrid SUV priced from <strong>₹40.99 lakh</strong> (introductory, ex-showroom). It is based on the Jetour T2 and is assembled at JSW's plant in Chhatrapati Sambhajinagar, Maharashtra.</p>
<h2>JSW Combat price</h2>
${table(["Variant", "Ex-showroom"], [["JX5", "₹40.99 lakh"], ["JX7", "₹42.99 lakh"]])}
<h2>Powertrain and range</h2>
<ul>
<li>1.5-litre turbo-petrol engine plus two electric motors and an 18.4 kWh LFP battery</li>
<li>359 hp and 590 Nm combined, front-wheel drive through a 3-speed hybrid transmission</li>
<li>0–100 km/h in a claimed 9.5 seconds</li>
<li>89 km electric-only range (ARAI); over 1,100 km with a full tank and charge</li>
<li>DC charging 30–80% in about 20 minutes on a 60 kW charger; 3.3 kW portable charger included</li>
</ul>
<h2>Features</h2>
<p>A 15.6-inch touchscreen, 10.25-inch driver display, wireless Android Auto and Apple CarPlay, dual-zone climate control, a 540-degree camera and six airbags on both trims. The JX7 adds a panoramic sunroof, 12-speaker Sony audio, a dashcam and Level 2+ ADAS. It measures 4,785 mm long with a 2,800 mm wheelbase and a 580-litre boot. Warranty is 5 years/1,50,000 km.</p>
<h2>When can you drive it?</h2>
<p>Test drives begin on 21 December 2026 and deliveries from mid-January 2027. The Combat has not yet been crash-tested by Bharat NCAP.</p>
${est ? `<p><strong>Hyderabad buyers note:</strong> plug-in hybrids are not covered by Telangana's EV tax waiver, so the Combat pays the full 20% life tax. Expect about ${rupees(est)} on-road for the JX5. <a href="${hyd(v!)}">See the breakdown</a>.</p>` : ""}
${src([["Autocar India, JSW Combat PHEV SUV launched at Rs 40.99 lakh (3 Dec 2026)", "https://www.autocarindia.com/car-news/jsw-combat-launched-at-rs-4099-lakh-441491"]])}`,
  };
}

async function glcElectric(): Promise<Post> {
  const v = await get("mercedes-benz-glc-electric");
  const [ix, ev6, mini] = await Promise.all(["bmw-ix1", "kia-ev6", "mini-cooper-electric"].map(get));
  return {
    kind: "news", when: "now", slug: "mercedes-benz-glc-electric-launched-price-range-india",
    title: "Mercedes-Benz GLC Electric Launched at ₹78.5 Lakh: 711 km Range, 800V Charging, Made in India",
    excerpt: "The all-electric GLC arrives in a single GLC 400 4MATIC version at an introductory ₹78.5 lakh, with a 94 kWh battery, 711 km WLTP range and 330 kW DC charging. It is assembled at Chakan.",
    tags: ["Mercedes-Benz", "GLC Electric", "electric SUV", "luxury EV", "EV launch"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Mercedes-Benz India has launched the <strong>GLC Electric</strong> at an introductory price of <strong>₹78.5 lakh</strong> (ex-showroom, all-India). It comes in one version, the GLC 400 4MATIC, and is assembled locally at the company's Chakan plant near Pune. Mercedes says early allocations are sold out until March 2027.</p>
<h2>Battery, range and performance</h2>
${table(["", "GLC 400 4MATIC"], [["Price (ex-showroom)", "₹78.5 lakh (introductory)"], ["Battery", "94 kWh"], ["Claimed range", "711 km (WLTP)"], ["Motors / drive", "Two motors, all-wheel drive"], ["Power / torque", "about 490 hp / 800 Nm"], ["0–100 km/h", "4.3 seconds"], ["AC charging", "22 kW (standard)"], ["DC fast charging", "330 kW, 800-volt architecture"]])}
<p>The 800-volt system is the headline: on a fast enough charger, it can add range far quicker than most electric SUVs on sale in India today, although chargers above 150 kW are still rare here.</p>
<h2>Who it competes with</h2>
<p>The GLC Electric sits above luxury EVs such as the ${a(ix, "BMW iX1")} and ${a(ev6, "Kia EV6")}, and goes up against the BMW iX3 and Audi Q6 e-tron. If you want a smaller premium EV, the newly launched ${a(mini, "Mini Cooper SE")} costs about ₹25 lakh less.</p>
<h2>Buying in Hyderabad</h2>
<p>Telangana charges no life tax or registration fee on electric vehicles until 31 December 2026. With deliveries now allotted into 2027, most GLC Electric buyers will register after that date. If the waiver is not extended, a car at this price would pay the top 21% life-tax slab, which adds roughly ₹16.5 lakh to the on-road price. Read our guide to the <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">Telangana EV tax waiver deadline</a>.</p>
<p>We will add full variant details and the GLC Electric Hyderabad on-road price page once Mercedes-Benz publishes the official specification sheet.</p>
${src([["Autocar India, Mercedes-Benz GLC Electric launched at Rs 78.5 lakh (4 Nov 2026)", "https://www.autocarindia.com/car-news-amp/mercedes-benz-glc-electric-launched-at-rs-785-lakh-441238"]])}`,
  };
}

async function miniCooperSe(): Promise<Post> {
  const v = await get("mini-cooper-electric");
  const now = v ? onroad(v, 5_390_000) : null;
  const jan = v ? onroad(v, 5_390_000, AFTER_WAIVER) : null;
  return {
    kind: "news", when: "now", slug: "new-mini-cooper-se-launched-price-range-india",
    title: "New Mini Cooper SE Launched at ₹53.9 Lakh: 402 km Range, 218 hp, Paul Smith Edition",
    excerpt: "The new-generation electric Mini Cooper SE costs ₹53.9 lakh in Favoured trim, with a 54.2 kWh battery and 402 km WLTP range. A Paul Smith Edition costs ₹56.4 lakh.",
    tags: ["Mini", "Mini Cooper SE", "electric hatchback", "luxury EV", "EV launch"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Mini has launched the new-generation ${a(v, "Cooper SE")} electric hatchback in India at <strong>₹53.9 lakh</strong> (ex-showroom) in Favoured trim. A special <strong>Paul Smith Edition</strong>, styled by the British fashion designer, costs <strong>₹56.4 lakh</strong>.</p>
<h2>Mini Cooper SE price</h2>
${table(["Version", "Ex-showroom"], [["Cooper SE Favoured", "₹53.9 lakh"], ["Cooper SE Paul Smith Edition", "₹56.4 lakh"]])}
<h2>Battery, range and performance</h2>
<ul>
<li><strong>Battery:</strong> 54.2 kWh</li>
<li><strong>Claimed range:</strong> 402 km (WLTP)</li>
<li><strong>Motor:</strong> front-mounted, 218 hp and 330 Nm</li>
<li><strong>0–100 km/h:</strong> 6.7 seconds</li>
<li><strong>Charging:</strong> 11 kW AC; 95 kW DC, 10–80% in about 30 minutes</li>
<li><strong>Battery warranty:</strong> 8 years</li>
</ul>
<h2>Design and cabin</h2>
<p>The new Cooper keeps the classic round headlamps but has a cleaner, simpler body. Inside, almost every control has moved to a large round OLED touchscreen in the middle of the dashboard, with a knitted fabric dash and selectable 'experience modes' that change the screen, lighting and sounds.</p>
${v ? `<p>See the <a href="${url(v)}">full Mini Cooper SE specifications, colours and photos</a>.</p>` : ""}
${now && jan ? `<h2>Mini Cooper SE on-road price in Hyderabad</h2>
<p>Because Telangana does not charge life tax on electric cars until 31 December 2026, the Cooper SE costs about <strong>${rupees(now)}</strong> on-road in Hyderabad if registered this month. From January 2027, if the waiver is not extended, that rises to about ${rupees(jan)}. <a href="${hyd(v!)}">See the full breakdown</a>.</p>` : ""}
<p><a href="/test-drive">Book a test drive</a> to try it before you decide.</p>
${src([["Autocar India, New Mini Cooper SE launched at Rs 53.9 lakh (27 Nov 2026)", "https://www.autocarindia.com/car-news/new-mini-cooper-se-launched-at-rs-539-lakh-441433"]])}`,
  };
}

async function denzaD9(): Promise<Post> {
  const v = await get("denza-d9");
  const z9 = await get("denza-z9-gt");
  const now = v ? onroad(v, 9_000_000) : null;
  const jan = v ? onroad(v, 9_000_000, AFTER_WAIVER) : null;
  return {
    kind: "news", when: "now", slug: "denza-d9-electric-mpv-launched-price-range-india",
    title: "Denza D9 Electric MPV Launched at ₹90 Lakh: 7 Seats, 115 kWh Battery, 730 km Range",
    excerpt: "BYD's luxury brand Denza has entered India with the D9, a seven-seat electric MPV priced at ₹90 lakh, with a 115 kWh battery, 462 hp and Devialet audio. Bookings cost ₹10 lakh.",
    tags: ["Denza", "Denza D9", "BYD", "electric MPV", "luxury EV", "EV launch"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Denza, the luxury brand of BYD, has launched the ${a(v, "D9")} electric MPV in India at <strong>₹90 lakh</strong> (ex-showroom). It is a seven-seater aimed at buyers who would otherwise look at the Toyota Vellfire or Kia Carnival but want an electric car. Bookings are open with a deposit of <strong>₹10 lakh</strong>, and Denza showrooms are opening in major cities including Hyderabad.</p>
<h2>Key specifications</h2>
${table(["", "Denza D9"], [["Price (ex-showroom)", "₹90 lakh"], ["Seats", "7"], ["Battery", "115.07 kWh LFP (Blade)"], ["Claimed range", "730 km (NEDC)"], ["Power", "462 hp, dual motor"], ["Audio", "Devialet premium sound system"]])}
<h2>Cabin and comfort</h2>
<p>The middle row has two powered captain's chairs with leg rests, massage and heating, the kind of rear-seat comfort that chauffeur-driven buyers look for. A large 115 kWh battery makes long highway trips, such as Hyderabad to Vijayawada, easy on a single charge.</p>
<p>Denza has also launched the ${a(z9, "Z9 GT")} performance shooting brake alongside the D9.</p>
${now && jan ? `<h2>Denza D9 on-road price in Hyderabad</h2>
<p>Registered before 31 December 2026, while Telangana still waives life tax on EVs, the D9 costs about <strong>${rupees(now)}</strong> on-road in Hyderabad. From January 2027, if the waiver ends as planned, expect about ${rupees(jan)}, because cars above ₹50 lakh pay the top 21% life tax. <a href="${hyd(v!)}">See the full breakdown</a>.</p>` : ""}
${src([["Autocar India, Denza D9 launched in India at Rs 90 lakh (13 Nov 2026)", "https://www.autocarindia.com/car-news-amp/denza-d9-launched-in-india-at-rs-90-lakh-441320"]])}`,
  };
}

async function denzaZ9gt(): Promise<Post> {
  const v = await get("denza-z9-gt");
  const d9 = await get("denza-d9");
  const now = v ? onroad(v, 15_680_000) : null;
  const jan = v ? onroad(v, 15_680_000, AFTER_WAIVER) : null;
  return {
    kind: "news", when: "now", slug: "denza-z9-gt-launched-price-range-india",
    title: "Denza Z9 GT Launched at ₹1.57 Crore: 1,156 hp, 0–100 in 2.7 Seconds, 670 km Range",
    excerpt: "The Denza Z9 GT is a three-motor electric shooting brake with 1,156 hp and 1,210 Nm, a 122.5 kWh battery and 670 km NEDC range, priced at ₹1.568 crore.",
    tags: ["Denza", "Denza Z9 GT", "BYD", "electric car", "luxury EV", "EV launch"], cover: cover(v), vehicleId: v?.id,
    content: `
<p>Alongside the D9 MPV, Denza has launched the ${a(v, "Z9 GT")} in India at <strong>₹1.568 crore</strong> (ex-showroom). It is a long, low electric shooting brake that rivals the Porsche Taycan Sport Turismo and Mercedes-AMG EQE in performance, and it is by far the most powerful BYD-group car sold here.</p>
<h2>Key specifications</h2>
${table(["", "Denza Z9 GT"], [["Price (ex-showroom)", "₹1.568 crore"], ["Battery", "122.5 kWh"], ["Motors", "Three (one front, two rear)"], ["Power / torque", "1,156 hp / 1,210 Nm"], ["0–100 km/h", "2.7 seconds"], ["Claimed range", "670 km (NEDC)"]])}
<h2>Why it matters</h2>
<p>With two motors at the back, the Z9 GT can send different amounts of power to each rear wheel, which helps it turn more sharply and stay stable. It also gets rear-wheel steering and adaptive air suspension.</p>
<p>If you need seven seats instead, look at the ${a(d9, "Denza D9")} MPV.</p>
${now && jan ? `<h2>Denza Z9 GT on-road price in Hyderabad</h2>
<p>Registered before 31 December 2026, the Z9 GT costs about <strong>${rupees(now)}</strong> on-road in Hyderabad. From January 2027, without an extension of Telangana's EV waiver, the 21% life tax pushes that to about ${rupees(jan)}. <a href="${hyd(v!)}">See the full breakdown</a>.</p>` : ""}
${src([["Autocar India, Denza Z9 GT launched at Rs 1.57 crore (13 Nov 2026)", "https://www.autocarindia.com/car-news/denza-z9-gt-launched-at-rs-1-57-crore-441318"]])}`,
  };
}

async function novSales(): Promise<Post> {
  const brand = await prisma.brand.findFirst({ where: { slug: "maruti-suzuki" }, select: { id: true } });
  const cov = cover(await get("maruti-suzuki-dzire")) ?? cover(await get("maruti-suzuki-swift"));
  return {
    kind: "news", when: "now", slug: "november-2026-car-sales-india-maruti-tata-mahindra-kia",
    title: "November 2026 Car Sales: Maruti Leads, Kia Overtakes Toyota in Retail, Tata EV Sales Double",
    excerpt: "Passenger vehicle sales grew about 10.5% year-on-year in November 2026, though most carmakers sold less than in the festive month of October. Here are the brand-wise numbers.",
    tags: ["car sales", "November 2026", "Maruti Suzuki", "Tata", "Mahindra", "Kia"], cover: cov, brandId: brand?.id,
    content: `
<p>India's passenger vehicle market grew about <strong>10.5% year-on-year</strong> in November 2026, with factory dispatches of over 4.6 lakh units. Almost every carmaker sold less than in October, when festive demand peaked.</p>
<h2>Wholesale (factory dispatches), November 2026</h2>
${table(["Brand", "Nov 2026", "Oct 2026", "Change vs Oct", "Change vs Nov 2025"], [
  ["Maruti Suzuki", "1,92,021", "2,12,384", "-9.6%", "+12.3%"],
  ["Tata Motors", "60,358", "73,894", "-18.3%", "+5.1%"],
  ["Mahindra", "56,424", "73,338", "-23.1%", "+0.2%"],
  ["Hyundai", "51,850", "62,799", "-17.4%", "+3%"],
  ["Kia", "27,402", "33,462", "-18.1%", "+7.5%"],
  ["Toyota", "25,283", "29,521", "-14.4%", "-16%"],
  ["JSW MG", "8,708", "7,014", "+24.2%", "+51.3%"],
  ["Renault", "4,073", "4,577", "-11%", "+11.2%"],
  ["Nissan", "2,726", "3,600", "-24.3%", "+42.9%"],
])}
<h2>Retail sales (registrations, FADA), November 2026</h2>
<p>Retail sales reached <strong>4,73,673 units</strong>, up 10.74% from 4,27,751 a year earlier.</p>
${table(["#", "Brand", "Units", "Market share"], [
  [1, "Maruti Suzuki", "1,90,518", "40.22%"], [2, "Tata", "67,252", "14.20%"], [3, "Mahindra", "63,874", "13.48%"],
  [4, "Hyundai", "56,774", "11.99%"], [5, "Kia", "31,600", "6.67%"], [6, "Toyota", "25,099", "5.30%"],
  [7, "Skoda-VW Group", "9,049", "1.91%"], [8, "JSW MG", "6,747", "1.42%"], [9, "Honda", "5,433", "1.15%"], [10, "Renault", "4,289", "0.91%"],
])}
<h2>Key takeaways</h2>
<ul>
<li><strong>Kia moved to fifth place</strong> in retail, ahead of Toyota, and was one of the few brands to grow over October.</li>
<li><strong>Tata's EV sales doubled</strong> to 15,892 units from 7,911 a year ago.</li>
<li><strong>Toyota</strong> was the only big carmaker down both month-on-month and year-on-year in wholesale, ahead of the facelifted Innova Hycross reaching showrooms.</li>
<li><strong>JSW MG</strong> was the only maker to grow dispatches over October, helped by its new electric and plug-in hybrid models.</li>
<li><strong>Nissan</strong> posted the highest year-on-year growth (+42.9%), credited to the new Tekton SUV.</li>
<li><strong>Mahindra</strong> said the XUV 7XO crossed 1 lakh sales within 11 months.</li>
</ul>
<p>Thinking of buying before prices rise in January? Read <a href="/news/car-price-hike-january-2027-mahindra-kia-audi">which carmakers are raising prices from 1 January 2027</a>.</p>
${src([["Autocar India, November 2026 car sales (1 Dec 2026)", "https://www.autocarindia.com/industry/november-2026-car-sales-pv-sales-grow-105-percent-yoy-441469"], ["Autocar India, November 2026 car retail sales (7 Dec 2026)", "https://www.autocarindia.com/car-news/november-2026-car-retail-sales-kia-overtakes-toyota-for-fifth-spot-441521"]])}`,
  };
}

async function priceHike(): Promise<Post> {
  const [x7, thar, scorpio, seltos] = await Promise.all(["mahindra-xuv-7xo", "mahindra-thar", "mahindra-scorpio-n", "kia-seltos"].map(get));
  const brand = await prisma.brand.findFirst({ where: { slug: "mahindra" }, select: { id: true } });
  const eg = (v: Veh | null, pct: number) => (v?.priceMin ? `${a(v)}: ${L(v.priceMin)} today, about ${rupees(v.priceMin * pct)} more at ${pct * 100}%` : "");
  return {
    kind: "news", when: "now", slug: "car-price-hike-january-2027-mahindra-kia-audi",
    title: "Car Prices Going Up From January 2027: Mahindra Up to 3.5%, Kia and Audi Up to 2%",
    excerpt: "Mahindra, Kia and Audi will raise prices from 1 January 2027, citing higher raw material and supply costs. Maruti, Tata and Hyundai already raised prices in November and December.",
    tags: ["price hike", "January 2027", "Mahindra", "Kia", "Audi", "car prices"], cover: cover(x7), brandId: brand?.id,
    content: `
<p>Buying a new car soon? Several carmakers will raise prices from <strong>1 January 2027</strong>, blaming rising raw material, component and supply-chain costs.</p>
<h2>Price increases from 1 January 2027</h2>
${table(["Carmaker", "Increase", "Covers"], [["Mahindra", "Up to 3.5% (about 1.5% on average)", "Its SUV range, including electric SUVs such as the XEV 9e and BE 6"], ["Kia", "Up to 2%", "Entire range"], ["Audi", "Up to 2%", "Entire range"]])}
<p>Mahindra hasn't published variant-wise new prices yet, so the exact increase depends on the model and variant. As a rough guide:</p>
<ul>${[eg(x7, 0.015), eg(thar, 0.015), eg(scorpio, 0.015), eg(seltos, 0.02)].filter(Boolean).map((s) => `<li>${s}</li>`).join("")}</ul>
<h2>Already increased</h2>
<p>Some carmakers raised prices before the new year:</p>
<ul>
<li><strong>Maruti Suzuki:</strong> select models from 22 November 2026, about 0.31% on average (its fourth increase of 2026).</li>
<li><strong>Tata Motors:</strong> up to 0.5% across petrol, diesel and electric cars from 1 December 2026.</li>
<li><strong>Hyundai:</strong> reported increases of up to ₹8,000 on selected models from 1 December 2026.</li>
</ul>
<h2>Should you buy in December?</h2>
<p>If you've already chosen your car, booking and taking delivery in December avoids the January increase and often comes with year-end discounts. The trade-off is that a car registered in December 2026 counts as a year older at resale. In Telangana, electric car buyers have one more reason to hurry: the EV road-tax waiver is due to end on 31 December 2026. Read <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">what the end of the waiver means for EV prices in Hyderabad</a>.</p>
<p><a href="/offers">Check current offers</a> or <a href="/test-drive">book a free test drive</a>.</p>
${src([["Asianet Newsable, Mahindra price hike (5 Dec 2026)", "https://newsable.asianetnews.com/gallery/auto/mahindra-cars-to-get-costlier-from-january-1-company-announces-price-hike-in-india-kch04th"], ["Udaipur Kiran, car prices set to rise in January 2027 (5 Dec 2026)", "https://udaipurkiran.com/car-prices-set-to-rise-in-january-2027/"], ["Autocar India, November 2026 retail sales (7 Dec 2026)", "https://www.autocarindia.com/car-news/november-2026-car-retail-sales-kia-overtakes-toyota-for-fifth-spot-441521"]])}`,
  };
}

// ───────────────────────────── BLOGS ─────────────────────────────

async function evWaiver(): Promise<Post> {
  const evs = (await prisma.vehicle.findMany({
    where: { status: "PUBLISHED", availabilityStatus: { not: "discontinued" }, priceMin: { gt: 0, lte: 3_200_000 }, OR: [{ type: "EV" }, { type: { in: ["BIKE", "SCOOTER"] }, isElectric: true }] },
    select: SEL, orderBy: { priceMin: "asc" },
  })) as Veh[];
  const rows = (list: Veh[]) => list.map((v) => {
    const now = onroad(v, v.priceMin!); const later = onroad(v, v.priceMin!, AFTER_WAIVER);
    return [`<a href="${hyd(v)}">${v.brand.name} ${v.name}</a>`, L(v.priceMin!), rupees(now), rupees(later), `<strong>+${rupees(later - now)}</strong>`];
  });
  const cars = evs.filter((v) => v.type === "EV");
  const twoW = evs.filter((v) => v.type !== "EV");
  const nexon = cars.find((v) => v.slug === "tata-nexon-ev");
  return {
    kind: "blog", when: "now", slug: "telangana-ev-road-tax-waiver-ends-december-2026-hyderabad",
    title: "Telangana EV Road Tax Waiver Ends 31 December 2026: How Much More EVs Will Cost in Hyderabad",
    excerpt: "Electric cars and scooters in Telangana pay no life tax or registration fee until 31 December 2026. Here's what every EV will cost on-road in Hyderabad before and after the deadline.",
    tags: ["electric vehicles", "Telangana", "Hyderabad", "road tax", "EV policy"], cover: cover(nexon ?? cars[0] ?? null),
    content: `
<p>Since November 2024, Telangana has charged <strong>no life tax and no registration fee</strong> on electric vehicles bought and registered in the state. That waiver runs until <strong>31 December 2026</strong>, and as of early December no extension has been announced. If it lapses, EVs registered from 1 January 2027 will pay the same life tax as petrol and diesel vehicles: 13% to 21% for cars and 9% to 18% for two-wheelers, depending on price.</p>
<p>What counts is the <strong>registration date</strong>, not the booking date. A car booked in December but registered in January would pay the full tax.</p>
<h2>Electric cars: Hyderabad on-road price before and after 31 December</h2>
${table(["Model", "Ex-showroom from", "On-road now", "On-road from Jan 2027*", "Extra cost"], rows(cars))}
<h2>Electric scooters and bikes</h2>
${table(["Model", "Ex-showroom from", "On-road now", "On-road from Jan 2027*", "Extra cost"], rows(twoW))}
<p><em>*If the waiver is not extended. Base variant, individual buyer, including life tax, registration, road safety cess and approximate insurance. Click a model for its full variant-wise Hyderabad price.</em></p>
<h2>What should you do?</h2>
<ul>
<li><strong>Car in stock?</strong> If your dealer can register it before 31 December, you save the full life tax: often ₹1–4 lakh on an electric car.</li>
<li><strong>Waiting for a new launch?</strong> Models like the Honda Alpha and Mahindra XEV 9e Stiluxe only deliver from January 2027, so budget for the tax unless the state extends the waiver.</li>
<li><strong>Plug-in and strong hybrids</strong> were never covered. Only fully electric vehicles qualify.</li>
<li><strong>Watch for news:</strong> the state could extend the policy at short notice. We'll update this page and every Hyderabad price page if it does.</li>
</ul>
<p>Compare all models on our <a href="/hyderabad">Hyderabad on-road price page</a>, or <a href="/test-drive">book a free EV test drive</a> this week.</p>
${src([["South First, Telangana EV road tax and registration fee exemption", "https://thesouthfirst.com/telangana/telangana-government-grants-exemption-on-road-tax-and-registration-fee-for-electric-vehicles/"], ["Deccan Chronicle, Telangana life tax rates (GO 53)", "https://www.deccanchronicle.com/southern-states/telangana/telangana-govt-hikes-life-tax-on-transport-and-non-transport-vehicles-from-august-14-1897451"]])}`,
  };
}

async function decVsJan(): Promise<Post> {
  const x7 = await get("mahindra-xuv-7xo");
  return {
    kind: "blog", when: 0, slug: "buy-car-december-2026-or-january-2027",
    title: "Buy a Car in December 2026 or Wait for January 2027? The Real Pros and Cons",
    excerpt: "Year-end discounts and the January 2027 price increases favour buying now, but a December registration costs you at resale. Here's how to decide.",
    tags: ["car buying", "year-end discounts", "price hike", "January 2027", "buying guide"], cover: cover(x7),
    content: `
<p>Every December, dealers push year-end offers, and every January, prices go up. This year is no different: Mahindra has announced increases of up to 3.5%, and Kia and Audi up to 2%, from 1 January 2027 (<a href="/news/car-price-hike-january-2027-mahindra-kia-audi">details here</a>). So should you buy now or wait?</p>
<h2>Reasons to buy in December</h2>
<ul>
<li><strong>Avoid the January increase.</strong> On a ₹15 lakh SUV, a 1.5–3.5% increase is ₹22,500–52,500, and it pushes up your road tax and insurance too, because both are calculated on the price.</li>
<li><strong>Year-end discounts.</strong> Dealers want to clear 2026-built stock before it becomes "last year's" car, so cash discounts, exchange bonuses and free accessories are usually at their biggest in December.</li>
<li><strong>EV buyers in Telangana:</strong> the life-tax waiver on electric vehicles is due to end on 31 December 2026. Registering before then can save ₹1–4 lakh on an electric car (<a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">see the numbers</a>).</li>
</ul>
<h2>Reasons to wait for January</h2>
<ul>
<li><strong>Resale value.</strong> A car registered in December 2026 is treated as a 2026 model when you sell it, even though it is only weeks older than a January car. Over 4–5 years the gap usually shrinks, but it is real if you sell early.</li>
<li><strong>Manufacturing date.</strong> A discounted December car may have been built months ago. Check the VIN or the Form 22 for the month of manufacture before you pay.</li>
<li><strong>New launches.</strong> If you are considering a model that is about to be updated, the new version may be worth waiting for. Several updated models, such as the Mahindra XEV 9e Stiluxe and the Honda Alpha, start deliveries in January.</li>
</ul>
<h2>Our advice</h2>
<p>If you plan to keep the car for five years or more, buying in December with a good discount usually wins: the savings are certain and the resale penalty fades. If you change cars every two or three years, a January registration can be worth the slightly higher price.</p>
<p>Either way, take a proper test drive first. Use our <a href="/blog/test-drive-checklist-what-to-check">test drive checklist</a>, understand the <a href="/blog/ex-showroom-vs-on-road-price-explained">difference between ex-showroom and on-road price</a>, and <a href="/test-drive">book a free test drive</a>.</p>`,
  };
}

async function evSuvCompare(): Promise<Post> {
  const slugs = ["honda-alpha", "hyundai-creta-electric", "maruti-suzuki-e-vitara", "tata-curvv-ev", "mahindra-be-6", "mg-zs-ev"];
  const vs = (await Promise.all(slugs.map(get))).filter(Boolean) as Veh[];
  const rows = await Promise.all(vs.map(async (v) => [
    `<a href="${url(v)}">${v.brand.name} ${v.name}</a>`, `${L(v.priceMin!)} – ${L(v.priceMax ?? v.priceMin!)}`,
    v.slug === "honda-alpha" ? "51.3 kWh" : await spec(v, "Battery Capacity"),
    v.slug === "honda-alpha" ? "502 km (ARAI)" : await spec(v, "Claimed Range"),
  ]));
  const alpha = vs.find((v) => v.slug === "honda-alpha") ?? null;
  return {
    kind: "blog", when: 1, slug: "honda-alpha-vs-creta-electric-vs-e-vitara-vs-curvv-ev-vs-be-6",
    title: "Honda Alpha vs Creta Electric vs e Vitara vs Curvv EV vs BE 6: Which Electric SUV to Buy?",
    excerpt: "Honda's new Alpha joins a crowded ₹18–25 lakh electric SUV segment. We compare prices, battery sizes and claimed range of every major rival.",
    tags: ["electric SUV", "comparison", "Honda Alpha", "Creta Electric", "e Vitara", "Curvv EV", "BE 6"], cover: cover(alpha),
    content: `
<p>With the launch of the ${a(alpha, "Honda Alpha")} at ₹18.99 lakh, India's midsize electric SUV segment now has six serious options. Here's how they compare on paper.</p>
<h2>Price, battery and range</h2>
${table(["Model", "Ex-showroom price", "Battery", "Claimed range"], rows)}
<p><em>Prices are ex-showroom from each manufacturer. Range figures are company claims under the test cycle shown (ARAI or MIDC), not real-world range, which is usually 20–30% lower.</em></p>
<h2>How to choose</h2>
<ul>
<li><strong>Best range for the money:</strong> the Mahindra BE 6, with its bigger battery options, claims the longest range here, though its larger-battery versions cost more.</li>
<li><strong>Brand reliability and resale:</strong> the Hyundai Creta Electric and the Honda Alpha both come from brands known for strong resale. The Creta Electric offers two battery sizes; the Alpha has one 51.3 kWh pack and a 502 km claimed range.</li>
<li><strong>Lower upfront cost:</strong> the Honda Alpha and Mahindra XEV 9e are both available with battery rental (BaaS), which cuts the purchase price by roughly ₹8–9 lakh in exchange for a per-kilometre charge.</li>
<li><strong>Features and tech:</strong> compare the specific variants. Several of these SUVs keep ADAS, ventilated seats or a 360-degree camera for their top trims only.</li>
</ul>
<h2>Hyderabad buyers: check the tax deadline</h2>
<p>Telangana's EV life-tax waiver is due to end on 31 December 2026. Models delivered in January 2027, including the Alpha, may cost lakhs more on-road. Read <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">how much more each EV will cost</a>.</p>
<p>The best way to choose is to drive them back to back. <a href="/compare">Compare them side by side</a> and <a href="/test-drive">book free test drives</a>.</p>`,
  };
}

(async () => {
  const gslf = process.env.HYCROSS_GSLF ?? "₹19.19 lakh";
  const posts = [await evWaiver(), await hondaAlpha(), await hycross(gslf), await xev9e(), await combat(), await novSales(), await priceHike(), await decVsJan(), await evSuvCompare(), await glcElectric(), await miniCooperSe(), await denzaD9(), await denzaZ9gt()];

  // Scheduled blogs: index 0 → 16 Dec 09:30 IST, 1 → 17 Dec (after the existing schedule ends on 15 Dec).
  const base = new Date("2026-12-16T04:00:00Z");
  const only = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;
  for (const p of posts) {
    if (only && !only.has(p.slug)) continue;
    const publishedAt = p.when === "now" ? new Date() : new Date(base.getTime() + p.when * 86400000);
    const model = p.kind === "news" ? prisma.news : prisma.blog;
    const exists = await (model as typeof prisma.blog).findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = p.content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP (exists)" : APPLY ? "create" : "would create"} | ${p.kind} | ${publishedAt.toISOString().slice(0, 16)}Z | ${words} words | cover:${p.cover ? "y" : "n"} | /${p.kind}/${p.slug}`);
    if (exists || !APPLY) continue;
    const data = { title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content.trim(), coverImage: p.cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED" as const, publishedAt, vehicleId: p.vehicleId };
    if (p.kind === "news") await prisma.news.create({ data: { ...data, type: "news", brandId: p.brandId } });
    else await prisma.blog.create({ data: { ...data, type: "guide" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
})().finally(() => prisma.$disconnect());
