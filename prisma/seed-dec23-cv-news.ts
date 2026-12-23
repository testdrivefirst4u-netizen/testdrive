// 23 Dec 2026 batch: three commercial vehicle stories for 25 December.
// Every figure comes from the sources linked at the end of each article. Cover photos: Wikimedia Commons, credited in the article.
// Usage: npx tsx --env-file .env prisma/seed-dec23-cv-news.ts [--apply]
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { imagekit } from "../lib/imagekit";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const W = 1600, H = 900;
const COMMONS_UA = "TestDriveFirst-bot/1.0 (https://www.testdrivefirst.com)";

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][], note = "") =>
  `<p class="sources"><em>${note}Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;
const credit = (title: string, author: string, page: string, licence: string) =>
  `Cover photo: ${title} by ${author}, <a href="${page}" rel="nofollow noopener" target="_blank">${licence}</a>, via Wikimedia Commons. `;

type V = { slug: string; name: string; type: string; brand: { slug: string; name: string } };
const get = async (slug: string) => {
  const v = (await prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: { slug: true, name: true, type: true, brand: { select: { slug: true, name: true } } } })) as V | null;
  if (!v) throw new Error(`not in catalogue: ${slug}`);
  return v;
};
const a = (v: V, text = `${v.brand.name} ${v.name}`) => `<a href="/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}">${text}</a>`;

type Cover = { url: string; crop?: { left: number; top: number; width: number; height: number } };
async function makeCover(c: Cover): Promise<Buffer> {
  const r = await fetch(c.url, { headers: { "User-Agent": COMMONS_UA }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${c.url}`);
  let buf: Buffer = Buffer.from(await r.arrayBuffer());
  if (c.crop) buf = await sharp(buf).extract(c.crop).toBuffer();
  return sharp(buf).resize(W, H, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: Cover | null; body: string; quick: string; faqs: Faq[]; sources: string };

// Filled in once photos are chosen.
const T = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const PAGE = "https://commons.wikimedia.org/wiki/File:";
const PHOTOS: Record<string, { cover: Cover; credit: string } | null> = {
  bus: { cover: { url: `${T}8/8d/SWITCH_-_Ac_Double_Decker_Bus_of_BEST%2C_Marine_Drive_Mumbai.jpg/1920px-SWITCH_-_Ac_Double_Decker_Bus_of_BEST%2C_Marine_Drive_Mumbai.jpg` },
    credit: credit("a Switch EiV22 double-decker of BEST, Mumbai (not one of the models in this order)", "Meghdhanu", `${PAGE}SWITCH_-_Ac_Double_Decker_Bus_of_BEST,_Marine_Drive_Mumbai.jpg`, "CC BY-SA 4.0") },
  truck: { cover: { url: `${T}7/7d/Ashok_Leyland_U_truck_-_Chennai_-_India.jpg/1920px-Ashok_Leyland_U_truck_-_Chennai_-_India.jpg` },
    credit: credit("an Ashok Leyland U-series diesel tipper on display in Chennai, shown to illustrate heavy trucks (not the Montra Rhino)", "Balaji.B", `${PAGE}Ashok_Leyland_U_truck_-_Chennai_-_India.jpg`, "CC BY-SA 2.0") },
  gas: { cover: { url: `${T}c/cf/A_JBM_CityLife_CNG_AC_Bus_on_Delhi%27s_Outer_Ring_Road_%28Road_No._56%29_near_Ramprastha-Yojna_Vihar.jpg/1920px-A_JBM_CityLife_CNG_AC_Bus_on_Delhi%27s_Outer_Ring_Road_%28Road_No._56%29_near_Ramprastha-Yojna_Vihar.jpg` },
    credit: credit("a JBM CityLife CNG bus in Delhi", "Kool Nerd 123", `${PAGE}A_JBM_CityLife_CNG_AC_Bus_on_Delhi%27s_Outer_Ring_Road_(Road_No._56)_near_Ramprastha-Yojna_Vihar.jpg`, "CC BY 4.0") },
};

async function switchBuses(): Promise<Post> {
  const dost = await get("ashok-leyland-dost-plus");
  const ph = PHOTOS.bus;
  return {
    at: "2026-12-25T11:00:00+05:30", slug: "switch-mobility-593-electric-bus-order-sai-green-projects-pm-ebus-sewa",
    title: "Switch Mobility Wins 593-Electric-Bus Order From Hyderabad's Sai Green Projects",
    excerpt: "Ashok Leyland's electric arm Switch Mobility will supply 313 nine-metre and 280 twelve-metre AC electric buses to Hyderabad-based Sai Green Projects under PM-eBus Sewa.",
    tags: ["electric buses", "Switch Mobility", "Ashok Leyland", "PM-eBus Sewa", "commercial vehicles"], cover: ph?.cover ?? null,
    body: `
<p>Switch Mobility, the electric bus and van arm of ${a(dost, "Ashok Leyland")}, has won an order for 593 electric buses from Sai Green Projects, a Hyderabad-based bus operator. It is a repeat order: Sai Green already runs Switch buses. The companies announced the deal on 10 December.</p>
${table(["Model", "Length", "Buses ordered"], [["Switch EiV9", "9 metres", "313"], ["Switch EiV12", "12 metres", "280"], ["Total", "", "593"]])}
<p>Both models are standard-floor, air-conditioned city buses. The EiV9 is a new, shorter model that Switch first showed at the Prawaas 5.0 bus show in July. The value of the order and the delivery schedule have not been disclosed.</p>
<h2>Part of the PM-eBus Sewa scheme</h2>
<p>The buses come under the third tender of PM-eBus Sewa, the central scheme that pays operators to run electric buses in cities. Convergence Energy Services Ltd (CESL), a government company, runs the tenders for the Ministry of Housing and Urban Affairs. Under this model, the state transport body does not buy the buses. A private operator such as Sai Green buys and runs them on a 12-year contract.</p>
<h2>Where the buses will run</h2>
<p>According to electrive, these 593 buses are for Sai Green's contracts in Andhra Pradesh and Kerala. Across PM-eBus Sewa, Sai Green holds contracts for 1,236 buses in Andaman and Nicobar, Andhra Pradesh, Kerala, Punjab and Telangana. The companies have not said that any of this order will run in Telangana.</p>
<h2>What the companies said</h2>
<p>Switch CEO Ganesh Mani said the buses are built for "high uptime, superior passenger comfort, and compelling total cost of ownership."</p>
<p>Electric buses are a growing part of the market. Read how <a href="/news/electric-buses-10-percent-new-bus-sales-india-april-november-2026">they now make up about one in ten new buses sold in India</a>, and how Hyderabad's Olectra <a href="/news/olectra-5000th-electric-bus-hyderabad-plant">rolled out its 5,000th electric bus</a> this month.</p>`,
    quick: "Switch Mobility, Ashok Leyland's electric arm, will supply 593 air-conditioned electric buses (313 EiV9 and 280 EiV12) to Hyderabad-based Sai Green Projects under the PM-eBus Sewa scheme. The buses are for routes in Andhra Pradesh and Kerala.",
    faqs: [
      { question: "How many buses did Switch Mobility get an order for?", answer: "593 electric buses: 313 of the 9-metre EiV9 and 280 of the 12-metre EiV12, all air-conditioned." },
      { question: "Who is Sai Green Projects?", answer: "A Hyderabad-based operator that runs electric buses under the PM-eBus Sewa scheme. It holds contracts for 1,236 buses across five states and union territories." },
      { question: "Will these buses run in Hyderabad?", answer: "Reports say this order is for Andhra Pradesh and Kerala. Neither company has said any of these buses will run in Telangana." },
    ],
    sources: src([["Autocar Professional, Switch Mobility secures 593 electric bus order under PM e-Bus Sewa Tender 3 (10 Dec 2026)", "https://www.autocarpro.in/news/switch-mobility-secures-593-electric-bus-order-under-pm-ebus-sewa-tender-3-136488"], ["electrive, Switch Mobility secures an order for 593 electric buses (11 Dec 2026)", "https://electrive.com/2026/12/11/india-switch-mobility-secures-an-order-for-593-electric-buses"]], ph?.credit ?? ""),
  };
}

async function retrofit(): Promise<Post> {
  const ph = PHOTOS.gas;
  return {
    at: "2026-12-25T13:30:00+05:30", slug: "morth-draft-rules-cng-lng-hydrogen-retrofit-diesel-trucks-buses",
    title: "Draft Rules Would Let Diesel Trucks and Buses Convert to CNG, LNG or Hydrogen",
    excerpt: "The transport ministry has proposed rules for converting heavy diesel trucks and buses already on the road to CNG, LNG or hydrogen. Here is what fleet owners need to know.",
    tags: ["trucks", "buses", "CNG", "LNG", "hydrogen", "MoRTH", "commercial vehicles"], cover: ph?.cover ?? null,
    body: `
<p>Truck and bus owners may soon be allowed to convert their diesel vehicles to run on gas. The Ministry of Road Transport and Highways (MoRTH) has published two draft notifications. One sets rules for converting heavy BS-VI diesel vehicles to CNG, bio-CNG or LNG. The other covers conversion to hydrogen engines. Both are drafts, open for public comment, and not yet law.</p>
<h2>Which vehicles are covered</h2>
<p>The gas draft (G.S.R. 1056(E), dated 9 December 2026) applies to BS-VI diesel vehicles already on the road with a gross vehicle weight above 3.5 tonnes. That covers medium and heavy trucks, tippers and buses, but not small commercial vehicles like the Tata Ace or Mahindra Jeeto. The hydrogen draft also covers in-use vehicles above 3.5 tonnes. Reports differ on whether it includes BS-VI vehicles or only older BS-IV ones.</p>
<h2>How a conversion would be approved</h2>
<ul>
<li><strong>Approval per model:</strong> each conversion kit must be approved for each make and model of vehicle. There is no single approval that covers all trucks.</li>
<li><strong>Ten tests:</strong> including emissions, on-board diagnostics, hill climbing, fuel consumption, electrical interference, fuel-system safety, load and engine cooling. Real-world emissions are measured on the road with portable equipment.</li>
<li><strong>Range for buses:</strong> a converted bus must be able to travel at least 250 km on a full tank.</li>
<li><strong>Who can fit it:</strong> only workshops authorised by the kit maker or the vehicle maker.</li>
<li><strong>Renewal:</strong> approvals last three years. Kit makers that fit more than 1,000 kits a year on one vehicle family face checks that the kits keep meeting the rules.</li>
</ul>
<p>For hydrogen, the tests focus on NOx emissions, along with diagnostics, hill climbing, electrical interference and range. Smoke and particulate tests do not apply to hydrogen conversions.</p>
<h2>What it means for fleet owners</h2>
<p>Today, diesel is the default for heavy trucks and buses, and a new gas or electric truck costs much more. A legal retrofit route would let owners switch fuel without buying a new vehicle, which could suit fleets running regular routes near CNG or LNG stations. The rules do not say what a conversion will cost, and approved kits will take time to appear after the rules are final.</p>
<p>The ministry is taking comments for 30 days from when the draft was published, so until about mid-January 2027. The final rules and the date they take effect are still to come. If you are planning a truck purchase now, note that <a href="/news/tata-motors-ashok-leyland-truck-price-hike-january-2027">truck prices go up in January</a>.</p>`,
    quick: "The transport ministry has proposed draft rules to let in-use diesel trucks and buses above 3.5 tonnes be converted to CNG, LNG or hydrogen, using approved kits fitted at authorised workshops. The rules are open for comment until about mid-January 2027 and are not yet in force.",
    faqs: [
      { question: "Can I convert my diesel truck to CNG?", answer: "Not yet under these rules. MoRTH has only published draft rules for BS-VI diesel vehicles above 3.5 tonnes. Once they are final, conversions will need an approved kit fitted at an authorised workshop." },
      { question: "Do the draft rules cover small commercial vehicles?", answer: "No. They cover vehicles with a gross vehicle weight above 3.5 tonnes, such as medium and heavy trucks, tippers and buses." },
      { question: "When will the retrofit rules come into force?", answer: "No date has been set. The drafts are open for public comment for 30 days, until about mid-January 2027, after which the ministry will publish final rules." },
    ],
    sources: src([["Autocar Professional, MoRTH draft rules set standards for heavy vehicle CNG retrofits (17 Dec 2026)", "https://www.autocarpro.in/news/morth-draft-rules-set-standards-for-heavy-vehicle-cng-retrofits-136646"], ["Maxabout, MoRTH proposes gas retrofits for heavy BS-VI diesel vehicles (14 Dec 2026)", "https://autos.maxabout.com/news/morth-proposes-gas-retrofits-for-heavy-bs-vi-diesel-vehicles"], ["Autocar Professional, MoRTH proposes hydrogen engine retrofit rules for heavy vehicles (18 Dec 2026)", "https://www.autocarpro.in/news/morth-proposes-hydrogen-engine-retrofit-rules-for-heavy-vehicles-136671"]], ph?.credit ?? ""),
  };
}

async function montra(): Promise<Post> {
  const ph = PHOTOS.truck;
  return {
    at: "2026-12-25T16:00:00+05:30", slug: "montra-electric-rhino-trucks-dalmia-cement-assam-110th-truck",
    title: "Montra Electric Delivers 110th Rhino Electric Truck to Dalmia Cement in Assam",
    excerpt: "Montra Electric's Rhino 5538 heavy electric trucks now haul clinker and coal for Dalmia Cement in Assam, in what it calls Northeast India's largest electric truck fleet.",
    tags: ["electric trucks", "Montra Electric", "Rhino 5538", "Dalmia Cement", "commercial vehicles"], cover: ph?.cover ?? null,
    body: `
<p>Montra Electric, the electric vehicle business of the Murugappa Group's TI Clean Mobility, flagged off its 110th Rhino 5538 electric truck for Dalmia Cement in Assam on 21 December. The company says this makes it the largest fleet of heavy electric trucks in Northeast India. The trucks were bought with support from the central PM E-DRIVE scheme.</p>
<h2>What the trucks do</h2>
<p>The trucks carry clinker and coal for Dalmia Cement, run by three logistics companies: Enviiro Wheels, AVG Logistics and Flytta Green. Each truck carries 40 tonnes a trip on two routes from Umrangso.</p>
${table(["Route", "Distance (one way)"], [["Umrangso to Lanka", "75 km"], ["Umrangso to Jagi Road", "205 km"]])}
<p>Each truck covers 7,500 to 12,000 km a month, and the fleet is expected to cover about 1.29 crore km a year. Montra says the Rhino trucks already working for Dalmia have run 33.7 lakh km so far and avoided 2,850 tonnes of CO2 emissions.</p>
<h2>Rhino 5538 at a glance</h2>
${table(["Detail", "Figure"], [["Battery", "282 kWh LFP"], ["Power", "280 kW (380 hp)"], ["Torque", "2,000 Nm"], ["Gearbox", "6-speed automated manual"], ["Claimed range", "Up to 198 km"], ["Gross combination weight", "55 tonnes"]])}
<h2>Why it matters</h2>
<p>Heavy trucks are one of the hardest vehicles to electrify, because they carry big loads over long distances. Cement and mining are early users because their trucks run fixed routes between a plant and a depot, where charging can be planned. Fixed routes like these are what make electric trucks practical today.</p>
<p>For a look at the latest diesel heavy trucks, see our report on the <a href="/news/eicher-pro-7000-heavy-duty-truck-range-launched-india">Eicher Pro 7000 range</a>.</p>`,
    quick: "Montra Electric flagged off its 110th Rhino 5538 electric truck for Dalmia Cement in Assam on 21 December 2026. The 55-tonne trucks have a 282 kWh battery, a claimed range of up to 198 km, and haul clinker and coal on routes of 75 km and 205 km.",
    faqs: [
      { question: "What is the Montra Rhino 5538?", answer: "A heavy electric tractor-trailer truck from Montra Electric (TI Clean Mobility), with a 282 kWh LFP battery, 380 hp, 2,000 Nm, a 6-speed automated manual gearbox and a 55-tonne gross combination weight." },
      { question: "What is the range of the Montra Rhino electric truck?", answer: "Montra claims up to 198 km on a charge." },
      { question: "How many Montra electric trucks does Dalmia Cement use?", answer: "The 110th Rhino 5538 truck was flagged off on 21 December 2026, run by three logistics partners in Assam." },
    ],
    sources: src([["Autocar Professional, Montra Electric deploys 110th Rhino 5538 electric truck with Dalmia Cement in Assam (21 Dec 2026)", "https://www.autocarpro.in/news/montra-electric-deploys-110th-rhino-5538-electric-truck-with-dalmia-cement-in-assam-136731"], ["India Blooms, India's electric truck revolution gains momentum as Dalmia Cement adds 110th vehicle (21 Dec 2026)", "https://www.indiablooms.com/finance/indias-electric-truck-revolution-gains-momentum-as-dalmia-cement-adds-110th-vehicle/details"]], ph?.credit ?? ""),
  };
}

(async () => {
  const posts = await Promise.all([switchBuses(), retrofit(), montra()]);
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
    let cover: string | null = null;
    if (p.cover) {
      const buf = await makeCover(p.cover);
      cover = APPLY && !exists ? (await imagekit.upload({ file: buf, fileName: `${p.slug.slice(0, 60)}.jpg`, folder: "/walley/news", useUniqueFileName: true, tags: ["article"] })).url : `PREVIEW ${buf.length}b`;
      if (process.env.SAVE) await sharp(buf).toFile(`${process.env.SAVE}/${p.slug.slice(0, 30)}.jpg`);
    }
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${cover?.slice(0, 50) ?? "NONE"} | ${p.slug}`);
    if (!APPLY && process.env.SHOW) console.log(content.replace(/<\/(tr|h2|p|li)>/g, "\n").replace(/<\/td>/g, " | ").replace(/<[^>]+>/g, "").replace(/\n\s*\n/g, "\n"));
    if (exists || !APPLY) continue;
    if (!cover) throw new Error(`no cover for ${p.slug}`);
    await prisma.news.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), type: "news" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
