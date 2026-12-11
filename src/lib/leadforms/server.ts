import "server-only";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  DEFAULT_FORM_ID,
  defaultFormConfig,
  normalizeConfig,
  type FormConfig,
} from "./config";

// ── Forms ────────────────────────────────────────────────────────────────────

export interface LoadedForm {
  id: string;
  name: string;
  status: string;
  isDefault: boolean;
  config: FormConfig;
  notifyEmails: string | null;
  webhookUrl: string | null;
}

/** Create the site's default form once. Never overwrites admin edits. */
export async function ensureDefaultForm(): Promise<void> {
  await prisma.lfForm.upsert({
    where: { id: DEFAULT_FORM_ID },
    update: {},
    create: {
      id: DEFAULT_FORM_ID,
      name: "Default – Free hearing test",
      isDefault: true,
      config: defaultFormConfig() as object,
    },
  });
}

function toLoaded(row: {
  id: string;
  name: string;
  status: string;
  isDefault: boolean;
  config: unknown;
  notifyEmails: string | null;
  webhookUrl: string | null;
}): LoadedForm {
  return { ...row, config: normalizeConfig(row.config) };
}

// Small in-memory cache so a slow or sleeping database never delays a form
// opening. Stale entries are served if the database errors.
const FORM_TTL_MS = 60_000;
const formCache = new Map<string, { at: number; form: LoadedForm | null }>();

export async function getForm(id: string, { fresh = false } = {}): Promise<LoadedForm | null> {
  const hit = formCache.get(id);
  if (!fresh && hit && Date.now() - hit.at < FORM_TTL_MS) return hit.form;
  try {
    if (id === DEFAULT_FORM_ID) await ensureDefaultForm();
    const row = await prisma.lfForm.findUnique({ where: { id } });
    const form = row ? toLoaded(row) : null;
    formCache.set(id, { at: Date.now(), form });
    return form;
  } catch (err) {
    if (hit) return hit.form; // serve stale
    throw err;
  }
}

export function invalidateForm(id: string) {
  formCache.delete(id);
}

/** The subset of a form the browser needs (no emails / webhook URLs). */
export function publicForm(form: LoadedForm) {
  return { id: form.id, name: form.name, config: form.config };
}

export const FORM_ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// ── Tracking & request info ──────────────────────────────────────────────────

/** At most 80 keys, string values only, each at most 1,000 characters. */
export function sanitizeTracking(input: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (n >= 80) break;
    if (!/^[a-zA-Z0-9_.-]{1,80}$/.test(k)) continue;
    if (v === null || v === undefined) continue;
    const s = typeof v === "string" ? v : typeof v === "number" || typeof v === "boolean" ? String(v) : null;
    if (s === null || s === "") continue;
    out[k] = s.slice(0, 1000);
    n++;
  }
  return out;
}

export function landingPathOf(tracking: Record<string, string>, pageUrl?: string | null): string | null {
  const raw = tracking.landing_page || pageUrl;
  if (!raw) return null;
  try {
    return new URL(raw).pathname.slice(0, 300) || "/";
  } catch {
    return null;
  }
}

export function hasClickIdOf(tracking: Record<string, string>): boolean {
  return ["gclid", "gbraid", "wbraid", "ft_gclid", "ft_gbraid", "ft_wbraid"].some((k) => !!tracking[k]);
}

export function requestInfo(req: Request) {
  const h = req.headers;
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("cf-connecting-ip") ||
    null;
  const decode = (v: string | null) => {
    if (!v) return null;
    try {
      return decodeURIComponent(v).slice(0, 100);
    } catch {
      return v.slice(0, 100);
    }
  };
  return {
    ip: ip ? ip.slice(0, 64) : null,
    country: decode(h.get("x-vercel-ip-country") || h.get("cf-ipcountry")),
    region: decode(h.get("x-vercel-ip-country-region") || h.get("cf-region")),
    city: decode(h.get("x-vercel-ip-city") || h.get("cf-ipcity")),
    userAgent: (h.get("user-agent") || "").slice(0, 1000) || null,
  };
}

// ── Settings ─────────────────────────────────────────────────────────────────

export interface EmailSettings {
  fromName: string;
  fromEmail: string;
  replyTo: string;
  recipients: string; // comma-separated
}

export const DEFAULT_EMAIL_SETTINGS: EmailSettings = {
  fromName: "Insono Leads",
  fromEmail: "noreply@webspecia.in",
  replyTo: "",
  recipients: "",
};

export async function getEmailSettings(): Promise<EmailSettings> {
  const row = await prisma.lfSetting.findUnique({ where: { key: "email" } });
  return { ...DEFAULT_EMAIL_SETTINGS, ...((row?.value as Partial<EmailSettings>) || {}) };
}

export async function saveEmailSettings(s: EmailSettings) {
  await prisma.lfSetting.upsert({
    where: { key: "email" },
    update: { value: s as object },
    create: { key: "email", value: s as object },
  });
}

export function parseEmailList(raw: string | null | undefined): string[] {
  return (raw || "")
    .split(/[,;\s]+/)
    .map((e) => e.trim())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    .slice(0, 20);
}

// ── Admin guard ──────────────────────────────────────────────────────────────

export async function isAdmin(): Promise<boolean> {
  const session = await auth();
  return !!session?.user; // auth() can return an error object (e.g. untrusted host): require a user
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.insonohearing.com").replace(/\/$/, "");
}
