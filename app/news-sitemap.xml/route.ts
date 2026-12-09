import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";

const SITE_URL = getSiteUrl();
const SITE_NAME = "TestDriveFirst"; // fixed brand: the old NEXT_PUBLIC_SITE_NAME env value is stale

// Google News sitemap (https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap).
// Distinct from sitemap.xml: uses the <news:news> namespace, and by convention only lists
// articles from the last 48 hours — Google News cares about freshness here, not the full
// archive (older articles are still indexed normally via sitemap.xml + regular crawling).
export const revalidate = 900; // 15 minutes — news changes faster than the rest of the site

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export async function GET() {
  const since = new Date(Date.now() - 48 * 60 * 60 * 1000);

  let articles: { slug: string; title: string; publishedAt: Date | null; createdAt: Date }[] = [];
  try {
    articles = await prisma.news.findMany({
      where: {
        status: "PUBLISHED",
        OR: [
          { publishedAt: { gte: since, lte: new Date() } },
          { AND: [{ publishedAt: null }, { createdAt: { gte: since } }] },
        ],
      },
      select: { slug: true, title: true, publishedAt: true, createdAt: true },
      orderBy: { publishedAt: "desc" },
      take: 1000,
    });
  } catch {
    // DB unavailable — return an empty (but valid) news sitemap rather than 500
  }

  const urls = articles.map((a) => `
  <url>
    <loc>${SITE_URL}/news/${a.slug}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${(a.publishedAt ?? a.createdAt).toISOString()}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
    </news:news>
  </url>`).join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls}
</urlset>`;

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
