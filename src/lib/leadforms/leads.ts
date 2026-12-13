import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** "YYYY-MM-DD" (Indian calendar day) → the UTC instant of IST midnight. */
export function istMidnight(day: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const d = new Date(`${day}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function dateRange(q: URLSearchParams): { gte?: Date; lt?: Date } {
  const from = istMidnight(q.get("from") || "");
  const toDay = istMidnight(q.get("to") || "");
  const range: { gte?: Date; lt?: Date } = {};
  if (from) range.gte = from;
  if (toDay) range.lt = new Date(toDay.getTime() + 24 * 3600 * 1000); // inclusive "to" day
  return range;
}

/** Sessions that count as a lead: "lead" = counted at an earlier step, "completed" = finished the form. */
export const LEAD_STATUSES = ["lead", "completed"];

export const NONE = "(none)";

type Facet = "landing" | "cta";

/** Build the Prisma filter for the leads list/export from query parameters. */
export async function leadsWhere(q: URLSearchParams, omit?: Facet): Promise<Prisma.LfSessionWhereInput> {
  const and: Prisma.LfSessionWhereInput[] = [];

  const status = q.get("status") || "cp";
  if (status === "cp") and.push({ status: { in: [...LEAD_STATUSES, "partial"] } });
  else if (status === "leads") and.push({ status: { in: LEAD_STATUSES } });
  else if (["completed", "lead", "partial", "opened"].includes(status)) and.push({ status });

  const range = dateRange(q);
  if (range.gte || range.lt) and.push({ createdAt: range });

  const form = q.get("form");
  if (form) and.push({ formId: form });

  const landing = q.get("landing");
  if (landing && omit !== "landing") and.push({ landingPath: landing === NONE ? null : landing });

  const cta = q.get("cta");
  if (cta && omit !== "cta") and.push({ cta: cta === NONE ? null : cta });

  const gclid = q.get("gclid");
  if (gclid === "yes") and.push({ hasClickId: true });
  else if (gclid === "no") and.push({ hasClickId: false });

  const search = (q.get("q") || "").trim().slice(0, 100);
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    const inAnswers = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM lf_sessions WHERE answers::text ILIKE ${like} LIMIT 2000`;
    const digits = search.replace(/\D/g, "");
    and.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
        { id: search.toLowerCase() },
        ...(inAnswers.length ? [{ id: { in: inAnswers.map((r) => r.id) } }] : []),
      ],
    });
  }

  return and.length ? { AND: and } : {};
}

/** Values with counts for the landing-page and CTA dropdowns (respecting the other filters). */
export async function leadFacets(q: URLSearchParams) {
  const [landingWhere, ctaWhere] = await Promise.all([leadsWhere(q, "landing"), leadsWhere(q, "cta")]);
  const [landing, cta] = await Promise.all([
    prisma.lfSession.groupBy({ by: ["landingPath"], where: landingWhere, _count: { _all: true } }),
    prisma.lfSession.groupBy({ by: ["cta"], where: ctaWhere, _count: { _all: true } }),
  ]);
  const shape = (rows: { value: string | null; count: number }[]) =>
    rows
      .map((r) => ({ value: r.value ?? NONE, count: r.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 200);
  return {
    landing: shape(landing.map((r) => ({ value: r.landingPath, count: r._count._all }))),
    cta: shape(cta.map((r) => ({ value: r.cta, count: r._count._all }))),
  };
}
