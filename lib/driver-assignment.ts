import prisma from "@/lib/prisma";

// Picks a driver from the dealer's team who has no other trip scheduled within
// 1 hour of the requested slot — so a driver is never double-booked for the same time.
// Among the drivers who are free, the one with the fewest trips that day gets it,
// so bookings spread out evenly instead of always landing on the same driver.
export async function findAvailableDriver(dealerId: string, scheduledAt: Date | null): Promise<string | null> {
  if (!scheduledAt) return null;

  const drivers = await prisma.user.findMany({
    where: { dealerId, role: "DRIVER", isActive: true },
    select: { id: true },
  });
  if (!drivers.length) return null;

  const bufferMs = 60 * 60 * 1000; // 1 hour conflict window either side
  const windowStart = new Date(scheduledAt.getTime() - bufferMs);
  const windowEnd = new Date(scheduledAt.getTime() + bufferMs);

  const conflicting = await prisma.testDriveVisit.findMany({
    where: {
      assignedDriverId: { in: drivers.map((d) => d.id) },
      status: { in: ["SCHEDULED", "EN_ROUTE", "ARRIVED"] },
      scheduledAt: { gte: windowStart, lte: windowEnd },
    },
    select: { assignedDriverId: true },
  });
  const busyIds = new Set(conflicting.map((c) => c.assignedDriverId));
  const freeDrivers = drivers.filter((d) => !busyIds.has(d.id));

  if (freeDrivers.length <= 1) return freeDrivers[0]?.id ?? null;

  const dayStart = new Date(scheduledAt); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(scheduledAt); dayEnd.setHours(23, 59, 59, 999);

  const dayTrips = await prisma.testDriveVisit.findMany({
    where: {
      assignedDriverId: { in: freeDrivers.map((d) => d.id) },
      status: { in: ["SCHEDULED", "EN_ROUTE", "ARRIVED", "COMPLETED"] },
      scheduledAt: { gte: dayStart, lte: dayEnd },
    },
    select: { assignedDriverId: true },
  });

  const loadCount = new Map<string, number>(freeDrivers.map((d) => [d.id, 0]));
  for (const t of dayTrips) {
    loadCount.set(t.assignedDriverId!, (loadCount.get(t.assignedDriverId!) ?? 0) + 1);
  }

  return freeDrivers.reduce((least, d) =>
    (loadCount.get(d.id) ?? 0) < (loadCount.get(least.id) ?? 0) ? d : least
  ).id;
}
