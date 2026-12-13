import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/leadforms/server";
import { dateRange } from "@/lib/leadforms/leads";
import { trafficReport } from "@/lib/leadforms/traffic";

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const q = new URL(req.url).searchParams;
    return NextResponse.json(await trafficReport(q, dateRange(q)));
  } catch (err) {
    console.error("GET /api/admin/lf/report", err);
    return NextResponse.json({ error: "Could not load the report." }, { status: 500 });
  }
}
