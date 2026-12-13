import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/leadforms/server";
import { answerLabels, normalizeConfig } from "@/lib/leadforms/config";
import { leadSections, renderLeadEmail } from "@/lib/leadforms/email";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const lead = await prisma.lfSession.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [form, events] = await Promise.all([
    prisma.lfForm.findUnique({ where: { id: lead.formId } }),
    prisma.lfEvent.findMany({
      where: { sessionId: id },
      orderBy: { createdAt: "asc" },
      take: 200,
      select: { type: true, step: true, cta: true, createdAt: true },
    }),
  ]);
  const config = normalizeConfig(form?.config);
  const formInfo = { name: form?.name || lead.formId, config };
  const leadData = {
    ...lead,
    answers: lead.answers as Record<string, unknown>,
    tracking: lead.tracking as Record<string, string>,
  };

  // ?view=email → the notification email exactly as it is sent
  if (new URL(req.url).searchParams.get("view") === "email") {
    const { html } = renderLeadEmail(leadData, formInfo);
    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:",
        "Cache-Control": "no-store",
      },
    });
  }

  const sections = leadSections(leadData, formInfo);
  return NextResponse.json({
    lead: { ...lead },
    form: { id: lead.formId, name: formInfo.name, labels: answerLabels(config) },
    sections,
    events,
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.$transaction([
    prisma.lfEvent.deleteMany({ where: { sessionId: id } }),
    prisma.lfSession.deleteMany({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
}
