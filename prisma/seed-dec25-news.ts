// 25 Dec 2026 batch: six stories for 26–27 December (cars, bikes, electric, commercial).
// Every figure comes from the sources linked at the end of each article; catalogue prices are read from the database.
// Usage: npx tsx --env-file .env prisma/seed-dec25-news.ts [--apply]   (SAVE=<dir> writes cover previews)
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { imagekit } from "../lib/imagekit";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { formatPrice } from "../lib/price";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const W = 1600, H = 900;
const COMMONS_UA = "TestDriveFirst-bot/1.0 (https://www.testdrivefirst.com)";
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36";

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][], note = "") =>
  `<p class="sources"><em>${note}Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;
const credit = (title: string, author: string, page: string, licence: string) =>
  `Cover photo: ${title} by ${author}, <a href="${page}" rel="nofollow noopener" target="_blank">${licence}</a>, via Wikimedia Commons. `;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

type V = { id: string; slug: string; name: string; type: string; priceMin: number | null; featuredImage: string | null; brand: { slug: string; name: string } };
const get = async (slug: string) => {
  const v = (await prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true, slug: true, name: true, type: true, priceMin: true, featuredImage: true, brand: { select: { slug: true, name: true } } } })) as V | null;
  if (!v) throw new Error(`not in catalogue: ${slug}`);
  return v;
};
const a = (v: V, text = `${v.brand.name} ${v.name}`) => `<a href="/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}">${text}</a>`;
const from = (v: V) => (v.priceMin ? formatPrice(v.priceMin) : "price on request");

type Cover = { url: string; ua?: string; crop?: { left: number; top: number; width: number; height: number }; studio?: boolean };
async function makeCover(c: Cover): Promise<Buffer> {
  const r = await fetch(c.url, { headers: { "User-Agent": c.ua ?? COMMONS_UA }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${c.url}`);
  let buf: Buffer = Buffer.from(await r.arrayBuffer());
  if (c.crop) buf = await sharp(buf).extract(c.crop).toBuffer();
  if (c.studio) {
    const cut = await sharp(buf).flatten({ background: "#ffffff" }).trim({ threshold: 20 }).resize(1360, 780, { fit: "inside" }).png().toBuffer();
    const bg = Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#ffffff"/></svg>`);
    return sharp(bg).composite([{ input: cut, gravity: "centre" }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  }
  return sharp(buf).resize(W, H, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | Cover | null; vehicleId?: string; body: string; quick: string; faqs: Faq[]; sources: string };

// Maker-site photos, filled in once checked.
const NS125_PHOTO: Cover | null = { url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Bajaj_Pulsar_Ns_125.jpg/1920px-Bajaj_Pulsar_Ns_125.jpg" };
const BOUNCE_PHOTO: Cover | null = { url: "https://bounceinfinity.com/assets/images/productImages/e1bike_white.png", ua: BROWSER_UA, studio: true };

async function hondaHike(): Promise<Post> {
  const [amaze, city, hev, elevate, alpha] = await Promise.all(["honda-amaze", "honda-city", "honda-city-e-hev", "honda-elevate", "honda-alpha"].map(get));
  return {
    at: "2026-12-26T08:30:00+05:30", slug: "honda-cars-price-hike-january-2027-up-to-rs-29000",
    title: "Honda Cars to Raise Prices by Up to ₹29,000 From 1 January 2027",
    excerpt: "Honda Cars India will raise prices by up to ₹29,000 from 1 January 2027, its fourth increase this financial year. Here is what the Amaze, City and Elevate cost now.",
    tags: ["Honda", "price hike", "Honda City", "Honda Elevate", "Honda Amaze"], cover: city.featuredImage, vehicleId: city.id,
    body: `
<p>Honda Cars India has said it will raise prices across its range by up to ₹29,000 from 1 January 2027. The exact increase for each model and variant will be announced in January.</p>
<p>This is Honda's fourth price revision of the 2026-27 financial year, after increases in April, May and September. Honda said it "had previously absorbed rising input costs to minimise the impact on customers", but cost pressures have continued.</p>
<h2>Honda prices before the increase</h2>
${table(["Model", "Ex-showroom from (our catalogue)"], [[a(amaze), from(amaze)], [a(city), from(city)], [a(hev), from(hev)], [a(elevate), from(elevate)], [a(alpha), from(alpha)]])}
<p><em>Prices from our catalogue as of 25 December 2026. Ask your dealer for the exact Hyderabad price.</em></p>
<h2>Should you buy in December?</h2>
<p>₹29,000 is the most any Honda will go up, and many variants are likely to rise by less. If you have already chosen a Honda, booking and taking delivery before 31 December avoids the increase. Honda is also running year-end offers this month: see our report on <a href="/news/honda-car-offers-december-2026-city-amaze-year-end-benefits">Honda's December offers</a>.</p>
<p>Honda joins most other carmakers in raising prices for January. See <a href="/news/tata-skoda-hyundai-price-hike-january-2027-full-list">the full list of January price increases</a> and <a href="/news/maruti-suzuki-price-hike-january-2027-up-to-rs-30000">Maruti Suzuki's increase</a>.</p>`,
    quick: "Honda Cars India will raise prices by up to ₹29,000 from 1 January 2027, its fourth increase in the 2026-27 financial year. Model-wise figures will be announced in January.",
    faqs: [
      { question: "How much will Honda car prices increase in January 2027?", answer: "By up to ₹29,000, depending on the model and variant. Honda will announce exact figures in January." },
      { question: "Which Honda cars are affected?", answer: "Honda has said the increase applies across its range, which includes the Amaze, City, City e:HEV, Elevate and the electric Alpha." },
      { question: "Can I avoid the Honda price hike?", answer: "Cars invoiced before 1 January 2027 are normally billed at the current price. Confirm the billing date with your dealer." },
    ],
    sources: src([["Autocar India, Honda to hike car prices by up to Rs 29,000 in January 2027 (24 Dec 2026)", "https://www.autocarindia.com/car-news/honda-to-hike-car-prices-by-up-to-rs-29000-in-january-2027-441678"], ["Autocar Professional, Honda Cars India to hike vehicle prices by up to Rs 29,000 from January 2027 (24 Dec 2026)", "https://www.autocarpro.in/news/honda-cars-india-to-hike-vehicle-prices-by-up-to-rs-29000-from-january-2027-136797"]]),
  };
}

async function ns125(): Promise<Post> {
  const [raider, pulsar150, n160] = await Promise.all(["tvs-raider-125", "bajaj-pulsar-150", "bajaj-pulsar-n160"].map(get));
  return {
    at: "2026-12-26T11:00:00+05:30", slug: "bajaj-pulsar-ns125-updated-launched-price-abs-tft-google-maps",
    title: "Updated Bajaj Pulsar NS125 Launched From ₹1 Lakh With ABS and TFT Screen",
    excerpt: "The updated Bajaj Pulsar NS125 starts at ₹1,00,271. The mid variant gets single-channel ABS and the top variant a TFT screen with Google Maps.",
    tags: ["Bajaj", "Pulsar NS125", "bike launch", "125cc bikes"], cover: NS125_PHOTO,
    body: `
<p>Bajaj has launched an updated Pulsar NS125 with new features on its two higher variants. Prices start at ₹1,00,271, ex-showroom Delhi. The engine is unchanged.</p>
${table(["Variant", "Ex-showroom (Delhi)", "Increase", "Main features"], [["Standard", "₹1,00,271", "about ₹8,000", "5-inch colour LCD, USB Type-C, 240 mm front disc with CBS"], ["Mid", "₹1,07,197", "about ₹13,000", "Adds 260 mm front disc with single-channel ABS, LED indicators, panic brake alert"], ["Premium", "₹1,10,696", "about ₹13,000", "Adds 5-inch TFT screen with Google Maps mirroring"]])}
<h2>What's new</h2>
<ul>
<li><strong>ABS:</strong> the Mid and Premium variants get single-channel ABS with a bigger 260 mm front disc. There are three ABS modes: Rain, Road and Off-road.</li>
<li><strong>Panic brake alert:</strong> the tail-light blinks quickly under hard braking to warn traffic behind.</li>
<li><strong>TFT screen:</strong> the Premium variant gets a 5-inch colour TFT that can show Google Maps navigation from your phone.</li>
</ul>
<h2>Engine</h2>
<p>The 124.59 cc single-cylinder engine still makes 12 hp at 9,000 rpm and 11 Nm at 6,000 rpm.</p>
<h2>Rivals</h2>
<p>The NS125's main rival is the ${a(raider, "TVS Raider 125")}, which starts at ${from(raider)} in our catalogue. Its top TFT variant costs about ₹1.04 lakh, ex-showroom Delhi. At ₹1.1 lakh, the Premium NS125 is close in price to bigger bikes such as the ${a(pulsar150, "Pulsar 150")} (from ${from(pulsar150)}) and the ${a(n160, "Pulsar N160")} (from ${from(n160)}), so compare before you buy.</p>
<p>For more choices, see our list of <a href="/blog/top-10-two-wheeler-brands-india-november-2026-record-sales">best-selling two-wheeler brands</a>.</p>`,
    quick: "The updated Bajaj Pulsar NS125 is priced from ₹1,00,271 (Standard) to ₹1,10,696 (Premium), ex-showroom Delhi. The Mid variant adds single-channel ABS and a 260 mm disc, and the Premium adds a TFT screen with Google Maps. The 12 hp engine is unchanged.",
    faqs: [
      { question: "What is the price of the new Bajaj Pulsar NS125?", answer: "₹1,00,271 for the Standard, ₹1,07,197 for the Mid and ₹1,10,696 for the Premium variant, ex-showroom Delhi." },
      { question: "Does the Pulsar NS125 have ABS?", answer: "Yes, the Mid and Premium variants have single-channel ABS with Rain, Road and Off-road modes. The Standard variant has CBS." },
      { question: "Has the Pulsar NS125 engine changed?", answer: "No. It uses the same 124.59 cc engine with 12 hp and 11 Nm." },
    ],
    sources: src([["Autocar India, Updated Bajaj Pulsar NS125 launched from Rs 1 lakh (23 Dec 2026)", "https://www.autocarindia.com/bike-news/updated-bajaj-pulsar-ns125-launched-from-rs-1-lakh-441663"], ["Rushlane, New Bajaj Pulsar NS125 launch price Rs 1 lakh (23 Dec 2026)", "https://www.rushlane.com/new-bajaj-pulsar-ns125-launch-price-rs-1-lakh-tft-google-maps-ride-modes-12563856.html"]], credit("a Bajaj Pulsar NS125 (earlier model)", "Kolomoiskii", "https://commons.wikimedia.org/wiki/File:Bajaj_Pulsar_Ns_125.jpg", "CC0")),
  };
}

async function delhiBuses(): Promise<Post> {
  return {
    at: "2026-12-26T13:30:00+05:30", slug: "delhi-6130-electric-buses-two-years-pm-e-drive",
    title: "Delhi Plans 6,130 More Electric Buses Over Two Years Under PM E-DRIVE",
    excerpt: "Delhi's government plans to add 6,130 electric buses by 2028-29 under the PM E-DRIVE scheme, on top of the more than 7,000 it already runs.",
    tags: ["electric buses", "Delhi", "PM E-DRIVE", "commercial vehicles", "public transport"],
    cover: { url: "https://upload.wikimedia.org/wikipedia/commons/c/c1/MTC-AshLey-Electric-Bus-BMTC.jpg" },
    body: `
<p>Delhi's government plans to add 6,130 more electric buses over the next two years, according to its reply in the Delhi Assembly, reported by PTI on 21 December. The buses will be hired from operators on contract, not bought outright.</p>
${table(["Phase", "Electric buses", "Status"], [["PM E-DRIVE Phase I", "2,800", "Approved"], ["PM E-DRIVE Phase II", "3,330", "Planned by 2028-29"], ["Total", "6,130", ""]])}
<h2>Delhi already runs over 7,000 electric buses</h2>
<p>Delhi added 1,383 electric buses in 2025 and 1,803 so far in 2026, and now runs more than 7,000. The government projects a fleet of about 14,000 buses by 2028-29, and DTC buses make 69,632 trips a day. About 30,000 public charging points are also planned in the city.</p>
<h2>What it means for bus makers</h2>
<p>These are planned purchases, not orders placed with any bus maker yet. Electric bus makers such as JBM and Olectra are expected to compete for this business. Hyderabad-based Olectra recently <a href="/news/olectra-5000th-electric-bus-hyderabad-plant">rolled out its 5,000th electric bus</a>, and Switch Mobility has just won <a href="/news/switch-mobility-593-electric-bus-order-sai-green-projects-pm-ebus-sewa">an order for 593 electric buses</a>.</p>
<p>Across India, electric buses now make up <a href="/news/electric-buses-10-percent-new-bus-sales-india-april-november-2026">about one in ten new buses sold</a>.</p>`,
    quick: "Delhi plans to add 6,130 electric buses by 2028-29 under PM E-DRIVE: 2,800 in the approved Phase I and 3,330 in Phase II. The city already runs more than 7,000 electric buses.",
    faqs: [
      { question: "How many electric buses will Delhi add?", answer: "6,130 over about two years: 2,800 under PM E-DRIVE Phase I and 3,330 under Phase II by 2028-29." },
      { question: "How many electric buses does Delhi have now?", answer: "More than 7,000, after adding 1,383 in 2025 and 1,803 so far in 2026." },
      { question: "Has Delhi ordered the buses from a maker?", answer: "Not yet. These are planned purchases, and the buses will be hired from operators on contract." },
    ],
    sources: src([["The Hans India (PTI), Delhi govt plans to add over 6,000 electric buses over next two years (21 Dec 2026)", "https://www.thehansindia.com/news/cities/new-delhi/delhi-govt-plans-to-add-over-6000-electric-buses-over-next-two-years-1154163"], ["DD India (PTI), Delhi govt plans to add over 6,000 electric buses over next two years (22 Dec 2026)", "https://ddindia.co.in/2026/12/delhi-govt-plans-to-add-over-6000-electric-buses-over-next-two-years/"]],
      credit("an Ashok Leyland electric bus on trial in Bengaluru", "Srikanth Ramakrishnan/BESTpedia", "https://commons.wikimedia.org/wiki/File:MTC-AshLey-Electric-Bus-BMTC.jpg", "CC BY-SA 4.0")),
  };
}

async function freedom(): Promise<Post> {
  const v = await get("bajaj-freedom-125");
  return {
    at: "2026-12-26T16:00:00+05:30", slug: "bajaj-freedom-125-cng-base-mid-variants-discontinued-price-hike",
    title: "Bajaj Freedom 125 CNG Now in One Variant, Price Up by ₹2,277",
    excerpt: "Bajaj has dropped the two cheaper Drum variants of the Freedom 125 CNG motorcycle. The only variant left, the NG04 Disc LED, now costs ₹1,19,776.",
    tags: ["Bajaj", "Freedom 125", "CNG bike", "price hike"], cover: v.featuredImage, vehicleId: v.id,
    body: `
<p>Bajaj has cut the ${a(v, "Freedom 125")}, the world's first CNG motorcycle, to a single variant and raised its price. The two cheaper Drum variants have been removed from Bajaj's website.</p>
${table(["Variant", "Old price", "Now"], [["NG04 Drum", "₹1.04 lakh", "Discontinued"], ["NG04 Drum LED", "₹1.07 lakh", "Discontinued"], ["NG04 Disc LED", "₹1,17,499", "₹1,19,776 (up ₹2,277)"]])}
<p><em>Ex-showroom prices as reported. Some dealers may still have stock of the Drum variants.</em></p>
<h2>What hasn't changed</h2>
<p>The Freedom 125 still uses a 125 cc air-cooled engine with 9.5 hp and 9.7 Nm and a 5-speed gearbox. It carries a 2 kg CNG cylinder under the seat and a 2-litre petrol tank, and the rider can switch between CNG and petrol with a button.</p>
<h2>What it means for buyers</h2>
<p>The cheapest way into a Freedom is now about ₹15,000 more than before, which reduces its fuel-saving advantage for buyers who ride short distances. If you want the cheaper Drum variant, ask dealers in Hyderabad whether they still have stock. Compare it with other options in our list of <a href="/blog/best-bikes-under-1-lakh-india-price-list-december-2026">bikes under ₹1 lakh</a>.</p>`,
    quick: "Bajaj has discontinued the NG04 Drum and Drum LED variants of the Freedom 125 CNG. The only variant left, the NG04 Disc LED, costs ₹1,19,776 ex-showroom, up ₹2,277.",
    faqs: [
      { question: "What is the price of the Bajaj Freedom 125 CNG now?", answer: "₹1,19,776 ex-showroom for the NG04 Disc LED, the only variant still listed." },
      { question: "Which Bajaj Freedom variants have been discontinued?", answer: "The NG04 Drum and NG04 Drum LED. Some dealers may still have stock." },
      { question: "Has the Bajaj Freedom 125 engine changed?", answer: "No. It still has a 125 cc engine with 9.5 hp, a 2 kg CNG cylinder and a 2-litre petrol tank." },
    ],
    sources: src([["Autocar India, Bajaj Freedom 125 CNG base and mid variants discontinued (23 Dec 2026)", "https://www.autocarindia.com/bike-news/bajaj-freedom-125-cng-base-and-mid-variants-discontinued-441660"], ["Rushlane, Bajaj Freedom CNG price hiked, base and mid variants axed (24 Dec 2026)", "https://www.rushlane.com/bajaj-freedom-cng-price-hiked-up-to-rs-2k-base-mid-variants-axed-12563884.html"]]),
  };
}

async function bounce(): Promise<Post> {
  const [hunter, iqube] = await Promise.all(["royal-enfield-hunter-350", "tvs-iqube"].map(get));
  return {
    at: "2026-12-27T08:30:00+05:30", slug: "eicher-motors-royal-enfield-invests-rs-43-crore-bounce-electric-scooters",
    title: "Royal Enfield Parent Eicher Invests Up to ₹43 Crore in E-Scooter Firm Bounce",
    excerpt: "Eicher Motors will invest up to ₹43 crore in Bounce, which makes Infinity electric scooters and rents e-scooters to gig workers in Hyderabad and three other cities.",
    tags: ["Eicher Motors", "Royal Enfield", "Bounce", "electric scooters", "investment"], cover: BOUNCE_PHOTO,
    body: `
<p>Eicher Motors, the parent company of ${a(hunter, "Royal Enfield")}, will invest up to ₹43 crore in Bounce, the Bengaluru electric scooter company, for a stake of up to 4.8%. The investment is part of a funding round of about ₹250 crore (about $27 million) led by Sofina, with Razor Capital and existing investors Accel and B Capital.</p>
<h2>What Bounce does</h2>
<ul>
<li><strong>Bounce Infinity scooters:</strong> it makes and sells the Infinity e.1+, e.1 and e.1LE electric scooters.</li>
<li><strong>Bounce Daily:</strong> it runs a fleet of about 15,000 electric scooters rented to delivery and other gig workers in Bengaluru, Delhi NCR, Hyderabad and Mumbai.</li>
</ul>
<p>The legal company behind Bounce is WickedRide Adventure Services Pvt Ltd.</p>
<h2>What the companies said</h2>
<p>B Govindarajan, managing director of Eicher Motors and CEO of Royal Enfield, said the company was "excited for the partnership". Bounce CEO Vivekananda Hallekere said the money could help Bounce bring its vehicles to more gig workers.</p>
<h2>Why it matters</h2>
<p>Royal Enfield does not sell an electric scooter or a delivery two-wheeler. This stake gives Eicher a link to electric two-wheelers used for work, a fast-growing part of the market where the ${a(iqube, "TVS iQube")} and other scooters compete. Eicher has not said whether it plans to take a bigger stake. The investment is still to be completed.</p>`,
    quick: "Eicher Motors, Royal Enfield's parent, will invest up to ₹43 crore in Bounce for a stake of up to 4.8%, as part of a ₹250 crore round led by Sofina. Bounce makes Infinity e-scooters and rents about 15,000 e-scooters to gig workers in cities including Hyderabad.",
    faqs: [
      { question: "How much is Eicher Motors investing in Bounce?", answer: "Up to ₹43 crore, for a stake of up to 4.8% in WickedRide Adventure Services, the company behind Bounce." },
      { question: "Does Bounce operate in Hyderabad?", answer: "Yes. Its Bounce Daily service rents electric scooters to gig workers in Bengaluru, Delhi NCR, Hyderabad and Mumbai." },
      { question: "Is Royal Enfield making electric scooters with Bounce?", answer: "Nothing like that has been announced. Eicher is taking a minority stake as a strategic investor." },
    ],
    sources: src([["Autocar India, Eicher Motors invests Rs 43 crore in Bounce Infinity (24 Dec 2026)", "https://www.autocarindia.com/bike-news/eicher-motors-invests-rs-43-crore-in-bounce-infinity-441674"], ["Deccan Herald, Bounce raises Rs 250 crore, Eicher Motors to acquire 4.8% stake (23 Dec 2026)", "https://deccanherald.com/business/startups/bounce-raises-rs-250-crore-eicher-motors-to-acquire-48-stake-4265411"], ["Inc42, Bounce raises $27 Mn led by Sofina, Eicher Motors joins as strategic investor", "https://inc42.com/buzz/bounce-raises-27-mn-led-by-sofina-eicher-motors-joins-as-strategic-investor/"]], "Cover photo: Bounce Infinity. "),
  };
}

async function mercedes(): Promise<Post> {
  const [gle, gls] = await Promise.all(["mercedes-benz-gle", "mercedes-benz-gls"].map(get));
  return {
    at: "2026-12-27T11:00:00+05:30", slug: "mercedes-benz-gle-gls-facelift-india-launch-7-january-2027",
    title: "Mercedes-Benz GLE and GLS Facelifts Expected to Launch in India on 7 January",
    excerpt: "The updated Mercedes GLE and GLS are reported to launch on 7 January 2027, with a three-screen dashboard and new engines. Here is what to expect and how prices may change.",
    tags: ["Mercedes-Benz", "GLE", "GLS", "upcoming cars", "luxury SUVs"], cover: gle.featuredImage, vehicleId: gle.id,
    body: `
<p>Mercedes-Benz India is expected to launch facelifted versions of the ${a(gle, "GLE")} and ${a(gls, "GLS")} SUVs on 7 January 2027, at its annual press conference in New Delhi, according to evo India and Rushlane. Mercedes has not announced the date itself, and one earlier report gave 29 January for the GLE. Both SUVs were updated globally in March 2026.</p>
<h2>What's new on the GLE</h2>
<ul>
<li><strong>Screens:</strong> the MBUX Superscreen with three 12.3-inch displays across the dashboard, running Mercedes' new MB.OS software with over-the-air updates.</li>
<li><strong>Changes:</strong> about 3,000 new or revised parts.</li>
<li><strong>Engines (global):</strong> GLE 450 petrol (381 hp, 560 Nm), GLE 450d diesel (367 hp) and a new GLE 350d diesel (286 hp), which is likely to replace the current 300d in India.</li>
</ul>
<h2>What's new on the GLS</h2>
<p>The bigger seven-seat GLS gets larger lights, an augmented-reality head-up display, a "boss mode" for rear passengers, and cloud-based control of the suspension dampers.</p>
<h2>Expected prices</h2>
${table(["Model", "Current ex-showroom (our catalogue)", "Expected after facelift (Autocar India estimate)"], [[a(gle, "GLE"), `from ${from(gle)}`, "₹1.05 crore to ₹1.4 crore"], [a(gls, "GLS"), `from ${from(gls)}`, "about ₹1.6 crore"]])}
<p>Both SUVs are assembled in India, so the <a href="/news/india-eu-fta-signed-import-duty-on-european-cars-to-fall-to-10-but-not-yet">India-EU trade deal</a> will not make them cheaper. Mercedes is also raising prices of its locally made models by up to 2.5% from 1 January.</p>`,
    quick: "The facelifted Mercedes-Benz GLE and GLS are reported to launch in India on 7 January 2027, with a three-screen MBUX Superscreen and new engines. Autocar India expects the GLE at ₹1.05 to ₹1.4 crore and the GLS at about ₹1.6 crore.",
    faqs: [
      { question: "When will the Mercedes GLE facelift launch in India?", answer: "It is reported for 7 January 2027, along with the GLS facelift. Mercedes-Benz India has not confirmed the date." },
      { question: "What is the expected price of the new Mercedes GLE?", answer: "Autocar India estimates ₹1.05 crore to ₹1.4 crore ex-showroom. Official prices will be announced at launch." },
      { question: "Will the India-EU trade deal make the GLE cheaper?", answer: "No. The GLE and GLS are assembled in India, so the lower import duty on European cars does not apply to them." },
    ],
    sources: src([["evo India, Mercedes-Benz GLE and GLS to launch in India on January 7 (22 Dec 2026)", "https://www.evoindia.com/article/mercedes-benz-gle-and-gls-to-launch-in-india-on-january-7-surprise-debut-to-be-teased"], ["Rushlane, Mercedes GLE, GLS facelifts India launch on Jan 7th 2027 (24 Dec 2026)", "https://www.rushlane.com/mercedes-gle-gls-facelifts-india-launch-on-jan-7th-2027-details-12563882.html"]]),
  };
}

(async () => {
  const posts = await Promise.all([hondaHike(), ns125(), delhiBuses(), freedom(), bounce(), mercedes()]);
  for (const p of posts) {
    const content = withAnswers(p.body.trim(), p.quick, p.faqs) + "\n" + p.sources;
    if (articleFaqs(sanitizeArticleHtml(content)).length !== p.faqs.length) throw new Error(`FAQ check failed: ${p.slug}`);
    for (const m of content.matchAll(/href="\/(news|blog)\/([^"]+)"/g)) {
      const hit = m[1] === "news" ? await prisma.news.findUnique({ where: { slug: m[2] } }) : await prisma.blog.findUnique({ where: { slug: m[2] } });
      if (!hit) throw new Error(`broken link ${m[0]} in ${p.slug}`);
      const when = (hit as { publishedAt: Date | null }).publishedAt;
      if (when && when > new Date(p.at)) console.log(`  note: ${p.slug} links to ${m[2]}, which publishes later (${when.toISOString()})`);
    }
    const exists = await prisma.news.findUnique({ where: { slug: p.slug }, select: { id: true } });
    let cover = typeof p.cover === "string" || p.cover === null ? p.cover : null;
    if (p.cover && typeof p.cover !== "string") {
      const buf = await makeCover(p.cover);
      cover = APPLY && !exists ? (await imagekit.upload({ file: buf, fileName: `${p.slug.slice(0, 60)}.jpg`, folder: "/walley/news", useUniqueFileName: true, tags: ["article"] })).url : `PREVIEW ${buf.length}b`;
      if (process.env.SAVE) await sharp(buf).toFile(`${process.env.SAVE}/${p.slug.slice(0, 30)}.jpg`);
    }
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${cover?.slice(0, 50) ?? "NONE"} | ${p.slug}`);
    if (!APPLY && process.env.SHOW) console.log(content.replace(/<\/(tr|h2|p|li)>/g, "\n").replace(/<\/td>/g, " | ").replace(/<[^>]+>/g, "").replace(/\n\s*\n/g, "\n"));
    if (exists || !APPLY) continue;
    if (!cover) throw new Error(`no cover for ${p.slug}`);
    await prisma.news.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), vehicleId: p.vehicleId, type: "news" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
