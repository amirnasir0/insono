import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUSES } from "./dimensions";
import { sessionIdsFor } from "./traffic";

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

export { LEAD_STATUSES };

/** Build the Prisma filter for the leads list/export from query parameters. */
export async function leadsWhere(q: URLSearchParams): Promise<Prisma.LfSessionWhereInput> {
  const and: Prisma.LfSessionWhereInput[] = [];

  const status = q.get("status") || "cp";
  if (status === "cp") and.push({ status: { in: [...LEAD_STATUSES, "partial"] } });
  else if (status === "leads") and.push({ status: { in: LEAD_STATUSES } });
  else if (["completed", "lead", "partial", "opened"].includes(status)) and.push({ status });

  const range = dateRange(q);
  if (range.gte || range.lt) and.push({ createdAt: range });

  // Source, campaign, keyword, landing page, form… (the same filters as the report)
  const ids = await sessionIdsFor(q, range);
  if (ids) and.push({ id: { in: ids } });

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
