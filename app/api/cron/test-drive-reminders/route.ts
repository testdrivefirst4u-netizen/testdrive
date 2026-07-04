import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { notifyCustomerReminder } from "@/lib/notify";
import { sendPushToUser } from "@/lib/push";

// Call this route from a cron service (e.g. Vercel Cron, GitHub Actions, cron-job.org)
// with header: Authorization: Bearer <CRON_SECRET>
// Recommended schedule: every 30 minutes (windows below are wide enough to tolerate that gap)

async function sendWindowReminders(hoursBefore: 24 | 2, windowHoursHalfWidth: number, reminderField: "reminder24hSentAt" | "reminder2hSentAt") {
  const target = new Date(Date.now() + hoursBefore * 60 * 60 * 1000);
  const windowStart = new Date(target.getTime() - windowHoursHalfWidth * 60 * 60 * 1000);
  const windowEnd = new Date(target.getTime() + windowHoursHalfWidth * 60 * 60 * 1000);

  const visits = await prisma.testDriveVisit.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { gte: windowStart, lte: windowEnd },
      // MongoDB docs created before a reminder was ever sent have this field entirely
      // absent, not just null — { field: null } alone only matches explicit nulls.
      OR: [{ [reminderField]: null }, { [reminderField]: { isSet: false } }],
    },
    include: {
      lead: { select: { name: true, email: true, buyTime: true, preferredTime: true } },
      dealer: { select: { name: true } },
    },
  });

  let sent = 0;
  for (const visit of visits) {
    if (visit.lead.email) {
      await notifyCustomerReminder({
        customerEmail: visit.lead.email,
        customerName: visit.lead.name,
        vehicleName: visit.vehicleName,
        scheduledDate: visit.lead.buyTime,
        scheduledTime: visit.lead.preferredTime,
        dealerName: visit.dealer.name,
        hoursBefore,
      }).catch(() => {});
    }
    if (visit.assignedDriverId) {
      await sendPushToUser(visit.assignedDriverId, {
        title: hoursBefore === 24 ? "Test Drive Tomorrow" : "Test Drive in 2 Hours",
        body: `${visit.vehicleName ?? "Vehicle"} for ${visit.lead.name}${visit.lead.preferredTime ? ` at ${visit.lead.preferredTime}` : ""}`,
        url: "/driver/dashboard",
      }).catch(() => {});
    }
    await prisma.testDriveVisit.update({ where: { id: visit.id }, data: { [reminderField]: new Date() } });
    sent++;
  }
  return sent;
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const sent24h = await sendWindowReminders(24, 0.5, "reminder24hSentAt");
  const sent2h = await sendWindowReminders(2, 0.25, "reminder2hSentAt");

  console.log(`[CRON test-drive-reminders] Sent ${sent24h} 24h reminder(s), ${sent2h} 2h reminder(s)`);
  return NextResponse.json({ ok: true, sent24h, sent2h });
}
