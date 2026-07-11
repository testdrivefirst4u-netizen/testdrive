import { getSiteUrl } from "@/lib/site-url";

export function vehicleTypeToPath(type: string): string {
  if (type === "BIKE" || type === "SCOOTER") return "bikes";
  if (type === "EV") return "ev";
  if (type === "COMMERCIAL") return "commercial";
  return "cars";
}

// IndexNow (https://www.indexnow.org) lets a site push new/changed URLs directly to
// participating search engines (Bing, Yandex — not Google, which has no equivalent public
// API and relies on sitemap + regular crawling) instead of waiting for the next crawl.
// Best-effort and non-blocking — a failed ping should never block a content save.
export async function pingIndexNow(urls: string[]): Promise<void> {
  const key = process.env.INDEXNOW_KEY;
  if (!key || urls.length === 0) return;

  const siteUrl = getSiteUrl();
  const host = new URL(siteUrl).host;

  try {
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${siteUrl}/${key}.txt`,
        urlList: urls.map((u) => (u.startsWith("http") ? u : `${siteUrl}${u}`)),
      }),
    });
  } catch {
    // Best-effort — search engines will still find the URL via the sitemap eventually.
  }
}
