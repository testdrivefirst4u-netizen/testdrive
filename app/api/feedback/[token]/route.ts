import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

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
  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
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

  await prisma.testDriveVisit.update({
    where: { publicToken: token },
    data: {
      customerRatingSubmitted: Math.round(rating),
      customerFeedbackSubmitted: (feedback || "").trim() || null,
    },
  });

  return NextResponse.json({ success: true });
}
