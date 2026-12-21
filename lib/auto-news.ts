// Daily automatic news: finds the latest Indian auto stories, researches each one on the web,
// writes an original article in the house style, adds images (our catalogue photos or the
// manufacturer's own press image) and schedules the articles across the day.
// Runs from /api/cron/auto-news and prisma/run-auto-news.ts.
import { withAnswers, type Faq } from "@/lib/article-answers";
import prisma from "@/lib/prisma";
import {
  ask, extractJson, loadCatalogue, catalogueText, coverOf, vehicleUrl, priceText, oemImage, figure,
  sourcesHtml, insertAfterParagraph, uniqueSlug, nextSlots, getSetting, NEWS_AUTHOR, type CatalogueVehicle,
} from "@/lib/ai-writer";

const FEEDS = [
  "car launch India", "bike launch India", "electric car India launch", "electric scooter India launch",
  "commercial vehicle truck India launch", "truck bus pickup price India", "auto rickshaw three wheeler India launch", "electric three wheeler India", "car price hike India", "car sales India", "Bharat NCAP rating",
  "vehicle recall India", "Telangana vehicle registration road tax",
].map((q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:2d")}&hl=en-IN&gl=IN&ceid=IN:en`);

// Publish times (IST) for the day's articles.
const SLOTS_IST = [8.5, 11, 13.5, 16, 18.5, 20.5];

type Candidate = { title: string; source: string; date: string };
type Pick = { headline: string; angle: string };
type Written = {
  skip?: boolean; reason?: string;
  title: string; excerpt: string; quickAnswer?: string; faqs?: Faq[]; tags: string[]; vehicleSlugs: string[]; brand?: string;
  officialPageUrl?: string | null; sources: { title: string; url: string }[]; html: string;
};

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

async function candidates(): Promise<Candidate[]> {
  const seen = new Set<string>();
  const out: Candidate[] = [];
  const feeds = await Promise.all(
    FEEDS.map((u) => fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(15000) }).then((r) => r.text()).catch(() => "")),
  );
  for (const xml of feeds) {
    for (const item of xml.split("<item>").slice(1, 25)) {
      const raw = decode(item.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
      const source = decode(item.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? "");
      const date = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "";
      const title = source && raw.endsWith(` - ${source}`) ? raw.slice(0, -(source.length + 3)) : raw;
      const key = title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
      if (!title || seen.has(key)) continue;
      seen.add(key);
      out.push({ title, source, date });
    }
  }
  return out.slice(0, 150);
}

async function pickStories(count: number, cands: Candidate[], recent: string[]): Promise<Pick[]> {
  const reply = await ask(
    "You are the news editor choosing today's stories.",
    `Today is ${new Date().toDateString()}. From the headlines below, choose up to ${count} DIFFERENT stories that matter most to people in India buying a car, bike, scooter, EV, three-wheeler or commercial vehicle: launches with prices, price changes, bookings and deliveries, new variants, safety ratings, recalls, monthly sales, and tax/registration rules (especially Telangana).

Cover a mix of segments: four-wheelers, two-wheelers, three-wheelers (autos, cargo, e-rickshaws) and commercial vehicles (small trucks, pickups, vans, trucks, buses). Take one good story from each before a second from any, but never pick a weak story just to fill a segment.

Skip: anything already covered in "Recently published", rumours and spy shots, motorsport, stock-market and earnings stories, international-only stories, and two headlines about the same event.

<headlines>
${cands.map((c) => `- ${c.title} (${c.source}, ${c.date})`).join("\n")}
</headlines>

<recently_published>
${recent.map((t) => `- ${t}`).join("\n") || "(none)"}
</recently_published>

Reply with only <json>{"stories":[{"headline":"...","angle":"one line on what the article should cover"}]}</json>. Return fewer stories (or none) rather than weak or duplicate ones.`,
    { effort: "low" },
  );
  return extractJson<{ stories: Pick[] }>(reply).stories.slice(0, count);
}

async function writeStory(pick: Pick, catalogue: string): Promise<Written> {
  const reply = await ask(
    "You are a news reporter. Research the story with web search, then write it.",
    `Story: ${pick.headline}
Angle: ${pick.angle}
Today: ${new Date().toDateString()}

1. Research it with web_search / web_fetch. Confirm the key facts in at least two independent sources, and prefer the manufacturer's own press release or website. If the story can't be confirmed, or turns out to be old news, reply with <json>{"skip":true,"reason":"..."}</json>.
2. Write a 350-600 word original news article in the house style. Structure: an opening paragraph with the news, then <h2> sections (e.g. prices, what's new, specifications, rivals, when you can buy). Use a <table> for variant prices when there are three or more. If it affects buyers in Hyderabad or Telangana, add one short paragraph on that. Link catalogue models you mention.
3. Include exactly 3 faqs. Do not repeat the quick answer or FAQs inside the html.
4. Reply with only:
<json>{"title":"headline under 90 characters, no clickbait, include the price if it is a launch","excerpt":"one or two sentences, under 200 characters","quickAnswer":"1-2 plain-text sentences (under 45 words) that directly answer what a reader would search for, with the key number","faqs":[{"question":"a question a buyer would type into Google, naming the model","answer":"1-3 plain-text sentences that make sense on their own, using only facts in the article"}],"tags":["3-6 short tags"],"brand":"main brand name","vehicleSlugs":["catalogue slugs of the models this story is mainly about, most important first; [] if none"],"officialPageUrl":"URL of the manufacturer's own model or press page for this story, or null","sources":[{"title":"Publisher, headline","url":"https://..."}],"html":"article HTML"}</json>`,
    { web: true, maxSearches: 8, effort: "high", cacheSystem: `TestDriveFirst catalogue (slug | model | page URL | ex-showroom price):\n${catalogue}` },
  );
  return extractJson<Written>(reply);
}

async function addImages(w: Written, bySlug: Map<string, CatalogueVehicle>, slug: string) {
  const models = w.vehicleSlugs.map((s) => bySlug.get(s)).filter((v): v is CatalogueVehicle => !!v);
  let html = w.html;
  let cover = coverOf(models[0]);
  const oem = await oemImage(w.officialPageUrl, w.brand ?? models[0]?.brand.name ?? "", slug);
  if (oem) {
    html = insertAfterParagraph(html, 1, figure(oem, w.title));
    cover = cover ?? oem;
  }
  const second = models[0]?.images[1]?.url ?? (models[1] ? coverOf(models[1]) : null);
  if (models[0] && second) {
    const v = second === models[0].images[1]?.url ? models[0] : models[1];
    html = insertAfterParagraph(html, oem ? 4 : 2, figure(second, `${v.brand.name} ${v.name}`));
  }
  if (models[0]) {
    const m = models[0];
    html += `<p><strong>See the ${m.brand.name} ${m.name}:</strong> <a href="${vehicleUrl(m)}">price (${priceText(m)}), specs and photos</a>${
      m.type !== "COMMERCIAL" ? ` · <a href="${vehicleUrl(m)}/on-road-price-hyderabad">on-road price in Hyderabad</a>` : ""
    } · <a href="/test-drive">book a test drive</a>.</p>`;
  }
  return { html, cover, vehicleId: models[0]?.id };
}

export type AutoNewsResult = { slug: string; title: string; publishAt: string }[];

export async function runAutoNews(opts: { count?: number; apply?: boolean } = {}): Promise<{ written: AutoNewsResult; skipped: string[] }> {
  if ((await getSetting("auto_news_enabled", "true")) === "false") return { written: [], skipped: ["auto news disabled in settings"] };
  const count = opts.count ?? Number(await getSetting("auto_news_per_day", "4"));
  const apply = opts.apply ?? true;
  // "review" saves stories as drafts for an editor to check before they go live (safer for AdSense).
  const review = (await getSetting("auto_news_mode", "publish")) === "review";

  const since = new Date(Date.now() - 21 * 86400e3);
  const [cands, recentRows, cat] = await Promise.all([
    candidates(),
    prisma.news.findMany({ where: { createdAt: { gte: since } }, select: { title: true }, orderBy: { createdAt: "desc" }, take: 150 }),
    loadCatalogue(),
  ]);
  if (!cands.length) return { written: [], skipped: ["no headlines found"] };

  const picks = await pickStories(count, cands, recentRows.map((r) => r.title));
  const catalogue = catalogueText(cat);
  const bySlug = new Map(cat.map((v) => [v.slug, v]));

  // Research and write all stories in parallel; one failure doesn't stop the rest.
  const results = await Promise.allSettled(picks.map((p) => writeStory(p, catalogue)));
  const good: Written[] = [];
  const skipped: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && !r.value.skip && r.value.html && r.value.title) good.push(r.value);
    else skipped.push(`${picks[i].headline}: ${r.status === "rejected" ? String(r.reason) : r.value.reason ?? "no article"}`);
  });

  const slots = await nextSlots("news", good.length, SLOTS_IST);
  const written: AutoNewsResult = [];
  for (const [i, w] of good.entries()) {
    const slug = await uniqueSlug("news", w.title);
    const { html, cover, vehicleId } = await addImages(w, bySlug, slug);
    const publishedAt = slots[i] ?? new Date(Date.now() + (i + 2) * 3600e3);
    written.push({ slug, title: w.title, publishAt: publishedAt.toISOString() });
    if (!apply) continue;
    await prisma.news.create({
      data: {
        title: w.title.slice(0, 140), slug, excerpt: w.excerpt?.slice(0, 300), content: withAnswers(html + sourcesHtml(w.sources), w.quickAnswer, w.faqs),
        coverImage: cover, author: NEWS_AUTHOR, tags: (w.tags ?? []).slice(0, 6),
        status: review ? "DRAFT" : "PUBLISHED", publishedAt, vehicleId, type: "news",
      },
    });
  }
  return { written, skipped };
}
