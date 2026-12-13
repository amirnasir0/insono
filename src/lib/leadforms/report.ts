import "server-only";
import { prisma } from "@/lib/prisma";
import { normalizeConfig, phoneStepNumber } from "./config";
import { LEAD_STATUSES, dateRange } from "./leads";

// "Leads by source": visitors (unique visitors who saw a form button), form opens, leads and qualified leads,
// grouped by platform / placement / campaign / ad set / ad / landing page.
// Source fields come from the ad URL: utm_source, utm_campaign, utm_term (ad set),
// utm_content (ad) and placement (saved as q_placement).

export const GROUPS = {
  platform: "Platform",
  placement: "Placement",
  campaign: "Campaign",
  adset: "Ad set",
  ad: "Ad",
  landing: "Landing page",
} as const;
export type GroupKey = keyof typeof GROUPS;

const NONE = "(none)";
const MAX_ROWS = 50000;

type Src = Record<string, string | undefined>;

/** Readable platform: "Meta · Instagram", "Google · display", "Organic search"… */
export function platformOf(t: Src): string {
  const src = (t.utm_source || "").toLowerCase();
  const med = (t.utm_medium || "").toLowerCase();
  if (/^(ig|instagram)$/.test(src)) return "Meta · Instagram";
  if (/^(fb|facebook)$/.test(src)) return "Meta · Facebook";
  if (/^(an|audience_network)$/.test(src)) return "Meta · Audience Network";
  if (/^(msg|messenger)$/.test(src)) return "Meta · Messenger";
  if (src === "google") return `Google · ${med || "ads"}`;
  if (src) return med ? `${src} · ${med}` : src;
  if (t.gclid || t.gbraid || t.wbraid) return "Google · ads";
  if (t.fbclid) return "Meta · (no utm)";
  const ch = t.channel || "";
  return ch ? ch.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "Direct / unknown";
}

function keyOf(group: GroupKey, t: Src, landing: string | null): string {
  switch (group) {
    case "platform":
      return platformOf(t);
    case "placement":
      return t.q_placement || NONE;
    case "campaign":
      return t.utm_campaign || NONE;
    case "adset":
      return t.utm_term || NONE;
    case "ad":
      return t.utm_content || NONE;
    case "landing":
      return landing || NONE;
  }
}

export interface ReportRow {
  key: string;
  views: number; // unique visitors who saw a CTA / inline form
  opens: number;
  qualifiedStep: number; // reached the step that asks for the mobile number
  leads: number;
  qualifiedLeads: number; // leads not "just researching"
}

/** Source fields from a page URL (for page-view events, which carry no tracking JSON). */
function urlSource(pageUrl: string | null): { t: Src; landing: string | null } {
  try {
    const u = new URL(pageUrl || "");
    const t: Src = {};
    u.searchParams.forEach((v, k) => {
      const key = k.toLowerCase();
      if (/^utm_/.test(key) || ["gclid", "gbraid", "wbraid", "fbclid"].includes(key)) t[key] = v;
      else t[`q_${key}`] = v;
    });
    return { t, landing: u.pathname };
  } catch {
    return { t: {}, landing: null };
  }
}

export async function leadsBySource(q: URLSearchParams) {
  const group = (q.get("group") as GroupKey) in GROUPS ? (q.get("group") as GroupKey) : "platform";
  const range = dateRange(q);
  const form = q.get("form") || undefined;
  const created = range.gte || range.lt ? { createdAt: range } : {};

  const [sessions, views, forms] = await Promise.all([
    prisma.lfSession.findMany({
      where: { ...created, ...(form ? { formId: form } : {}) },
      select: { formId: true, status: true, tracking: true, answers: true, landingPath: true, maxStep: true, totalSteps: true },
      take: MAX_ROWS,
    }),
    prisma.lfEvent.findMany({
      where: { type: "impression", ...created, ...(form ? { formId: form } : {}) },
      select: { pageUrl: true, visitorId: true },
      take: MAX_ROWS,
    }),
    prisma.lfForm.findMany({ select: { id: true, config: true } }),
  ]);
  // Contact-first forms reach it early; elsewhere it is the last step.
  const phoneStep = new Map(
    forms.map((f) => {
      const { steps } = normalizeConfig(f.config);
      const n = phoneStepNumber(steps);
      return [f.id, n < steps.length ? n : 0];
    }),
  );

  const rows = new Map<string, ReportRow>();
  const row = (key: string) => {
    let r = rows.get(key);
    if (!r) rows.set(key, (r = { key, views: 0, opens: 0, qualifiedStep: 0, leads: 0, qualifiedLeads: 0 }));
    return r;
  };

  // Impressions are logged per button seen, so count unique visitors per group.
  const seen = new Set<string>();
  for (const v of views) {
    const { t, landing } = urlSource(v.pageUrl);
    const key = keyOf(group, t, landing);
    const id = `${key}\u0000${v.visitorId || v.pageUrl}`;
    if (seen.has(id)) continue;
    seen.add(id);
    row(key).views++;
  }
  for (const s of sessions) {
    const t = (s.tracking || {}) as Src;
    const r = row(keyOf(group, t, s.landingPath));
    r.opens++;
    const isLead = LEAD_STATUSES.includes(s.status);
    const contactStep = phoneStep.get(s.formId) || s.totalSteps;
    if (isLead || (s.totalSteps > 1 && s.maxStep >= contactStep)) r.qualifiedStep++;
    if (isLead) {
      r.leads++;
      const timeline = (s.answers as Record<string, unknown> | null)?.timeline;
      if (timeline !== "Just researching") r.qualifiedLeads++;
    }
  }

  const list = [...rows.values()].sort((a, b) => b.leads - a.leads || b.opens - a.opens || b.views - a.views);
  const total = list.reduce(
    (acc, r) => ({
      key: "Total",
      views: acc.views + r.views,
      opens: acc.opens + r.opens,
      qualifiedStep: acc.qualifiedStep + r.qualifiedStep,
      leads: acc.leads + r.leads,
      qualifiedLeads: acc.qualifiedLeads + r.qualifiedLeads,
    }),
    { key: "Total", views: 0, opens: 0, qualifiedStep: 0, leads: 0, qualifiedLeads: 0 } as ReportRow,
  );
  return { group, rows: list, total, truncated: sessions.length >= MAX_ROWS || views.length >= MAX_ROWS };
}
