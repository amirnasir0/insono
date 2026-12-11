import "server-only";
import { createHash } from "node:crypto";
import type { FormConfig } from "./config";

// Meta Conversions API: the server sends the same "Lead" the browser pixel sends, with the
// same event ID (the lead ID), so Meta counts it once but still gets leads the browser
// missed (iOS, ad blockers, pixel not loaded yet). Only contact identifiers (hashed) and
// the lead value are sent — never the form answers (health details stay with us).
//
// Env: META_CAPI_TOKEN (Events Manager → Settings → Conversions API → Generate access token),
// optional META_PIXEL_ID (defaults to Insono's pixel), META_TEST_EVENT_CODE (Test Events tab).

const DEFAULT_PIXEL_ID = "1138609780946187";
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v23.0";

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

/** Lead value: the form default unless a chosen option sets its own (lowest wins). Mirrors embed.js. */
export function leadValue(config: FormConfig, answers: Record<string, unknown>): number {
  let low: number | null = null;
  for (const st of config.steps) {
    if (st.type !== "choice") continue;
    const chosen = answers[st.answerId];
    for (const opt of st.options) {
      if (typeof opt.value !== "number" || opt.value < 0) continue;
      const on = Array.isArray(chosen) ? chosen.includes(opt.label) : chosen === opt.label;
      if (on && (low === null || opt.value < low)) low = opt.value;
    }
  }
  return low ?? (Number(config.tracking.conversionValue) || 0);
}

function nameParts(full: string) {
  const parts = full
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length > 1 && /^(mr|mrs|ms|miss|dr|shri|sri|smt|kumari|prof)$/.test(parts[0])) parts.shift();
  return { first: parts[0] || "", last: parts.length > 1 ? parts.slice(1).join(" ") : "" };
}

export interface CapiLead {
  id: string;
  name: string | null;
  phone: string | null; // +91XXXXXXXXXX
  email: string | null;
  answers: Record<string, unknown>;
  tracking: Record<string, string>;
  ip: string | null;
  userAgent: string | null;
  pageUrl: string | null;
  visitorId: string | null;
  completedAt: Date | null;
}

/** Returns "sent", "skipped: …" or "error: …". */
export async function sendMetaLead(lead: CapiLead, form: { name: string; config: FormConfig }): Promise<string> {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return "skipped: META_CAPI_TOKEN is not set";
  if (form.config.tracking.metaLead === false) return "skipped: Meta disabled for this form";
  const pixelId = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;
  const t = lead.tracking || {};

  const user: Record<string, unknown> = { country: [sha("in")] };
  if (lead.phone) user.ph = [sha(lead.phone.replace(/\D/g, ""))];
  if (lead.email) user.em = [sha(lead.email.trim().toLowerCase())];
  const n = nameParts(lead.name || "");
  if (n.first) user.fn = [sha(n.first)];
  if (n.last) user.ln = [sha(n.last)];
  const city = typeof lead.answers.city === "string" ? lead.answers.city.toLowerCase().replace(/[^a-z]/g, "") : "";
  if (city) user.ct = [sha(city)];
  if (lead.visitorId) user.external_id = [sha(lead.visitorId)];
  if (lead.ip) user.client_ip_address = lead.ip;
  if (lead.userAgent) user.client_user_agent = lead.userAgent;
  if (t.ck__fbp) user.fbp = t.ck__fbp;
  const fbclid = t.fbclid || t.ft_fbclid;
  if (t.ck__fbc) user.fbc = t.ck__fbc;
  else if (fbclid) user.fbc = `fb.1.${(lead.completedAt || new Date()).getTime()}.${fbclid}`;

  const body = {
    data: [
      {
        event_name: "Lead",
        event_time: Math.floor((lead.completedAt || new Date()).getTime() / 1000),
        event_id: lead.id, // same as the browser pixel's eventID → de-duplicated
        action_source: "website",
        event_source_url: lead.pageUrl || undefined,
        user_data: user,
        custom_data: { value: leadValue(form.config, lead.answers), currency: form.config.tracking.currency || "INR", content_name: form.name },
      },
    ],
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  };

  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return "sent";
    const err = await res.text();
    return `error: ${res.status} ${err}`.slice(0, 300);
  } catch (e) {
    return `error: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300);
  }
}
