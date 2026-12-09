import prisma from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";
import { livePostWhere } from "@/lib/content";
import { socialImage } from "@/lib/seo";

const SITE_URL = getSiteUrl();
const SITE_NAME = "TestDriveFirst"; // fixed brand: the old NEXT_PUBLIC_SITE_NAME env value is stale

// RSS 2.0 feed of the latest live blog + news posts. Feed readers subscribe to it, and both
// Google Search Console and Bing Webmaster Tools accept it as a sitemap — feeds are re-fetched
// far more often than the full sitemap, so new articles are discovered sooner.
// Scheduled posts are excluded until their publish time (livePostWhere).
export const revalidate = 600;

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

type Post = { title: string; slug: string; excerpt: string | null; coverImage: string | null; author: string | null; publishedAt: Date | null; createdAt: Date };

export async function GET() {
  const select = { title: true, slug: true, excerpt: true, coverImage: true, author: true, publishedAt: true, createdAt: true } as const;
  let blogs: Post[] = [];
  let news: Post[] = [];
  try {
    [blogs, news] = await Promise.all([
      prisma.blog.findMany({ where: livePostWhere(), select, orderBy: { publishedAt: "desc" }, take: 50 }),
      prisma.news.findMany({ where: livePostWhere(), select, orderBy: { publishedAt: "desc" }, take: 50 }),
    ]);
  } catch {}

  const items = [
    ...blogs.map((p) => ({ ...p, url: `${SITE_URL}/blog/${p.slug}`, cat: "Guides" })),
    ...news.map((p) => ({ ...p, url: `${SITE_URL}/news/${p.slug}`, cat: "News" })),
  ]
    .map((p) => ({ ...p, date: p.publishedAt ?? p.createdAt }))
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 50);

  const body = items
    .map((p) => {
      const img = p.coverImage ? socialImage(p.coverImage) : null;
      return `<item>
<title>${esc(p.title)}</title>
<link>${p.url}</link>
<guid isPermaLink="true">${p.url}</guid>
<pubDate>${p.date.toUTCString()}</pubDate>
<category>${p.cat}</category>
<dc:creator>${esc(p.author || `${SITE_NAME} Editorial`)}</dc:creator>
${p.excerpt ? `<description>${esc(p.excerpt)}</description>` : ""}
${img ? `<media:content url="${esc(img)}" medium="image" type="image/jpeg" width="1200" height="630"/>` : ""}
</item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>${esc(SITE_NAME)} — Car &amp; Bike News, Prices and Buying Guides</title>
<link>${SITE_URL}</link>
<description>New car and bike prices, launches, comparisons and buying guides for India.</description>
<language>en-in</language>
<atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${items[0] ? `<lastBuildDate>${items[0].date.toUTCString()}</lastBuildDate>` : ""}
${body}
</channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" },
  });
}
