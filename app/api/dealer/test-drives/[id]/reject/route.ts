import { NextRequest, NextResponse } from "next/server";
import { dealerAuth } from "@/lib/auth-dealer";
import prisma from "@/lib/prisma";
import { notifyCustomerRescheduleProposed, notifyCustomerBookingRejected, getSiteUrl } from "@/lib/notify";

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

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getDealerSession();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const userId = (session.user as any)?.id as string;
  const dealerId = await getSessionDealerId(userId);
  if (!dealerId) return NextResponse.json({ error: "No dealer linked to your account" }, { status: 400 });

  const { id } = await params;
  const visit = await prisma.testDriveVisit.findUnique({
    where: { id },
    include: {
      lead: { select: { name: true, email: true } },
      dealer: { select: { name: true } },
    },
  });
  if (!visit || visit.dealerId !== dealerId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (visit.status !== "PENDING") {
    return NextResponse.json({ error: "Only pending requests can be rejected" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const { proposedDate, proposedTime, reason } = body;

  const isCounterOffer = !!(proposedDate && proposedTime);

  const updated = await prisma.testDriveVisit.update({
    where: { id },
    data: isCounterOffer
      ? { status: "RESCHEDULE_PROPOSED", proposedDate, proposedTime, rejectionReason: reason || null }
      : { status: "CANCELLED", rejectionReason: reason || null },
  });

  await prisma.lead.update({
    where: { id: visit.leadId },
    data: { status: isCounterOffer ? "test_drive_reschedule_proposed" : "test_drive_rejected" },
  }).catch(() => {});

  if (visit.lead.email) {
    const siteUrl = getSiteUrl();
    if (isCounterOffer) {
      notifyCustomerRescheduleProposed({
        customerEmail: visit.lead.email,
        customerName: visit.lead.name,
        vehicleName: visit.vehicleName,
        dealerName: visit.dealer.name,
        proposedDate,
        proposedTime,
        reason: reason || null,
        confirmUrl: `${siteUrl}/test-drive/confirm/${visit.publicToken}`,
      }).catch(() => {});
    } else {
      notifyCustomerBookingRejected({
        customerEmail: visit.lead.email,
        customerName: visit.lead.name,
        vehicleName: visit.vehicleName,
        dealerName: visit.dealer.name,
        reason: reason || null,
      }).catch(() => {});
    }
  }

  return NextResponse.json({ visit: updated });
}
