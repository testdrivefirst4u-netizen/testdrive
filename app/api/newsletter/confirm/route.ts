import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";

const LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const home = getSiteUrl();
  if (!/^[a-f0-9]{48}$/.test(token)) return NextResponse.redirect(`${home}/?newsletter=invalid`);

  const confirmTokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const sub = await prisma.newsletterSubscriber.findFirst({ where: { confirmTokenHash } });
  if (!sub || !sub.confirmSentAt || Date.now() - sub.confirmSentAt.getTime() > LINK_TTL_MS) {
    return NextResponse.redirect(`${home}/?newsletter=invalid`);
  }

  await prisma.newsletterSubscriber.update({
    where: { id: sub.id },
    data: { status: "active", subscribedAt: new Date(), unsubscribedAt: null, confirmTokenHash: null },
  });
  return NextResponse.redirect(`${home}/?newsletter=confirmed`);
}
