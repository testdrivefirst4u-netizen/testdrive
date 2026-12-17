import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { hasRole, ADMIN_ROLES } from "@/lib/roles";
import { applyUpdate, dismissUpdate, checkPrices, findLaunches } from "@/lib/vehicle-updates";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

async function guard() {
  const session = await auth();
  return session && hasRole(session, ADMIN_ROLES);
}

export async function GET(req: NextRequest) {
  if (!(await guard())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const status = req.nextUrl.searchParams.get("status") || "pending";
  const updates = await prisma.vehicleUpdate.findMany({
    where: status === "all" ? {} : { status },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const pending = await prisma.vehicleUpdate.count({ where: { status: "pending" } });
  return NextResponse.json({ updates, pending });
}

// { id, action: "apply" | "dismiss" } or { run: "prices" | "launches" }
export async function POST(req: NextRequest) {
  if (!(await guard())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  try {
    if (body.run === "prices") return NextResponse.json(await checkPrices());
    if (body.run === "launches") return NextResponse.json(await findLaunches());
    if (typeof body.id !== "string") return NextResponse.json({ error: "id required" }, { status: 400 });
    if (body.action === "apply") return NextResponse.json(await applyUpdate(body.id));
    if (body.action === "dismiss") { await dismissUpdate(body.id); return NextResponse.json({ ok: true }); }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
