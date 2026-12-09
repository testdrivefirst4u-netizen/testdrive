import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { hashResetToken } from "@/lib/reset-token";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }
  try {
    const { token, password } = await req.json();
    if (typeof token !== "string" || !token || typeof password !== "string" || !password) {
      return NextResponse.json({ error: "Token and password required" }, { status: 400 });
    }
    if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });

    const hashed = hashResetToken(token);
    const record = await prisma.passwordResetToken.findUnique({ where: { token: hashed } });
    if (!record) return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 });
    if (record.expiresAt < new Date()) {
      await prisma.passwordResetToken.delete({ where: { token: hashed } });
      return NextResponse.json({ error: "Reset link has expired. Please request a new one." }, { status: 400 });
    }

    await prisma.user.update({ where: { id: record.userId }, data: { password: await bcrypt.hash(password, 12), passwordChangedAt: new Date() } });
    // Single use: remove this and any other outstanding links for the account.
    await prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[RESET PASSWORD]", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
