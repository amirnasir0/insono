import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/leadforms/server";
import { leadsWhere } from "@/lib/leadforms/leads";
import { answerLabels, normalizeConfig } from "@/lib/leadforms/config";

const MAX_ROWS = 20000;

/** Quote a CSV cell and neutralise spreadsheet formulas (=, +, -, @, tab, CR). */
function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join(", ") : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function ist(d: Date | null): string {
  if (!d) return "";
  // YYYY-MM-DD HH:mm:ss in India time
  return new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 19);
}

export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const q = new URL(req.url).searchParams;
  const where = await leadsWhere(q);
  const [rows, forms] = await Promise.all([
    prisma.lfSession.findMany({ where, orderBy: { createdAt: "desc" }, take: MAX_ROWS }),
    prisma.lfForm.findMany({ select: { id: true, name: true, config: true } }),
  ]);

  const formName = new Map(forms.map((f) => [f.id, f.name]));
  const labels: Record<string, string> = {};
  for (const f of forms) Object.assign(labels, answerLabels(normalizeConfig(f.config)));

  const answerKeys = new Set<string>();
  const trackingKeys = new Set<string>();
  for (const r of rows) {
    Object.keys((r.answers as object) || {}).forEach((k) => {
      if (!["name", "phone", "email"].includes(k)) answerKeys.add(k);
    });
    Object.keys((r.tracking as object) || {}).forEach((k) => trackingKeys.add(k));
  }
  const aKeys = [...answerKeys].sort();
  const tKeys = [...trackingKeys].sort();

  const header = [
    "lead_id", "created_ist", "completed_ist", "status", "form", "cta", "name", "phone", "email",
    ...aKeys.map((k) => labels[k] || k),
    "step_reached", "total_steps", "form_page", "landing_path", "has_click_id",
    "ip", "city", "region", "country", "user_agent", "visitor_id", "email_status",
    ...tKeys,
  ];
  const lines = [header.map(cell).join(",")];
  for (const r of rows) {
    const a = (r.answers || {}) as Record<string, unknown>;
    const t = (r.tracking || {}) as Record<string, string>;
    lines.push(
      [
        r.id, ist(r.createdAt), ist(r.completedAt), r.status, formName.get(r.formId) || r.formId, r.cta,
        r.name, r.phone, r.email,
        ...aKeys.map((k) => a[k]),
        r.maxStep, r.totalSteps, r.pageUrl, r.landingPath, r.hasClickId ? "yes" : "no",
        r.ip, r.city, r.region, r.country, r.userAgent, r.visitorId, r.emailStatus,
        ...tKeys.map((k) => t[k]),
      ].map(cell).join(",")
    );
  }

  const stamp = ist(new Date()).slice(0, 10);
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
