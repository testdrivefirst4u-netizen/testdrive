import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/rate-limit";

// Counts real page views. Pages are statically generated / ISR-cached, so counting during
// render would only count re-generations (and every build). The browser pings this instead,
// and gets the live counts back so the page can show an up-to-date number.
const OBJECT_ID = /^[a-f0-9]{24}$/i;
const KINDS = ["vehicle", "blog", "news"] as const;
type Kind = (typeof KINDS)[number];

async function counts(kind: Kind, ids: string[]): Promise<Record<string, number>> {
  const args = { where: { id: { in: ids } }, select: { id: true, viewCount: true } };
  const rows =
    kind === "vehicle" ? await prisma.vehicle.findMany(args)
    : kind === "blog" ? await prisma.blog.findMany(args)
    : await prisma.news.findMany(args);
  return Object.fromEntries(rows.map((r) => [r.id, r.viewCount]));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const kind = body?.kind as Kind;
  const ids: unknown[] = Array.isArray(body?.ids) ? body.ids.slice(0, 4) : [];
  if (!KINDS.includes(kind) || !ids.length || !ids.every((id) => typeof id === "string" && OBJECT_ID.test(id))) {
    return new NextResponse(null, { status: 400 });
  }
  const all = ids as string[];

  const ip = clientIp(req);
  // One view per visitor per item per 30 minutes; cap total pings per IP.
  const allowed = rateLimit(`views:${ip}`, 120, 60 * 60 * 1000);
  const fresh = allowed ? all.filter((id) => rateLimit(`view:${kind}:${id}:${ip}`, 1, 30 * 60 * 1000)) : [];

  if (fresh.length) {
    const where = { id: { in: fresh }, status: "PUBLISHED" as const };
    const data = { viewCount: { increment: 1 } };
    try {
      if (kind === "vehicle") await prisma.vehicle.updateMany({ where, data });
      else if (kind === "blog") await prisma.blog.updateMany({ where, data });
      else await prisma.news.updateMany({ where, data });
    } catch {
      // Write conflicts on a hot document are harmless here — a lost view isn't worth a retry.
    }
  }
  if (!allowed) return new NextResponse(null, { status: 204 });
  try {
    return NextResponse.json({ counts: await counts(kind, all) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
