import { NextRequest, NextResponse } from "next/server";
import { checkPrices, findLaunches } from "@/lib/vehicle-updates";
import { getSetting } from "@/lib/ai-writer";

/** Shared handler for the daily catalogue-watcher crons. Authorization: Bearer <CRON_SECRET>. */
export async function vehicleWatchCron(req: NextRequest, task: "prices" | "launches") {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if ((await getSetting("vehicle_watch_enabled", "true")) === "false") return NextResponse.json({ skipped: "disabled in AI Settings" });
  try {
    return NextResponse.json(task === "launches" ? await findLaunches() : await checkPrices());
  } catch (e) {
    console.error(`vehicle ${task} cron failed`, e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
