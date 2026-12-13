import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { FORM_ID_RE, ensureDefaultForm, isAdmin } from "@/lib/leadforms/server";
import { LEAD_STATUSES, dateRange } from "@/lib/leadforms/leads";
import { defaultFormConfig, normalizeConfig } from "@/lib/leadforms/config";

/** Forms with impressions, opens, unique openers, partial, leads for a date range. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await ensureDefaultForm();
    const q = new URL(req.url).searchParams;
    const range = dateRange(q);
    const created = range.gte || range.lt ? { createdAt: range } : {};

    const [forms, events, statuses, uniques] = await Promise.all([
      prisma.lfForm.findMany({ orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
      prisma.lfEvent.groupBy({
        by: ["formId", "type"],
        where: { type: { in: ["impression", "click"] }, ...created },
        _count: { _all: true },
      }),
      prisma.lfSession.groupBy({ by: ["formId", "status"], where: created, _count: { _all: true } }),
      prisma.$queryRaw<{ formId: string; n: bigint }[]>`
        SELECT "formId", COUNT(DISTINCT "visitorId") AS n FROM lf_sessions
        WHERE TRUE
          ${range.gte ? Prisma.sql`AND "createdAt" >= ${range.gte}` : Prisma.empty}
          ${range.lt ? Prisma.sql`AND "createdAt" < ${range.lt}` : Prisma.empty}
        GROUP BY "formId"`,
    ]);

    const rows = forms.map((f) => {
      const ev = (type: string) => events.find((e) => e.formId === f.id && e.type === type)?._count._all ?? 0;
      const st = (status: string) => statuses.find((s) => s.formId === f.id && s.status === status)?._count._all ?? 0;
      const clicks = ev("click");
      const leads = LEAD_STATUSES.reduce((n, s) => n + st(s), 0);
      return {
        id: f.id,
        name: f.name,
        status: f.status,
        isDefault: f.isDefault,
        updatedAt: f.updatedAt,
        impressions: ev("impression"),
        clicks,
        uniqueOpeners: Number(uniques.find((u) => u.formId === f.id)?.n ?? 0),
        partial: st("partial"),
        leads,
        conversionRate: clicks ? leads / clicks : 0,
      };
    });
    return NextResponse.json(rows);
  } catch (err) {
    console.error("GET /api/admin/lf/forms", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "form";
}

/** Create a form ({ name, id? }) or duplicate one ({ fromId, name? }). */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const source = body.fromId ? await prisma.lfForm.findUnique({ where: { id: String(body.fromId) } }) : null;
  if (body.fromId && !source) return NextResponse.json({ error: "Form to copy not found" }, { status: 404 });

  const name = String(body.name || (source ? `${source.name} (copy)` : "")).trim().slice(0, 100);
  if (!name) return NextResponse.json({ error: "Please give the form a name." }, { status: 400 });

  let id = String(body.id || "").trim().toLowerCase();
  if (id && !FORM_ID_RE.test(id)) {
    return NextResponse.json({ error: "Form ID: 2–40 lowercase letters, numbers or dashes." }, { status: 400 });
  }
  if (!id) id = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
  if (await prisma.lfForm.findUnique({ where: { id } })) {
    return NextResponse.json({ error: `A form with ID "${id}" already exists.` }, { status: 409 });
  }

  const form = await prisma.lfForm.create({
    data: {
      id,
      name,
      config: (source ? normalizeConfig(source.config) : defaultFormConfig()) as object,
      notifyEmails: source?.notifyEmails ?? null,
      webhookUrl: source?.webhookUrl ?? null,
    },
  });
  return NextResponse.json(form, { status: 201 });
}
