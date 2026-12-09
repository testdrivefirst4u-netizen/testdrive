import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { assignDealer } from "@/lib/assign-dealer";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { pushLeadToCrm, buildCrmPayload } from "@/lib/crm-push";
import { notifyDealerNewRequest, notifyCustomerRequestReceived } from "@/lib/notify";

// Statuses where the dealer hasn't committed yet, so a re-booking may still change the slot.
const REBOOKABLE = ["PENDING", "RESCHEDULE_PROPOSED", "CANCELLED"];

async function upsertPendingVisit(leadId: string, dealerId: string, vehicleName: string, date?: string, time?: string) {
  const parsed = date ? new Date(`${date}T${time || "10:00"}:00`) : null;
  const scheduledAt = parsed && !isNaN(parsed.getTime()) ? parsed : null;

  // Never knock a SCHEDULED / EN_ROUTE / ARRIVED / COMPLETED visit back to PENDING from a
  // public, unauthenticated form — anyone who knows the mobile number could do that.
  const current = await prisma.testDriveVisit.findUnique({ where: { leadId }, select: { status: true } });
  if (current && !REBOOKABLE.includes(current.status)) return false;

  // A request awaiting approval always resets back to PENDING — the dealer needs
  // to review the (possibly updated) date/time again, even if this lead re-books.
  await prisma.testDriveVisit.upsert({
    where: { leadId },
    update: {
      dealerId, vehicleName, scheduledAt: scheduledAt ?? undefined, status: "PENDING",
      assignedDriverId: null, proposedDate: null, proposedTime: null, rejectionReason: null,
    },
    create: { leadId, dealerId, vehicleName, scheduledAt, status: "PENDING" },
  });
  return true;
}

async function notifyDealerOfRequest(dealerId: string, params: {
  name: string; mobileClean: string; model: string;
  date?: string; time?: string; address?: string; city?: string;
}) {
  const dealer = await prisma.dealer.findUnique({ where: { id: dealerId }, select: { email: true, name: true } });
  if (!dealer) return;
  notifyDealerNewRequest({
    dealerEmail: dealer.email,
    dealerName: dealer.name,
    leadName: params.name,
    leadMobile: params.mobileClean,
    vehicleName: params.model,
    requestedDate: params.date || null,
    requestedTime: params.time || null,
    address: params.address || params.city || null,
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req);
    if (!rateLimit(`test-drive:${ip}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }

    const body = await req.json();
    const { name, phone, email, city, model, date, time, brandId, latitude, longitude, address } = body;
    const emailClean = typeof email === "string" && email.trim() ? email.trim().toLowerCase() : undefined;

    if (!name || !phone || !model) {
      return NextResponse.json({ error: "Name, phone, and vehicle model are required." }, { status: 400 });
    }

    const mobileClean = String(phone).replace(/\D/g, "");
    if (mobileClean.length !== 10) {
      return NextResponse.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
    }

    const lat = typeof latitude === "number" ? latitude : undefined;
    const lon = typeof longitude === "number" ? longitude : undefined;

    // Dedup: same mobile + test_drive within 7 days → upsert
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const existing = await prisma.lead.findFirst({
      where: { mobile: mobileClean, source: "test_drive", createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (existing) {
      // This request is unauthenticated: anyone who knows the mobile number can send it.
      // So keep the customer's stored identity (name, email, address, location) untouched,
      // record what was submitted as an activity for the dealer to verify, and only move the
      // requested slot while the visit is still awaiting the dealer's approval.
      const lead = await prisma.lead.findUnique({ where: { id: existing.id } });
      if (!lead) return NextResponse.json({ success: true, updated: true });

      await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          type: "repeat_request",
          content: `Repeat test-drive request for ${model}${date ? ` on ${date}${time ? ` ${time}` : ""}` : ""}. Submitted details differ from the lead? Verify with the customer by phone.`,
          metadata: { name, email: emailClean ?? null, city: city ?? null, address: address ?? null, latitude: lat ?? null, longitude: lon ?? null, model, date: date ?? null, time: time ?? null },
        },
      });

      const slotUpdated = lead.dealerId
        ? await upsertPendingVisit(lead.id, lead.dealerId, model, date, time)
        : false;

      if (slotUpdated) {
        const updated = await prisma.lead.update({
          where: { id: lead.id },
          data: { vehicleName: model, ...(date && { buyTime: date }), ...(time && { preferredTime: time }) },
        });
        pushLeadToCrm(updated.dealerId, buildCrmPayload(updated));
      }

      if (lead.dealerId) {
        await notifyDealerOfRequest(lead.dealerId, { name: lead.name, mobileClean, model, date, time, address: lead.address ?? undefined, city: lead.city ?? undefined });
      }

      // Confirm only to the email already on file — never to an address typed into a public form.
      if (lead.email) {
        notifyCustomerRequestReceived({
          customerEmail: lead.email,
          customerName: lead.name,
          vehicleName: model,
          requestedDate: date || null,
          requestedTime: time || null,
        }).catch(() => {});
      }

      return NextResponse.json({ success: true, updated: true });
    }

    const dealerId = await assignDealer(brandId);

    const lead = await prisma.lead.create({
      data: {
        name,
        mobile:        mobileClean,
        email:         emailClean || null,
        city:          city      || null,
        vehicleName:   model,
        vehicleType:   "CAR",
        buyTime:       date      || null,
        preferredTime: time      || null,
        latitude:      lat,
        longitude:     lon,
        address:       address   || null,
        brandId:       brandId   || null,
        dealerId:      dealerId  || null,
        source:        "test_drive",
        status:        "new",
      },
    });
    pushLeadToCrm(dealerId, buildCrmPayload(lead));

    if (dealerId) {
      await upsertPendingVisit(lead.id, dealerId, model, date, time);
      await notifyDealerOfRequest(dealerId, { name, mobileClean, model, date, time, address, city });
    }

    if (emailClean) {
      notifyCustomerRequestReceived({
        customerEmail: emailClean,
        customerName: name,
        vehicleName: model,
        requestedDate: date || null,
        requestedTime: time || null,
      }).catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[TEST DRIVE API]", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
