import type { NextRequest } from "next/server";
import { vehicleWatchCron } from "@/lib/cron/vehicle-watch";

// Daily: looks for new Indian launches missing from the catalogue. Findings wait in Admin → Vehicle Updates.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export const GET = (req: NextRequest) => vehicleWatchCron(req, "launches");
