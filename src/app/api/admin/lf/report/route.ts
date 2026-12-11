import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/leadforms/server";
import { leadsBySource } from "@/lib/leadforms/report";

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const q = new URL(req.url).searchParams;
    const [report, forms] = await Promise.all([
      leadsBySource(q),
      prisma.lfForm.findMany({ select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    ]);
    return NextResponse.json({ ...report, forms });
  } catch (err) {
    console.error("GET /api/admin/lf/report", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
