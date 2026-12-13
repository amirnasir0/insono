// Shared lead-form config: types, defaults and server-side validation.
// The browser renderer (public/lf/embed.js) mirrors the validation rules.

export type FieldType =
  | "text"
  | "tel"
  | "email"
  | "number"
  | "textarea"
  | "select"
  | "date"
  | "checkbox";

export interface FormField {
  id: string; // "name" | "phone" | "email" fill lead columns; anything else goes to answers
  type: FieldType;
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[]; // for select
}

export interface ChoiceOption {
  label: string;
  emoji?: string;
  /** Google Ads conversion value when this option is chosen (overrides the form's default; lowest wins). */
  value?: number;
}

export interface ChoiceStep {
  id: string;
  type: "choice";
  title: string;
  subtitle?: string;
  answerId: string; // key the chosen option(s) are stored under
  multi?: boolean;
  buttonText?: string; // Continue button for multi-select
  options: ChoiceOption[];
}

export interface FieldsStep {
  id: string;
  type: "fields";
  title: string;
  subtitle?: string;
  buttonText: string;
  fields: FormField[];
}

export type FormStep = ChoiceStep | FieldsStep;

export interface FormConfig {
  steps: FormStep[];
  button: { text: string; background: string; color: string };
  theme: {
    primary: string;
    text: string;
    background: string;
    radius: number;
    logoUrl?: string;
    heading?: string;
    progress: boolean;
  };
  thankYou: {
    title: string;
    message: string;
    buttonText?: string;
    buttonUrl?: string;
    redirectUrl?: string; // "{name}" is replaced with the URL-encoded name
    redirectDelay?: number; // seconds; 0 = immediately
  };
  privacy: { enabled: boolean; text: string };
  /** Trust elements shown on the full-page form (and inline). Every part is optional. */
  trust: {
    enabled: boolean;
    ratingScore?: string; // "4.9"
    ratingText?: string; // "1,200+ Google reviews"
    points: string[]; // short ticks under the subtitle
    safeNote?: string; // reassurance under the submit button
    stats?: string; // one line under the form
    brands: boolean; // brand logo row
    callNumber?: string; // "Prefer to talk? Call …" (digits with +91)
  };
  tracking: {
    gtmEvent: boolean; // push "lead_submitted" to the dataLayer
    googleAdsId?: string; // "AW-123…": the form sends the conversion straight to Google Ads (no GTM tag needed)
    googleAdsLabel?: string; // conversion label of the Google Ads conversion action
    conversionValue?: number;
    currency?: string;
    metaLead: boolean; // fbq('track','Lead') if the Meta pixel is on the page
  };
  /** Step IDs after which the lead is counted (Google/Meta) and first emailed. Empty = the last step. */
  milestones: { leadStep: string; emailStep: string };
  phoneCountry: "IN";
}

export const DEFAULT_FORM_ID = "default";

export const DEFAULT_PRIVACY_TEXT =
  "By submitting, you agree to be contacted by call, SMS or WhatsApp about your enquiry, and to our Privacy Policy.";

export function defaultFormConfig(): FormConfig {
  return {
    steps: [
      {
        id: "contact",
        type: "fields",
        title: "Book your free hearing test",
        subtitle: "Our audiologist will call you back within 30 minutes.",
        buttonText: "Get a Call Back",
        fields: [
          { id: "name", type: "text", label: "Your name", placeholder: "Full name", required: true },
          { id: "phone", type: "tel", label: "Mobile number", placeholder: "10-digit mobile number", required: true },
        ],
      },
    ],
    button: { text: "Book Free Hearing Test", background: "#023784", color: "#ffffff" },
    theme: {
      primary: "#023784",
      text: "#0f172a",
      background: "#ffffff",
      radius: 14,
      heading: "Insono Hearing",
      progress: true,
    },
    thankYou: {
      title: "Thank you, {name}!",
      message: "Our hearing expert will call you shortly. For a faster reply, chat with us on WhatsApp.",
      buttonText: "Chat on WhatsApp",
      buttonUrl: "https://wa.me/916204260510?text=Hi%2C%20I%20just%20booked%20a%20hearing%20test",
    },
    privacy: { enabled: true, text: DEFAULT_PRIVACY_TEXT },
    trust: {
      enabled: true,
      ratingScore: "4.9",
      ratingText: "1,200+ Google reviews",
      points: ["Certified audiologists", "Free hearing test"],
      safeNote: "Your number is safe with us. No spam, ever.",
      stats: "2,00,000+ patients served across 100+ cities",
      brands: true,
      callNumber: "080 4728 5555",
    },
    tracking: {
      gtmEvent: true,
      googleAdsId: "AW-11508686950",
      googleAdsLabel: "_U99CNWE1poaEObA4u8q",
      conversionValue: 200,
      currency: "INR",
      metaLead: true,
    },
    milestones: { leadStep: "", emailStep: "" },
    phoneCountry: "IN",
  };
}

// ── Milestones: after which step a lead is counted and emailed ───────────────
// All step numbers here are 1-based. embed.js mirrors phoneStepNumber and leadStepNumber.

/** The step that asks for the mobile number (field ID "phone"); 0 if the form has none. */
export function phoneStepNumber(steps: FormStep[]): number {
  return steps.findIndex((s) => s.type === "fields" && s.fields.some((f) => f.id === "phone")) + 1;
}

/** Never before the mobile number: without one there is nobody to call and nothing for Google/Meta to match. */
function milestoneNumber(steps: FormStep[], stepId: string): number {
  const phone = phoneStepNumber(steps);
  const chosen = steps.findIndex((s) => s.id === stepId) + 1;
  if (!stepId || !chosen || !phone) return steps.length;
  return Math.max(chosen, phone);
}

/** The lead is counted (Google conversion, Meta Lead, reports) once this step is done. */
export const leadStepNumber = (c: Pick<FormConfig, "steps" | "milestones">) => milestoneNumber(c.steps, c.milestones.leadStep);

/** The first lead email goes out once this step is done. */
export const emailStepNumber = (c: Pick<FormConfig, "steps" | "milestones">) => milestoneNumber(c.steps, c.milestones.emailStep);

function normalizeMilestones(input: unknown, steps: FormStep[]): FormConfig["milestones"] {
  const m = (input && typeof input === "object" ? input : {}) as Partial<FormConfig["milestones"]>;
  const clean = (id: unknown) => {
    const n = milestoneNumber(steps, typeof id === "string" ? id : "");
    return n >= steps.length ? "" : steps[n - 1].id; // "" keeps meaning "last" when steps are added later
  };
  return { leadStep: clean(m.leadStep), emailStep: clean(m.emailStep) };
}

// ── Normalisation & validation ───────────────────────────────────────────────

/** Indian mobile: 10 digits starting 6–9. Accepts spaces, +91, 91 or a leading 0. Returns +91XXXXXXXXXX or null. */
export function normalizeIndianMobile(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(raw: unknown): boolean {
  return typeof raw === "string" && raw.length <= 254 && EMAIL_RE.test(raw.trim());
}

function isEmpty(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === "string") return v.trim() === "";
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === "boolean") return v === false;
  return false;
}

export interface ValidationResult {
  errors: Record<string, string>;
  name: string | null;
  phone: string | null;
  email: string | null;
  answers: Record<string, unknown>; // cleaned answers (phone normalised)
}

/** Validate answers against every given step (server-side). */
export function validateAnswers(config: Pick<FormConfig, "steps">, input: Record<string, unknown>): ValidationResult {
  const errors: Record<string, string> = {};
  const answers: Record<string, unknown> = {};

  for (const step of config.steps) {
    if (step.type === "choice") {
      const v = input[step.answerId];
      if (isEmpty(v)) {
        errors[step.answerId] = "Please choose an option.";
      } else {
        answers[step.answerId] = cleanValue(v);
      }
      continue;
    }
    for (const field of step.fields) {
      const v = input[field.id];
      if (isEmpty(v)) {
        if (field.required) errors[field.id] = `Please enter ${field.label.toLowerCase()}.`;
        continue;
      }
      if (field.type === "tel" || field.id === "phone") {
        const phone = normalizeIndianMobile(String(v));
        if (!phone) {
          errors[field.id] = "Please enter a valid 10-digit mobile number.";
          continue;
        }
        answers[field.id] = phone;
      } else if (field.type === "email" || field.id === "email") {
        if (!isValidEmail(v)) {
          errors[field.id] = "Please enter a valid email address.";
          continue;
        }
        answers[field.id] = String(v).trim().toLowerCase();
      } else {
        answers[field.id] = cleanValue(v);
      }
    }
  }

  return {
    errors,
    name: typeof answers.name === "string" ? answers.name : null,
    phone: typeof answers.phone === "string" ? answers.phone : null,
    email: typeof answers.email === "string" ? answers.email : null,
    answers,
  };
}

/** Keep answer values small and of simple types. */
export function cleanValue(v: unknown): unknown {
  if (typeof v === "string") return v.trim().slice(0, 2000);
  if (typeof v === "number" || typeof v === "boolean") return v;
  if (Array.isArray(v)) return v.slice(0, 50).map((x) => String(x).slice(0, 200));
  return String(v).slice(0, 2000);
}

/** Sanitise partial answers sent with "save" (no required-field checks). */
export function cleanPartialAnswers(input: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (n++ >= 60) break;
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(k)) continue;
    out[k] = cleanValue(v);
  }
  return out;
}

/** Field/option labels for every answer key, for email and CSV. */
export function answerLabels(config: FormConfig): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const step of config.steps) {
    if (step.type === "choice") labels[step.answerId] = step.title;
    else for (const f of step.fields) labels[f.id] = f.label;
  }
  return labels;
}

/** Make an admin-supplied config safe and complete (fills missing parts with defaults). */
export function normalizeConfig(input: unknown): FormConfig {
  const d = defaultFormConfig();
  const c = (input && typeof input === "object" ? input : {}) as Partial<FormConfig>;
  const steps = (Array.isArray(c.steps) && c.steps.length > 0 ? c.steps : d.steps).slice(0, 20) as FormStep[];
  return {
    steps,
    button: { ...d.button, ...(c.button || {}) },
    theme: { ...d.theme, ...(c.theme || {}) },
    thankYou: { ...d.thankYou, ...(c.thankYou || {}) },
    privacy: { ...d.privacy, ...(c.privacy || {}) },
    trust: normalizeTrust(c.trust, d.trust),
    tracking: normalizeTracking({ ...d.tracking, ...(c.tracking || {}) }),
    milestones: normalizeMilestones(c.milestones, steps),
    phoneCountry: "IN",
  };
}

function normalizeTrust(input: unknown, d: FormConfig["trust"]): FormConfig["trust"] {
  const t = { ...d, ...(input && typeof input === "object" ? (input as Partial<FormConfig["trust"]>) : {}) };
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return {
    enabled: t.enabled !== false,
    ratingScore: str(t.ratingScore, 6),
    ratingText: str(t.ratingText, 60),
    points: (Array.isArray(t.points) ? t.points : []).map((p) => str(p, 40)).filter(Boolean).slice(0, 4),
    safeNote: str(t.safeNote, 120),
    stats: str(t.stats, 100),
    brands: t.brands !== false,
    callNumber: str(t.callNumber, 20).replace(/[^\d+ ]/g, ""),
  };
}

function normalizeTracking(t: FormConfig["tracking"]): FormConfig["tracking"] {
  const id = String(t.googleAdsId || "").trim().toUpperCase();
  const label = String(t.googleAdsLabel || "").trim();
  return {
    ...t,
    googleAdsId: /^AW-\d{6,15}$/.test(id) ? id : "",
    googleAdsLabel: /^[A-Za-z0-9_-]{4,64}$/.test(label) ? label : "",
    conversionValue: Math.max(0, Number(t.conversionValue) || 0),
    currency: /^[A-Z]{3}$/.test(String(t.currency || "")) ? t.currency : "INR",
  };
}
