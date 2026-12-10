// Shared helpers for AI-written news and Top 10 articles: the Claude client, the house style,
// the vehicle catalogue the writer links to, image re-hosting and publish-slot scheduling.
import Anthropic from "@anthropic-ai/sdk";
import prisma from "@/lib/prisma";
import { imagekit } from "@/lib/imagekit";
import { vehicleTypeToPath } from "@/lib/indexnow";
import { formatPrice } from "@/lib/price";
import { slugify } from "@/lib/slugify";

export const MODEL = "claude-opus-5-5";
export const NEWS_AUTHOR = "TestDriveFirst News Desk";

async function client() {
  const setting = await prisma.setting.findUnique({ where: { key: "anthropic_api_key" } });
  const apiKey = setting?.value || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Anthropic API key not configured");
  return new Anthropic({ apiKey });
}

/** House style. Kept stable so it can be prompt-cached. */
export const STYLE = `You write for TestDriveFirst, an Indian car, bike, EV and commercial-vehicle buying site based in Hyderabad.

Write like an experienced Indian motoring journalist talking to a buyer, not like a press release or a chatbot:
- Lead with the news in the first sentence: who, what, price, when.
- Short paragraphs (2-4 sentences). Mix short and long sentences. Plain words.
- Specific numbers beat adjectives. Use Indian units and formats: ₹, lakh, crore, km/l, kWh, ex-showroom.
- British spelling (colour, tyre, programme).
- Attribute claims ("Tata says", "according to the company"). Never present a claim as your own test result.
- Never use these words or phrases: game-changer, boasts, delve, unleash, elevate, seamless, robust, cutting-edge, meticulous, testament, revolutionise, in today's fast-paced, in the ever-evolving, buckle up, look no further, it's worth noting, all in all, in conclusion.
- No rhetorical-question openings, no exclamation marks, no emoji, no closing summary paragraph that repeats the article.
- Use em dashes sparingly (at most one per article).
- Only state facts you confirmed in your sources. If a number is unconfirmed or sources disagree, leave it out or say it is unconfirmed. Never invent specs, prices or dates.
- Write every sentence yourself. Do not copy sentences from sources; quotes only if short (under 15 words) and attributed.

HTML only, no markdown: <p>, <h2>, <h3>, <ul>, <li>, <ol>, <strong>, <em>, <table>, <thead>, <tbody>, <tr>, <th>, <td>, <a href>. No <h1>, no inline styles, no images (images are added separately).
Link to TestDriveFirst pages with relative URLs from the catalogue list when a model is mentioned for the first time.`;

export type CatalogueVehicle = {
  id: string; slug: string; name: string; type: string; brand: { name: string; slug: string };
  priceMin: number | null; priceMax: number | null; featuredImage: string | null; images: { url: string }[];
};

export async function loadCatalogue(): Promise<CatalogueVehicle[]> {
  return prisma.vehicle.findMany({
    where: { status: "PUBLISHED" },
    select: {
      id: true, slug: true, name: true, type: true, priceMin: true, priceMax: true, featuredImage: true,
      brand: { select: { name: true, slug: true } },
      images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 3 },
    },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
}

export const vehicleUrl = (v: CatalogueVehicle) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
export const priceText = (v: CatalogueVehicle) =>
  v.priceMin ? (v.priceMax && v.priceMax !== v.priceMin ? `${formatPrice(v.priceMin)} – ${formatPrice(v.priceMax)}` : formatPrice(v.priceMin)) : "price TBA";

/** Compact catalogue listing given to the writer so it can link models and tell us which ones the story is about. */
export function catalogueText(cat: CatalogueVehicle[]) {
  return cat.map((v) => `${v.slug} | ${v.brand.name} ${v.name} | ${vehicleUrl(v)} | ${priceText(v)}`).join("\n");
}

export const coverOf = (v?: CatalogueVehicle | null) => v?.images[0]?.url ?? v?.featuredImage ?? null;

type AskOpts = { web?: boolean; maxSearches?: number; effort?: "low" | "medium" | "high"; cacheSystem?: string };

/**
 * One Claude turn, optionally with web search + fetch (server tools run on Anthropic's side).
 * Handles pause_turn resumes and returns the concatenated text of the final answer.
 */
export async function ask(system: string, prompt: string, opts: AskOpts = {}): Promise<string> {
  const c = await client();
  const tools: Anthropic.Beta.BetaToolUnion[] | undefined = opts.web
    ? [
        {
          type: "web_search_20260318", name: "web_search", max_uses: opts.maxSearches ?? 8,
          user_location: { type: "approximate", country: "IN", region: "Telangana", city: "Hyderabad", timezone: "Asia/Kolkata" },
        },
        { type: "web_fetch_20260318", name: "web_fetch", max_uses: 6 },
      ]
    : undefined;
  const systemBlocks: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: "text", text: STYLE },
    ...(opts.cacheSystem ? [{ type: "text" as const, text: opts.cacheSystem, cache_control: { type: "ephemeral" as const } }] : []),
    { type: "text", text: system },
  ];
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: prompt }];
  let container: string | undefined;

  for (let i = 0; i < 6; i++) {
    const msg = await c.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 32000,
        system: systemBlocks,
        messages,
        ...(tools ? { tools } : {}),
        thinking: { type: "adaptive" },
        output_config: { effort: opts.effort ?? "high" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: [{ model: "claude-opus-4-8" }],
        ...(container ? { container } : {}),
      })
      .finalMessage();
    if (msg.container?.id) container = msg.container.id;
    if (msg.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: msg.content });
      continue;
    }
    if (msg.stop_reason === "refusal") throw new Error("Claude declined this request");
    return msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  }
  throw new Error("Claude turn still paused after 6 resumes");
}

/** Pulls the JSON object out of <json>…</json> (or the last {...} block) in a reply. */
export function extractJson<T>(text: string): T {
  const tagged = text.match(/<json>([\s\S]*?)<\/json>/i)?.[1];
  const raw = tagged ?? text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim()) as T;
}

const PUBLISHER_HOSTS = /(autocarindia|carandbike|rushlane|cardekho|carwale|bikewale|bikedekho|zigwheels|team-bhp|overdrive|motorbeam|autox|evo|motoroids|financialexpress|economictimes|indiatimes|hindustantimes|livemint|ndtv|news18|thehindu|indianexpress|business-standard|moneycontrol|reuters|bloomberg|google)\./i;

/**
 * Re-hosts the og:image of a manufacturer's own page (press/model page) on ImageKit.
 * News publishers' photos are never used. Returns null if the page isn't clearly the OEM's.
 */
export async function oemImage(pageUrl: string | null | undefined, brandName: string, slug: string): Promise<string | null> {
  if (!pageUrl) return null;
  let u: URL;
  try { u = new URL(pageUrl); } catch { return null; }
  const token = brandName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 6);
  if (u.protocol !== "https:" || PUBLISHER_HOSTS.test(u.hostname) || !token || !u.hostname.replace(/[^a-z]/g, "").includes(token)) return null;
  try {
    const html = await (await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 TestDriveFirstBot" }, signal: AbortSignal.timeout(15000) })).text();
    const og = html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i)?.[1]
      ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];
    if (!og) return null;
    const imgUrl = new URL(og, u).toString();
    const res = await fetch(imgUrl, { signal: AbortSignal.timeout(20000) });
    const type = res.headers.get("content-type") ?? "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (!res.ok || !type.startsWith("image/") || buf.length < 8000 || buf.length > 15_000_000) return null;
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const up = await imagekit.upload({
      file: buf, fileName: `${slugify(slug).slice(0, 60)}.${ext}`, folder: "/walley/news", useUniqueFileName: true, tags: ["auto-news", "oem", brandName],
    });
    return up.url;
  } catch {
    return null;
  }
}

export function figure(src: string, alt: string) {
  const safeAlt = alt.replace(/"/g, "&quot;");
  return `<figure><img src="${src}" alt="${safeAlt}" loading="lazy" /><figcaption>${safeAlt}</figcaption></figure>`;
}

export function sourcesHtml(sources: { title: string; url: string }[]) {
  const ok = sources.filter((s) => /^https:\/\//.test(s.url)).slice(0, 6);
  if (!ok.length) return "";
  const esc = (t: string) => t.replace(/[<>"]/g, "");
  return `<p class="sources"><em>Sources: ${ok.map((s) => `<a href="${s.url}" rel="nofollow noopener" target="_blank">${esc(s.title)}</a>`).join("; ")}.</em></p>`;
}

/** Inserts html after the Nth closing </p> (or at the end). */
export function insertAfterParagraph(html: string, n: number, insert: string) {
  let idx = -1;
  for (let i = 0; i < n; i++) {
    const next = html.indexOf("</p>", idx + 1);
    if (next < 0) return html + insert;
    idx = next;
  }
  return html.slice(0, idx + 4) + insert + html.slice(idx + 4);
}

export async function uniqueSlug(kind: "news" | "blog", base: string) {
  const root = slugify(base).slice(0, 90).replace(/-+$/, "") || "story";
  for (let i = 0; i < 20; i++) {
    const slug = i ? `${root}-${i + 1}` : root;
    const hit = kind === "news"
      ? await prisma.news.findUnique({ where: { slug }, select: { id: true } })
      : await prisma.blog.findUnique({ where: { slug }, select: { id: true } });
    if (!hit) return slug;
  }
  return `${root}-${Date.now()}`;
}

/**
 * Next free publish slots (IST) at least `leadMinutes` from now, skipping times already taken
 * by scheduled posts. Spreads a day's articles across the day instead of dumping them at once.
 */
export async function nextSlots(kind: "news" | "blog", count: number, hoursIST: number[], leadMinutes = 90): Promise<Date[]> {
  const now = Date.now();
  const where = { status: "PUBLISHED" as const, publishedAt: { gt: new Date(now) } };
  const taken = (kind === "news"
    ? await prisma.news.findMany({ where, select: { publishedAt: true } })
    : await prisma.blog.findMany({ where, select: { publishedAt: true } })
  ).map((p) => p.publishedAt!.getTime());
  const out: Date[] = [];
  const day0 = new Date(new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10) + "T00:00:00+05:30").getTime();
  for (let d = 0; d < 30 && out.length < count; d++) {
    for (const h of hoursIST) {
      const t = day0 + d * 86400e3 + h * 3600e3;
      if (t < now + leadMinutes * 60e3) continue;
      if (taken.some((x) => Math.abs(x - t) < 45 * 60e3) || out.some((x) => x.getTime() === t)) continue;
      out.push(new Date(t));
      if (out.length === count) break;
    }
  }
  return out;
}

export async function getSetting(key: string, fallback: string) {
  return (await prisma.setting.findUnique({ where: { key } }))?.value ?? fallback;
}
