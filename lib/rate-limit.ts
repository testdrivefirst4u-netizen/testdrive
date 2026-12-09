// In-memory fixed-window limiter. Fine for a single long-running `next start` process;
// if the site is ever run as several instances or serverless, move this to a shared store.
const store = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 50_000;

export function rateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    if (store.size >= MAX_KEYS) sweep(now);
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) return false;

  entry.count++;
  return true;
}

function sweep(now: number) {
  for (const [key, val] of store.entries()) {
    if (val.resetAt < now) store.delete(key);
  }
  // Still full (e.g. a flood of distinct keys): drop the oldest half rather than grow forever.
  if (store.size >= MAX_KEYS) {
    let i = 0;
    for (const key of store.keys()) {
      if (i++ >= MAX_KEYS / 2) break;
      store.delete(key);
    }
  }
}

setInterval(() => sweep(Date.now()), 60_000).unref?.();

/**
 * The client's IP as seen by our own reverse proxy.
 * The left-most X-Forwarded-For entry is whatever the client chose to send, so it must not be
 * used as a rate-limit key. Prefer x-real-ip (set by nginx / the host), else the right-most
 * X-Forwarded-For hop, which is the one our proxy appended.
 */
export function clientIp(req: { headers: Headers }): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const hops = xff.split(",").map((s) => s.trim()).filter(Boolean);
    if (hops.length) return hops[hops.length - 1];
  }
  return "unknown";
}
