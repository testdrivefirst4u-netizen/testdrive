import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { notifyCustomerReminder, notifyDealerOverdueTrip } from "@/lib/notify";
import { sendPushToUser } from "@/lib/push";
import { recordCronHealth } from "@/lib/cron-health";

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

// Escalates to the dealer when a trip is stuck, in one of two ways:
//  - still SCHEDULED well past its slot (driver never started it)
//  - stuck EN_ROUTE or ARRIVED for hours (driver started but never finished/logged it)
// Closes the loop for the driver-side "reminder" so the dealer can step in or reassign.
async function escalateOverdueTrips(notStartedGraceMinutes: number, stuckGraceMinutes: number) {
  const notStartedCutoff = new Date(Date.now() - notStartedGraceMinutes * 60 * 1000);
  const stuckCutoff = new Date(Date.now() - stuckGraceMinutes * 60 * 1000);

  const visits = await prisma.testDriveVisit.findMany({
    where: {
      assignedDriverId: { not: null },
      AND: [
        { OR: [
          { status: "SCHEDULED", scheduledAt: { lte: notStartedCutoff } },
          { status: "EN_ROUTE", enRouteAt: { lte: stuckCutoff } },
          { status: "ARRIVED", arrivedAt: { lte: stuckCutoff } },
        ] },
        { OR: [{ overdueAlertSentAt: null }, { overdueAlertSentAt: { isSet: false } }] },
      ],
    },
    include: {
      lead: { select: { name: true, buyTime: true, preferredTime: true } },
      dealer: { select: { name: true, email: true } },
      assignedDriver: { select: { name: true } },
    },
  });

  let sent = 0;
  for (const visit of visits) {
    const executiveName = visit.assignedDriver?.name ?? "The assigned executive";
    const reason =
      visit.status === "SCHEDULED" ? "hasn't started this test drive yet, and it's past the scheduled time" :
      visit.status === "EN_ROUTE" ? "started heading over but hasn't picked up the customer in a while" :
      "picked up the customer but hasn't ended the trip in a while";

    await notifyDealerOverdueTrip({
      dealerEmail: visit.dealer.email,
      dealerName: visit.dealer.name,
      leadName: visit.lead.name,
      vehicleName: visit.vehicleName,
      scheduledDate: visit.lead.buyTime,
      scheduledTime: visit.lead.preferredTime,
      executiveName,
      reason,
    }).catch(() => {});
    await prisma.testDriveVisit.update({ where: { id: visit.id }, data: { overdueAlertSentAt: new Date() } });
    sent++;
  }
  return sent;
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 401 });
  {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const sent24h = await sendWindowReminders(24, 0.5, "reminder24hSentAt");
    const sent2h = await sendWindowReminders(2, 0.25, "reminder2hSentAt");
    const overdueEscalated = await escalateOverdueTrips(30, 180);

    console.log(`[CRON test-drive-reminders] Sent ${sent24h} 24h reminder(s), ${sent2h} 2h reminder(s), escalated ${overdueEscalated} overdue trip(s)`);
    await recordCronHealth("test_drive_reminders", true, `sent24h=${sent24h} sent2h=${sent2h} overdueEscalated=${overdueEscalated}`);
    return NextResponse.json({ ok: true, sent24h, sent2h, overdueEscalated });
  } catch (e: any) {
    console.error("[CRON test-drive-reminders] failed", e);
    await recordCronHealth("test_drive_reminders", false, e?.message ?? "Unknown error");
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
