import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateForm, isAdmin, parseEmailList } from "@/lib/leadforms/server";
import { normalizeConfig } from "@/lib/leadforms/config";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const form = await prisma.lfForm.findUnique({ where: { id } });
  if (!form) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...form, config: normalizeConfig(form.config) });
}

export async function PUT(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.lfForm.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const name = String(body.name ?? existing.name).trim().slice(0, 100);
  if (!name) return NextResponse.json({ error: "Please give the form a name." }, { status: 400 });
  const status = body.status === "paused" ? "paused" : "active";

  const webhookUrl = String(body.webhookUrl ?? "").trim();
  if (webhookUrl && !/^https:\/\/[^\s]+$/.test(webhookUrl)) {
    return NextResponse.json({ error: "Webhook URL must start with https://" }, { status: 400 });
  }
  const notifyEmails = parseEmailList(String(body.notifyEmails ?? "")).join(", ");

  const config = normalizeConfig(body.config ?? existing.config);
  // GTM counts a conversion on every URL containing "thankyou" (for the Zoho forms),
  // so redirecting there would count each lead twice.
  if (/thankyou/i.test(config.thankYou.redirectUrl || "")) {
    return NextResponse.json(
      { error: 'Redirect can\'t go to a "thankyou" page: GTM would count the lead a second time. Use /request-received instead.' },
      { status: 400 },
    );
  }
  if (JSON.stringify(config).length > 100_000) {
    return NextResponse.json({ error: "This form is too large." }, { status: 400 });
  }

  const form = await prisma.lfForm.update({
    where: { id },
    data: {
      name,
      status,
      config: config as object,
      notifyEmails: notifyEmails || null,
      webhookUrl: webhookUrl || null,
    },
  });
  invalidateForm(id);
  return NextResponse.json({ ...form, config });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const form = await prisma.lfForm.findUnique({ where: { id } });
  if (!form) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (form.isDefault) {
    return NextResponse.json({ error: "The site's default form can be paused but not deleted." }, { status: 400 });
  }
  await prisma.lfForm.delete({ where: { id } });
  invalidateForm(id);
  return NextResponse.json({ ok: true });
}
