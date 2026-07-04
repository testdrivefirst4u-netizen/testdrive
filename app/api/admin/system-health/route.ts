import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCronHealth } from "@/lib/cron-health";

async function requireAdmin() {
  const session = await auth();
  const role = (session?.user as any)?.role as string | undefined;
  if (!session || !["SUPER_ADMIN", "ADMIN"].includes(role ?? "")) return null;
  return session;
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const crons = await getCronHealth();
  return NextResponse.json({ crons });
}
