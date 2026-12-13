import { NextResponse } from "next/server";
import { getMetaToken, metaPixelId, removeMetaToken, saveMetaToken, sendMetaTestEvent } from "@/lib/leadforms/metaCapi";
import { isAdmin } from "@/lib/leadforms/server";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

/** What the admin may see: never the token itself. */
async function status() {
  const t = await getMetaToken();
  return { pixelId: metaPixelId(), configured: !!t, source: t?.source ?? null, last4: t ? t.token.slice(-4) : null };
}

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return NextResponse.json(await status());
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const token = String(body?.token || "").trim();
  if (!/^[A-Za-z0-9_|-]{50,1000}$/.test(token)) {
    return NextResponse.json({ error: "That doesn't look like a Meta access token. Copy the whole token from Events Manager." }, { status: 400 });
  }
  await saveMetaToken(token);
  return NextResponse.json(await status());
}

export async function DELETE() {
  if (!(await isAdmin())) return unauthorized();
  await removeMetaToken();
  return NextResponse.json(await status());
}

/** Send a test event to Events Manager → Test events: { testCode: "TEST12345" }. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const testCode = String(body?.testCode || "").trim();
  if (!/^TEST[A-Za-z0-9]{1,30}$/.test(testCode)) {
    return NextResponse.json({ error: "Enter the test code from Events Manager → Test events (it starts with TEST)." }, { status: 400 });
  }
  const saved = await getMetaToken();
  if (!saved) return NextResponse.json({ error: "Save an access token first." }, { status: 400 });
  const result = await sendMetaTestEvent(saved.token, testCode);
  if (result !== "sent") return NextResponse.json({ error: `Meta refused the test: ${result.replace(/^error: /, "")}` }, { status: 502 });
  return NextResponse.json({ ok: true });
}
