// Monthly "Top 10" blogs (cars, two-wheelers, electric vehicles, three-wheelers, commercial vehicles).
// Claude finds the latest published monthly sales figures on the web and writes the commentary;
// prices, photos, links and Hyderabad on-road prices come from our own catalogue.
import { withAnswers, type Faq } from "@/lib/article-answers";
import prisma from "@/lib/prisma";
import { onRoadHyderabad, kindForType } from "@/lib/onroad-telangana";
import {
  ask, extractJson, loadCatalogue, catalogueText, coverOf, vehicleUrl, priceText, figure, sourcesHtml,
  uniqueSlug, nextSlots, NEWS_AUTHOR, type CatalogueVehicle,
} from "@/lib/ai-writer";

export const TOP_TEN = {
  cars: { label: "cars", brief: "passenger cars and SUVs (petrol, diesel, CNG, hybrid and electric together), ranked by domestic wholesale or retail units for the month", types: ["CAR", "EV"] },
  bikes: { label: "two-wheelers", brief: "motorcycles and scooters (all fuel types), ranked by domestic units for the month, by model", types: ["BIKE", "SCOOTER", "EV"] },
  ev: { label: "electric vehicles", brief: "electric cars and SUVs, ranked by units for the month (Vahan registrations or company figures)", types: ["EV", "CAR"] },
  threewheelers: { label: "three-wheelers", brief: "three-wheelers (passenger autos, cargo three-wheelers and e-rickshaws), ranked by MANUFACTURER using FADA's monthly retail table; each item is a maker, with its main models named in the comment; model-wise figures are not published, so say the ranking is by maker", types: ["COMMERCIAL"] },
  commercial: { label: "commercial vehicles", brief: "small and light commercial vehicles, pickups and trucks, ranked by model-wise domestic units for the month; if only maker-level figures exist, rank the best-selling models reported", types: ["COMMERCIAL"] },
} as const;
export type TopTenKind = keyof typeof TOP_TEN;

type Item = { rank: number; name: string; slug: string | null; units: number | null; change: string | null; comment: string };
type Reply = {
  skip?: boolean; reason?: string;
  month: string; title: string; excerpt: string; quickAnswer?: string; faqs?: Faq[]; intro: string; items: Item[]; takeaways: string; sources: { title: string; url: string }[];
};

const fmt = (n: number) => n.toLocaleString("en-IN");
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export async function writeTopTen(kind: TopTenKind, opts: { publishAt?: Date; apply?: boolean } = {}) {
  const def = TOP_TEN[kind];
  const cat = (await loadCatalogue()).filter((v) => (def.types as readonly string[]).includes(v.type));
  const bySlug = new Map(cat.map((v) => [v.slug, v]));

  const reply = await ask(
    "You are a data journalist writing a monthly Top 10 for Indian buyers.",
    `Today: ${new Date().toDateString()}.
Find the most recent month for which model-wise Indian sales figures have been published for ${def.brief}. Use web_search / web_fetch; prefer figures from manufacturers, SIAM, FADA or Vahan as reported by reputable outlets, and cross-check the top 10 in at least two sources.

Then reply with only:
<json>{
 "month":"e.g. November 2026",
 "title":"Top 10 best-selling ${def.label} in India: <Month Year> (keep under 80 characters)",
 "excerpt":"one or two sentences, under 200 characters, naming the number one model",
 "quickAnswer":"1-2 plain-text sentences (under 45 words) that directly answer what a reader would search for, with the key number","faqs":[{"question":"a question a buyer would type into Google, naming the model","answer":"1-3 plain-text sentences that make sense on their own, using only facts in the article"}],
 "intro":"HTML: 2 short paragraphs on the month's market (total sales, growth, big movers)",
 "items":[{"rank":1,"name":"Brand Model","slug":"catalogue slug or null","units":12345,"change":"+12% YoY or null if unknown","comment":"2-3 sentences: why it sells, who it suits, starting price context. Plain text, no HTML."}],
 "takeaways":"HTML: one <h2>What this means for buyers</h2> section with 1-2 paragraphs (waiting periods, discounts, alternatives)",
 "sources":[{"title":"Publisher, headline","url":"https://..."}]
}</json>
Give exactly 10 items when the data exists, and exactly 3 faqs. If you can't find reliable model-wise figures, reply <json>{"skip":true,"reason":"..."}</json>.`,
    { web: true, maxSearches: 10, effort: "high", cacheSystem: `TestDriveFirst catalogue (slug | model | page URL | ex-showroom price):\n${catalogueText(cat)}` },
  );
  const r = extractJson<Reply>(reply);
  if (r.skip || !r.items?.length) return { skipped: r.reason ?? "no data" };

  let html = r.intro;
  const top = r.items.slice(0, 10);
  const first = top.map((i) => (i.slug ? bySlug.get(i.slug) : undefined)).find(Boolean);
  if (top.some((i) => i.units)) {
    html += `<h2>${r.month} sales at a glance</h2><table><thead><tr><th>Rank</th><th>Model</th><th>Units sold</th><th>Change</th></tr></thead><tbody>${
      top.map((i) => `<tr><td>${i.rank}</td><td>${i.name}</td><td>${i.units ? fmt(i.units) : "—"}</td><td>${i.change ?? "—"}</td></tr>`).join("")
    }</tbody></table>`;
  }
  for (const i of top) {
    const v: CatalogueVehicle | undefined = i.slug ? bySlug.get(i.slug) : undefined;
    html += `<h2>${i.rank}. ${v ? `<a href="${vehicleUrl(v)}">${i.name}</a>` : i.name}${i.units ? ` – ${fmt(i.units)} units` : ""}</h2>`;
    const img = coverOf(v);
    if (img && v) html += figure(img, `${v.brand.name} ${v.name}`);
    html += `<p>${i.comment.replace(/[<>]/g, "")}</p>`;
    if (v?.priceMin) {
      const ev = v.type === "EV";
      const onroad = v.type !== "COMMERCIAL" ? onRoadHyderabad(v.priceMin, kind === "bikes" ? "two-wheeler" : kindForType(v.type), { electric: ev }).total : null;
      html += `<p><strong>Price:</strong> ${priceText(v)} (ex-showroom)${
        onroad ? ` · about ${rupees(onroad)} on-road in Hyderabad for the base version · <a href="${vehicleUrl(v)}/on-road-price-hyderabad">see the breakdown</a>` : ""
      }</p>`;
    }
  }
  html += r.takeaways;
  html += `<p>Shortlisted one of these? <a href="/compare">Compare them side by side</a> or <a href="/test-drive">book a free test drive</a>.</p>`;
  html = withAnswers(html + sourcesHtml(r.sources ?? []), r.quickAnswer, r.faqs);

  const slug = await uniqueSlug("blog", r.title);
  const publishedAt = opts.publishAt ?? (await nextSlots("blog", 1, [9.5]))[0];
  if (opts.apply !== false) {
    await prisma.blog.create({
      data: {
        title: r.title.slice(0, 140), slug, excerpt: r.excerpt?.slice(0, 300), content: html, coverImage: coverOf(first),
        author: NEWS_AUTHOR, tags: ["Top 10", `best-selling ${def.label}`, r.month, "sales"], status: "PUBLISHED",
        publishedAt, vehicleId: first?.id, type: "guide",
      },
    });
  }
  return { slug, title: r.title, publishAt: publishedAt.toISOString() };
}
