// Year labels for titles/copy, computed from the current date so they never go stale.
// (Static `metadata` objects are evaluated at build time, so they refresh on every deploy.)
const now = new Date();
export const YEAR = now.getFullYear();                                   // e.g. 2026
export const YEAR_RANGE = `${YEAR}-${String(YEAR + 1).slice(2)}`;        // e.g. 2026-27
