import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UUID_RE } from "@/lib/leadforms/server";
import { visitSource } from "@/lib/leadforms/channels";

// Landing-page visits from LandingTracker.tsx. The browser sends running totals, so a late
// or repeated request can only raise the numbers.

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|preview|monitor|curl|python|wget/i;
const done = () => new NextResponse(null, { status: 204 });

const count = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const deviceOf = (ua: string) =>
  /iPad|Tablet|(Android(?!.*Mobile))/i.test(ua) ? "tablet" : /Mobi|iPhone|iPod/i.test(ua) ? "mobile" : "desktop";

export async function POST(req: Request) {
  // Only the live site counts: local and preview servers may share the live database.
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview") return done();
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return done();
  // Logged-in admins are the team, not visitors.
  if (/authjs\.session-token/.test(req.headers.get("cookie") || "")) return done();

  const raw = await req.text();
  if (raw.length > 8000) return done();
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  }
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  const id = str(b?.id, 36).toLowerCase();
  const path = str(b?.path, 300).replace(/\/+$/, "");
  if (!UUID_RE.test(id) || !path.startsWith("/landing/")) return NextResponse.json({ error: "Bad visit" }, { status: 400 });

  const s = visitSource(str(b.q, 2000), str(b.r, 500));
  try {
    await prisma.$executeRaw`
      INSERT INTO lf_visits (id, "visitorId", path, channel, source, medium, campaign, term, content, placement, device,
        seconds, scroll, "formClicks", "callClicks", "waClicks", "zohoStarted", "zohoSent")
      VALUES (${id}, ${str(b.visitor, 64) || null}, ${path}, ${s.channel}, ${s.source}, ${s.medium}, ${s.campaign}, ${s.term},
        ${s.content}, ${s.placement}, ${deviceOf(ua)}, ${count(b.sec, 3600)}, ${count(b.scroll, 100)}, ${count(b.form, 50)},
        ${count(b.call, 50)}, ${count(b.wa, 50)}, ${b.zs === true}, ${b.zd === true})
      ON CONFLICT (id) DO UPDATE SET
        "visitorId" = COALESCE(lf_visits."visitorId", EXCLUDED."visitorId"),
        seconds = GREATEST(lf_visits.seconds, EXCLUDED.seconds),
        scroll = GREATEST(lf_visits.scroll, EXCLUDED.scroll),
        "formClicks" = GREATEST(lf_visits."formClicks", EXCLUDED."formClicks"),
        "callClicks" = GREATEST(lf_visits."callClicks", EXCLUDED."callClicks"),
        "waClicks" = GREATEST(lf_visits."waClicks", EXCLUDED."waClicks"),
        "zohoStarted" = lf_visits."zohoStarted" OR EXCLUDED."zohoStarted",
        "zohoSent" = lf_visits."zohoSent" OR EXCLUDED."zohoSent"`;
  } catch (err) {
    console.error("lf-visit", err);
  }
  return done();
}
