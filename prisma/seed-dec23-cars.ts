// 23 Dec 2026 batch: three car stories for 24 December, plus a teaser update to the Mahindra Beacon story.
// Every figure comes from the sources linked at the end of each article; catalogue prices are read from the database.
// Usage: npx tsx --env-file .env prisma/seed-dec23-cars.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { withAnswers, articleFaqs, type Faq } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { formatPrice } from "../lib/price";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const AUTHOR = "TestDriveFirst Editorial";

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const src = (items: [string, string][], note = "") =>
  `<p class="sources"><em>${note}Sources: ${items.map(([t, u]) => `<a href="${u}" rel="nofollow noopener" target="_blank">${t}</a>`).join("; ")}.</em></p>`;

type V = { id: string; slug: string; priceMin: number | null; featuredImage: string | null; brand: { slug: string } };
const get = async (slug: string) => {
  const v = (await prisma.vehicle.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true, slug: true, priceMin: true, featuredImage: true, brand: { select: { slug: true } } } })) as V | null;
  if (!v) throw new Error(`not in catalogue: ${slug}`);
  return v;
};
const a = (v: V, text: string) => `<a href="/cars/${v.brand.slug}/${v.slug}">${text}</a>`;
const from = (v: V) => (v.priceMin ? formatPrice(v.priceMin) : "price on request");

type Post = { at: string; slug: string; title: string; excerpt: string; tags: string[]; cover: string | null; vehicleId?: string; body: string; quick: string; faqs: Faq[]; sources: string };

async function hondaOffers(): Promise<Post> {
  const [city, amaze, elevate, hybrid] = await Promise.all(["honda-city", "honda-amaze", "honda-elevate", "honda-city-e-hev"].map(get));
  return {
    at: "2026-12-24T11:00:00+05:30", slug: "honda-car-offers-december-2026-city-amaze-year-end-benefits",
    title: "Honda December Offers: Up to ₹1.86 Lakh Off the City, ₹66,800 Off the Amaze",
    excerpt: "Honda's year-end benefits run until 31 December. The City gets the most, the Amaze up to ₹66,800, and reports disagree on whether the Elevate is included.",
    tags: ["Honda", "Honda City", "Honda Amaze", "offers", "year-end discounts"], cover: city.featuredImage, vehicleId: city.id,
    body: `
<p>Honda is offering year-end benefits of up to ₹1.86 lakh on the ${a(city, "City")} and up to ₹66,800 on the ${a(amaze, "Amaze")} until 31 December 2026. The amount depends on the variant, the city and the dealer's stock.</p>
<h2>Honda offers, December 2026</h2>
${table(["Model", "Benefits up to", "Our listed price from"], [[a(city, "City"), "₹1,85,900", from(city)], [`${a(amaze, "Amaze")} (current model)`, "₹66,800", from(amaze)], ["Amaze (older second-generation model)", "₹57,600", "Dealer stock only"]])}
<p>Benefits are usually a mix of cash discount, exchange bonus, loyalty bonus and corporate offers. The reports we saw did not break the amounts down, so ask the dealer which parts you qualify for. You may not get the full amount if you have no car to exchange.</p>
<h2>What about the Elevate?</h2>
<p>Reports disagree. CarWale says there are no offers on the ${a(elevate, "Elevate")} or ZR-V this month. Other reports say Honda's website listed Elevate benefits of up to ₹1.04 lakh. Ask your dealer directly. It is also not clear whether the City offer covers the ${a(hybrid, "City e:HEV")} hybrid.</p>
<h2>Is it worth buying now?</h2>
<p>A big December discount can outweigh the drawback of a car registered in December, which counts as a year older when you sell it. Many brands also raise prices in January. Our guide on <a href="/blog/buy-car-december-2026-or-january-2027">buying in December or January</a> works through the numbers. Before you pay, get the offer in writing on the dealer's letterhead with the variant, colour and final on-road price.</p>`,
    quick: "Honda's December 2026 offers give up to ₹1.86 lakh off the City and up to ₹66,800 off the Amaze, until 31 December. Reports disagree on whether the Elevate is included, so check with your dealer.",
    faqs: [
      { question: "What discount is Honda giving on the City in December 2026?", answer: "Benefits of up to ₹1,85,900, valid until 31 December 2026. The amount depends on variant, city and stock." },
      { question: "Is there a discount on the Honda Amaze in December 2026?", answer: "Yes. Up to ₹66,800 on the current Amaze, and up to ₹57,600 on remaining stock of the older second-generation model." },
      { question: "Is there a discount on the Honda Elevate in December 2026?", answer: "Reports disagree. CarWale says there are no Elevate offers this month, while others report up to ₹1.04 lakh. Ask your dealer." },
    ],
    sources: src([["CarWale, Honda cars get year-end benefits of up to Rs 1.86 lakh (14 Dec 2026)", "https://www.carwale.com/news/honda-cars-get-year-end-benefits-of-up-to-rs-186-lakh/"], ["CarToQ, Honda December offers", "https://www.cartoq.com/car-news/honda-city-elevate-amaze-december-2026-offers/"], ["Spinny, Honda City discounts December 2026", "https://www.spinny.com/blog/honda-city-discounts-december-2026"], ["Autopunditz, Honda City and Amaze December 2026 offers", "https://www.autopunditz.com/post/honda-city-and-amaze-december-2026-offers-year-end-benefits-on-honda-sedans"]]),
  };
}

async function sGuard(): Promise<Post> {
  const s = await get("mercedes-benz-s-class");
  return {
    at: "2026-12-24T13:30:00+05:30", slug: "mercedes-benz-s-680-guard-launched-india-12-90-crore-armoured",
    title: "Mercedes-Benz S 680 Guard Launched in India at ₹12.90 Crore: Armoured V12 Limousine",
    excerpt: "The bullet-resistant S-Class has VR10 protection, a 612 PS V12 and an emergency air supply. Each car is built to its owner's security needs.",
    tags: ["Mercedes-Benz", "S-Class", "S 680 Guard", "armoured car", "launch"], cover: s.featuredImage, vehicleId: s.id,
    body: `
<p>Mercedes-Benz India has launched the S 680 Guard 4MATIC, an armoured version of the ${a(s, "S-Class")}, at ₹12.90 crore (ex-showroom, all-India). It was launched in Pune on 14 December 2026 and is aimed at people who need protection from armed attack.</p>
<h2>S 680 Guard at a glance</h2>
${table(["Detail", "S 680 Guard 4MATIC"], [["Price", "₹12.90 crore (ex-showroom)"], ["Engine", "6.0-litre V12 twin-turbo petrol"], ["Power and torque", "612 PS (604 bhp), 830 Nm"], ["Gearbox and drive", "9-speed automatic, all-wheel drive (4MATIC)"], ["Protection", "VR10 for body and glass"], ["Regular S-Class from", from(s)]])}
<h2>What VR10 protection means</h2>
<p>VR10 is the highest protection level for civilian vehicles under the German VPAM standard. The body and the glass are both certified, by the testing authority Beschussamt Ulm. Mercedes also tested the passenger cell with crash dummies built to mimic the human body and got the top rating of three stars.</p>
<h2>Safety equipment</h2>
<ul>
<li>Fire-extinguishing system for the engine bay and underbody</li>
<li>Emergency fresh-air supply with 900 litres of compressed air</li>
<li>Threat alarm with lights and sound</li>
<li>Intercom to speak to people outside without opening a door or window</li>
<li>Options: powered front and rear doors, hydraulic window lifters and flag holders</li>
</ul>
<p>Outside, it looks almost the same as a normal S-Class, which is the point. Each car is tailored to its owner's security requirements, so the final price can go higher with options.</p>
<h2>Price in context</h2>
<p>At ₹12.90 crore, the Guard costs nearly six times as much as a regular S-Class. Telangana charges 21% life tax on cars above ₹50 lakh, worked out on the ex-showroom price, so a Guard registered in Hyderabad would pay about ₹2.7 crore in life tax alone.</p>`,
    quick: "The Mercedes-Benz S 680 Guard costs ₹12.90 crore (ex-showroom) in India. It is an armoured S-Class with VR10 protection for body and glass, a 612 PS V12 engine and all-wheel drive. It was launched on 14 December 2026.",
    faqs: [
      { question: "What is the price of the Mercedes-Benz S 680 Guard in India?", answer: "₹12.90 crore (ex-showroom, all-India). Options and custom security features can add to that." },
      { question: "What protection does the S 680 Guard have?", answer: "VR10, the highest civilian level under the German VPAM standard, for both the body and the glass." },
      { question: "What engine does the S 680 Guard use?", answer: "A 6.0-litre twin-turbo V12 petrol with 612 PS and 830 Nm, a 9-speed automatic and all-wheel drive." },
    ],
    sources: src([["evo India, Mercedes-Benz S 680 Guard 4MATIC launched at Rs 12.90 crore (14 Dec 2026)", "https://www.evoindia.com/article/mercedes-benz-s-680-guard-4matic-launched-in-india-at-1290-crore"], ["DriveSpark, Mercedes-Benz S 680 Guard launched at Rs 12.90 crore (14 Dec 2026)", "https://www.drivespark.com/four-wheelers/2026/mercedes-benz-s-680-guard-launched-at-rs-12-90-crore-088687.html"], ["Business Today, Mercedes launches its most exclusive S-Class in India (16 Dec 2026)", "https://www.businesstoday.in/auto/story/fortress-on-wheels-mercedes-launches-its-most-exclusive-s-class-in-india-at-rs12-90-crore-573597-2026-12-16"]], "Cover photo: the regular S-Class, which looks almost the same outside. "),
  };
}

async function alpina(): Promise<Post> {
  const [b7, x7] = await Promise.all(["bmw-7-series", "bmw-x7"].map(get));
  return {
    at: "2026-12-24T16:00:00+05:30", slug: "bmw-alpina-india-debut-14-january-2027-b7-xb7",
    title: "BMW Alpina Comes to India on 14 January: What the New Luxury Brand Is",
    excerpt: "BMW Group India will introduce Alpina, a brand placed between top BMWs and Rolls-Royce, on 14 January 2027. The first models are the B7 and XB7.",
    tags: ["BMW", "Alpina", "luxury cars", "7 Series", "X7"], cover: b7.featuredImage,
    body: `
<p>BMW Group India has confirmed that Alpina will make its India debut on 14 January 2027. It will be a brand introduction, not a car launch, so prices of Alpina cars will be announced later.</p>
<h2>What Alpina is</h2>
<p>Alpina used to be an independent company that built faster, more luxurious versions of BMWs. BMW took over the brand at the start of 2026 and is turning it into its own top-end luxury label. It will sit between BMW's most expensive models and Rolls-Royce, in the same way Mercedes-Maybach sits above Mercedes-Benz.</p>
<h2>The first models</h2>
${table(["Model", "Based on", "Our listed price of the base car"], [["Alpina B7", a(b7, "BMW 7 Series"), from(b7)], ["Alpina XB7", a(x7, "BMW X7"), from(x7)]])}
<p>Both are due in 2027. The B7 uses a V8 petrol engine, and BMW says it will have a top speed of over 300 km/h. India launch dates have not been announced, and the cars are expected to be fully imported, which usually means a large premium over the BMWs they are based on.</p>
<h2>Where you will buy one</h2>
<p>A Reuters report, cited by Autocar India, says BMW plans to sell Alpina in 10 Indian cities. BMW has not confirmed the cities or whether Alpina will have its own showrooms or share BMW dealerships. We expect those details on 14 January.</p>`,
    quick: "BMW Alpina will make its India debut on 14 January 2027. It is a new luxury brand between top BMWs and Rolls-Royce. The first models, the B7 and XB7, are based on the 7 Series and X7, with India prices to come later.",
    faqs: [
      { question: "When is BMW Alpina coming to India?", answer: "BMW Group India will introduce the brand on 14 January 2027. Car prices and launch dates will come later." },
      { question: "Which Alpina cars will come to India?", answer: "The first models are the B7, based on the 7 Series, and the XB7, based on the X7. Both are due in 2027." },
      { question: "Is Alpina a separate brand from BMW?", answer: "Yes. It will be a separate luxury brand within BMW Group, placed between top BMW models and Rolls-Royce." },
    ],
    sources: src([["Autocar India, BMW to debut Alpina luxury brand in India on January 14 (8 Dec 2026)", "https://www.autocarindia.com/industry/bmw-to-debut-alpina-luxury-brand-in-india-on-january-14-441527"], ["DriveSpark, BMW Alpina India debut set for January 14 (13 Dec 2026)", "https://www.drivespark.com/four-wheelers/2026/bmw-alpina-india-debut-set-for-january-14-088677.html"], ["CarToQ, BMW to launch Alpina luxury brand in January 2027", "https://www.cartoq.com/car-news/bmw-alpina-india-launch-january-2027/"]], "Cover photo: the BMW 7 Series, on which the Alpina B7 is based. "),
  };
}

// Teaser update for the existing Beacon story, inserted before "What we don't know yet".
const BEACON = "mahindra-beacon-electric-suv-be-07-unveil-11-january-2027";
const BEACON_ANCHOR = "<h2>What we don't know yet</h2>";
const BEACON_UPDATE = `<h2>Update, 22 December: new teaser</h2>
<p>Mahindra has released a second teaser showing more of the outside. It shows slim headlamps set in a gloss-black panel, vertical C-shaped LED daytime running lights at each end, an illuminated logo on the front, a large glass roof and large dual-tone alloy wheels. RushLane reports that the teaser also shows camera-based mirrors in place of normal side mirrors and pop-out door handles. Test cars have been seen with both, but Mahindra has not confirmed them as features.</p>
`;
const BEACON_SOURCES = `; <a href="https://www.rushlane.com/mahindra-beacon-electric-suv-new-teaser-reveals-exterior-design-12563804.html" rel="nofollow noopener" target="_blank">RushLane, Mahindra Beacon new teaser reveals exterior design (22 Dec 2026)</a>; <a href="https://www.autocarindia.com/car-news/mahindra-be-07-spied-offers-clearest-look-yet-at-exterior-design-440477" rel="nofollow noopener" target="_blank">Autocar India, Mahindra BE 07 spied</a>.</em></p>`;

(async () => {
  const posts = await Promise.all([hondaOffers(), sGuard(), alpina()]);
  for (const p of posts) {
    const content = withAnswers(p.body.trim(), p.quick, p.faqs) + "\n" + p.sources;
    if (articleFaqs(sanitizeArticleHtml(content)).length !== p.faqs.length) throw new Error(`FAQ check failed: ${p.slug}`);
    for (const m of content.matchAll(/href="\/(news|blog)\/([^"]+)"/g)) {
      const hit = m[1] === "news" ? await prisma.news.findUnique({ where: { slug: m[2] } }) : await prisma.blog.findUnique({ where: { slug: m[2] } });
      if (!hit) throw new Error(`broken link ${m[0]} in ${p.slug}`);
    }
    const exists = await prisma.news.findUnique({ where: { slug: p.slug }, select: { id: true } });
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${p.at.slice(0, 16)} IST | ${words}w | title ${p.title.length} | excerpt ${p.excerpt.length} | cover ${p.cover ? "y" : "n"} | ${p.slug}`);
    if (exists || !APPLY) continue;
    await prisma.news.create({ data: { title: p.title, slug: p.slug, excerpt: p.excerpt, content, coverImage: p.cover, author: AUTHOR, tags: p.tags, status: "PUBLISHED", publishedAt: new Date(p.at), vehicleId: p.vehicleId, type: "news" } });
  }
  const b = await prisma.news.findUnique({ where: { slug: BEACON }, select: { content: true } });
  if (!b) throw new Error("Beacon story missing");
  if (b.content.includes("Update, 22 December")) console.log("Beacon: already updated");
  else {
    if (!b.content.includes(BEACON_ANCHOR) || !b.content.endsWith(".</em></p>")) throw new Error("Beacon anchor not found");
    const next = b.content.replace(BEACON_ANCHOR, BEACON_UPDATE + BEACON_ANCHOR).replace(/\.<\/em><\/p>$/, BEACON_SOURCES);
    console.log(`Beacon: ${APPLY ? "updated" : "would update"} (+${next.length - b.content.length} chars)`);
    if (APPLY) await prisma.news.update({ where: { slug: BEACON }, data: { content: next } });
  }
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})();
