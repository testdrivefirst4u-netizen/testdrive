import prisma from "@/lib/prisma";

export const CRON_JOBS = ["auto_news", "top_ten", "vehicle_prices", "vehicle_launches"] as const;
export type CronJob = (typeof CRON_JOBS)[number];

/** Saves the outcome of an automatic job so AI Settings can show it. Never throws. */
export async function recordRun(job: CronJob, ok: boolean, message: string) {
  const key = `last_run_${job}`;
  const value = JSON.stringify({ at: new Date().toISOString(), ok, message: message.slice(0, 300) });
  try {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value, group: "automation_status", label: key } });
  } catch (e) {
    console.error("recordRun failed", e);
  }
}

/** Turns an API error into something an admin can act on. */
export function readableError(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/invalid x-api-key|authentication_error|not configured/i.test(m)) return "The Claude API key is missing or was rejected. Save a working key above.";
  if (/credit balance/i.test(m)) return "The Anthropic account is out of credits.";
  return m;
}
