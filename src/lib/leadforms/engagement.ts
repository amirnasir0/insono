import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CHANNELS, type Channel } from "./channels";
import { LEAD_STATUSES, dateRange } from "./leads";

// Admin → Traffic & Engagement: what visitors of the /landing/* pages did, from lf_visits
// (LandingTracker) joined to the lead forms they opened (tracking.visit_id).

const MAX_ROWS = 50000;
const MAX_GROUPS = 200;
export const NONE = "(none)";
export const ZOHO = "zoho"; // the old Zoho forms, as one "form"
const HOUR = 3600 * 1000;

/** Filters and "break down by" choices: the same fields. */
export const DIMENSIONS = ["channel", "page", "source", "medium", "campaign", "term", "content", "placement", "device"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

interface Visit {
  id: string;
  path: string;
  channel: string;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  term: string | null;
  content: string | null;
  placement: string | null;
  device: string;
  seconds: number;
  scroll: number;
  formClicks: number;
  callClicks: number;
  waClicks: number;
  zohoStarted: boolean;
  zohoSent: boolean;
  createdAt: Date;
}
interface Session {
  visitId: string;
  formId: string;
  status: string;
  hasPhone: boolean;
  cta: string | null;
}

/** Counts of visits that did each thing, unless the name says clicks. */
export interface Stats {
  visits: number;
  engaged: number; // 10 s+, or scrolled half the page, or tapped a button
  stayed10: number;
  stayed30: number;
  stayed60: number;
  scroll25: number;
  scroll50: number;
  scroll75: number;
  scroll90: number;
  medianSeconds: number;
  cta: number;
  called: number;
  whatsapp: number;
  formCta: number;
  opened: number;
  filled: number; // gave at least one answer
  submitted: number;
}
export interface FormStats {
  id: string;
  name: string;
  opens: number;
  openedOnly: number;
  partial: number;
  partialWithPhone: number;
  leadUnfinished: number;
  completed: number;
}

const valueOf = (v: Visit, d: Dimension): string => (d === "page" ? v.path : v[d]) || NONE;

const isEngaged = (v: Visit) => v.seconds >= 10 || v.scroll >= 50 || clickedCta(v);
const clickedCta = (v: Visit) => v.formClicks + v.callClicks + v.waClicks > 0 || v.zohoStarted;

function statsOf(visits: Visit[], sessions: Map<string, Session[]>): Stats {
  const n = (test: (v: Visit) => boolean) => visits.reduce((c, v) => c + (test(v) ? 1 : 0), 0);
  const some = (v: Visit, test: (s: Session) => boolean) => (sessions.get(v.id) || []).some(test);
  const seconds = visits.map((v) => v.seconds).sort((a, b) => a - b);
  return {
    visits: visits.length,
    engaged: n(isEngaged),
    stayed10: n((v) => v.seconds >= 10),
    stayed30: n((v) => v.seconds >= 30),
    stayed60: n((v) => v.seconds >= 60),
    scroll25: n((v) => v.scroll >= 25),
    scroll50: n((v) => v.scroll >= 50),
    scroll75: n((v) => v.scroll >= 75),
    scroll90: n((v) => v.scroll >= 90),
    medianSeconds: seconds.length ? seconds[Math.floor(seconds.length / 2)] : 0,
    cta: n(clickedCta),
    called: n((v) => v.callClicks > 0),
    whatsapp: n((v) => v.waClicks > 0),
    formCta: n((v) => v.formClicks > 0),
    opened: n((v) => v.zohoStarted || some(v, () => true)),
    filled: n((v) => v.zohoStarted || some(v, (s) => s.status !== "opened")),
    submitted: n((v) => v.zohoSent || some(v, (s) => LEAD_STATUSES.includes(s.status))),
  };
}

const IST = 5.5 * HOUR;
/** "2026-12-13" or, for one-day reports, "2026-12-13T14" in Indian time. */
const bucketOf = (d: Date, hourly: boolean) => new Date(d.getTime() + IST).toISOString().slice(0, hourly ? 13 : 10);

export async function engagementReport(q: URLSearchParams) {
  const range = dateRange(q);
  const created: Prisma.DateTimeFilter | undefined = range.gte || range.lt ? range : undefined;
  const form = q.get("form") || "";
  const group = DIMENSIONS.includes(q.get("group") as Dimension) ? (q.get("group") as Dimension) : "channel";

  const [all, sessionRows, forms] = await Promise.all([
    prisma.lfVisit.findMany({ where: { createdAt: created }, orderBy: { createdAt: "desc" }, take: MAX_ROWS, omit: { visitorId: true } }),
    // A form can be sent some time after the visit began, so look a day past the end.
    prisma.$queryRaw<Session[]>`
      SELECT tracking->>'visit_id' AS "visitId", "formId", status, phone IS NOT NULL AS "hasPhone", cta
      FROM lf_sessions WHERE tracking->>'visit_id' IS NOT NULL
      ${range.gte ? Prisma.sql`AND "createdAt" >= ${range.gte}` : Prisma.empty}
      ${range.lt ? Prisma.sql`AND "createdAt" < ${new Date(range.lt.getTime() + 24 * HOUR)}` : Prisma.empty}
      LIMIT ${MAX_ROWS}`,
    prisma.lfForm.findMany({ select: { id: true, name: true } }),
  ]);

  const sessions = new Map<string, Session[]>();
  for (const s of sessionRows) {
    if (form && s.formId !== form) continue;
    const list = sessions.get(s.visitId);
    if (list) list.push(s);
    else sessions.set(s.visitId, [s]);
  }

  // Choices for the filter lists: every value in the period, most visits first.
  const facets = Object.fromEntries(
    DIMENSIONS.map((d) => {
      const counts = new Map<string, number>();
      for (const v of all) counts.set(valueOf(v, d), (counts.get(valueOf(v, d)) || 0) + 1);
      return [d, [...counts].sort((a, b) => b[1] - a[1]).slice(0, MAX_GROUPS).map(([value, count]) => ({ value, count }))];
    }),
  ) as Record<Dimension, { value: string; count: number }[]>;

  const visits = all.filter(
    (v) =>
      DIMENSIONS.every((d) => !q.get(d) || valueOf(v, d) === q.get(d)) &&
      (!form || (form === ZOHO ? v.zohoStarted : sessions.has(v.id))),
  );

  const groupBy = <K extends string>(key: (v: Visit) => K) => {
    const m = new Map<K, Visit[]>();
    for (const v of visits) {
      const list = m.get(key(v));
      if (list) list.push(v);
      else m.set(key(v), [v]);
    }
    return m;
  };
  const rows = (d: Dimension) =>
    [...groupBy((v) => valueOf(v, d))].map(([key, list]) => ({ key, ...statsOf(list, sessions) })).sort((a, b) => b.visits - a.visits);

  // Trend, with empty days (or hours) filled in
  const hourly = !!range.gte && !!range.lt && range.lt.getTime() - range.gte.getTime() <= 24 * HOUR;
  const step = hourly ? HOUR : 24 * HOUR;
  const byTime = groupBy((v) => bucketOf(v.createdAt, hourly));
  const trend: { t: string; visits: number; engaged: number }[] = [];
  const first = range.gte ?? visits.at(-1)?.createdAt;
  if (first) {
    const end = Math.min(range.lt ? range.lt.getTime() - 1 : Infinity, Date.now());
    const last = bucketOf(new Date(end), hourly);
    for (let t = first.getTime(), i = 0; i < 800; t += step, i++) {
      const key = bucketOf(new Date(t), hourly);
      if (key > last) break;
      const list = byTime.get(key) || [];
      trend.push({ t: key, visits: list.length, engaged: list.filter(isEngaged).length });
    }
  }

  // Each form side by side
  const byForm = new Map<string, FormStats>();
  const formRow = (id: string) => {
    let f = byForm.get(id);
    if (!f) {
      const name = id === ZOHO ? "Old Zoho forms" : forms.find((x) => x.id === id)?.name || id;
      byForm.set(id, (f = { id, name, opens: 0, openedOnly: 0, partial: 0, partialWithPhone: 0, leadUnfinished: 0, completed: 0 }));
    }
    return f;
  };
  const buttons = new Map<string, { opens: number; submitted: number }>();
  for (const v of visits) {
    for (const s of sessions.get(v.id) || []) {
      const f = formRow(s.formId);
      f.opens++;
      if (s.status === "completed") f.completed++;
      else if (s.status === "lead") f.leadUnfinished++;
      else if (s.status === "partial") {
        f.partial++;
        if (s.hasPhone) f.partialWithPhone++;
      } else f.openedOnly++;
      const b = buttons.get(s.cta || NONE) || { opens: 0, submitted: 0 };
      b.opens++;
      if (LEAD_STATUSES.includes(s.status)) b.submitted++;
      buttons.set(s.cta || NONE, b);
    }
    if (v.zohoStarted && (!form || form === ZOHO)) {
      const f = formRow(ZOHO);
      f.opens++;
      if (v.zohoSent) f.completed++;
      else f.partial++;
    }
  }

  const channels = rows("channel").map((r) => ({ ...r, key: r.key as Channel }));
  return {
    total: statsOf(visits, sessions),
    channels,
    trend,
    hourly,
    forms: [...byForm.values()].sort((a, b) => b.opens - a.opens),
    buttons: [...buttons].map(([name, b]) => ({ name, ...b })).sort((a, b) => b.opens - a.opens).slice(0, 8),
    group,
    groups: (group === "channel" ? channels : rows(group)).slice(0, MAX_GROUPS),
    facets,
    formList: [...forms, { id: ZOHO, name: "Old Zoho forms" }],
    channelNames: CHANNELS,
    truncated: all.length >= MAX_ROWS || sessionRows.length >= MAX_ROWS,
  };
}
export type EngagementReport = Awaited<ReturnType<typeof engagementReport>>;
