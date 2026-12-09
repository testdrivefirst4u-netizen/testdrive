import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";

const SITE_URL  = getSiteUrl();
const SITE_NAME = "TestDriveFirst"; // fixed brand: the old NEXT_PUBLIC_SITE_NAME env value is stale
const LOGO_URL  = `${SITE_URL}/images/logo.png`;

/**
 * WhatsApp, Facebook, LinkedIn and X don't render AVIF/WebP previews. For ImageKit images, ask for a
 * 1200x630 JPEG (padded on white, so cut-out car shots aren't cropped). Other URLs pass through.
 */
export function socialImage(url: string): string {
  const m = url.match(/^(https:\/\/ik\.imagekit\.io\/[^/]+)\/(?:tr:([^/]+)\/)?(.+)$/);
  if (!m) return url;
  const [, base, existing, path] = m;
  return `${base}/tr:${existing ? existing + ":" : ""}w-1200,h-630,cm-pad_resize,bg-FFFFFF,f-jpg,q-80/${path}`;
}

/** House bylines are an Organization in schema.org, not a Person. */
function authorEntity(name?: string | null) {
  if (!name || /testdrivefirst|editorial|team|desk/i.test(name)) return { "@type": "Organization", name: name || SITE_NAME, url: SITE_URL };
  return { "@type": "Person", name };
}

const PUBLISHER = {
  "@type": "Organization",
  name: SITE_NAME,
  logo: { "@type": "ImageObject", url: LOGO_URL },
};

export function buildMetadata({
  title,
  description,
  keywords,
  ogImage,
  canonicalPath,
  canonicalOverride,
  type = "website",
  publishedAt,
  modifiedAt,
  author,
}: {
  title: string;
  description: string;
  keywords?: string;
  ogImage?: string;
  canonicalPath?: string;
  // Admin-entered override (Seo.canonicalUrl) — takes precedence over the route-derived path.
  // Accepts either a full URL or a bare path.
  canonicalOverride?: string | null;
  type?: "website" | "article";
  publishedAt?: string | Date;
  modifiedAt?: string | Date;
  author?: string;
}): Metadata {
  const override = canonicalOverride
    ? (canonicalOverride.startsWith("http") ? canonicalOverride : `${SITE_URL}${canonicalOverride}`)
    : null;
  const canonical = override || (canonicalPath ? `${SITE_URL}${canonicalPath}` : SITE_URL);
  const image = ogImage ? socialImage(ogImage) : "/opengraph-image";
  const imageEntry = [{ url: image, alt: title }];
  // `absolute` stops the root layout's "%s | SiteName" template from adding a second suffix;
  // titles that already carry a "| Brand" suffix are used as-is.
  const fullTitle = title.includes(" | ") ? title : `${title} | ${SITE_NAME}`;

  return {
    title: { absolute: fullTitle },
    description,
    keywords,
    alternates: { canonical, types: { "application/rss+xml": [{ url: `${SITE_URL}/feed.xml`, title: `${SITE_NAME} — latest articles` }] } },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      images: imageEntry,
      locale: "en_IN",
      ...(type === "article"
        ? {
            type: "article" as const,
            ...(publishedAt ? { publishedTime: new Date(publishedAt).toISOString() } : {}),
            ...(modifiedAt  ? { modifiedTime:  new Date(modifiedAt).toISOString()  } : {}),
            ...(author      ? { authors: [author] }                                  : {}),
          }
        : { type: "website" as const }),
    },
    twitter: {
      card:        "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

/* ── Structured Data Helpers ─────────────────────────────────── */

export function vehicleJsonLd(vehicle: {
  name: string;
  brand: string;
  description?: string | null;
  priceMin?: number | null;
  priceMax?: number | null;
  image?: string;
  url: string;
  discontinued?: boolean;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    name:   vehicle.name,
    brand:  { "@type": "Brand", name: vehicle.brand },
    description: vehicle.description || "",
    offers: {
      "@type":         "AggregateOffer",
      lowPrice:        vehicle.priceMin,
      highPrice:       vehicle.priceMax,
      priceCurrency:   "INR",
      availability:    vehicle.discontinued ? "https://schema.org/Discontinued" : "https://schema.org/InStock",
    },
    image: vehicle.image,
    url:   `${SITE_URL}${vehicle.url}`,
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type":    "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type":    "ListItem",
      position:   index + 1,
      name:       item.name,
      item:       `${SITE_URL}${item.url}`,
    })),
  };
}

export function newsArticleJsonLd(article: {
  title: string;
  description?: string | null;
  slug: string;
  coverImage?: string | null;
  author?: string | null;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
}) {
  return {
    "@context":       "https://schema.org",
    "@type":          "NewsArticle",
    headline:         article.title,
    description:      article.description || "",
    image:            article.coverImage ? socialImage(article.coverImage) : `${SITE_URL}/opengraph-image`,
    url:              `${SITE_URL}/news/${article.slug}`,
    datePublished:    article.publishedAt ? new Date(article.publishedAt).toISOString() : undefined,
    dateModified:     article.updatedAt   ? new Date(article.updatedAt).toISOString()   : undefined,
    author:           authorEntity(article.author),
    publisher:        PUBLISHER,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/news/${article.slug}` },
  };
}

export function blogPostingJsonLd(post: {
  title: string;
  description?: string | null;
  slug: string;
  coverImage?: string | null;
  author?: string | null;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
}) {
  return {
    "@context":       "https://schema.org",
    "@type":          "BlogPosting",
    headline:         post.title,
    description:      post.description || "",
    image:            post.coverImage ? socialImage(post.coverImage) : `${SITE_URL}/opengraph-image`,
    url:              `${SITE_URL}/blog/${post.slug}`,
    datePublished:    post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    dateModified:     post.updatedAt   ? new Date(post.updatedAt).toISOString()   : undefined,
    author:           authorEntity(post.author),
    publisher:        PUBLISHER,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/blog/${post.slug}` },
  };
}

export function itemListJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type":    "ItemList",
    itemListElement: items.map((item, index) => ({
      "@type":  "ListItem",
      position: index + 1,
      name:     item.name,
      url:      `${SITE_URL}${item.url}`,
    })),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type":    "FAQPage",
    mainEntity: faqs.map(f => ({
      "@type":           "Question",
      name:              f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}
