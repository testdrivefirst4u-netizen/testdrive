import { NextRequest, NextResponse } from "next/server";
import { dealerAuth } from "@/lib/auth-dealer";
import prisma from "@/lib/prisma";
import { findAvailableDriver } from "@/lib/driver-assignment";
import { notifyCustomerBookingConfirmed } from "@/lib/notify";
import { sendPushToUser } from "@/lib/push";

async function getDealerSession() {
  const session = await dealerAuth();
  if (!session?.user) return null;
  const role = (session.user as any)?.role as string | undefined;
  if (!["DEALER_ADMIN", "SALES_EXECUTIVE"].includes(role ?? "")) return null;
  return session;
}

async function getSessionDealerId(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { adminDealer: { select: { id: true } }, dealer: { select: { id: true } } },
  });
  return user?.adminDealer?.id ?? user?.dealer?.id ?? null;
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getDealerSession();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const userId = (session.user as any)?.id as string;
  const dealerId = await getSessionDealerId(userId);
  if (!dealerId) return NextResponse.json({ error: "No dealer linked to your account" }, { status: 400 });

  const { id } = await params;
  const visit = await prisma.testDriveVisit.findUnique({
    where: { id },
    include: {
      lead: { select: { name: true, mobile: true, email: true, buyTime: true, preferredTime: true } },
      dealer: { select: { name: true, email: true, phone: true, address: true, city: true, state: true } },
    },
  });
  if (!visit || visit.dealerId !== dealerId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (visit.status !== "PENDING") {
    return NextResponse.json({ error: "Only pending requests can be accepted" }, { status: 400 });
  }

  const driverId = await findAvailableDriver(dealerId, visit.scheduledAt);

  const updated = await prisma.testDriveVisit.update({
    where: { id },
    data: { status: "SCHEDULED", assignedDriverId: driverId },
  });

  await prisma.lead.update({ where: { id: visit.leadId }, data: { status: "test_drive_scheduled" } }).catch(() => {});

  if (visit.lead.email) {
    const showroomAddress = [visit.dealer.address, visit.dealer.city, visit.dealer.state].filter(Boolean).join(", ");
    notifyCustomerBookingConfirmed({
      customerEmail: visit.lead.email,
      customerName: visit.lead.name,
      vehicleName: visit.vehicleName,
      scheduledDate: visit.lead.buyTime,
      scheduledTime: visit.lead.preferredTime,
      dealerName: visit.dealer.name,
      showroomAddress: showroomAddress || null,
      dealerPhone: visit.dealer.phone,
    }).catch(() => {});
  }

  if (driverId) {
    sendPushToUser(driverId, {
      title: "New Test Drive Assigned",
      body: `${visit.vehicleName ?? "Vehicle"} for ${visit.lead.name}${visit.lead.preferredTime ? ` at ${visit.lead.preferredTime}` : ""}`,
      url: "/driver/dashboard",
    }).catch(() => {});
  }

  return NextResponse.json({ visit: updated, driverAssigned: !!driverId });
}
