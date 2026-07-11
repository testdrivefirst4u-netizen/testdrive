import { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";

const SITE_URL = getSiteUrl();

const DEFAULT_DISALLOW = [
  "/admin/",
  "/dealer/",
  "/api/admin/",
  "/api/dealer/",
  "/api/auth/",
  "/account/",
  "/_next/",
];

// AI/answer-engine crawlers, listed explicitly (rather than left to fall under the generic "*"
// rule) so it's unambiguous that this content is welcome to be crawled, cited, and surfaced in
// AI search/answer products (ChatGPT, Claude, Perplexity, Google AI Overviews, etc.) — the same
// public content the "*" rule already allows, explicitly extended to each named agent.
const AI_CRAWLERS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot",       // OpenAI
  "ClaudeBot", "Claude-User", "Claude-SearchBot",  // Anthropic
  "Google-Extended",                               // Gemini/AI Overviews training
  "PerplexityBot", "Perplexity-User",              // Perplexity
  "Applebot-Extended",                             // Apple Intelligence
  "Meta-ExternalAgent",                            // Meta AI
  "Bytespider",                                    // ByteDance
  "Amazonbot",                                     // Amazon/Alexa
  "CCBot",                                         // Common Crawl (widely used for LLM training)
];

function buildRules(disallow: string[]): MetadataRoute.Robots["rules"] {
  return [
    { userAgent: "*", allow: "/", disallow },
    ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow })),
    // Allow Googlebot full access to images and media
    { userAgent: "Googlebot-Image", allow: "/" },
  ];
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  try {
    const setting = await prisma.setting.findUnique({ where: { key: "seo_robots_txt" } });
    if (setting?.value) {
      const lines    = setting.value.split("\n").map((l: string) => l.trim()).filter(Boolean);
      const disallow = lines.filter((l: string) => l.startsWith("Disallow:")).map((l: string) => l.replace("Disallow:", "").trim());
      const sitemap  = lines.find((l: string) => l.startsWith("Sitemap:"))?.replace("Sitemap:", "").trim();
      return {
        rules: buildRules(disallow.length ? disallow : DEFAULT_DISALLOW),
        sitemap: sitemap ? [sitemap, `${SITE_URL}/news-sitemap.xml`] : [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
      };
    }
  } catch {}

  return {
    rules: buildRules(DEFAULT_DISALLOW),
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
    host: SITE_URL,
  };
}
