import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  const role = (session?.user as any)?.role as string | undefined;
  if (!session || !["SUPER_ADMIN", "ADMIN"].includes(role ?? "")) return null;
  return session;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const visit = await prisma.testDriveVisit.findUnique({ where: { id } });
  if (!visit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { action } = await req.json();
  if (!["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const updated = await prisma.testDriveVisit.update({
    where: { id },
    data: {
      emailReviewStatus: action === "approve" ? "APPROVED" : "REJECTED",
      emailReviewDecidedAt: new Date(),
    },
  });

  return NextResponse.json({ visit: updated });
}
