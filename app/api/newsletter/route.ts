import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { sendNewsletterConfirmation } from "@/lib/notify";
import { getSiteUrl } from "@/lib/site-url";

// Double opt-in: a sign-up is "pending" until the address owner clicks the emailed link,
// so nobody can subscribe someone else's inbox. The response is the same in every case.
const OK = NextResponse.json.bind(NextResponse, { ok: true, pending: true });

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!rateLimit(`newsletter:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const email  = String(body?.email  ?? "").trim().toLowerCase().slice(0, 254);
  const name   = String(body?.name   ?? "").trim().slice(0, 100);
  const source = String(body?.source ?? "website").trim().slice(0, 50);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  try {
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing?.status === "active") return OK();
    // At most one confirmation email per address per 10 minutes.
    if (existing?.confirmSentAt && Date.now() - existing.confirmSentAt.getTime() < 10 * 60 * 1000) return OK();

    const token = crypto.randomBytes(24).toString("hex");
    const confirmTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const data = { status: "pending", confirmTokenHash, confirmSentAt: new Date() };

    if (existing) {
      await prisma.newsletterSubscriber.update({ where: { email }, data: { ...data, name: name || undefined } });
    } else {
      await prisma.newsletterSubscriber.create({ data: { ...data, email, name: name || null, source } });
    }

    await sendNewsletterConfirmation(email, `${getSiteUrl()}/api/newsletter/confirm?token=${token}`);
    return OK();
  } catch (e) {
    console.error("[NEWSLETTER]", e);
    return NextResponse.json({ error: "Subscription failed" }, { status: 500 });
  }
}
