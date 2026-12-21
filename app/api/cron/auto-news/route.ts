import { NextRequest, NextResponse } from "next/server";
import { runAutoNews } from "@/lib/auto-news";
import { recordRun, readableError } from "@/lib/cron/record-run";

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
    const r = await runAutoNews();
    // Every story failing (e.g. a rejected API key) counts as a failed run even though nothing threw.
    const failed = !r.written.length && r.skipped.length > 0;
    await recordRun("auto_news", !failed, failed ? readableError(r.skipped[0]) : `${r.written.length} stories written`);
    return NextResponse.json(r);
  } catch (e) {
    console.error("auto-news failed", e);
    await recordRun("auto_news", false, readableError(e));
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
