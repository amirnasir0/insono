import { NextResponse } from "next/server";
import { engagementReport } from "@/lib/leadforms/engagement";
import { isAdmin } from "@/lib/leadforms/server";

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await engagementReport(new URL(req.url).searchParams));
  } catch (err) {
    console.error("GET /api/admin/lf/engagement", err);
    return NextResponse.json({ error: "Could not load the report." }, { status: 500 });
  }
}
