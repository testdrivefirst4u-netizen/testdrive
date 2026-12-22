import { NextRequest, NextResponse } from "next/server";
import { writeTopTen, type TopTenKind } from "@/lib/top-ten";
import { nextSlots, getSetting } from "@/lib/ai-writer";
import { recordRun, readableError } from "@/lib/cron/record-run";

// Monthly (after sales figures come out): writes the Top 10 best-selling cars, two-wheelers,
// EVs, three-wheelers and commercial vehicles and schedules one per day at 09:30 IST.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Uses the same switch as daily news ("Write news and Top 10 lists automatically").
  if ((await getSetting("auto_news_enabled", "true")) === "false") {
    await recordRun("top_ten", true, "Turned off in AI Settings");
    return NextResponse.json({ skipped: "disabled in AI Settings" });
  }
  const kinds: TopTenKind[] = ["cars", "bikes", "ev", "threewheelers", "commercial"];
  const slots = await nextSlots("blog", kinds.length, [9.5], 12 * 60);
  const results = await Promise.allSettled(kinds.map((k, i) => writeTopTen(k, { publishAt: slots[i] })));
  const errors = results.flatMap((r) => (r.status === "rejected" ? [r.reason] : []));
  await recordRun("top_ten", !errors.length, errors.length ? readableError(errors[0]) : `${results.length} lists processed`);
  return NextResponse.json(results.map((r, i) => ({ kind: kinds[i], ...(r.status === "fulfilled" ? r.value : { error: String(r.reason) }) })));
}
