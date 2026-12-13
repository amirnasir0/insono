import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanPartialAnswers, emailStepNumber, leadStepNumber, normalizeIndianMobile, validateAnswers } from "@/lib/leadforms/config";
import {
  FORM_ID_RE,
  UUID_RE,
  getForm,
  hasClickIdOf,
  landingPathOf,
  publicForm,
  requestInfo,
  sanitizeTracking,
} from "@/lib/leadforms/server";
import { sendLeadEmail, type LeadEmailKind } from "@/lib/leadforms/email";
import { sendMetaLead } from "@/lib/leadforms/metaCapi";

// Public endpoint used by /lf/embed.js on any page or domain.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

const MAX_BODY = 64 * 1024;
const EVENT_TYPES = new Set(["impression", "click", "step", "save", "submit", "close"]);

function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return NextResponse.json(data, { status, headers: { ...CORS, ...extra } });
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

type Ctx = { params: Promise<{ formId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { formId } = await params;
  if (!FORM_ID_RE.test(formId)) return json({ error: "Not found" }, 404);
  try {
    const form = await getForm(formId);
    if (!form || form.status !== "active") {
      return json({ error: "Not found" }, 404, { "Cache-Control": "public, s-maxage=30" });
    }
    return json(publicForm(form), 200, {
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400",
    });
  } catch (err) {
    console.error("GET /api/lf error", err);
    return json({ error: "Unavailable" }, 503);
  }
}

interface EventBody {
  t: string;
  v?: string;
  s?: string;
  step?: number;
  total?: number;
  cta?: string;
  page?: string;
  answers?: Record<string, unknown>;
  tracking?: Record<string, unknown>;
}

function str(v: unknown, max: number): string | null {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
}

function int(v: unknown, max = 100): number | null {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.floor(n), max) : null;
}

export async function POST(req: Request, { params }: Ctx) {
  const { formId } = await params;
  if (!FORM_ID_RE.test(formId)) return json({ error: "Not found" }, 404);

  // text/plain JSON body (avoids a CORS preflight)
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "Too large" }, 413);
  let body: EventBody;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Bad JSON" }, 400);
  }
  if (!body || typeof body !== "object" || !EVENT_TYPES.has(body.t)) return json({ error: "Bad event" }, 400);

  const form = await getForm(formId).catch(() => null);
  if (!form || form.status !== "active") return json({ error: "Not found" }, 404);

  const sessionId = typeof body.s === "string" && UUID_RE.test(body.s) ? body.s.toLowerCase() : null;
  const visitorId = str(body.v, 64);
  const cta = str(body.cta, 120);
  const page = str(body.page, 1000);
  const step = int(body.step);
  const total = int(body.total);

  const logEvent = (type: string) =>
    prisma.lfEvent.create({
      data: { formId, sessionId, visitorId, type, step, cta, pageUrl: page },
    });

  // Atomic claims, so a lead is counted once and gets one first email even if requests overlap.
  const claimLead = async (id: string, fromCta: string | null) =>
    (
      await prisma.lfSession.updateMany({
        where: { id, formId, status: { in: ["opened", "partial"] } },
        data: { status: "lead", completedAt: new Date(), ...(fromCta ? { cta: fromCta } : {}) },
      })
    ).count === 1;
  const claimEmail = async (id: string) =>
    (await prisma.lfSession.updateMany({ where: { id, formId, emailStatus: null }, data: { emailStatus: "sending" } })).count === 1;

  /** Meta Conversions API (server copy of the pixel Lead) and the lead email. Runs after the response. */
  const notify = async (id: string, what: { logLead: boolean; meta: boolean; email: LeadEmailKind | null }) => {
    const row = await prisma.lfSession.findUnique({ where: { id } });
    if (!row) return;
    const lead = { ...row, answers: row.answers as Record<string, unknown>, tracking: row.tracking as Record<string, string> };
    if (what.logLead) await logEvent("lead").catch((e) => console.error("lf lead event", e));
    if (what.meta) {
      const capi = await sendMetaLead(lead, form);
      await prisma.lfEvent
        .create({ data: { formId, sessionId: id, visitorId, type: "meta_capi", cta: capi.slice(0, 190), pageUrl: page } })
        .catch((e) => console.error("lf capi event", e));
    }
    if (what.email) await sendLeadEmail(lead, form, what.email);
  };

  try {
    switch (body.t) {
      case "impression": {
        after(() => logEvent("impression").catch((e) => console.error("lf impression", e)));
        return json({ ok: true });
      }

      case "click": {
        if (!sessionId) return json({ error: "Bad session" }, 400);
        const tracking = sanitizeTracking(body.tracking);
        const opened = {
          visitorId,
          cta,
          totalSteps: total ?? form.config.steps.length,
          tracking,
          pageUrl: page,
          landingPath: landingPathOf(tracking, page),
          hasClickId: hasClickIdOf(tracking),
          ...requestInfo(req),
        };
        const existing = await prisma.lfSession.findUnique({
          where: { id: sessionId },
          select: { formId: true, tracking: true },
        });
        if (!existing) {
          await prisma.lfSession.create({ data: { id: sessionId, formId, ...opened } }).catch(async (e) => {
            // created a moment ago by a concurrent save/submit: fill in the details
            if ((e as { code?: string }).code !== "P2002") throw e;
            await prisma.lfSession.updateMany({ where: { id: sessionId, formId }, data: opened });
          });
        } else if (existing.formId === formId && Object.keys((existing.tracking as object) || {}).length === 0) {
          // row was created by an earlier "save": add the attribution now
          await prisma.lfSession.update({ where: { id: sessionId }, data: opened });
        }
        after(() => logEvent("click").catch((e) => console.error("lf click", e)));
        return json({ ok: true });
      }

      case "step": {
        if (!sessionId) return json({ error: "Bad session" }, 400);
        after(async () => {
          await logEvent("step_view");
          if (step !== null) {
            await prisma.lfSession.updateMany({
              where: { id: sessionId, formId, maxStep: { lt: step } },
              data: { maxStep: step },
            });
          }
        });
        return json({ ok: true });
      }

      case "save": {
        if (!sessionId) return json({ error: "Bad session" }, 400);
        const existing = await prisma.lfSession.findUnique({ where: { id: sessionId } });
        if (existing && existing.formId !== formId) return json({ error: "Unknown session" }, 404);
        if (existing?.status === "completed") return json({ ok: true, lead: true }); // never downgrade a lead
        const answers = { ...((existing?.answers as object) || {}), ...cleanPartialAnswers(body.answers) } as Record<string, unknown>;
        const phone = normalizeIndianMobile(answers.phone as string);
        // Sent once the mobile number is known, so an early lead keeps its source.
        const tracking = { ...((existing?.tracking as Record<string, string>) || {}), ...sanitizeTracking(body.tracking) };
        const data = {
          answers: answers as object,
          name: typeof answers.name === "string" ? answers.name.slice(0, 200) : existing?.name ?? null,
          phone: phone ?? existing?.phone ?? null,
          email: typeof answers.email === "string" ? answers.email.slice(0, 254) : existing?.email ?? null,
          maxStep: Math.max(existing?.maxStep ?? 0, step ?? 0),
          ...(body.tracking ? { tracking, landingPath: landingPathOf(tracking, page), hasClickId: hasClickIdOf(tracking) } : {}),
        };
        const update = async () => {
          await prisma.lfSession.updateMany({ where: { id: sessionId, formId, status: { not: "completed" } }, data });
          await prisma.lfSession.updateMany({ where: { id: sessionId, formId, status: "opened" }, data: { status: "partial" } });
        };
        if (existing) {
          await update();
        } else {
          // The "click" hasn't arrived (yet): create the lead so the answers aren't lost.
          await prisma.lfSession
            .create({
              data: { id: sessionId, formId, visitorId, cta, pageUrl: page, totalSteps: total ?? form.config.steps.length, ...requestInfo(req), ...data, status: "partial" },
            })
            .catch(async (e) => {
              if ((e as { code?: string }).code !== "P2002") throw e;
              await update();
            });
        }

        // Milestones the admin set before the last step (the last step is handled by "submit").
        const done = (n: number) =>
          n < form.config.steps.length &&
          (step ?? 0) >= n &&
          !!phone &&
          Object.keys(validateAnswers({ steps: form.config.steps.slice(0, n) }, answers).errors).length === 0;
        const isLead = done(leadStepNumber(form.config));
        const newLead = isLead && (await claimLead(sessionId, cta));
        const email = done(emailStepNumber(form.config)) && (await claimEmail(sessionId)) ? "early" : null;
        if (newLead || email) after(() => notify(sessionId, { logLead: newLead, meta: newLead, email }));
        return json({ ok: true, lead: isLead || existing?.status === "lead" });
      }

      case "submit": {
        if (!sessionId) return json({ error: "Bad session" }, 400);
        const input = cleanPartialAnswers(body.answers);
        const result = validateAnswers(form.config, input);
        if (Object.keys(result.errors).length > 0) return json({ errors: result.errors }, 422);

        const existing = await prisma.lfSession.findUnique({ where: { id: sessionId } });
        if (existing && existing.formId !== formId) return json({ error: "Unknown session" }, 404);
        if (existing?.status === "completed") return json({ ok: true, id: sessionId }); // idempotent

        const tracking = { ...((existing?.tracking as Record<string, string>) || {}), ...sanitizeTracking(body.tracking) };
        const data = {
          status: "completed",
          answers: result.answers as object,
          name: result.name?.slice(0, 200) ?? null,
          phone: result.phone,
          email: result.email,
          tracking,
          landingPath: landingPathOf(tracking, page),
          hasClickId: hasClickIdOf(tracking),
          maxStep: Math.max(existing?.maxStep ?? 0, total ?? form.config.steps.length),
          // The CTA the visitor actually submitted from (they may have opened the form
          // from another button earlier in the visit).
          ...(cta ? { cta } : {}),
        };
        let newLead = true;
        let created = false;
        if (!existing) {
          // If the "click" never arrived (network/adblock), create the lead here.
          created = await prisma.lfSession
            .create({
              data: {
                id: sessionId,
                formId,
                visitorId,
                cta,
                pageUrl: page,
                totalSteps: total ?? form.config.steps.length,
                ...requestInfo(req),
                ...data,
                completedAt: new Date(),
              },
            })
            .then(() => true)
            .catch((e) => {
              if ((e as { code?: string }).code !== "P2002") throw e;
              return false;
            });
        }
        if (!created) {
          newLead = await claimLead(sessionId, cta); // false if an earlier step already counted it
          const finished = await prisma.lfSession.updateMany({ where: { id: sessionId, formId, status: { not: "completed" } }, data });
          if (finished.count === 0) return json({ ok: true, id: sessionId }); // a second submit won the race
        }

        after(async () => {
          await logEvent("submit").catch((e) => console.error("lf submit event", e));
          const firstEmail = await claimEmail(sessionId).catch(() => true);
          await notify(sessionId, { logLead: false, meta: newLead, email: firstEmail ? "complete" : "update" });
        });
        return json({ ok: true, id: sessionId });
      }

      case "close": {
        after(() => logEvent("close").catch((e) => console.error("lf close", e)));
        return json({ ok: true });
      }
    }
  } catch (err) {
    console.error("POST /api/lf error", body.t, err);
    return json({ error: "Server error" }, 500);
  }
  return json({ error: "Bad event" }, 400);
}
