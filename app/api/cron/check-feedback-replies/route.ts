import { NextRequest, NextResponse } from "next/server";
import { checkForFeedbackReplies } from "@/lib/email-inbox";

// Call this route from a cron service (e.g. Vercel Cron, GitHub Actions, cron-job.org)
// with header: Authorization: Bearer <CRON_SECRET>
// Recommended schedule: every 10-15 minutes

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const { checked, matched } = await checkForFeedbackReplies();
  console.log(`[CRON check-feedback-replies] Checked ${checked} new email(s), matched ${matched} to a trip.`);
  return NextResponse.json({ ok: true, checked, matched });
}
