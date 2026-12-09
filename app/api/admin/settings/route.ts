import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { hasRole, ADMIN_PORTAL_ROLES, ADMIN_ROLES } from "@/lib/roles";

// Settings whose value is a credential (e.g. anthropic_api_key, smtp_password, webhook_secret).
// Editors can manage ordinary settings (SEO text, robots, toggles) but never see or change these.
const SECRET_KEY = /(api[_-]?key|secret|password|token|private)/i;

const mask = <T extends { key: string; value: string | null }>(s: T): T =>
  SECRET_KEY.test(s.key) && s.value ? { ...s, value: "••••••••" + s.value.slice(-4) } : s;

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !hasRole(session, ADMIN_PORTAL_ROLES)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const canSeeSecrets = hasRole(session, ADMIN_ROLES);

    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");
    const group = searchParams.get("group");

    if (key) {
      const setting = await prisma.setting.findUnique({ where: { key } });
      if (!setting) return NextResponse.json({ key, value: null });
      return NextResponse.json(canSeeSecrets ? setting : mask(setting));
    }

    const where = group ? { group } : {};
    const settings = await prisma.setting.findMany({ where, orderBy: { key: "asc" } });
    return NextResponse.json(canSeeSecrets ? settings : settings.map(mask));
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !hasRole(session, ADMIN_PORTAL_ROLES)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { key, value, type, group, label } = body;

    if (!key) return NextResponse.json({ error: "Key required" }, { status: 400 });
    if (SECRET_KEY.test(key) && !hasRole(session, ADMIN_ROLES)) {
      return NextResponse.json({ error: "Only Admins can change credentials" }, { status: 403 });
    }

    const setting = await prisma.setting.upsert({
      where: { key },
      update: { value: value?.toString() || "", type, group, label },
      create: { key, value: value?.toString() || "", type: type || "string", group, label },
    });
    return NextResponse.json(setting);
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
