import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { leadStepNumber, type FormConfig } from "./config";

// Meta Conversions API: the server sends the same "Lead" the browser pixel sends, with the
// same event ID (the lead ID), so Meta counts it once but still gets leads the browser
// missed (iOS, ad blockers, pixel not loaded yet). Only contact identifiers (hashed) and
// the lead value are sent — never the form answers (health details stay with us).
//
// The access token is entered in Admin → Settings and kept in lf_settings ("meta"); the
// META_CAPI_TOKEN env var is the fallback. It must never reach the browser or the logs.
// Optional env: META_PIXEL_ID (defaults to Insono's pixel), META_TEST_EVENT_CODE.

const DEFAULT_PIXEL_ID = "1138609780946187";
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v23.0";

export const metaPixelId = () => process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;

export interface MetaToken {
  token: string;
  source: "admin" | "env";
}

/** The token saved in the admin wins over the env var. */
export async function getMetaToken(): Promise<MetaToken | null> {
  const row = await prisma.lfSetting.findUnique({ where: { key: "meta" } });
  const saved = (row?.value as { capiToken?: unknown } | null)?.capiToken;
  if (typeof saved === "string" && saved) return { token: saved, source: "admin" };
  const env = process.env.META_CAPI_TOKEN?.trim();
  return env ? { token: env, source: "env" } : null;
}

export async function saveMetaToken(capiToken: string) {
  await prisma.lfSetting.upsert({
    where: { key: "meta" },
    update: { value: { capiToken } },
    create: { key: "meta", value: { capiToken } },
  });
}

export async function removeMetaToken() {
  await prisma.lfSetting.deleteMany({ where: { key: "meta" } });
}

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

/** Lead value: the form default unless a chosen option sets its own (lowest wins).
 *  Only steps up to the one that counts the lead matter, so browser and server always agree. Mirrors embed.js. */
export function leadValue(config: FormConfig, answers: Record<string, unknown>): number {
  let low: number | null = null;
  for (const st of config.steps.slice(0, leadStepNumber(config))) {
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

/** Posts events to Meta. Returns "sent" or "error: …" (with the token removed: Meta echoes bad tokens back). */
async function postEvents(token: string, events: object[], testCode?: string): Promise<string> {
  const clean = (m: string) => `error: ${m.split(token).join("[token]").split(encodeURIComponent(token)).join("[token]")}`.slice(0, 300);
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${metaPixelId()}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: events, ...(testCode ? { test_event_code: testCode } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return "sent";
    const text = await res.text();
    let message = text;
    try {
      const e = JSON.parse(text).error;
      message = e?.error_user_msg || e?.message || text;
    } catch {}
    return clean(`${res.status} ${message}`);
  } catch (e) {
    return clean(e instanceof Error ? e.message : String(e));
  }
}

/** A made-up lead for the Test Events tab. Always needs a test code, so it can't pass as a normal lead. */
export async function sendMetaTestEvent(token: string, testCode: string): Promise<string> {
  return postEvents(
    token,
    [
      {
        event_name: "Lead",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `test-${randomUUID()}`,
        action_source: "website",
        event_source_url: "https://www.insonohearing.com/",
        user_data: { em: [sha("test@example.com")], country: [sha("in")], client_user_agent: "Mozilla/5.0 (test)" },
        custom_data: { value: 0, currency: "INR", content_name: "Admin test" },
      },
    ],
    testCode
  );
}

/** Returns "sent", "skipped: …" or "error: …". */
export async function sendMetaLead(lead: CapiLead, form: { name: string; config: FormConfig }): Promise<string> {
  if (form.config.tracking.metaLead === false) return "skipped: Meta disabled for this form";
  // Never throws: the lead email is sent after this.
  const saved = await getMetaToken().catch((e) => {
    console.error("meta token", e);
    return undefined;
  });
  if (saved === undefined) return "error: could not read the Meta token";
  if (!saved) return "skipped: no Meta access token (Admin → Settings)";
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

  return postEvents(
    saved.token,
    [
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
    process.env.META_TEST_EVENT_CODE
  );
}
