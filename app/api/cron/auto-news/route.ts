import { NextRequest, NextResponse } from "next/server";
import { runAutoNews } from "@/lib/auto-news";

// Daily: researches and writes the day's news, then schedules it across the day (IST).
// Triggered by Vercel Cron (vercel.json) or any cron service with Authorization: Bearer <CRON_SECRET>.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await runAutoNews());
  } catch (e) {
    console.error("auto-news failed", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
