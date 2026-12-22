import { NextRequest, NextResponse } from "next/server";
import { checkPrices, findLaunches } from "@/lib/vehicle-updates";
import { getSetting } from "@/lib/ai-writer";
import { recordRun, readableError } from "@/lib/cron/record-run";

/** Shared handler for the daily catalogue-watcher crons. Authorization: Bearer <CRON_SECRET>. */
export async function vehicleWatchCron(req: NextRequest, task: "prices" | "launches") {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const job = task === "launches" ? "vehicle_launches" : "vehicle_prices";
  if ((await getSetting("vehicle_watch_enabled", "true")) === "false") {
    await recordRun(job, true, "Turned off in AI Settings");
    return NextResponse.json({ skipped: "disabled in AI Settings" });
  }
  try {
    if (task === "launches") {
      const r = await findLaunches();
      await recordRun(job, true, `${r.found.length} new launches found`);
      return NextResponse.json(r);
    }
    const r = await checkPrices();
    await recordRun(job, !r.failed.length, r.failed.length ? readableError(r.failed[0]) : `${r.checked} prices checked, ${r.changes.length} changes found`);
    return NextResponse.json(r);
  } catch (e) {
    console.error(`vehicle ${task} cron failed`, e);
    await recordRun(job, false, readableError(e));
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
