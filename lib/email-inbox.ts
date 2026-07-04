import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import prisma from "@/lib/prisma";

const LAST_UID_KEY = "feedback_reply_imap_last_uid";

function getImapConfig() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  return {
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    logger: false as const,
  };
}

function extractToken(headerValue: string | undefined | null): string | null {
  if (!headerValue) return null;
  const match = headerValue.match(/feedback-([a-zA-Z0-9]+)@testdrivefirst\.com/);
  return match ? match[1] : null;
}

// Reply bodies include the entire quoted thread below what the customer actually typed.
// Cut the text off at the first quote marker so only their own words are stored.
function extractReplyText(text: string): string {
  const markers = [
    /\n>/,
    /\nOn .+wrote:/i,
    /\n-{2,}\s*Original Message\s*-{2,}/i,
    /\nFrom:\s*.+\nSent:/i,
  ];
  let cut = text.length;
  for (const marker of markers) {
    const m = text.match(marker);
    if (m && m.index !== undefined && m.index < cut) cut = m.index;
  }
  return text.slice(0, cut).trim();
}

export async function checkForFeedbackReplies(): Promise<{ checked: number; matched: number }> {
  const config = getImapConfig();
  if (!config) return { checked: 0, matched: 0 };

  const setting = await prisma.setting.findUnique({ where: { key: LAST_UID_KEY } });

  const client = new ImapFlow(config);
  await client.connect();

  try {
    const lock = await client.getMailboxLock("INBOX");
    try {
      // First-ever run: don't trawl the whole historical inbox, just record where we
      // are right now and start watching from the next message that arrives.
      if (!setting) {
        const uidNext = client.mailbox && "uidNext" in client.mailbox ? client.mailbox.uidNext : 1;
        await prisma.setting.create({
          data: { key: LAST_UID_KEY, value: String(Math.max((uidNext ?? 1) - 1, 0)), type: "string", group: "system" },
        });
        return { checked: 0, matched: 0 };
      }

      const lastUid = parseInt(setting.value, 10) || 0;
      let checked = 0;
      let matched = 0;
      let highestUid = lastUid;

      for await (const msg of client.fetch(`${lastUid + 1}:*`, { source: true, uid: true }, { uid: true })) {
        if (msg.uid <= lastUid) continue; // "n:*" re-returns the last message when n is beyond the mailbox
        checked++;
        if (msg.uid > highestUid) highestUid = msg.uid;
        if (!msg.source) continue;

        const parsed = await simpleParser(msg.source);
        const references = Array.isArray(parsed.references) ? parsed.references.join(" ") : parsed.references;
        const inReplyTo = parsed.headers.get("in-reply-to");
        const token =
          extractToken(typeof inReplyTo === "string" ? inReplyTo : null) ?? extractToken(references);

        const fromAddress = parsed.from?.value?.[0]?.address?.toLowerCase();
        const bodyText = extractReplyText(parsed.text || "");
        if (!bodyText) continue;

        const visit = token
          ? await prisma.testDriveVisit.findUnique({ where: { publicToken: token } })
          : fromAddress
          ? await prisma.testDriveVisit.findFirst({
              where: {
                status: "COMPLETED",
                feedbackRequestedAt: { not: null },
                OR: [{ emailReplyText: null }, { emailReplyText: { isSet: false } }],
                lead: { email: fromAddress },
              },
              orderBy: { feedbackRequestedAt: "desc" },
            })
          : null;

        if (!visit) continue;

        await prisma.testDriveVisit.update({
          where: { id: visit.id },
          data: {
            emailReplyText: bodyText.slice(0, 2000),
            // Preserve the prior reply (if any) instead of silently losing it when a
            // customer replies again — the dealer/admin can see both.
            emailReplyPreviousText: visit.emailReplyText ?? undefined,
            emailReplyFrom: fromAddress ?? null,
            emailReplyReceivedAt: new Date(),
            emailReviewStatus: "PENDING",
          },
        });
        matched++;
      }

      if (highestUid > lastUid) {
        await prisma.setting.update({ where: { key: LAST_UID_KEY }, data: { value: String(highestUid) } });
      }

      return { checked, matched };
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }
}
