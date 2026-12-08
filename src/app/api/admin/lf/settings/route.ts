import { NextResponse } from "next/server";
import { Resend } from "resend";
import { defaultFormConfig } from "@/lib/leadforms/config";
import { renderLeadEmail } from "@/lib/leadforms/email";
import {
  getEmailSettings,
  isAdmin,
  parseEmailList,
  saveEmailSettings,
  type EmailSettings,
} from "@/lib/leadforms/server";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    email: await getEmailSettings(),
    resendConfigured: !!process.env.RESEND_API_KEY,
  });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const e = body.email || {};
  const fromEmail = String(e.fromEmail || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
    return NextResponse.json({ error: "From email is not a valid address." }, { status: 400 });
  }
  const replyTo = String(e.replyTo || "").trim();
  if (replyTo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo)) {
    return NextResponse.json({ error: "Reply-to is not a valid address." }, { status: 400 });
  }
  const settings: EmailSettings = {
    fromName: String(e.fromName || "Insono Leads").trim().slice(0, 80),
    fromEmail,
    replyTo,
    recipients: parseEmailList(String(e.recipients || "")).join(", "),
  };
  await saveEmailSettings(settings);
  return NextResponse.json({ email: settings });
}

/** Send a test lead email: { to?: "a@b.com" } (defaults to the saved recipients). */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const settings = await getEmailSettings();
  const to = parseEmailList(String(body.to || "")).length ? parseEmailList(String(body.to)) : parseEmailList(settings.recipients);
  if (!process.env.RESEND_API_KEY) return NextResponse.json({ error: "RESEND_API_KEY is not set on the server." }, { status: 400 });
  if (!to.length) return NextResponse.json({ error: "Add at least one recipient first." }, { status: 400 });

  const now = new Date();
  const { subject, html } = renderLeadEmail(
    {
      id: "00000000-0000-4000-8000-000000000000",
      formId: "default",
      status: "completed",
      cta: "hero · Book Free Hearing Test",
      name: "Test Lead",
      phone: "+919876543210",
      email: "test@example.com",
      answers: { name: "Test Lead", phone: "+919876543210" },
      tracking: {
        channel: "google_ads", utm_source: "google", utm_medium: "cpc", utm_campaign: "test-campaign",
        gclid: "TEST-GCLID", landing_page: "https://www.insonohearing.com/landing/phonak/delhi?gclid=TEST-GCLID",
        device: "mobile", screen: "390x844", language: "en-IN", timezone: "Asia/Calcutta",
        ft_channel: "organic_search", first_touch_at: now.toISOString(), ck__ga: "GA1.1.123.456",
      },
      ip: "203.0.113.10", country: "IN", region: "DL", city: "New Delhi",
      userAgent: "Mozilla/5.0 (test)", pageUrl: "https://www.insonohearing.com/", visitorId: "test-visitor",
      createdAt: now, completedAt: now,
    },
    { name: "Test email", config: defaultFormConfig() }
  );

  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: `${settings.fromName} <${settings.fromEmail}>`,
    to,
    subject: `[TEST] ${subject}`,
    html,
    ...(settings.replyTo ? { replyTo: settings.replyTo } : {}),
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 502 });
  return NextResponse.json({ ok: true, to });
}
