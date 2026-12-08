import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/leadforms/server";
import { leadFacets, leadsWhere } from "@/lib/leadforms/leads";

const PAGE_SIZE = 50;

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const q = new URL(req.url).searchParams;
    const page = Math.max(1, Number(q.get("page")) || 1);
    const where = await leadsWhere(q);
    const [total, rows, facets, forms] = await Promise.all([
      prisma.lfSession.count({ where }),
      prisma.lfSession.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true, formId: true, status: true, cta: true, name: true, phone: true, email: true,
          city: true, region: true, landingPath: true, hasClickId: true, maxStep: true, totalSteps: true,
          emailStatus: true, createdAt: true, completedAt: true, tracking: true,
        },
      }),
      leadFacets(q),
      prisma.lfForm.findMany({ select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    ]);
    const leads = rows.map(({ tracking, ...r }) => {
      const t = (tracking || {}) as Record<string, string>;
      return { ...r, channel: t.channel || null, utmCampaign: t.utm_campaign || null };
    });
    return NextResponse.json({ total, page, pageSize: PAGE_SIZE, leads, facets, forms });
  } catch (err) {
    console.error("GET /api/admin/lf/leads", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
