// 23 Dec 2026 batch: three electric vehicle stories for 24–25 December.
// Every figure comes from the sources linked at the end of each article; catalogue prices are read from the database.
// Usage: npx tsx --env-file .env prisma/seed-dec23-ev-news.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { formatPrice } from "../lib/price";
import { onRoadHyderabad } from "../lib/onroad-telangana";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][], note = "") =>
  `<p class="sources"><em>${note}Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

type V = { id: string; slug: string; name: string; type: string; priceMin: number | null; featuredImage: string | null; brand: { slug: string; name: string } };
const get = async (slug: string) => {
  const v = (await prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true, slug: true, name: true, type: true, priceMin: true, featuredImage: true, brand: { select: { slug: true, name: true } } } })) as V | null;
  if (!v) throw new Error(`not in catalogue: ${slug}`);
  return v;
};
const a = (v: V, text = `${v.brand.name} ${v.name}`) => `<a href="/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}">${text}</a>`;
const from = (v: V) => (v.priceMin ? formatPrice(v.priceMin) : "price on request");

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; vehicleId?: string; body: string; quick: string; faqs: Faq[]; sources: string };

async function januaryEvs(): Promise<Post> {
  const [safari, harrierEv, creta, nexonEv, be6] = await Promise.all(["tata-safari", "tata-harrier-ev", "hyundai-creta-electric", "tata-nexon-ev", "mahindra-be-6"].map(get));
  return {
    at: "2026-12-24T18:30:00+05:30", slug: "electric-suvs-january-2027-mahindra-beacon-tata-safari-ev-hyundai-ioniq-p",
    title: "January 2027 Electric SUVs: Mahindra Beacon, Tata Safari EV and Hyundai Ioniq P",
    excerpt: "Mahindra, Tata and Hyundai each plan to show a new electric SUV in the first half of January. Here are the dates, how firm they are and what we know so far.",
    tags: ["electric cars", "upcoming cars", "Tata Safari EV", "Hyundai Ioniq P", "Mahindra Beacon"], cover: harrierEv.featuredImage, vehicleId: harrierEv.id,
    body: `
<p>January 2027 will be a busy month for electric SUVs. Mahindra, Tata and Hyundai each plan to show a new model within six days of each other, ahead of the Bharat Mobility Global Expo in February. None of the three has prices yet.</p>
${table(["Model", "Date", "How firm", "Type"], [["Mahindra Beacon (BE 07)", "11 January", "Confirmed by Mahindra", "Unveil"], ["Tata Safari EV", "13 January", "Reported, not yet announced by Tata", "Unveil, launch expected in January"], ["Hyundai Ioniq P (name expected)", "16 January", "Reported by Autocar India", "Unveil, prices possibly at Auto Expo (4–9 February)"]])}
<h2>Mahindra Beacon, 11 January</h2>
<p>Mahindra's next electric SUV, developed as the BE 07, will be unveiled on 11 January. Mahindra released a new teaser on 22 December. Read our <a href="/news/mahindra-beacon-electric-suv-be-07-unveil-11-january-2027">full Beacon report</a> for what is known so far. It will sit in Mahindra's BE range alongside the ${a(be6, "BE 6")}.</p>
<h2>Tata Safari EV, 13 January</h2>
<p>The electric Safari will be Tata's first three-row electric SUV. CarWale lists it for unveiling on 13 January, and CarToQ reports a Tata event on that date, but Tata has not announced it publicly. It is expected to share its platform and batteries with the ${a(harrierEv, "Harrier EV")}, which offers 65 kWh and 75 kWh packs and rear or all-wheel drive, with six and seven-seat layouts. CarWale estimates a price of ₹26 to ₹30 lakh, ex-showroom. For comparison, the petrol and diesel ${a(safari, "Safari")} starts at ${from(safari)} and the Harrier EV at ${from(harrierEv)} in our catalogue.</p>
<h2>Hyundai Ioniq P, 16 January</h2>
<p>Hyundai's first electric SUV under four metres is due to be unveiled on 16 January, according to Autocar India. Hyundai has not confirmed the name, but it is expected to be called the Ioniq P. It is expected to use the platform of the Inster, a small electric car Hyundai sells abroad, and will come in Standard and Long Range versions with Level 2 driver assistance. Battery sizes are not confirmed. It will sit below the ${a(creta, "Creta Electric")} (from ${from(creta)}) and take on the ${a(nexonEv, "Nexon EV")} and the XUV 3XO EV. Price estimates range from about ₹10 lakh to ₹17.5 lakh, so wait for the official figures.</p>
<h2>Should you wait?</h2>
<p>If you need a car now, remember that Telangana's road tax waiver for electric vehicles ends on 31 December 2026, so a January launch will cost more on the road than an EV registered this month. If you want a seven-seat EV or a small Hyundai, waiting a few weeks for prices makes sense. See our list of <a href="/blog/most-affordable-electric-cars-india-under-20-lakh">electric cars under ₹20 lakh</a> to compare.</p>`,
    quick: "Three electric SUVs are due in January 2027: the Mahindra Beacon on 11 January, the Tata Safari EV on 13 January (reported) and Hyundai's compact Ioniq P on 16 January. Prices for all three are still to be announced.",
    faqs: [
      { question: "When will the Tata Safari EV launch?", answer: "It is listed for unveiling on 13 January 2027, with a launch expected in January. Tata has not announced the date publicly yet." },
      { question: "What is the Hyundai Ioniq P?", answer: "Hyundai's expected name for its first sub-four-metre electric SUV for India, due to be unveiled on 16 January 2027. It will sit below the Creta Electric." },
      { question: "What is the expected price of the Tata Safari EV?", answer: "CarWale estimates ₹26 lakh to ₹30 lakh ex-showroom. Tata has not announced prices." },
    ],
    sources: src([["Autocar India, Hyundai Ioniq P EV to debut on January 16 (26 Nov 2026)", "https://www.autocarindia.com/car-news/hyundai-ioniq-p-ev-to-debut-on-january-16-441421"], ["CarWale, Hyundai Ioniq P", "https://www.carwale.com/hyundai-cars/ioniq-p/"], ["CarWale, Tata Safari EV", "https://www.carwale.com/tata-cars/safari-ev/"], ["CarToQ, Tata Safari EV launch in January 2027", "https://www.cartoq.com/car-news/tata-safari-ev-launch-january-2027/"], ["CarToQ, three confirmed launches of January 2027", "https://www.cartoq.com/car-news/tata-safari-ev-mahindra-beacon-hyundai-ioniq-p-january-2027/"]], "Cover photo: the Tata Harrier EV, which the Safari EV is expected to be based on. "),
  };
}

async function ola(): Promise<Post> {
  const [s1x, s1pro, roadster, iqube, chetak] = await Promise.all(["ola-electric-s1-x", "ola-electric-s1-pro", "ola-electric-roadster-x", "tvs-iqube", "bajaj-chetak"].map(get));
  return {
    at: "2026-12-24T20:30:00+05:30", slug: "ola-electric-coo-retires-november-sales-fall-dealer-model",
    title: "Ola Electric: COO Retires, November Sales Fall to 8,771 as It Moves to Dealers",
    excerpt: "Ola Electric's COO leaves on 31 December, its registrations fell about 28% in November and it is switching to dealer showrooms. What it means if you own or plan to buy one.",
    tags: ["Ola Electric", "electric scooters", "EV sales", "Ola S1"], cover: s1pro.featuredImage, vehicleId: s1pro.id,
    body: `
<p>Ola Electric, once India's biggest electric scooter maker, is going through a difficult patch. Its chief operating officer is leaving, its sales have dropped again, and it is changing how it sells scooters.</p>
<h2>COO leaves on 31 December</h2>
<p>Ola Electric told the stock exchanges on 10 December that its COO, Shaun William Calvert, will step down at the close of business on 31 December 2026, citing planned retirement. He joined in March 2023. The company has not named a successor.</p>
<h2>November registrations down about 28%</h2>
<p>Ola registered 8,771 electric two-wheelers in November 2026, according to Vahan data, down from 12,192 in October. Its market share fell below 4% for the first time, and it dropped out of the top five electric two-wheeler makers. ${a(iqube, "TVS")} led the market in November, with ${a(chetak, "Bajaj")} gaining share.</p>
<h2>A switch to dealer showrooms</h2>
<p>Ola has stopped taking orders at its company-owned stores from 1 November and now sells through dealer partners. It had 255 dealer partners running 319 stores by early November, and is aiming for about 450 stores by the end of December and 700 by March 2027. The company's revenue for the July to September quarter fell 39% from a year earlier to ₹421 crore, with a loss of ₹362 crore.</p>
<h2>What it means for buyers</h2>
<ul>
<li><strong>If you own an Ola:</strong> ask your nearest store whether it is now run by a dealer and where your scooter will be serviced. Keep your warranty papers and service records.</li>
<li><strong>If you are thinking of buying:</strong> Ola's prices are among the lowest, with the ${a(s1x, "S1 X")} from ${from(s1x)}, the ${a(s1pro, "S1 Pro")} from ${from(s1pro)} and the ${a(roadster, "Roadster X")} motorcycle from ${from(roadster)}. Before you buy, visit the service centre you would use and ask other owners nearby how long repairs take.</li>
<li><strong>Timing:</strong> Telangana's road tax waiver for EVs ends on 31 December, so any electric scooter registered in January will cost more on the road.</li>
</ul>
<p>See which electric scooters buyers chose in our <a href="/blog/top-10-best-selling-electric-scooters-india-november-2026">best-selling electric scooters</a> list.</p>`,
    quick: "Ola Electric's COO Shaun William Calvert retires on 31 December 2026. Ola's registrations fell to 8,771 in November, below 4% market share, and it now sells through dealer showrooms instead of its own stores.",
    faqs: [
      { question: "Who is leaving Ola Electric?", answer: "Chief operating officer Shaun William Calvert, who retires at the close of business on 31 December 2026. No successor has been named." },
      { question: "How many scooters did Ola Electric sell in November 2026?", answer: "8,771 registrations according to Vahan data, down from 12,192 in October. Its market share fell below 4%." },
      { question: "Where do I get my Ola scooter serviced now?", answer: "Ola is moving its stores to dealer partners. Ask your nearest Ola store which service centre now handles your scooter." },
    ],
    sources: src([["Angel One, Ola Electric share price in focus as COO announces retirement (11 Dec 2026)", "https://www.angelone.in/news/stocks/ola-electric-share-price-in-focus-as-coo-shaun-william-calvert-announces-retirement"], ["Sahyadri Startups, Shaun William Calvert to leave Ola Electric (11 Dec 2026)", "https://sahyadristartups.com/consumer-tech/auto/shaun-william-calvert-ola-electric-exit/"], ["NationPress, Ola Electric slips out of top 5 EV makers (1 Dec 2026)", "https://www.nationpress.com/all/ola-electric-slips-out-of-top-5-ev-makers"]]),
  };
}

async function subsidy(): Promise<Post> {
  const slugs = ["tvs-iqube", "bajaj-chetak", "ather-rizta", "honda-activa-e"];
  const vs = await Promise.all(slugs.map(get));
  const BEFORE = new Date("2026-12-30T12:00:00+05:30"), AFTER = new Date("2027-01-02T12:00:00+05:30");
  const rows = vs.map((v) => { const b = onRoadHyderabad(v.priceMin!, "two-wheeler", { electric: true, now: BEFORE }).total, f = onRoadHyderabad(v.priceMin!, "two-wheeler", { electric: true, now: AFTER }).total; return { v, b, f }; });
  return {
    at: "2026-12-25T08:30:00+05:30", slug: "electric-scooter-hyderabad-january-2027-tax-waiver-ends-pm-e-drive-subsidy-continues",
    title: "Buying an Electric Scooter in Hyderabad From January: Tax Waiver Ends, Subsidy Stays",
    excerpt: "Telangana's EV tax waiver ends on 31 December, but the central PM E-DRIVE subsidy of up to ₹5,000 continues to March 2028. Here is how on-road prices change.",
    tags: ["electric scooters", "PM E-DRIVE", "EV subsidy", "EV road tax", "Hyderabad"], cover: vs[0].featuredImage, vehicleId: vs[0].id,
    body: `
<p>Two different incentives bring down the price of an electric scooter in Hyderabad, and from 1 January 2027 only one of them will remain.</p>
<h2>What ends: Telangana's tax waiver</h2>
<p>Telangana exempts electric vehicles from life tax and registration fees until 31 December 2026. From 1 January 2027, a new electric scooter pays the normal two-wheeler life tax: 12% of the ex-showroom price between ₹50,000 and ₹1 lakh, and 15% between ₹1 lakh and ₹2 lakh. Unless the state extends the waiver, that adds more than ₹10,000 to the on-road price of most popular electric scooters.</p>
<h2>What stays: the PM E-DRIVE subsidy</h2>
<p>The central government's PM E-DRIVE subsidy for electric two-wheelers has been extended to 31 March 2028. It is ₹2,500 per kWh of battery capacity, capped at ₹5,000 per scooter, for models with an ex-factory price up to ₹1.5 lakh. The subsidy is taken off the price at the dealer, so it is usually already included in the ex-showroom prices makers quote. The scheme has a fixed budget of ₹2,767 crore, so it could end earlier if the money runs out.</p>
<h2>How on-road prices change</h2>
${table(["Scooter", "Ex-showroom from", "On-road if registered by 31 Dec (est.)", "On-road from 1 Jan 2027 (est.)", "Difference"], rows.map((r) => [a(r.v), rupees(r.v.priceMin!), rupees(r.b), rupees(r.f), rupees(r.f - r.b)]))}
<p><em>Hyderabad on-road figures are our estimates for the cheapest variant, for an individual buyer, including tax, registration and insurance, from catalogue prices as of 23 December 2026. Ask the dealer for the exact figure.</em></p>
<h2>What to do</h2>
<p>If you have chosen a scooter, ask the dealer whether it can be registered by 31 December: delivery alone is not enough, the registration date is what counts. If it cannot, the PM E-DRIVE subsidy will still apply in January. See our guide to <a href="/blog/scooters-under-1-lakh-india-petrol-electric">scooters under ₹1 lakh</a> and our report on <a href="/news/telanganas-ev-road-tax-and-registration-fee-waiver-ends-december-31">the waiver ending</a>.</p>`,
    quick: "From 1 January 2027, electric scooters in Hyderabad pay life tax again because Telangana's waiver ends on 31 December 2026. The central PM E-DRIVE subsidy of up to ₹5,000 continues until 31 March 2028.",
    faqs: [
      { question: "Is the PM E-DRIVE subsidy still available in 2027?", answer: "Yes. It has been extended to 31 March 2028, at ₹2,500 per kWh capped at ₹5,000 per scooter, as long as the scheme's budget lasts." },
      { question: "How much more will an electric scooter cost in Hyderabad from January 2027?", answer: `It depends on the price. For the ${rows[0].v.brand.name} ${rows[0].v.name}, our estimate rises by about ${rupees(rows[0].f - rows[0].b)} on the road, because life tax and registration fees apply again.` },
      { question: "Does delivery by 31 December count for the Telangana waiver?", answer: "The registration date is what matters. Ask the dealer to confirm the scooter will be registered by 31 December 2026." },
    ],
    sources: src([["Autocar India, PM E-Drive subsidy for electric two-wheelers extended to March 2028", "https://www.autocarindia.com/industry/pm-e-drive-subsidy-for-electric-two-wheelers-extended-to-march-2028-440459"], ["Autocar Professional, Govt extends PM E-Drive subsidy for e2Ws till FY28", "https://www.autocarpro.in/news/govt-extends-pm-e-drive-subsidy-for-e2ws-till-fy28-increases-allocation-134036"], ["DriveSpark, PM E-Drive subsidy extended till FY28", "https://www.drivespark.com/two-wheelers/2026/pm-e-drive-subsidy-electric-two-wheelers-extended-fy28-087949.html"]]),
  };
}

(async () => {
  const posts = await Promise.all([januaryEvs(), ola(), subsidy()]);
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
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${p.cover ? "y" : "n"} | ${p.slug}`);
    if (!APPLY && process.env.SHOW) console.log(content.replace(/<\/(tr|h2|p|li)>/g, "\n").replace(/<\/td>/g, " | ").replace(/<[^>]+>/g, "").replace(/\n\s*\n/g, "\n"));
    if (exists || !APPLY) continue;
    await prisma.news.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: p.cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), vehicleId: p.vehicleId, type: "news" } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
