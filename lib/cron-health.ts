import prisma from "@/lib/prisma";

export interface CronHealth {
  lastRunAt: string;
  ok: boolean;
  detail: string;
}

// Cron jobs run outside any request a human sees, so a silent failure (or a cron that
// never got configured in the first place) would otherwise go unnoticed. Each job records
// its own outcome here after every run; the admin panel reads it back for a health check.
export const CRON_JOBS = ["test_drive_reminders", "check_feedback_replies"] as const;
export type CronJobKey = (typeof CRON_JOBS)[number];

export const CRON_JOB_META: Record<CronJobKey, { label: string; route: string; staleAfterMinutes: number }> = {
  test_drive_reminders:   { label: "Test drive reminders & overdue alerts", route: "/api/cron/test-drive-reminders", staleAfterMinutes: 90 },
  check_feedback_replies: { label: "Feedback email reply check (IMAP)",     route: "/api/cron/check-feedback-replies", staleAfterMinutes: 45 },
};

function settingKey(job: CronJobKey): string {
  return `cron_health_${job}`;
}

export async function recordCronHealth(job: CronJobKey, ok: boolean, detail: string): Promise<void> {
  const value: CronHealth = { lastRunAt: new Date().toISOString(), ok, detail };
  const key = settingKey(job);
  await prisma.setting.upsert({
    where: { key },
    update: { value: JSON.stringify(value) },
    create: { key, value: JSON.stringify(value), type: "json", group: "system" },
  });
}

export async function getCronHealth(): Promise<Record<CronJobKey, CronHealth | null>> {
  const settings = await prisma.setting.findMany({
    where: { key: { in: CRON_JOBS.map(settingKey) } },
  });

  const result = {} as Record<CronJobKey, CronHealth | null>;
  for (const job of CRON_JOBS) {
    const setting = settings.find((s) => s.key === settingKey(job));
    result[job] = setting ? JSON.parse(setting.value) : null;
  }
  return result;
}
