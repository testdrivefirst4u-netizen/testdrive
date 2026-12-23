// News: Toyota Innova HyCross Limo (fleet/taxi version) launched 22 Dec 2026. Figures from the sources linked below.
// Usage: npx tsx --env-file .env prisma/seed-hycross-limo.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { withAnswers, articleFaqs } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const SLUG = "toyota-innova-hycross-limo-launched-taxi-fleet-price-19-99-lakh";

(async () => {
  const v = await prisma.vehicle.findFirst({ where: { slug: "toyota-innova-hycross", status: "PUBLISHED" }, select: { id: true, featuredImage: true } });
  const crysta = await prisma.vehicle.findFirst({ where: { slug: "toyota-innova-crysta", status: "PUBLISHED" }, select: { id: true } });
  const hy = v ? `<a href="/cars/toyota/toyota-innova-hycross">Innova HyCross</a>` : "Innova HyCross";
  const cr = crysta ? `<a href="/cars/toyota/toyota-innova-crysta">Innova Crysta</a>` : "Innova Crysta";
  const body = `
<p>Toyota has launched the Innova HyCross Limo, a version of the ${hy} made for taxi and fleet operators. It costs ₹19.99 lakh (ex-showroom) and comes only as a strong hybrid. It is sold to commercial buyers and is kept separate from the HyCross versions sold to private buyers.</p>
<h2>Innova HyCross Limo at a glance</h2>
<table><thead><tr><th>Detail</th><th>Innova HyCross Limo</th></tr></thead><tbody>
<tr><td>Price</td><td>₹19.99 lakh (ex-showroom)</td></tr>
<tr><td>Based on</td><td>G Hybrid grade</td></tr>
<tr><td>Seats</td><td>7 or 8</td></tr>
<tr><td>Engine</td><td>2.0-litre petrol strong hybrid, flex-fuel ready</td></tr>
<tr><td>Combined power</td><td>197 hp (147 kW)</td></tr>
<tr><td>Fuel efficiency</td><td>22.58 km/l on E20 petrol (Toyota's figure)</td></tr>
<tr><td>Hybrid battery warranty</td><td>Up to 8 years or 1,60,000 km</td></tr>
<tr><td>Who can buy it</td><td>Fleet and commercial buyers</td></tr>
</tbody></table>
<h2>Engine and running costs</h2>
<p>The Limo uses Toyota's 2.0-litre petrol engine with its fifth-generation strong hybrid system. The combined output is 197 hp. The engine is built to run on petrol blended with ethanol, from today's E20 up to E85, though E85 is not yet sold widely in India. Toyota gives a fuel efficiency of 22.58 km/l on E20 petrol.</p>
<p>For a taxi that runs all day in city traffic, that figure matters most. A strong hybrid can drive on electric power alone at low speeds, which is where it saves the most fuel. Real-world mileage depends on traffic, load and air-conditioner use, so expect less than the official figure.</p>
<h2>Features</h2>
<p>The Limo gets the refreshed HyCross front design, with a new bumper and grille, LED projector headlamps and LED daytime running lights. Safety equipment includes six airbags, vehicle stability control and hill start assist. Toyota has not listed which features of the private-buyer HyCross the Limo leaves out.</p>
<h2>Limo HyCross or Limo Crysta?</h2>
<p>Toyota launched an ${cr} Limo for fleet buyers in November at ₹19.95 lakh for the 7-seater and ₹19.99 lakh for the 8-seater. The two now cost almost the same, so the choice is about the drive:</p>
<ul>
<li><strong>Innova Crysta Limo:</strong> diesel engine, body-on-frame build, rear-wheel drive. Better suited to rough roads and long highway trips with full loads.</li>
<li><strong>Innova HyCross Limo:</strong> petrol strong hybrid, car-like monocoque body, front-wheel drive. Lower fuel use in city work and smoother to drive in traffic.</li>
</ul>
<p>Before buying either for taxi work, ask the dealer about commercial registration, permit and insurance costs, as these are separate from the ex-showroom price.</p>`;
  const quick = "The Toyota Innova HyCross Limo is a taxi and fleet version of the HyCross, launched on 22 December 2026 at ₹19.99 lakh (ex-showroom). It is a 197 hp petrol strong hybrid with 7 or 8 seats and a claimed 22.58 km/l.";
  const faqs = [
    { question: "What is the price of the Innova HyCross Limo?", answer: "₹19.99 lakh (ex-showroom). Toyota has given one price for the Limo, with 7 or 8 seats." },
    { question: "Can a private buyer get the Innova HyCross Limo?", answer: "No. Toyota sells it to fleet owners and transport operators, separately from the HyCross versions for private buyers." },
    { question: "What mileage does the Innova HyCross Limo give?", answer: "Toyota rates it at 22.58 km/l on E20 petrol. Real-world mileage in city taxi use will usually be lower." },
  ];
  const sources = `<p class="sources"><em>Sources: <a href="https://www.rushlane.com/toyota-innova-hycross-limo-launch-price-rs-19-99-l-for-taxi-segment-12563798.html" rel="nofollow noopener" target="_blank">RushLane, Toyota Innova HyCross Limo launch (22 Dec 2026)</a>; <a href="https://www.zeebiz.com/technology/news-toyota-innova-hycross-limo-launched-priced-under-rs-20-lakh-check-features-mileage-other-details-407508" rel="nofollow noopener" target="_blank">Zee Business, Toyota Innova HyCross LIMO launched</a>; <a href="https://www.motoroids.com/news/toyota-innova-hycross-limo-launched-at-rs-19-99-lakh-for-commercial-buyers/" rel="nofollow noopener" target="_blank">Motoroids, Innova HyCross Limo launched for commercial buyers</a>; <a href="https://www.autocarindia.com/car-news/toyota-innova-crysta-limo-edition-launched-at-rs-1995-lakh-441283" rel="nofollow noopener" target="_blank">Autocar India, Innova Crysta Limo Edition launched</a>.</em></p>`;
  const content = withAnswers(body.trim(), quick, faqs) + "\n" + sources;
  const back = articleFaqs(sanitizeArticleHtml(content));
  if (back.length !== 3) throw new Error("FAQ check failed: " + back.length);
  const data = {
    title: "Toyota Innova HyCross Limo Launched for Taxi Fleets at ₹19.99 Lakh",
    slug: SLUG,
    excerpt: "Toyota's new HyCross Limo is a strong-hybrid MPV for fleet and taxi operators, priced at ₹19.99 lakh with 7 or 8 seats and a claimed 22.58 km/l.",
    content, coverImage: v?.featuredImage ?? null, author: "TestDriveFirst Editorial",
    tags: ["Toyota", "Innova HyCross", "taxi", "fleet", "hybrid"], status: "PUBLISHED" as const,
    publishedAt: new Date("2026-12-23T13:30:00+05:30"), vehicleId: v?.id, type: "news",
  };
  const exists = await prisma.news.findUnique({ where: { slug: SLUG }, select: { id: true } });
  const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  console.log(exists ? "SKIP exists" : APPLY ? "create" : "would create", "|", words, "words | cover:", !!data.coverImage, "| title", data.title.length, "| excerpt", data.excerpt.length);
  if (!exists && APPLY) await prisma.news.create({ data });
  process.exit(0);
})();
