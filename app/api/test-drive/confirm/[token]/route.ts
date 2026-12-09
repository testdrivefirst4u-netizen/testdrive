import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { findAvailableDriver } from "@/lib/driver-assignment";
import { notifyCustomerBookingConfirmed, notifyDealerNewRequest } from "@/lib/notify";
import { sendPushToUser } from "@/lib/push";
import { rateLimit, clientIp } from "@/lib/rate-limit";

async function getVisit(token: string) {
  return prisma.testDriveVisit.findUnique({
    where: { publicToken: token },
    include: {
      lead: { select: { name: true, email: true, mobile: true, address: true, city: true } },
      dealer: { select: { name: true, email: true, phone: true, address: true, city: true, state: true } },
    },
  });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const visit = await getVisit(token);
  if (!visit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    status: visit.status,
    vehicleName: visit.vehicleName,
    proposedDate: visit.proposedDate,
    proposedTime: visit.proposedTime,
    dealerName: visit.dealer.name,
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const ip = clientIp(req);
  if (!rateLimit(`confirm-reschedule:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  const { token } = await params;
  const visit = await getVisit(token);
  if (!visit) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (visit.status !== "RESCHEDULE_PROPOSED") {
    return NextResponse.json({ error: "This request is no longer awaiting confirmation" }, { status: 400 });
  }

  const { action, date, time } = await req.json().catch(() => ({}));
  if (!["confirm", "decline", "propose"].includes(action)) {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  if (action === "decline") {
    const updated = await prisma.testDriveVisit.update({ where: { id: visit.id }, data: { status: "CANCELLED" } });
    await prisma.lead.update({ where: { id: visit.leadId }, data: { status: "test_drive_rejected" } }).catch(() => {});
    return NextResponse.json({ visit: updated });
  }

  if (action === "propose") {
    if (typeof date !== "string" || typeof time !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      return NextResponse.json({ error: "Pick a valid date and time" }, { status: 400 });
    }
    const scheduledAt = new Date(`${date}T${time}:00`);
    const maxAhead = Date.now() + 90 * 24 * 60 * 60 * 1000;
    if (isNaN(scheduledAt.getTime()) || scheduledAt.getTime() < Date.now() || scheduledAt.getTime() > maxAhead) {
      return NextResponse.json({ error: "Pick a date within the next 90 days" }, { status: 400 });
    }
    const updated = await prisma.testDriveVisit.update({
      where: { id: visit.id },
      data: { status: "PENDING", scheduledAt, proposedDate: null, proposedTime: null, rejectionReason: null },
    });

    await prisma.lead.update({
      where: { id: visit.leadId },
      data: { status: "new", buyTime: date, preferredTime: time },
    }).catch(() => {});

    if (visit.dealer.email) {
      notifyDealerNewRequest({
        dealerEmail: visit.dealer.email,
        dealerName: visit.dealer.name,
        leadName: visit.lead.name,
        leadMobile: visit.lead.mobile,
        vehicleName: visit.vehicleName ?? undefined,
        requestedDate: date,
        requestedTime: time,
        address: visit.lead.address || visit.lead.city || null,
      }).catch(() => {});
    }

    return NextResponse.json({ visit: updated });
  }

  const scheduledAt = visit.proposedDate
    ? new Date(`${visit.proposedDate}T${visit.proposedTime || "10:00"}:00`)
    : null;

  const driverId = await findAvailableDriver(visit.dealerId, scheduledAt);

  const updated = await prisma.testDriveVisit.update({
    where: { id: visit.id },
    data: {
      status: "SCHEDULED",
      scheduledAt,
      assignedDriverId: driverId,
      proposedDate: null,
      proposedTime: null,
    },
  });

  await prisma.lead.update({
    where: { id: visit.leadId },
    data: {
      status: "test_drive_scheduled",
      ...(visit.proposedDate && { buyTime: visit.proposedDate }),
      ...(visit.proposedTime && { preferredTime: visit.proposedTime }),
    },
  }).catch(() => {});

  if (visit.lead.email) {
    const showroomAddress = [visit.dealer.address, visit.dealer.city, visit.dealer.state].filter(Boolean).join(", ");
    notifyCustomerBookingConfirmed({
      customerEmail: visit.lead.email,
      customerName: visit.lead.name,
      vehicleName: visit.vehicleName,
      scheduledDate: visit.proposedDate,
      scheduledTime: visit.proposedTime,
      dealerName: visit.dealer.name,
      showroomAddress: showroomAddress || null,
      dealerPhone: visit.dealer.phone,
    }).catch(() => {});
  }

  if (driverId) {
    sendPushToUser(driverId, {
      title: "New Test Drive Assigned",
      body: `${visit.vehicleName ?? "Vehicle"} for ${visit.lead.name}${visit.proposedTime ? ` at ${visit.proposedTime}` : ""}`,
      url: "/driver/dashboard",
    }).catch(() => {});
  }

  return NextResponse.json({ visit: updated });
}
