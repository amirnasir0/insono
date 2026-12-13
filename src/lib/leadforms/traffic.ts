import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { visitSource, type Channel } from "./channels";
import { DIMENSION_KEYS, LEAD_STATUSES, MAIN_DIMENSIONS, NONE, sourceLabel, type Dimension, type Dims } from "./dimensions";
import { LEADFORM_LANDING_PAGES } from "./pages";

// Admin → Leads: landing-page visits (lf_visits) and lead-form sessions (lf_sessions) put
// together by source, campaign, keyword and page.

const MAX_ROWS = 50000;
const MAX_GROUPS = 500;

type Range = { gte?: Date; lt?: Date };

interface SourceFields {
  channel: string;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  term: string | null;
  content: string | null;
  placement: string | null;
}

export interface SessionRow {
  id: string;
  formId: string;
  status: string;
  cta: string | null;
  visitId: string | null; // only when that visit was recorded
  dims: Dims;
}

const sourceDims = (s: SourceFields) => ({
  source: sourceLabel({ channel: s.channel as Channel, source: s.source, medium: s.medium }),
  campaign: s.campaign || NONE,
  term: s.term || NONE,
  content: s.content || NONE,
  placement: s.placement || NONE,
});

/** The source saved with the lead itself, for leads without a recorded visit. */
function trackedSource(t: Record<string, unknown>): SourceFields {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(t)) {
    if (typeof v === "string" && v && !/^(ft_|ck_)/.test(k)) q.set(k.replace(/^q_/, ""), v);
  }
  return visitSource(q.toString(), typeof t.referrer === "string" ? t.referrer : "");
}

type SessionSql = Partial<SourceFields> & {
  id: string; formId: string; status: string; cta: string | null; landingPath: string | null;
  tracking: Record<string, unknown> | null; visitId: string | null; path: string | null; visitDevice: string | null;
};

const SESSION_SELECT = Prisma.sql`
  SELECT s.id, s."formId", s.status, s.cta, s."landingPath", s.tracking, v.id AS "visitId", v.path, v.channel, v.source,
    v.medium, v.campaign, v.term, v.content, v.placement, v.device AS "visitDevice"
  FROM lf_sessions s LEFT JOIN lf_visits v ON v.id = s.tracking->>'visit_id'`;

const toSession = (r: SessionSql): SessionRow => {
  const t = r.tracking || {};
  return {
    id: r.id, formId: r.formId, status: r.status, cta: r.cta, visitId: r.visitId,
    dims: {
      ...sourceDims(r.visitId ? (r as SourceFields) : trackedSource(t)),
      landing: r.path || r.landingPath || NONE,
      device: r.visitDevice || String(t.device || "").toLowerCase() || NONE,
      form: r.formId,
      cta: r.cta || NONE,
    },
  };
};

async function sessionsIn(range: Range): Promise<SessionRow[]> {
  const rows = await prisma.$queryRaw<SessionSql[]>`${SESSION_SELECT} WHERE TRUE
    ${range.gte ? Prisma.sql`AND s."createdAt" >= ${range.gte}` : Prisma.empty}
    ${range.lt ? Prisma.sql`AND s."createdAt" < ${range.lt}` : Prisma.empty}
    ORDER BY s."createdAt" DESC LIMIT ${MAX_ROWS}`;
  return rows.map(toSession);
}

/** Source, campaign, keyword… of these leads. */
export async function dimsOf(ids: string[]): Promise<Map<string, Dims>> {
  if (!ids.length) return new Map();
  const rows = await prisma.$queryRaw<SessionSql[]>`${SESSION_SELECT} WHERE s.id IN (${Prisma.join(ids)})`;
  return new Map(rows.map((r) => [r.id, toSession(r).dims]));
}

const matches = (dims: Dims, q: URLSearchParams) => DIMENSION_KEYS.every((d) => !q.get(d) || dims[d] === q.get(d));

/** IDs of the leads that match the source filters, or null when none is set. */
export async function sessionIdsFor(q: URLSearchParams, range: Range): Promise<string[] | null> {
  if (!DIMENSION_KEYS.some((d) => q.get(d))) return null;
  return (await sessionsIn(range)).filter((s) => matches(s.dims, q)).slice(0, 30000).map((s) => s.id);
}

export interface Stats {
  visits: number;
  engaged: number; // visits: 10 s+, or scrolled half the page, or tapped a button
  opened: number; // form openings
  partial: number; // answers given, not a lead
  leads: number;
  converted: number; // visits that became a lead
  calls: number; // visits with a tap on a phone number
  whatsapp: number;
}
export interface TrafficRow extends Stats {
  dims: Partial<Dims>;
}

const zero = (): Stats => ({ visits: 0, engaged: 0, opened: 0, partial: 0, leads: 0, converted: 0, calls: 0, whatsapp: 0 });

export async function trafficReport(q: URLSearchParams, range: Range) {
  const asked = (q.get("by") || "").split(",").filter((d): d is Dimension => DIMENSION_KEYS.includes(d as Dimension));
  const by = asked.length ? DIMENSION_KEYS.filter((d) => asked.includes(d)) : MAIN_DIMENSIONS;

  const [visits, sessions, forms, first] = await Promise.all([
    prisma.lfVisit.findMany({
      where: range.gte || range.lt ? { createdAt: range } : {},
      orderBy: { createdAt: "desc" }, take: MAX_ROWS, omit: { visitorId: true },
    }),
    sessionsIn(range),
    prisma.lfForm.findMany({ select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    prisma.lfVisit.aggregate({ _min: { createdAt: true } }),
  ]);

  const byVisit = new Map<string, SessionRow[]>();
  const inRange = new Set(visits.map((v) => v.id));
  const loose: SessionRow[] = []; // no recorded visit in this period
  for (const s of sessions) {
    if (!s.visitId || !inRange.has(s.visitId)) loose.push(s);
    else if (byVisit.has(s.visitId)) byVisit.get(s.visitId)!.push(s);
    else byVisit.set(s.visitId, [s]);
  }

  const isLead = (s: SessionRow) => LEAD_STATUSES.includes(s.status);
  const ofSessions = (list: SessionRow[]) => ({
    opened: list.length,
    partial: list.filter((s) => s.status === "partial").length,
    leads: list.filter(isLead).length,
  });
  const items: { dims: Dims; stats: Stats }[] = visits.map((v) => {
    const mine = byVisit.get(v.id) || [];
    const taps = v.formClicks + v.callClicks + v.waClicks;
    const main = mine.find(isLead) || mine[0];
    return {
      dims: {
        ...sourceDims(v), landing: v.path, device: v.device,
        form: main?.formId || LEADFORM_LANDING_PAGES[v.path] || NONE, cta: main?.cta || NONE,
      },
      stats: {
        visits: 1,
        engaged: v.seconds >= 10 || v.scroll >= 50 || taps > 0 ? 1 : 0,
        ...ofSessions(mine),
        converted: mine.some(isLead) ? 1 : 0,
        calls: v.callClicks ? 1 : 0,
        whatsapp: v.waClicks ? 1 : 0,
      },
    };
  });
  for (const s of loose) items.push({ dims: s.dims, stats: { ...zero(), ...ofSessions([s]) } });

  // Choices for the filter lists: every value in the period, most common first.
  const facets = Object.fromEntries(
    DIMENSION_KEYS.map((d) => {
      const counts = new Map<string, number>();
      for (const i of items) counts.set(i.dims[d], (counts.get(i.dims[d]) || 0) + 1);
      return [d, [...counts].sort((a, b) => b[1] - a[1]).slice(0, MAX_GROUPS).map(([value]) => value)];
    }),
  ) as Record<Dimension, string[]>;

  const total = zero();
  const rows = new Map<string, TrafficRow>();
  for (const i of items) {
    if (!matches(i.dims, q)) continue;
    const key = JSON.stringify(by.map((d) => i.dims[d]));
    let row = rows.get(key);
    if (!row) rows.set(key, (row = { ...zero(), dims: Object.fromEntries(by.map((d) => [d, i.dims[d]])) }));
    for (const k of Object.keys(total) as (keyof Stats)[]) {
      row[k] += i.stats[k];
      total[k] += i.stats[k];
    }
  }

  return {
    by,
    total,
    rows: [...rows.values()].sort((a, b) => b.visits - a.visits || b.leads - a.leads || b.opened - a.opened).slice(0, MAX_GROUPS),
    facets,
    forms,
    /** Leads in this selection that can't be part of the conversion rate. */
    leadsWithoutVisit: loose.filter((s) => isLead(s) && matches(s.dims, q)).length,
    visitsSince: first._min.createdAt?.toISOString() ?? null,
    truncated: visits.length >= MAX_ROWS || sessions.length >= MAX_ROWS || rows.size > MAX_GROUPS,
  };
}
export type TrafficReport = Awaited<ReturnType<typeof trafficReport>>;
