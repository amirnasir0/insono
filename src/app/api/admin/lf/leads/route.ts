import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/leadforms/server";
import { leadsWhere } from "@/lib/leadforms/leads";
import { dimsOf } from "@/lib/leadforms/traffic";

const PAGE_SIZE = 50;

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const q = new URL(req.url).searchParams;
    const page = Math.max(1, Number(q.get("page")) || 1);
    const where = await leadsWhere(q);
    const [total, rows] = await Promise.all([
      prisma.lfSession.count({ where }),
      prisma.lfSession.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true, formId: true, status: true, cta: true, name: true, phone: true, email: true,
          city: true, region: true, hasClickId: true, maxStep: true, totalSteps: true,
          createdAt: true, completedAt: true,
        },
      }),
    ]);
    const dims = await dimsOf(rows.map((r) => r.id));
    const leads = rows.map((r) => ({ ...r, dims: dims.get(r.id) }));
    return NextResponse.json({ total, page, pageSize: PAGE_SIZE, leads });
  } catch (err) {
    console.error("GET /api/admin/lf/leads", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
