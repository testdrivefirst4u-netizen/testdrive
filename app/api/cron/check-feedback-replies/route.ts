import { NextRequest, NextResponse } from "next/server";
import { checkForFeedbackReplies } from "@/lib/email-inbox";
import { recordCronHealth } from "@/lib/cron-health";

// Call this route from a cron service (e.g. Vercel Cron, GitHub Actions, cron-job.org)
// with header: Authorization: Bearer <CRON_SECRET>
// Recommended schedule: every 10-15 minutes

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 401 });
  {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const { checked, matched } = await checkForFeedbackReplies();
    console.log(`[CRON check-feedback-replies] Checked ${checked} new email(s), matched ${matched} to a trip.`);
    await recordCronHealth("check_feedback_replies", true, `checked=${checked} matched=${matched}`);
    return NextResponse.json({ ok: true, checked, matched });
  } catch (e: any) {
    console.error("[CRON check-feedback-replies] failed", e);
    await recordCronHealth("check_feedback_replies", false, e?.message ?? "Unknown error");
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
