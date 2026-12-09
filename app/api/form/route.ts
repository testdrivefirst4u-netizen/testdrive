import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { assignDealer } from "@/lib/assign-dealer";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { pushLeadToCrm, buildCrmPayload } from "@/lib/crm-push";

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req);
    if (!rateLimit(`form:${ip}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }

    const body = await req.json();
    const { name, mobile, city, carName, buyTime, sellCar, vehicleType, brandId, source } = body;

    if (!name || !mobile) {
      return NextResponse.json({ error: "Name and mobile are required." }, { status: 400 });
    }

    const mobileClean = String(mobile).replace(/\D/g, "");
    if (mobileClean.length !== 10) {
      return NextResponse.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
    }

    const cityClean =
      city && city !== "Detecting location..." && city !== "Location unavailable"
        ? city.trim()
        : null;

    // Dedup: same mobile within 7 days → upsert instead of creating a new lead
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const existing = await prisma.lead.findFirst({
      where: { mobile: mobileClean, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: { id: true, dealerId: true, brandId: true },
    });

    if (existing) {
      // Unauthenticated form: don't let a repeat submission rename the customer or knock a
      // lead the dealer is working back to "new". Record it as an activity instead.
      await prisma.leadActivity.create({
        data: {
          leadId: existing.id,
          type: "repeat_request",
          content: `Repeat enquiry${carName ? ` for ${carName}` : ""} (${source || "offer_popup"}). Verify any changed details with the customer.`,
          metadata: {
            name: String(name).trim(), city: cityClean, vehicleName: carName ?? null,
            vehicleType: vehicleType ? String(vehicleType).toUpperCase() : null,
            buyTime: buyTime ?? null, sellCar: sellCar ?? null, source: source ?? null,
          },
        },
      });
      return NextResponse.json({ success: true, updated: true });
    }

    const dealerId = await assignDealer(brandId, {
      name,
      mobile: mobileClean,
      vehicleName: carName,
      source: source || "offer_popup",
    });

    const lead = await prisma.lead.create({
      data: {
        name:        name.trim(),
        mobile:      mobileClean,
        city:        cityClean         || null,
        vehicleName: carName           || null,
        vehicleType: vehicleType ? String(vehicleType).toUpperCase() : null,
        buyTime:     buyTime           || null,
        sellCar:     sellCar           || null,
        brandId:     brandId           || null,
        dealerId:    dealerId          || null,
        source:      source            || "offer_popup",
        status:      "new",
      },
    });
    pushLeadToCrm(dealerId, buildCrmPayload(lead));

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[FORM API]", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
