import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { pingIndexNow } from "@/lib/indexnow";
import { livePostWhere, notIndexedWhere } from "@/lib/content";

// Takes scheduled blog/news posts live: for every PUBLISHED post whose publishedAt has passed and
// that search engines haven't been told about yet, refresh the cached pages/sitemaps and ping
// IndexNow (Bing, Yandex, Seznam, Naver; Bing also feeds ChatGPT search).
// Call every 5 minutes from a cron service with header: Authorization: Bearer <CRON_SECRET>
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const due = { AND: [livePostWhere(), notIndexedWhere] };
  const [blogs, news] = await Promise.all([
    prisma.blog.findMany({ where: due, select: { id: true, slug: true }, take: 200 }),
    prisma.news.findMany({ where: due, select: { id: true, slug: true }, take: 200 }),
  ]);
  if (!blogs.length && !news.length) return NextResponse.json({ published: 0 });

  const urls = [...blogs.map((b) => `/blog/${b.slug}`), ...news.map((n) => `/news/${n.slug}`)];
  for (const u of urls) revalidatePath(u);
  if (blogs.length) { revalidatePath("/blog"); revalidatePath("/reviews"); }
  if (news.length) { revalidatePath("/news"); revalidatePath("/news-sitemap.xml"); }
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
  revalidatePath("/");

  await pingIndexNow(urls);
  await Promise.all([
    blogs.length && prisma.blog.updateMany({ where: { id: { in: blogs.map((b) => b.id) } }, data: { indexedAt: now } }),
    news.length && prisma.news.updateMany({ where: { id: { in: news.map((n) => n.id) } }, data: { indexedAt: now } }),
  ]);

  return NextResponse.json({ published: urls.length, urls });
}
