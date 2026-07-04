import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

function firstNameLastInitial(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export async function GET() {
  const visits = await prisma.testDriveVisit.findMany({
    where: { emailReviewStatus: "APPROVED" },
    include: { lead: { select: { name: true } }, dealer: { select: { name: true, city: true } } },
    orderBy: { emailReviewDecidedAt: "desc" },
    take: 24,
  });

  const reviews = visits.map((v) => ({
    id: v.id,
    customerName: firstNameLastInitial(v.lead.name),
    vehicleName: v.vehicleName,
    dealerName: v.dealer.name,
    city: v.dealer.city,
    text: v.emailReplyText,
    date: v.emailReplyReceivedAt,
  }));

  return NextResponse.json({ reviews });
}
