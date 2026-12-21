import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { hasRole, ADMIN_PORTAL_ROLES, ADMIN_ROLES } from "@/lib/roles";

// Settings whose value is a credential (e.g. anthropic_api_key, smtp_password, webhook_secret).
// Their full value is never sent to the browser, not even to Admins: responses carry only the last
// 4 characters. Editors can manage ordinary settings (SEO text, robots, toggles) but never change these.
const SECRET_KEY = /(api[_-]?key|secret|password|token|private)/i;
const MASK = "••••••••";

const mask = <T extends { key: string; value: string | null }>(s: T): T =>
  SECRET_KEY.test(s.key) && s.value ? { ...s, value: MASK + s.value.slice(-4) } : s;

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !hasRole(session, ADMIN_PORTAL_ROLES)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");
    const group = searchParams.get("group");

    if (key) {
      const setting = await prisma.setting.findUnique({ where: { key } });
      if (!setting) return NextResponse.json({ key, value: null });
      return NextResponse.json(mask(setting));
    }

    const where = group ? { group } : {};
    const settings = await prisma.setting.findMany({ where, orderBy: { key: "asc" } });
    return NextResponse.json(settings.map(mask));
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
    const secret = SECRET_KEY.test(key);
    if (secret && !hasRole(session, ADMIN_ROLES)) {
      return NextResponse.json({ error: "Only Admins can change credentials" }, { status: 403 });
    }
    // A masked value echoed back by a form must never overwrite the stored credential.
    if (secret && typeof value === "string" && value.startsWith(MASK)) {
      const existing = await prisma.setting.findUnique({ where: { key } });
      if (existing) return NextResponse.json(mask(existing));
    }

    // Don't let a mistyped or deleted Claude key replace a working one. Only a definite 401 blocks the save.
    if (key === "anthropic_api_key" && value) {
      const status = await fetch("https://api.anthropic.com/v1/models", {
        headers: { "x-api-key": String(value).trim(), "anthropic-version": "2023-06-01" }, signal: AbortSignal.timeout(10000),
      }).then((r) => r.status).catch(() => 0);
      if (status === 401) return NextResponse.json({ error: "Anthropic rejected this key, so it was not saved. Copy the full key again or create a new one." }, { status: 400 });
    }

    const setting = await prisma.setting.upsert({
      where: { key },
      update: { value: value?.toString() || "", type, group, label },
      create: { key, value: value?.toString() || "", type: type || "string", group, label },
    });
    return NextResponse.json(mask(setting));
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
