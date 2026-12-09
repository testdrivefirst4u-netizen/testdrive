// next/image custom loader. ImageKit URLs are resized and format-negotiated (WebP/AVIF) by
// ImageKit's CDN directly, instead of being re-encoded by the Next.js server on first request.
// Existing path transforms (e.g. /tr:t-true/ auto-trim) are kept and chained.
const IK = /^(https:\/\/ik\.imagekit\.io\/[^/]+)\/(?:tr:([^/]+)\/)?(.+)$/;

export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const m = src.match(IK);
  if (m) {
    const [, base, existing, rest] = m;
    const [path, query = ""] = rest.split("?");
    // Drop any ?tr= query transform; everything goes into the path chain.
    const q = query.split("&").filter((p) => p && !p.startsWith("tr=")).join("&");
    const t = `w-${width},q-${quality || 75}`;
    const chain = existing ? `${existing}:${t}` : t;
    return `${base}/tr:${chain}/${path}${q ? `?${q}` : ""}`;
  }
  // Local and other remote images are served as-is (ImageKit is the only image CDN in use).
  if (src.startsWith("/")) return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
  return src;
}
