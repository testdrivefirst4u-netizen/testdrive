import { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";
import { livePostWhere } from "@/lib/content";

const SITE_URL = getSiteUrl();

// Regenerate sitemap every 12 hours
export const revalidate = 43200;

const BIKE_TYPES = ["BIKE", "SCOOTER"];

function typeToSlug(type: string): string {
  if (BIKE_TYPES.includes(type)) return "bikes";
  if (type === "EV")             return "ev";
  if (type === "COMMERCIAL")     return "commercial";
  return "cars";
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let vehicles: any[] = [], news: any[] = [], blogs: any[] = [];

  try {
    [vehicles, news, blogs] = await Promise.all([
      prisma.vehicle.findMany({
        where:   { status: "PUBLISHED" },
        select:  {
          slug: true, type: true, name: true,
          brand:    { select: { slug: true, name: true, logo: true } },
          featuredImage: true,
          images:   { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 20 },
          updatedAt: true,
          isPopular: true,
          priceMin: true,
          availabilityStatus: true,
        },
      }),
      prisma.news.findMany({
        where:   livePostWhere(),
        select:  { slug: true, title: true, coverImage: true, updatedAt: true, publishedAt: true },
        orderBy: { publishedAt: "desc" },
        take:    5000,
      }),
      prisma.blog.findMany({
        where:   livePostWhere(),
        select:  { slug: true, title: true, coverImage: true, updatedAt: true, publishedAt: true },
        orderBy: { publishedAt: "desc" },
        take:    5000,
      }),
    ]);
  } catch {
    // DB unavailable at build time; regenerates on first request
  }

  /* ── Static pages ──
     No lastModified here: stamping `new Date()` on every crawl tells search engines
     the page changed when it didn't, so they learn to ignore the field. */
  type Freq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  const STATIC: [path: string, freq: Freq, priority: number][] = [
    ["",                       "daily",   1.0],
    ["/cars",                  "daily",   0.9],
    ["/bikes",                 "daily",   0.9],
    ["/ev",                    "daily",   0.9],
    ["/hyderabad",             "daily",   0.9],
    ["/commercial",            "daily",   0.8],
    ["/new-car-launches",      "daily",   0.8],
    ["/news",                  "hourly",  0.85],
    ["/blog",                  "daily",   0.8],
    ["/compare",               "weekly",  0.8],
    ["/cars/compare",          "weekly",  0.8],
    ["/bikes/compare",         "weekly",  0.7],
    ["/commercial/compare",    "weekly",  0.7],
    ["/test-drive",            "monthly", 0.8],
    ["/emi-calculator",        "monthly", 0.75],
    ["/car-loan",              "monthly", 0.7],
    ["/insurance",             "monthly", 0.7],
    ["/dealers",               "weekly",  0.7],
    ["/locate-dealer",         "weekly",  0.6],
    ["/offers",                "weekly",  0.7],
    ["/reviews",               "weekly",  0.7],
    ["/services",              "monthly", 0.6],
    ["/visual-stories",        "weekly",  0.5],
    ["/used-cars",             "daily",   0.8],
    ["/used-cars/explore",     "daily",   0.7],
    ["/used-cars/sell",        "monthly", 0.6],
    ["/used-cars/valuation",   "monthly", 0.6],
    ["/used-cars/loan",        "monthly", 0.5],
    ["/used-cars/insurance",   "monthly", 0.5],
    ["/used-cars/inspection",  "monthly", 0.5],
    ["/about",                 "monthly", 0.5],
    ["/contact",               "monthly", 0.5],
    ["/advertise",             "monthly", 0.4],
    ["/careers",               "weekly",  0.5],
    ["/privacy",               "yearly",  0.3],
    ["/terms",                 "yearly",  0.3],
  ];
  const staticPages: MetadataRoute.Sitemap = STATIC.map(([path, changeFrequency, priority]) => ({
    url: `${SITE_URL}${path}`, changeFrequency, priority,
  }));

  /* ── Vehicle detail pages ── */
  const vehiclePages: MetadataRoute.Sitemap = vehicles.map(v => {
    // Full gallery (deduped, featured image first) for the image sitemap — improves
    // Google/Bing image search indexing beyond just the single thumbnail.
    const gallery = Array.from(new Set([
      ...(v.featuredImage ? [v.featuredImage] : []),
      ...v.images.map((img: { url: string }) => img.url),
    ]));
    return {
      url:             `${SITE_URL}/${typeToSlug(v.type)}/${v.brand.slug}/${v.slug}`,
      lastModified:    v.updatedAt,
      changeFrequency: "weekly" as const,
      priority:        v.isPopular ? 0.85 : 0.75,
      ...(gallery.length ? { images: gallery } : {}),
    };
  });

  /* ── Hyderabad on-road price pages (local search: "<model> on road price hyderabad") ── */
  const cityPages: MetadataRoute.Sitemap = vehicles
    .filter(v => ["CAR", "EV", "BIKE", "SCOOTER"].includes(v.type) && (v.priceMin ?? 0) > 0 && v.availabilityStatus !== "discontinued")
    .map(v => ({
      url:             `${SITE_URL}/${typeToSlug(v.type)}/${v.brand.slug}/${v.slug}/on-road-price-hyderabad`,
      lastModified:    v.updatedAt,
      changeFrequency: "weekly" as const,
      priority:        v.isPopular ? 0.8 : 0.7,
    }));

  /* ── Brand pages (real, unique per-brand listing pages — only for buckets that have one) ── */
  const brandPageBuckets = new Set(["cars", "bikes", "ev"]);
  const brandPageMap = new Map<string, { url: string; lastModified: Date; hasPopular: boolean; logo: string | null }>();
  for (const v of vehicles) {
    const bucket = typeToSlug(v.type);
    if (!brandPageBuckets.has(bucket)) continue;
    const key = `${bucket}/${v.brand.slug}`;
    const existing = brandPageMap.get(key);
    if (!existing) {
      brandPageMap.set(key, { url: `${SITE_URL}/${bucket}/${v.brand.slug}`, lastModified: v.updatedAt, hasPopular: v.isPopular, logo: v.brand.logo ?? null });
    } else {
      if (v.updatedAt > existing.lastModified) existing.lastModified = v.updatedAt;
      if (v.isPopular) existing.hasPopular = true;
    }
  }
  const brandPages: MetadataRoute.Sitemap = Array.from(brandPageMap.values()).map(({ url, lastModified, hasPopular, logo }) => ({
    url,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: hasPopular ? 0.8 : 0.7,
    ...(logo ? { images: [logo] } : {}),
  }));

  /* ── Popular compare pairs ──
     Each compare route only loads its own types (cars/compare → CAR only), so EVs are
     excluded here; slugs are sorted because the compare pages redirect to the sorted URL. */
  function getBucket(type: string): string | null {
    if (BIKE_TYPES.includes(type)) return "bikes";
    if (type === "COMMERCIAL")      return "commercial";
    if (type === "CAR")             return "cars";
    return null;
  }
  const popularVehicles = vehicles.filter(v => v.isPopular);
  const buckets = new Map<string, typeof popularVehicles>();
  for (const v of popularVehicles) {
    const b = getBucket(v.type);
    if (!b) continue;
    if (!buckets.has(b)) buckets.set(b, []);
    buckets.get(b)!.push(v);
  }
  const comparePages: MetadataRoute.Sitemap = [];
  for (const [bucket, bVehicles] of buckets) {
    const top = bVehicles.slice(0, 12);
    for (let i = 0; i < top.length - 1; i++) {
      for (let j = i + 1; j < Math.min(i + 4, top.length); j++) {
        // Same ordering as the compare pages' `[...slugs].sort()` (UTF-16 code units, not locale).
        const [a, b] = [top[i], top[j]].sort((x, y) => (x.slug < y.slug ? -1 : x.slug > y.slug ? 1 : 0));
        comparePages.push({
          url:             `${SITE_URL}/${bucket}/compare/${a.slug}-vs-${b.slug}`,
          lastModified:    a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
          changeFrequency: "monthly" as const,
          priority:        0.65,
        });
      }
    }
  }

  /* ── News articles ── */
  const newsPages: MetadataRoute.Sitemap = news.map(n => ({
    url:             `${SITE_URL}/news/${n.slug}`,
    lastModified:    n.updatedAt,
    changeFrequency: "monthly" as const,
    priority:        0.65,
    ...(n.coverImage ? { images: [n.coverImage] } : {}),
  }));

  /* ── Blog posts ── */
  const blogPages: MetadataRoute.Sitemap = blogs.map(b => ({
    url:             `${SITE_URL}/blog/${b.slug}`,
    lastModified:    b.updatedAt,
    changeFrequency: "monthly" as const,
    priority:        0.6,
    ...(b.coverImage ? { images: [b.coverImage] } : {}),
  }));

  return [
    ...staticPages,
    ...vehiclePages,
    ...cityPages,
    ...brandPages,
    ...comparePages,
    ...newsPages,
    ...blogPages,
  ];
}
