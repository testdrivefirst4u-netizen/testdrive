import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const visit = await prisma.testDriveVisit.findUnique({
    where: { publicToken: token },
    select: {
      status: true, vehicleName: true,
      customerRatingSubmitted: true, customerFeedbackSubmitted: true,
      dealer: { select: { name: true } },
    },
  });
  if (!visit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    status: visit.status,
    vehicleName: visit.vehicleName,
    dealerName: visit.dealer.name,
    alreadySubmitted: visit.customerRatingSubmitted != null,
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const ip = clientIp(req);
  if (!rateLimit(`feedback-submit:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }

  const { token } = await params;
  const visit = await prisma.testDriveVisit.findUnique({ where: { publicToken: token } });
  if (!visit) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (visit.status !== "COMPLETED") {
    return NextResponse.json({ error: "Feedback can only be left after the test drive is completed" }, { status: 400 });
  }

  const { rating, feedback } = await req.json();
  if (typeof rating !== "number" || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "A rating between 1 and 5 is required" }, { status: 400 });
  }
  const text = typeof feedback === "string" ? feedback.trim().slice(0, 2000) : "";

  // Single use: the link is in an email/SMS and may be forwarded, so the first submission wins.
  // updateMany with the "not yet submitted" condition makes this atomic against double-submits.
  const { count } = await prisma.testDriveVisit.updateMany({
    where: { publicToken: token, customerRatingSubmitted: null },
    data: {
      customerRatingSubmitted: Math.round(rating),
      customerFeedbackSubmitted: text || null,
    },
  });
  if (count === 0) {
    return NextResponse.json({ error: "Feedback has already been submitted for this test drive" }, { status: 409 });
  }

  return NextResponse.json({ success: true });
}
