import nodemailer from "nodemailer";
import { getSiteUrl } from "@/lib/site-url";
export { getSiteUrl };

interface LeadNotifyParams {
  dealerEmail: string;
  dealerName: string;
  leadName: string;
  leadMobile: string;
  vehicleName?: string;
  source: string;
}

function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  // Explicit host/port (587, STARTTLS) instead of the "service: gmail" shorthand —
  // that shorthand defaults to port 465, which some network environments block outbound.
  // 587 is far more broadly reachable.
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
}

export async function notifyDealerNewLead(params: LeadNotifyParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const siteUrl = getSiteUrl();
  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#312e81,#4f46e5);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .head p{color:#c7d2fe;margin:4px 0 0;font-size:12px}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:110px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .divider{border:none;border-top:1px solid #f1f5f9;margin:16px 0}
  .btn{display:inline-block;background:#4f46e5;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:8px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>New Lead Assigned</h1><p>${params.dealerName} — ${new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</p></div>
  <div class="body">
    <div class="row"><span class="label">Customer</span><span class="val">${params.leadName}</span></div>
    <div class="row"><span class="label">Mobile</span><span class="val"><a href="tel:+91${params.leadMobile}" style="color:#4f46e5">+91 ${params.leadMobile}</a></span></div>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Source</span><span class="val">${params.source}</span></div>
    <hr class="divider"/>
    <p style="font-size:13px;color:#475569;margin:0 0 12px">Log in to your dealer portal to view and respond to this lead.</p>
    <a href="${siteUrl}/dealer/leads" class="btn">View Lead →</a>
  </div>
  <div class="foot">You received this because a lead was assigned to you on TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst Leads" <${process.env.EMAIL_USER}>`,
    to:   params.dealerEmail,
    subject: `New Lead: ${params.leadName}${params.vehicleName ? ` — ${params.vehicleName}` : ""}`,
    html,
  }).catch((e) => console.error("[NOTIFY EMAIL]", e));
}

interface TestDriveBookedParams {
  dealerEmail: string;
  dealerName: string;
  leadName: string;
  leadMobile: string;
  vehicleName?: string;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export async function notifyDealerTestDriveBooked(params: TestDriveBookedParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const siteUrl = getSiteUrl();
  const mapsUrl =
    params.latitude != null && params.longitude != null
      ? `https://maps.google.com/?q=${params.latitude},${params.longitude}`
      : null;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#065f46,#10b981);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .head p{color:#d1fae5;margin:4px 0 0;font-size:12px}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:110px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .divider{border:none;border-top:1px solid #f1f5f9;margin:16px 0}
  .btn{display:inline-block;background:#10b981;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:8px;margin-right:8px}
  .btn2{display:inline-block;background:#fff;color:#10b981;border:1.5px solid #10b981;font-weight:700;font-size:13px;padding:9px 20px;border-radius:10px;text-decoration:none;margin-top:8px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>Test Drive Booked</h1><p>${params.dealerName} — ${new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</p></div>
  <div class="body">
    <div class="row"><span class="label">Customer</span><span class="val">${params.leadName}</span></div>
    <div class="row"><span class="label">Mobile</span><span class="val"><a href="tel:+91${params.leadMobile}" style="color:#10b981">+91 ${params.leadMobile}</a></span></div>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Date</span><span class="val">${params.scheduledDate || "Not specified"}</span></div>
    <div class="row"><span class="label">Time</span><span class="val">${params.scheduledTime || "Not specified"}</span></div>
    <div class="row"><span class="label">Location</span><span class="val">${params.address || "Not shared"}</span></div>
    <hr class="divider"/>
    <p style="font-size:13px;color:#475569;margin:0 0 12px">Log in to your dealer portal to manage this test drive — update status and upload arrival photos.</p>
    <a href="${siteUrl}/dealer/test-drives" class="btn">View Test Drive →</a>
    ${mapsUrl ? `<a href="${mapsUrl}" class="btn2">Open in Maps →</a>` : ""}
  </div>
  <div class="foot">You received this because a test drive was booked with you on TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst Test Drives" <${process.env.EMAIL_USER}>`,
    to:   params.dealerEmail,
    subject: `Test Drive Booked: ${params.vehicleName || "Vehicle"} — ${params.leadName}`,
    html,
  }).catch((e) => console.error("[TEST DRIVE EMAIL]", e));
}

interface DealerNewRequestParams {
  dealerEmail: string;
  dealerName: string;
  leadName: string;
  leadMobile: string;
  vehicleName?: string;
  requestedDate?: string | null;
  requestedTime?: string | null;
  address?: string | null;
}

export async function notifyDealerNewRequest(params: DealerNewRequestParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const siteUrl = getSiteUrl();
  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#7c2d12,#ea580c);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .head p{color:#fed7aa;margin:4px 0 0;font-size:12px}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:110px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .divider{border:none;border-top:1px solid #f1f5f9;margin:16px 0}
  .btn{display:inline-block;background:#ea580c;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:8px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>New Test Drive Request</h1><p>Awaiting your approval — ${params.dealerName}</p></div>
  <div class="body">
    <div class="row"><span class="label">Customer</span><span class="val">${params.leadName}</span></div>
    <div class="row"><span class="label">Mobile</span><span class="val"><a href="tel:+91${params.leadMobile}" style="color:#ea580c">+91 ${params.leadMobile}</a></span></div>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Requested Date</span><span class="val">${params.requestedDate || "Not specified"}</span></div>
    <div class="row"><span class="label">Requested Time</span><span class="val">${params.requestedTime || "Not specified"}</span></div>
    <div class="row"><span class="label">Location</span><span class="val">${params.address || "Not shared"}</span></div>
    <hr class="divider"/>
    <p style="font-size:13px;color:#475569;margin:0 0 12px">Check your available slots and Accept this request, or suggest a different time.</p>
    <a href="${siteUrl}/dealer/test-drives" class="btn">Review Request →</a>
  </div>
  <div class="foot">You received this because a customer requested a test drive on TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst Test Drives" <${process.env.EMAIL_USER}>`,
    to:   params.dealerEmail,
    subject: `New Test Drive Request: ${params.vehicleName || "Vehicle"} — ${params.leadName}`,
    html,
  }).catch((e) => console.error("[NEW REQUEST EMAIL]", e));
}

interface CustomerRequestReceivedParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  requestedDate?: string | null;
  requestedTime?: string | null;
}

export async function notifyCustomerRequestReceived(params: CustomerRequestReceivedParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:110px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .body p{font-size:14px;color:#475569;line-height:1.6;margin:0 0 16px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>Thanks for reaching out! 👋</h1></div>
  <div class="body">
    <p>Hi ${params.customerName}, we've received your test drive request and a dealer will confirm your slot shortly.</p>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Requested Date</span><span class="val">${params.requestedDate || "Not specified"}</span></div>
    <div class="row"><span class="label">Requested Time</span><span class="val">${params.requestedTime || "Not specified"}</span></div>
    <p style="margin-top:16px">We'll email you again as soon as it's confirmed.</p>
  </div>
  <div class="foot">Sent by TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: `We've got your request — ${params.vehicleName || "Test Drive"}`,
    html,
  }).catch((e) => console.error("[REQUEST RECEIVED EMAIL]", e));
}

interface CustomerBookingConfirmedParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  dealerName: string;
  showroomAddress?: string | null;
  dealerPhone?: string | null;
}

export async function notifyCustomerBookingConfirmed(params: CustomerBookingConfirmedParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#065f46,#10b981);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:110px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>Test Drive Confirmed! ✓</h1></div>
  <div class="body">
    <p style="font-size:14px;color:#475569;margin:0 0 16px">Hi ${params.customerName}, your test drive is confirmed:</p>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Date</span><span class="val">${params.scheduledDate || "—"}</span></div>
    <div class="row"><span class="label">Time</span><span class="val">${params.scheduledTime || "—"}</span></div>
    <div class="row"><span class="label">Dealer</span><span class="val">${params.dealerName}</span></div>
    ${params.showroomAddress ? `<div class="row"><span class="label">Showroom</span><span class="val">${params.showroomAddress}</span></div>` : ""}
    ${params.dealerPhone ? `<div class="row"><span class="label">Contact</span><span class="val"><a href="tel:${params.dealerPhone}" style="color:#10b981">${params.dealerPhone}</a></span></div>` : ""}
  </div>
  <div class="foot">Sent by TestDriveFirst on behalf of ${params.dealerName}.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: `Test Drive Confirmed — ${params.vehicleName || "Vehicle"}`,
    html,
  }).catch((e) => console.error("[BOOKING CONFIRMED EMAIL]", e));
}

interface CustomerRescheduleProposedParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  dealerName: string;
  proposedDate?: string | null;
  proposedTime?: string | null;
  reason?: string | null;
  confirmUrl: string;
}

export async function notifyCustomerRescheduleProposed(params: CustomerRescheduleProposedParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#92400e,#f59e0b);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:100px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .btn{display:inline-block;background:#f59e0b;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:16px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>New Time Suggested</h1></div>
  <div class="body">
    <p style="font-size:14px;color:#475569;margin:0 0 16px">
      Hi ${params.customerName}, ${params.dealerName} isn't available at your requested time${params.reason ? ` (${params.reason})` : ""}, but suggested this instead:
    </p>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">New Date</span><span class="val">${params.proposedDate || "—"}</span></div>
    <div class="row"><span class="label">New Time</span><span class="val">${params.proposedTime || "—"}</span></div>
    <a href="${params.confirmUrl}" class="btn">Confirm This Time →</a>
  </div>
  <div class="foot">Sent by TestDriveFirst on behalf of ${params.dealerName}.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: `New Time Suggested — ${params.vehicleName || "Vehicle"}`,
    html,
  }).catch((e) => console.error("[RESCHEDULE PROPOSED EMAIL]", e));
}

interface CustomerBookingRejectedParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  dealerName: string;
  reason?: string | null;
}

export async function notifyCustomerBookingRejected(params: CustomerBookingRejectedParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#7f1d1d,#dc2626);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .body p{font-size:14px;color:#475569;line-height:1.6;margin:0}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>Test Drive Request Declined</h1></div>
  <div class="body">
    <p>Hi ${params.customerName}, unfortunately ${params.dealerName} couldn't accommodate your test drive request for the ${params.vehicleName || "vehicle"}${params.reason ? ` (${params.reason})` : ""}.</p>
    <p style="margin-top:10px">Please try booking a different date/time, or browse other dealers.</p>
  </div>
  <div class="foot">Sent by TestDriveFirst on behalf of ${params.dealerName}.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: `Test Drive Request Declined — ${params.vehicleName || "Vehicle"}`,
    html,
  }).catch((e) => console.error("[BOOKING REJECTED EMAIL]", e));
}

interface CustomerFeedbackRequestParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  feedbackUrl: string;
  messageId: string;
}

export async function notifyCustomerFeedbackRequest(params: CustomerFeedbackRequestParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .body p{font-size:14px;color:#475569;line-height:1.6;margin:0}
  .btn{display:inline-block;background:#2563eb;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:16px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>How was your test drive?</h1></div>
  <div class="body">
    <p>Hi ${params.customerName}, thanks for test driving the ${params.vehicleName || "vehicle"}! Mind sharing quick feedback? It only takes a minute.</p>
    <a href="${params.feedbackUrl}" class="btn">Share Feedback →</a>
    <p style="margin-top:16px">Or just hit reply and tell us in your own words — we'll pass it straight to the dealer.</p>
  </div>
  <div class="foot">Sent by TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: `How was your ${params.vehicleName || "test drive"}?`,
    messageId: params.messageId,
    html,
  }).catch((e) => console.error("[FEEDBACK REQUEST EMAIL]", e));
}

interface ReminderParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  dealerName: string;
  hoursBefore: 24 | 2;
}

export async function notifyCustomerReminder(params: ReminderParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const label = params.hoursBefore === 24 ? "Tomorrow" : "In 2 Hours";
  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:100px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>Reminder: Test Drive ${label}</h1></div>
  <div class="body">
    <p style="font-size:14px;color:#475569;margin:0 0 16px">Hi ${params.customerName}, just a reminder about your upcoming test drive:</p>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Date</span><span class="val">${params.scheduledDate || "—"}</span></div>
    <div class="row"><span class="label">Time</span><span class="val">${params.scheduledTime || "—"}</span></div>
    <div class="row"><span class="label">Dealer</span><span class="val">${params.dealerName}</span></div>
  </div>
  <div class="foot">Sent by TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: `Reminder: Your test drive is ${label.toLowerCase()}`,
    html,
  }).catch((e) => console.error("[REMINDER EMAIL]", e));
}

interface CustomerTripUpdateParams {
  customerEmail: string;
  customerName: string;
  vehicleName?: string | null;
  dealerName: string;
  event: "started" | "arrived" | "completed";
}

export async function notifyCustomerTripUpdate(params: CustomerTripUpdateParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const heading =
    params.event === "started" ? "Your test drive executive is on the way!" :
    params.event === "arrived" ? "Your test drive executive has arrived!" :
    "Thanks for the test drive!";
  const body =
    params.event === "started" ? `${params.dealerName} has started heading over with your ${params.vehicleName || "vehicle"}. They'll reach you shortly.` :
    params.event === "arrived" ? `Your test drive executive has reached your location with the ${params.vehicleName || "vehicle"}. Enjoy your test drive!` :
    `We hope you enjoyed test driving the ${params.vehicleName || "vehicle"}. ${params.dealerName} will follow up with you soon.`;

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .body p{font-size:14px;color:#475569;line-height:1.6;margin:0}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>${heading}</h1></div>
  <div class="body"><p>Hi ${params.customerName},</p><p style="margin-top:10px">${body}</p></div>
  <div class="foot">Sent by TestDriveFirst on behalf of ${params.dealerName}.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.customerEmail,
    subject: heading,
    html,
  }).catch((e) => console.error("[CUSTOMER TRIP EMAIL]", e));
}

interface FollowUpParams {
  dealerEmail: string;
  dealerName: string;
  leads: { name: string; mobile: string; vehicleName?: string | null; hoursAgo: number }[];
}

export async function notifyDealerFollowUp(params: FollowUpParams) {
  const transporter = getTransporter();
  if (!transporter) {
    console.log("[FOLLOWUP] No SMTP config — skipping. Leads:", params.leads.map(l => l.name));
    return;
  }

  const siteUrl = getSiteUrl();
  const rows = params.leads.map(l => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#0f172a;font-weight:600">${l.name}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#475569">${l.mobile}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#475569">${l.vehicleName || "—"}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:12px;color:#f59e0b;font-weight:700">${l.hoursAgo}h ago</td>
    </tr>`).join("");

  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:580px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#92400e,#f59e0b);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .head p{color:#fef3c7;margin:4px 0 0;font-size:12px}
  .body{padding:24px 28px}
  .btn{display:inline-block;background:#f59e0b;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:16px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>Follow-Up Reminder</h1><p>${params.dealerName} — ${params.leads.length} lead${params.leads.length > 1 ? "s" : ""} waiting</p></div>
  <div class="body">
    <p style="font-size:14px;color:#475569;margin:0 0 16px">The following leads have been waiting for more than 24 hours with no update. Please follow up soon.</p>
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr>
          <th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;padding-bottom:8px;border-bottom:2px solid #f1f5f9">Customer</th>
          <th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;padding-bottom:8px;border-bottom:2px solid #f1f5f9">Mobile</th>
          <th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;padding-bottom:8px;border-bottom:2px solid #f1f5f9">Vehicle</th>
          <th style="text-align:left;font-size:10px;font-weight:700;color:#94a3b8;text-transform:uppercase;padding-bottom:8px;border-bottom:2px solid #f1f5f9">Age</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <a href="${siteUrl}/dealer/leads" class="btn">Open Dealer Portal →</a>
  </div>
  <div class="foot">Automated reminder from TestDriveFirst. Log in to your dealer portal to update lead status.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.dealerEmail,
    subject: `Reminder: ${params.leads.length} lead${params.leads.length > 1 ? "s" : ""} need${params.leads.length === 1 ? "s" : ""} follow-up`,
    html,
  }).catch((e) => console.error("[FOLLOWUP EMAIL]", e));
}

interface OverdueTripParams {
  dealerEmail: string;
  dealerName: string;
  leadName: string;
  vehicleName?: string | null;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  executiveName: string;
  reason: string;
}

export async function notifyDealerOverdueTrip(params: OverdueTripParams) {
  const transporter = getTransporter();
  if (!transporter) return;

  const siteUrl = getSiteUrl();
  const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f8fafc;margin:0;padding:20px}
  .card{max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  .head{background:linear-gradient(135deg,#b91c1c,#dc2626);padding:24px 28px}
  .head h1{color:#fff;margin:0;font-size:18px;font-weight:700}
  .body{padding:24px 28px}
  .row{display:flex;gap:8px;margin-bottom:10px}
  .label{font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;min-width:110px;padding-top:2px}
  .val{font-size:14px;color:#0f172a;font-weight:600}
  .btn{display:inline-block;background:#dc2626;color:#fff;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;margin-top:12px}
  .foot{background:#f8fafc;padding:14px 28px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8}
</style></head><body>
<div class="card">
  <div class="head"><h1>⚠️ Test Drive Needs Attention</h1></div>
  <div class="body">
    <p style="font-size:14px;color:#475569;margin:0 0 12px">${params.executiveName} ${params.reason}. You may want to check in or reassign it.</p>
    <div class="row"><span class="label">Customer</span><span class="val">${params.leadName}</span></div>
    <div class="row"><span class="label">Vehicle</span><span class="val">${params.vehicleName || "—"}</span></div>
    <div class="row"><span class="label">Was due</span><span class="val">${[params.scheduledDate, params.scheduledTime].filter(Boolean).join(" at ") || "—"}</span></div>
    <div class="row"><span class="label">Executive</span><span class="val">${params.executiveName}</span></div>
    <a href="${siteUrl}/dealer/test-drives" class="btn">Open Test Drives →</a>
  </div>
  <div class="foot">Automated alert from TestDriveFirst.</div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to:   params.dealerEmail,
    subject: `Action needed: ${params.leadName}'s test drive`,
    html,
  }).catch((e) => console.error("[OVERDUE TRIP EMAIL]", e));
}

/** Double opt-in email for the newsletter. Without SMTP configured the sign-up stays "pending". */
export async function sendNewsletterConfirmation(email: string, confirmUrl: string) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[NEWSLETTER] EMAIL_USER/EMAIL_PASS not set; confirmation email not sent.");
    return;
  }
  const html = `<!DOCTYPE html><html><body style="font-family:-apple-system,Segoe UI,sans-serif;background:#f3f6fc;padding:20px;margin:0">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;padding:28px">
  <h1 style="font-size:18px;color:#0f172a;margin:0 0 12px">Confirm your subscription</h1>
  <p style="font-size:14px;color:#334155;margin:0 0 16px">Tap the button below to start receiving new launches, price updates and offers. If you didn't sign up, ignore this email and you won't hear from us.</p>
  <a href="${confirmUrl}" style="display:inline-block;background:#1d4ed8;color:#fff;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;text-decoration:none">Confirm subscription</a>
  <p style="font-size:12px;color:#94a3b8;margin-top:16px">This link expires in 7 days.</p>
</div></body></html>`;
  await transporter.sendMail({
    from: `"TestDriveFirst" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Confirm your TestDriveFirst newsletter subscription",
    html,
  }).catch((e) => console.error("[NEWSLETTER EMAIL]", e));
}
