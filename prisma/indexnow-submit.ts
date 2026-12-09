// Submits every URL in the live sitemap to IndexNow (Bing, Yandex, Seznam, Naver; Bing also feeds
// ChatGPT search). Use after bulk data changes made outside the admin panel.
// Google does not take IndexNow: it re-crawls from the sitemap submitted in Search Console.
// Usage: npx tsx --env-file .env prisma/indexnow-submit.ts [--apply]
import { getSiteUrl } from "@/lib/site-url";

const APPLY = process.argv.includes("--apply");

(async () => {
  const key = process.env.INDEXNOW_KEY;
  if (!key) throw new Error("INDEXNOW_KEY not set");
  const site = getSiteUrl();
  const xml = await (await fetch(`${site}/sitemap.xml`)).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
    // normalise to the canonical origin (live sitemap may still list the bare domain until redeploy)
    .map((u) => { try { const x = new URL(u); return x.host.replace(/^www./, "") === new URL(site).host.replace(/^www./, "") ? site + x.pathname + x.search : null; } catch { return null; } })
    .filter((u): u is string => !!u);
  console.log(`${urls.length} URLs from ${site}/sitemap.xml`);
  if (!APPLY) { console.log("Dry run. Re-run with --apply."); return; }
  for (let i = 0; i < urls.length; i += 10000) {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: urls.slice(i, i + 10000) }),
    });
    console.log(`batch ${i / 10000 + 1}: HTTP ${res.status} ${res.status === 200 || res.status === 202 ? "accepted" : await res.text()}`);
  }
})();
