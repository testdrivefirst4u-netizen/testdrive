// Blog/news visibility. A post is live when it is PUBLISHED and its publishedAt is not in the future.
// PUBLISHED + future publishedAt = scheduled: hidden everywhere (pages, sitemaps, listings) until
// that time, then /api/cron/publish-scheduled revalidates the pages and pings search engines.
export function livePostWhere() {
  return {
    status: "PUBLISHED" as const,
    // MongoDB: `null` does not match a missing field, so test isSet as well.
    OR: [{ publishedAt: null }, { publishedAt: { isSet: false } }, { publishedAt: { lte: new Date() } }],
  };
}

export function isScheduled(p: { status: string; publishedAt: Date | null }) {
  return p.status === "PUBLISHED" && !!p.publishedAt && p.publishedAt.getTime() > Date.now();
}

/** publishedAt for a create/update. Keeps the original date on edits unless a new one is given. */
export function resolvePublishedAt(status: string | undefined, requested: unknown, existing?: Date | null): Date | null {
  if (status !== "PUBLISHED") return null;
  if (typeof requested === "string" && requested) {
    const d = new Date(requested);
    if (!isNaN(d.getTime())) return d;
  }
  return existing ?? new Date();
}

/** Not yet announced to search engines (field null or never set). */
export const notIndexedWhere = { OR: [{ indexedAt: null }, { indexedAt: { isSet: false } }] };
