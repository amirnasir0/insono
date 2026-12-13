import "server-only";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { answerLabels, type FormConfig } from "./config";
import { getEmailSettings, parseEmailList, siteUrl, type LoadedForm } from "./server";

/** complete: the only email · early: sent before the last step · update: all answers, after an early email */
export type LeadEmailKind = "complete" | "early" | "update";

export interface LeadForEmail {
  id: string;
  formId: string;
  status: string;
  cta: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  answers: Record<string, unknown>;
  tracking: Record<string, string>;
  ip: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  userAgent: string | null;
  pageUrl: string | null;
  visitorId: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

export function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatIST(d: Date | null | undefined): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d) + " IST";
}

function answerText(v: unknown): string {
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v ?? "");
}

const SOURCE_KEYS = [
  "channel", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
  "referrer", "landing_page", "last_touch_at",
];
const CLICK_ID_KEYS = [
  "gclid", "gbraid", "wbraid", "gad_source", "fbclid", "msclkid", "ttclid", "li_fat_id",
  "twclid", "sccid", "dclid", "yclid", "epik", "rdt_cid",
];
const VISITOR_TRACKING_KEYS = ["device", "screen", "language", "timezone", "page_title", "visit_id"];

type Row = [label: string, value: string];
export interface EmailSection { title: string; rows: Row[] }

/** Group every piece of lead data into labelled sections (empty values dropped). */
export function leadSections(lead: LeadForEmail, form: { name: string; config: FormConfig }): EmailSection[] {
  const t = lead.tracking || {};
  const used = new Set<string>();
  const take = (k: string): string => {
    used.add(k);
    return t[k] || "";
  };
  const labels = answerLabels(form.config);

  const leadRows: Row[] = [
    ["Name", lead.name || ""],
    ["Phone", lead.phone || ""],
    ["Email", lead.email || ""],
  ];
  for (const [k, v] of Object.entries(lead.answers || {})) {
    if (k === "name" || k === "phone" || k === "email") continue;
    leadRows.push([labels[k] || k, answerText(v)]);
  }
  leadRows.push(
    ["CTA clicked", lead.cta || ""],
    ["Form", form.name],
    ["Submitted", formatIST(lead.completedAt || lead.createdAt)],
    ["Form page", lead.pageUrl || ""],
    ["Lead ID", lead.id],
    ["Open in admin", `${siteUrl()}/admin/leads/${lead.id}`],
  );

  const location = [lead.city, lead.region, lead.country].filter(Boolean).join(", ");
  const visitorRows: Row[] = [
    ["IP address", lead.ip || ""],
    ["Location", location],
    ["Device", take("device")],
    ["Screen", take("screen")],
    ["Language", take("language")],
    ["Timezone", take("timezone")],
    ["Page title", take("page_title")],
    ["User agent", lead.userAgent || ""],
    ["Visitor ID", lead.visitorId || ""],
  ];
  VISITOR_TRACKING_KEYS.forEach((k) => used.add(k));

  const sourceRows: Row[] = SOURCE_KEYS.map((k) => [k, take(k)]);
  const clickRows: Row[] = CLICK_ID_KEYS.map((k) => [k, take(k)]);

  const ftRows: Row[] = [];
  const ckRows: Row[] = [];
  for (const k of Object.keys(t).sort()) {
    if (k.startsWith("ft_") || k === "first_touch_at") ftRows.push([k, take(k)]);
    else if (k.startsWith("ck_")) ckRows.push([k, take(k)]);
  }
  const otherRows: Row[] = Object.keys(t)
    .filter((k) => !used.has(k))
    .sort()
    .map((k) => [k, t[k]]);

  const nonEmpty = (rows: Row[]) => rows.filter(([, v]) => v !== "" && v !== undefined && v !== null);
  return [
    { title: "Lead", rows: nonEmpty(leadRows) },
    { title: "Visitor", rows: nonEmpty(visitorRows) },
    { title: "Source (last visit)", rows: nonEmpty(sourceRows) },
    { title: "Ad click IDs", rows: nonEmpty(clickRows) },
    { title: "First visit", rows: nonEmpty(ftRows) },
    { title: "Cookies", rows: nonEmpty(ckRows) },
    { title: "Other", rows: nonEmpty(otherRows) },
  ].filter((s) => s.rows.length > 0);
}

const EMAIL_KIND: Record<LeadEmailKind, { prefix: string; note: string }> = {
  complete: { prefix: "New lead", note: "" },
  early: {
    prefix: "New lead",
    note: "This person has left their number but has not finished the form yet. If they finish, you get a second email with all their answers.",
  },
  update: { prefix: "Form finished", note: "You already received this lead. Here are all the answers." },
};

export function renderLeadEmail(lead: LeadForEmail, form: { name: string; config: FormConfig }, kind: LeadEmailKind = "complete") {
  const { prefix, note } = EMAIL_KIND[kind];
  const subject = `${prefix}: ${[lead.name, lead.phone].filter(Boolean).join(" ")} (${form.name})`.slice(0, 200);
  const sections = leadSections(lead, form)
    .map(
      (s) => `
      <tr><td colspan="2" style="padding:18px 0 6px;font:600 13px/1.4 Arial,sans-serif;color:#023784;text-transform:uppercase;letter-spacing:.04em;border-bottom:2px solid #e2e8f0">${escapeHtml(s.title)}</td></tr>
      ${s.rows
        .map(
          ([k, v]) => `<tr>
        <td style="padding:7px 12px 7px 0;font:13px/1.4 Arial,sans-serif;color:#64748b;vertical-align:top;white-space:nowrap;border-bottom:1px solid #f1f5f9">${escapeHtml(k)}</td>
        <td style="padding:7px 0;font:14px/1.4 Arial,sans-serif;color:#0f172a;word-break:break-word;border-bottom:1px solid #f1f5f9">${
          /^https?:\/\//.test(v) ? `<a href="${escapeHtml(v)}" style="color:#023784">${escapeHtml(v)}</a>` : escapeHtml(v)
        }</td></tr>`
        )
        .join("")}`
    )
    .join("");

  const html = `<!doctype html><html><body style="margin:0;background:#f8fafc;padding:24px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#fff;border-radius:12px;padding:24px;border:1px solid #e2e8f0">
    <tr><td colspan="2" style="font:700 20px/1.3 Arial,sans-serif;color:#0f172a;padding-bottom:4px">${escapeHtml(subject)}</td></tr>
    ${note ? `<tr><td colspan="2" style="font:14px/1.5 Arial,sans-serif;color:#475569;padding:4px 0">${escapeHtml(note)}</td></tr>` : ""}
    ${sections}
  </table></body></html>`;

  return { subject, html };
}

/** Send the lead email and record "sent" or the exact error on the lead. */
export async function sendLeadEmail(lead: LeadForEmail, form: LoadedForm, kind: LeadEmailKind = "complete"): Promise<string> {
  let status: string;
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const settings = await getEmailSettings();
    const to = parseEmailList(form.notifyEmails).length ? parseEmailList(form.notifyEmails) : parseEmailList(settings.recipients);
    if (!apiKey) status = "skipped: RESEND_API_KEY is not set";
    else if (to.length === 0) status = "skipped: no recipients configured";
    else {
      const { subject, html } = renderLeadEmail(lead, form, kind);
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: `${settings.fromName} <${settings.fromEmail}>`,
        to,
        subject,
        html,
        ...(settings.replyTo ? { replyTo: settings.replyTo } : {}),
      });
      status = error ? `error: ${error.message}`.slice(0, 500) : "sent";
    }
  } catch (err) {
    status = `error: ${err instanceof Error ? err.message : String(err)}`.slice(0, 500);
  }
  await prisma.lfSession.update({ where: { id: lead.id }, data: { emailStatus: status } }).catch(() => {});
  return status;
}
