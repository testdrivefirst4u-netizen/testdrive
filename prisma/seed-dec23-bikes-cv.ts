// 23 Dec 2026 batch: two bike stories and two commercial-vehicle stories, spread over the publish slots.
// Every figure comes from the sources linked at the end of each article. Photos: the maker's own website,
// our catalogue, or Wikimedia Commons (CC BY-SA 4.0, credited in the article). Skips slugs that already exist.
// Usage: npx tsx --env-file .env prisma/seed-dec23-bikes-cv.ts [--apply]
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { imagekit } from "../lib/imagekit";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";
const W = 1600, H = 900;

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][], note = "") =>
  `<p class="sources"><em>${note}Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;

const vehicle = (slug: string) => prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true, slug: true, type: true, featuredImage: true, brand: { select: { slug: true } } } });
const link = async (slug: string, text: string) => {
  const v = await vehicle(slug);
  if (!v) { console.log("not in catalogue:", slug); return text; }
  const dir = v.type === "CAR" ? "cars" : v.type === "COMMERCIAL" ? "commercial" : v.type === "EV" ? "ev" : "bikes";
  return `<a href="/${dir}/${v.brand.slug}/${v.slug}">${text}</a>`;
};

type Cover = { url: string; ua?: string; crop?: { left: number; top: number; width: number; height: number }; studio?: boolean };
async function makeCover(c: Cover): Promise<Buffer> {
  const r = await fetch(c.url, { headers: { "User-Agent": c.ua ?? "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36" }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${c.url}`);
  let buf: Buffer = Buffer.from(await r.arrayBuffer());
  if (c.crop) buf = await sharp(buf).extract(c.crop).toBuffer();
  if (c.studio) {
    const cut = await sharp(buf).trim({ threshold: 20 }).resize(1360, 780, { fit: "inside" }).png().toBuffer();
    const bg = Buffer.from(`<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="#ffffff"/></svg>`);
    return sharp(bg).composite([{ input: cut, gravity: "centre" }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  }
  return sharp(buf).resize(W, H, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | Cover | null; vehicleId?: string; body: string; quick: string; faqs: Faq[]; sources: string };

const COMMONS_UA = "TestDriveFirst-bot/1.0 (https://www.testdrivefirst.com)";
const CREDIT = (file: string, page: string) => `Cover photo: ${file} by TG09Z, <a href="${page}" rel="nofollow noopener" target="_blank">CC BY-SA 4.0</a>, via Wikimedia Commons. `;

async function olectra(): Promise<Post> {
  return {
    at: "2026-12-23T16:00:00+05:30", slug: "olectra-5000th-electric-bus-hyderabad-plant",
    title: "Olectra Rolls Out Its 5,000th Electric Bus From Its Hyderabad Plant",
    excerpt: "Hyderabad-based Olectra says it is the first Indian maker to build 5,000 electric buses. Its buses run in 10 states, three union territories and over 55 cities.",
    tags: ["Olectra", "electric bus", "Hyderabad", "commercial vehicles", "Telangana"],
    cover: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/TGSRTC_Electric_Metro_Express_Bus_1.jpg/1920px-TGSRTC_Electric_Metro_Express_Bus_1.jpg", ua: COMMONS_UA, crop: { left: 0, top: 340, width: 1920, height: 1080 } },
    body: `
<p>Olectra Greentech has rolled out its 5,000th electric bus at its factory in Hyderabad. Managing Director Mahesh Babu Subramanian flagged off the bus, and the company announced the milestone on 14 December 2026. Olectra says it is the first electric bus maker in India to reach 5,000 buses.</p>
<h2>Olectra in numbers</h2>
${table(["Detail", "Figure"], [["Electric buses built", "5,000"], ["Where they run", "10 states, 3 union territories, over 55 cities"], ["Distance covered by the fleet", "Over 800 million km"], ["CO2 emissions avoided (company estimate)", "Over 7 lakh tonnes"], ["Hyderabad factory", "150 acres"]])}
<p>All the figures come from the company. Olectra did not say which customer the 5,000th bus is for, or how many buses it still has on order.</p>
<h2>Why it matters for Hyderabad</h2>
<p>Olectra builds its buses in Hyderabad, and TGSRTC runs Olectra electric buses on city routes, like the Metro Express bus in our cover photo. The company says its plant is ready for rising demand for clean commercial transport.</p>
<p>That demand is growing across the country. Electric buses made up 10.01% of all new buses sold in India between April and November 2026, up from 7.20% in the whole of the previous financial year.</p>
<h2>What Olectra said</h2>
<p>Subramanian called the 5,000th bus a moment of pride for the company and said being first in India was "only the beginning". He said Olectra would keep investing in technology and manufacturing.</p>`,
    quick: "Olectra Greentech rolled out its 5,000th electric bus at its Hyderabad factory, announced on 14 December 2026. The company says it is the first Indian electric bus maker to reach 5,000, with buses in over 55 cities.",
    faqs: [
      { question: "Where are Olectra electric buses made?", answer: "At Olectra's 150-acre factory in Hyderabad, Telangana." },
      { question: "How many electric buses has Olectra built?", answer: "5,000, as of December 2026. Olectra says it is the first electric bus maker in India to reach that number." },
      { question: "Where do Olectra electric buses run?", answer: "In 10 states, three union territories and more than 55 cities, including TGSRTC routes in Hyderabad." },
    ],
    sources: src([["Telangana Today, Olectra rolls out 5,000th electric bus (14 Dec 2026)", "https://telanganatoday.com/olectra-rolls-out-5-000th-electric-bus-for-web"], ["Autocar Professional, Olectra's electric bus fleet crosses 5,000-unit mark (15 Dec 2026)", "https://www.autocarpro.in/news/olectras-electric-bus-fleet-crosses-5000-unit-mark-136571"], ["Tractor Junction, Olectra 5,000th electric bus (15 Dec 2026)", "https://trucks.tractorjunction.com/en/news/olectra-5000th-electric-bus-milestone-india"]],
      CREDIT("TGSRTC Electric Metro Express Bus 1", "https://commons.wikimedia.org/wiki/File:TGSRTC_Electric_Metro_Express_Bus_1.jpg")),
  };
}

async function eBusShare(): Promise<Post> {
  return {
    at: "2026-12-23T20:30:00+05:30", slug: "electric-buses-10-percent-new-bus-sales-india-april-november-2026",
    title: "Electric Buses Are Now 1 in 10 New Buses Sold in India",
    excerpt: "5,291 electric buses were registered between April and November 2026, or 10.01% of all new buses. That is nearly as many as in the whole of the previous year.",
    tags: ["electric bus", "bus sales", "PM E-DRIVE", "commercial vehicles"],
    cover: { url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/TGSRTC_Electric_Express_Bus_1.jpg/1920px-TGSRTC_Electric_Express_Bus_1.jpg", ua: COMMONS_UA, crop: { left: 0, top: 260, width: 1920, height: 1080 } },
    body: `
<p>One in every ten new buses sold in India is now electric. Between April and November 2026, the first eight months of the financial year, 5,291 electric buses were registered. That is 10.01% of all new buses.</p>
<h2>This year against last year</h2>
${table(["Period", "Electric buses registered", "Share of new buses"], [["April–November 2026 (8 months)", "5,291", "10.01%"], ["April 2025–March 2026 (full year)", "5,410", "7.20%"]])}
<p>With four months still to go, this year's total is already close to last year's. If sales carry on at the same pace, this year should end well ahead.</p>
<p>The figures were shared by Dr Hanif Qureshi, Additional Secretary at the Ministry of Heavy Industries, and reported by Autocar Professional. He argued that city buses, not private cars, are where electric transport makes the biggest difference. The reports did not give a maker-wise breakdown.</p>
<h2>What is driving it</h2>
<p>Most electric buses go to state transport bodies and city operators, and government schemes support them:</p>
<ul>
<li><strong>PM E-DRIVE:</strong> central support for electric buses, trucks and other electric vehicles.</li>
<li><strong>PM-eBus Sewa payment security:</strong> a guarantee that bus makers and operators get paid by state transport bodies, which makes lenders and makers more willing to supply buses.</li>
<li><strong>PLI scheme:</strong> production incentives for vehicle and parts makers, including electric vehicles.</li>
</ul>
<h2>Closer to home</h2>
<p>TGSRTC already runs electric buses in Hyderabad and on intercity routes such as Hyderabad to Karimnagar, like the JBM e-Express bus in our cover photo. Hyderabad is also home to Olectra, which has just <a href="/news/olectra-5000th-electric-bus-hyderabad-plant">rolled out its 5,000th electric bus</a>.</p>`,
    quick: "Electric buses made up 10.01% of new bus sales in India from April to November 2026, with 5,291 registered. In the whole of the previous financial year there were 5,410, a 7.20% share.",
    faqs: [
      { question: "How many electric buses were sold in India in 2026?", answer: "5,291 were registered between April and November 2026, which was 10.01% of all new buses sold in that time." },
      { question: "Are electric bus sales growing in India?", answer: "Yes. Their share rose from 7.20% in the year to March 2026 to 10.01% in April to November 2026." },
      { question: "Which schemes support electric buses in India?", answer: "PM E-DRIVE, the PM-eBus Sewa payment security mechanism and the PLI scheme for vehicle makers, all run by the Ministry of Heavy Industries." },
    ],
    sources: src([["Autocar Professional, Electric buses cross 10% of India's new bus sales in April-November FY27 (22 Dec 2026)", "https://www.autocarpro.in/news/electric-buses-cross-10-percent-of-indias-new-bus-sales-in-april-november-fy27-136751"], ["AIR News, Electric buses hit 10% sales share in India", "https://www.airnews.in/articles/61f52632c8-electric-buses-hit-10-sales-share-in-india-april-november-fy27"]],
      CREDIT("TGSRTC Electric Express Bus 1", "https://commons.wikimedia.org/wiki/File:TGSRTC_Electric_Express_Bus_1.jpg")),
  };
}

async function royalEnfield(): Promise<Post> {
  const hunter = await vehicle("royal-enfield-hunter-350");
  const [classic, hunterL, bullet, meteor, himalayan, guerrilla, interceptor, gt, superMeteor, shotgun] = await Promise.all([
    link("royal-enfield-classic-350", "Classic 350"), link("royal-enfield-hunter-350", "Hunter 350"), link("royal-enfield-bullet-350", "Bullet 350"), link("royal-enfield-meteor-350", "Meteor 350"),
    link("royal-enfield-himalayan-450", "Himalayan 450"), link("royal-enfield-guerrilla-450", "Guerrilla 450"), link("royal-enfield-interceptor-650", "Interceptor 650"), link("royal-enfield-continental-gt-650", "Continental GT 650"),
    link("royal-enfield-super-meteor-650", "Super Meteor 650"), link("royal-enfield-shotgun-650", "Shotgun 650")]);
  return {
    at: "2026-12-23T18:30:00+05:30", slug: "royal-enfield-sales-november-2026-hunter-overtakes-bullet-himalayan",
    title: "Royal Enfield November Sales: Hunter 350 Passes Bullet, Himalayan Nearly Triples",
    excerpt: "Royal Enfield sold 1,01,926 bikes in India in November, up 12.7%. The Classic 350 stayed on top, the Hunter 350 moved to second and the Himalayan grew 176%.",
    tags: ["Royal Enfield", "sales", "Hunter 350", "Classic 350", "Himalayan"], cover: hunter?.featuredImage ?? null, vehicleId: hunter?.id,
    body: `
<p>Royal Enfield sold 1,01,926 motorcycles in India in November 2026, up 12.74% from 90,405 a year earlier. The ${classic} stayed the best seller, and the ${hunterL} overtook the ${bullet} to take second place by 768 bikes.</p>
<h2>Royal Enfield sales by model, November 2026</h2>
${table(["Model", "November 2026", "November 2025", "Change"], [
  [classic, "37,024", "34,793", "+6.41%"], [hunterL, "23,188", "–", "+11.52%"], [bullet, "22,420", "–", "+9.12%"], [meteor, "10,100", "–", "+0.09%"],
  [himalayan, "3,376", "1,221", "+176.49%"], [`${interceptor} and ${gt}`, "3,052", "–", "+72.82%"], [guerrilla, "1,402", "663", "+111.46%"],
  [superMeteor, "1,188", "439", "+170.62%"], [shotgun, "176", "–", "+89.25%"], ["<strong>Total (India)</strong>", "<strong>1,01,926</strong>", "<strong>90,405</strong>", "<strong>+12.74%</strong>"]])}
<p>These are domestic sales, meaning bikes sent to Royal Enfield dealers in India. "–" means the November 2025 figure was not published.</p>
<h2>The 350s still do most of the work</h2>
<p>The four 350cc models together sold 92,732 bikes, or about 91% of Royal Enfield's sales in India. In October, the Hunter had been 721 bikes behind the Bullet.</p>
<h2>Bigger bikes are growing fastest</h2>
<p>The 450cc bikes, the Himalayan and Guerrilla, sold 4,778 together, up 153.61%. The 650cc range sold 4,416, nearly double last year's 2,298. Bikes above 350cc now make up about 9% of Royal Enfield's sales in India, against under 5% a year ago.</p>
<h2>Down from October</h2>
<p>Sales fell 16.13% from October's 1,21,527, which was boosted by festival buying. Royal Enfield also exported 8,843 bikes, taking its November total to 1,10,769. Between April and November it has sold 8,65,474 bikes in India, about 19% more than a year earlier.</p>
<p>Royal Enfield's share of the 350cc to 500cc segment was 84.52% in November. For prices of every model, see our <a href="/blog/royal-enfield-bikes-price-list-every-model">Royal Enfield price list</a>.</p>`,
    quick: "Royal Enfield sold 1,01,926 bikes in India in November 2026, up 12.74%. The Classic 350 led with 37,024, the Hunter 350 was second with 23,188 and the Himalayan grew 176% to 3,376.",
    faqs: [
      { question: "Which is Royal Enfield's best-selling bike?", answer: "The Classic 350, with 37,024 sold in India in November 2026. The Hunter 350 was second with 23,188 and the Bullet 350 third with 22,420." },
      { question: "How many bikes did Royal Enfield sell in November 2026?", answer: "1,01,926 in India, up 12.74% from November 2025. With 8,843 exports, the total was 1,10,769." },
      { question: "Are Royal Enfield 650cc bikes selling well?", answer: "Yes. The 650cc range sold 4,416 bikes in November 2026, almost double the 2,298 sold a year earlier." },
    ],
    sources: src([["RushLane, Royal Enfield sales breakup Nov 2026 (18 Dec 2026)", "https://www.rushlane.com/royal-enfield-sales-breakup-nov-2026-classic-leads-hunter-overtakes-bullet-12563624.html"], ["RushLane, 350cc to 500cc motorcycle sales Nov 2026 (22 Dec 2026)", "https://www.rushlane.com/350cc-to-500cc-motorcycle-sales-nov-2026-re-honda-triumph-12563769.html"], ["GaadiWaadi, Royal Enfield sales Nov 2026", "https://gaadiwaadi.com/royal-enfield-sales-nov-2026-classic-hunter-bullet-himalayan-650s/"], ["BikeDekho, Top 5 best-selling Royal Enfield bikes November 2026", "https://www.bikedekho.com/news/top-5-best-selling-royal-enfield-bikes-in-india-november-2026-20898"]]),
  };
}

async function kawasaki(): Promise<Post> {
  const himalayan = await link("royal-enfield-himalayan-450", "Royal Enfield Himalayan 450");
  return {
    at: "2026-12-24T08:30:00+05:30", slug: "kawasaki-kle500-s-launched-india-price-6-70-lakh-specs",
    title: "Kawasaki KLE500 S Launched in India at ₹6.70 Lakh: Specs, Features and Rivals",
    excerpt: "Kawasaki's new adventure bike has a 451cc twin, a 21-inch front wheel and a lower 830 mm seat for India. Deliveries began on 5 December.",
    tags: ["Kawasaki", "KLE500 S", "adventure bike", "launch"],
    cover: { url: "https://www.kawasaki-india.com/content/dam/products/pim/resource/kle/Resource_337879_27_KLE500F_540_GY1_DA_RF_K.jpg/_jcr_content/renditions/cq5dam.web.1280.1280.png", studio: true },
    body: `
<p>Kawasaki has launched the KLE500 S adventure motorcycle in India at ₹6.70 lakh (ex-showroom). It uses the 451cc engine from the Ninja 500 and sits between the Versys-X 300 and Versys 650 in Kawasaki's Indian range. Bookings are open and deliveries began on 5 December 2026.</p>
<h2>Kawasaki KLE500 S specifications</h2>
${table(["Detail", "KLE500 S (India)"], [["Price", "₹6.70 lakh (ex-showroom)"], ["Engine", "451cc parallel-twin, liquid-cooled"], ["Power", "52 hp at 10,000 rpm (as listed by Kawasaki India)"], ["Torque", "42.6 Nm at 7,500 rpm"], ["Gearbox", "6-speed, slip-and-assist clutch"], ["Seat height", "830 mm"], ["Kerb weight", "198 kg"], ["Fuel tank", "16 litres"], ["Wheels", "21-inch front, 17-inch rear, spoked (tubed tyres)"], ["Suspension travel", "185 mm front, 182 mm rear"], ["Ground clearance", "165 mm"], ["Colour", "Metallic Carbon Gray/Ebony"]])}
<p>Autocar India notes that the 52 hp figure is higher than the 45 hp quoted in the UK and may be a listing error by Kawasaki India, so treat the power figure with care until it is confirmed.</p>
<h2>Changed for India</h2>
<p>The Indian bike is the standard model only. The more expensive SE versions sold abroad are not offered yet. Kawasaki has lowered the seat from 870 mm to 830 mm, which will suit shorter riders. To do that, it has cut the suspension travel (210 mm and 196 mm abroad) and the ground clearance (185 mm abroad). That makes the India bike friendlier on the road but a little less capable on rough trails.</p>
<h2>Features</h2>
<p>The KLE500 S has an LCD screen with smartphone connectivity through Kawasaki's Rideology app, dual-channel ABS that can be switched for off-road riding, a 43 mm upside-down fork, and a windscreen with three height settings. A skid plate is standard, and panniers and a top box are sold as accessories.</p>
<h2>Rivals</h2>
${table(["Bike", "Price (ex-showroom)"], [["Kawasaki KLE500 S", "₹6.70 lakh"], ["BMW F 450 GS", "₹6.15 lakh"], ["Royal Enfield Himalayan 750 (top variant, introductory)", "₹6.29 lakh"], ["Honda NX500 E-Clutch", "₹7.44 lakh"]])}
<p>If the KLE500 S is more than you want to spend, the ${himalayan} offers a similar tall-wheel adventure layout for much less.</p>`,
    quick: "The Kawasaki KLE500 S costs ₹6.70 lakh (ex-showroom) in India. It has a 451cc twin, 21-inch front wheel, 830 mm seat and 16-litre tank. Deliveries began on 5 December 2026.",
    faqs: [
      { question: "What is the price of the Kawasaki KLE500 S in India?", answer: "₹6.70 lakh (ex-showroom). It comes in one variant and one colour, Metallic Carbon Gray/Ebony." },
      { question: "What is the seat height of the Kawasaki KLE500 S?", answer: "830 mm in India, lower than the 870 mm of the bike sold abroad." },
      { question: "What are the rivals of the Kawasaki KLE500 S?", answer: "The BMW F 450 GS, Royal Enfield Himalayan 750 and Honda NX500." },
    ],
    sources: src([["Autocar India, Kawasaki KLE500 S launched at Rs 6.70 lakh (3 Dec 2026)", "https://www.autocarindia.com/bike-news/kawasaki-kle500-s-launched-at-rs-670-lakh-441500"], ["evo India, Kawasaki KLE500 S launched in India (3 Dec 2026)", "https://www.evoindia.com/article/all-new-kawasaki-kle500-s-launched-in-india-at-rs-670-lakh"], ["Kawasaki India, KLE500 S", "https://www.kawasaki-india.com/en/motorcycles/kle/kle500-s-2027.html"]], "Photo: Kawasaki. "),
  };
}

(async () => {
  const posts = await Promise.all([olectra(), royalEnfield(), eBusShare(), kawasaki()]);
  const own = new Set(posts.map((p) => `/news/${p.slug}`));
  for (const p of posts) {
    const content = withAnswers(p.body.trim(), p.quick, p.faqs) + "\n" + p.sources;
    const back = articleFaqs(sanitizeArticleHtml(content));
    if (back.length !== p.faqs.length) throw new Error(`FAQ check failed: ${p.slug}`);
    for (const m of content.matchAll(/href="\/(news|blog)\/([^"]+)"/g)) {
      if (own.has(`/${m[1]}/${m[2]}`)) continue;
      const hit = m[1] === "news" ? await prisma.news.findUnique({ where: { slug: m[2] } }) : await prisma.blog.findUnique({ where: { slug: m[2] } });
      if (!hit) throw new Error(`broken link ${m[0]} in ${p.slug}`);
    }
    const exists = await prisma.news.findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    let cover = typeof p.cover === "string" || p.cover === null ? p.cover : null;
    if (p.cover && typeof p.cover !== "string") {
      const buf = await makeCover(p.cover);
      cover = APPLY && !exists ? (await imagekit.upload({ file: buf, fileName: `${p.slug.slice(0, 60)}.jpg`, folder: "/walley/news", useUniqueFileName: true, tags: ["article"] })).url : `PREVIEW ${buf.length}b`;
      if (!APPLY) await sharp(buf).toFile(`${process.env.PREVIEW_DIR ?? "."}/${p.slug.slice(0, 30)}.jpg`);
    }
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${cover?.slice(0, 50)} | ${p.slug}`);
    if (exists || !APPLY) continue;
    await prisma.news.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), vehicleId: p.vehicleId, type: "news" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})();
