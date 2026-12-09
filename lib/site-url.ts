// NEXT_PUBLIC_SITE_URL sometimes has a trailing slash in .env — strip it so
// `${getSiteUrl()}/path` never produces a double slash (breaks canonical URLs, OG tags,
// sitemap entries, and llms.txt links otherwise).
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.testdrivefirst.com")
    .replace(/\/+$/, "")
    // The bare domain 308-redirects to www; Google/Bing flag redirecting sitemap/canonical URLs.
    .replace(/^https?:\/\/testdrivefirst\.com$/i, "https://www.testdrivefirst.com");
}
