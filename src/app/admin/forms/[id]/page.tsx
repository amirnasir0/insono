"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { ArrowDown, ArrowLeft, ArrowUp, Check, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import {
  emailStepNumber, leadStepNumber, phoneStepNumber,
  type ChoiceStep, type FieldType, type FieldsStep, type FormConfig, type FormField, type FormStep,
} from "@/lib/leadforms/config";

interface FormRecord {
  id: string;
  name: string;
  status: string;
  isDefault: boolean;
  config: FormConfig;
  notifyEmails: string | null;
  webhookUrl: string | null;
}

const TABS = ["Steps", "Trust", "Button", "Theme", "Thank you", "Tracking", "Delivery", "Embed code"] as const;
type Tab = (typeof TABS)[number];

const FIELD_TYPES: FieldType[] = ["text", "tel", "email", "number", "textarea", "select", "date", "checkbox"];
const rid = () => Math.random().toString(36).slice(2, 8);

const input = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white";
const label = "block text-xs font-semibold text-gray-600 mb-1";

export default function FormBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [form, setForm] = useState<FormRecord | null>(null);
  const [saved, setSaved] = useState<string>("");
  const [tab, setTab] = useState<Tab>("Steps");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [embedReady, setEmbedReady] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewApi = useRef<{ update: (d: { id: string; name: string; config: FormConfig }) => void } | null>(null);

  useEffect(() => {
    fetch(`/api/admin/lf/forms/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Form not found"))))
      .then((f: FormRecord) => { setForm(f); setSaved(JSON.stringify(f)); })
      .catch((e) => setMsg({ ok: false, text: e.message }));
  }, [id]);

  // The embed may already be on the page from an earlier visit to the builder.
  useEffect(() => { if (window.LeadForm) setEmbedReady(true); }, []);

  const dirty = !!form && JSON.stringify(form) !== saved;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Live preview with the real renderer
  useEffect(() => {
    if (!form || !embedReady || !previewRef.current || !window.LeadForm) return;
    const design = { id: form.id, name: form.name, config: form.config };
    if (!previewApi.current) previewApi.current = window.LeadForm.preview(previewRef.current, design);
    else previewApi.current.update(design);
  }, [form, embedReady]);

  const setConfig = useCallback((fn: (c: FormConfig) => void) => {
    setForm((f) => {
      if (!f) return f;
      const config = structuredClone(f.config);
      fn(config);
      return { ...f, config };
    });
  }, []);

  async function save() {
    if (!form) return;
    setSaving(true);
    setMsg(null);
    const res = await fetch(`/api/admin/lf/forms/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) { setMsg({ ok: false, text: d.error || "Could not save." }); return; }
    setForm(d);
    setSaved(JSON.stringify(d));
    setMsg({ ok: true, text: "Saved. Live on the site within about a minute." });
  }

  if (!form) {
    return (
      <div className="p-8">
        {msg ? <div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm">{msg.text}</div> : <Loader2 className="animate-spin text-gray-400" />}
      </div>
    );
  }

  const c = form.config;

  return (
    <div className="p-6 lg:p-8">
      <Script src="/lf/embed.js" strategy="afterInteractive" onLoad={() => setEmbedReady(true)} />

      <Link href="/admin/forms" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#023784] mb-4">
        <ArrowLeft size={15} /> All forms
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex-1 min-w-[260px]">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="text-2xl font-bold text-gray-800 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-[#023784] outline-none w-full"
          />
          <div className="text-xs text-gray-400 mt-1">ID <code>{form.id}</code>{form.isDefault && " · the site's default form"}</div>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={form.status === "active"} onChange={(e) => setForm({ ...form, status: e.target.checked ? "active" : "paused" })} />
            Active
          </label>
          {dirty && <span className="text-xs font-medium text-amber-600">Unsaved changes</span>}
          <button
            onClick={save}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#023784] text-white text-sm font-medium hover:bg-[#012d66] disabled:opacity-50"
          >
            {saving && <Loader2 size={15} className="animate-spin" />} Save
          </button>
        </div>
      </div>

      {msg && <div className={`rounded-xl p-3 text-sm mb-4 ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</div>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          <div className="flex flex-wrap gap-1 mb-4 border-b border-gray-200">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-2 text-sm font-medium -mb-px border-b-2 ${tab === t ? "border-[#023784] text-[#023784]" : "border-transparent text-gray-500 hover:text-gray-800"}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            {tab === "Steps" && (
              <div className="space-y-6">
                <MilestonesEditor config={c} setConfig={setConfig} />
                <StepsEditor steps={c.steps} leadStep={leadStepNumber(c)} emailStep={emailStepNumber(c)} setConfig={setConfig} />
              </div>
            )}

            {tab === "Trust" && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">
                  Shown on the full-page form (not on inline forms). Only use claims you can back up: they appear in your ads&apos; landing experience. Leave a box empty to hide it.
                </p>
                <Toggle label="Show trust elements" checked={c.trust.enabled} onChange={(v) => setConfig((x) => { x.trust.enabled = v; })} />
                <div className="grid grid-cols-[110px_1fr] gap-4">
                  <Field label="Google rating"><input className={input} value={c.trust.ratingScore || ""} onChange={(e) => setConfig((x) => { x.trust.ratingScore = e.target.value; })} placeholder="4.9" /></Field>
                  <Field label="Next to the rating"><input className={input} value={c.trust.ratingText || ""} onChange={(e) => setConfig((x) => { x.trust.ratingText = e.target.value; })} placeholder="1,200+ Google reviews" /></Field>
                </div>
                <Field label="Ticks under the subtitle (one per line, up to 4, keep them short)">
                  <textarea className={input} rows={4} value={c.trust.points.join("\n")} onChange={(e) => setConfig((x) => { x.trust.points = e.target.value.split("\n").slice(0, 4); })} />
                </Field>
                <Field label="Reassurance under the button (on the step that asks for the mobile number)">
                  <input className={input} value={c.trust.safeNote || ""} onChange={(e) => setConfig((x) => { x.trust.safeNote = e.target.value; })} placeholder="Your number is safe with us. No spam, ever." />
                </Field>
                <Field label="Line under the form">
                  <input className={input} value={c.trust.stats || ""} onChange={(e) => setConfig((x) => { x.trust.stats = e.target.value; })} placeholder="2,00,000+ patients served across 100+ cities" />
                  <p className="text-xs text-gray-400 mt-1">Shown only when the brand logos are off. With logos on, the form shows &ldquo;Authorised partner of&rdquo; + the scrolling logos.</p>
                </Field>
                <Toggle label="Show brand logos (Signia, Phonak, Widex, Oticon, ReSound, Starkey)" checked={c.trust.brands} onChange={(v) => setConfig((x) => { x.trust.brands = v; })} />
                <Field label='"Prefer to talk? Call …" number (empty = hide)'>
                  <input className={input} value={c.trust.callNumber || ""} onChange={(e) => setConfig((x) => { x.trust.callNumber = e.target.value; })} placeholder="080 4728 5555" />
                </Field>
              </div>
            )}

            {tab === "Button" && (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">Used by <code>&lt;div data-leadform=&quot;{form.id}&quot;&gt;</code>, which draws a ready-made button.</p>
                <Field label="Button text"><input className={input} value={c.button.text} onChange={(e) => setConfig((x) => { x.button.text = e.target.value; })} /></Field>
                <div className="grid grid-cols-2 gap-4">
                  <ColorField label="Background" value={c.button.background} onChange={(v) => setConfig((x) => { x.button.background = v; })} />
                  <ColorField label="Text colour" value={c.button.color} onChange={(v) => setConfig((x) => { x.button.color = v; })} />
                </div>
              </div>
            )}

            {tab === "Theme" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <ColorField label="Primary" value={c.theme.primary} onChange={(v) => setConfig((x) => { x.theme.primary = v; })} />
                  <ColorField label="Text" value={c.theme.text} onChange={(v) => setConfig((x) => { x.theme.text = v; })} />
                  <ColorField label="Background" value={c.theme.background} onChange={(v) => setConfig((x) => { x.theme.background = v; })} />
                </div>
                <Field label={`Corner radius: ${c.theme.radius}px`}>
                  <input type="range" min={0} max={28} value={c.theme.radius} onChange={(e) => setConfig((x) => { x.theme.radius = Number(e.target.value); })} className="w-full" />
                </Field>
                <Field label="Small heading above every step (optional)"><input className={input} value={c.theme.heading || ""} onChange={(e) => setConfig((x) => { x.theme.heading = e.target.value; })} placeholder="e.g. Insono Hearing" /></Field>
                <Field label="Logo URL (optional)"><input className={input} value={c.theme.logoUrl || ""} onChange={(e) => setConfig((x) => { x.theme.logoUrl = e.target.value; })} placeholder="https://… or /logo.webp" /></Field>
                <Toggle label="Show progress bar (forms with more than one step)" checked={c.theme.progress} onChange={(v) => setConfig((x) => { x.theme.progress = v; })} />
              </div>
            )}

            {tab === "Thank you" && (
              <div className="space-y-4">
                <Field label="Title ({name} = the visitor's first name)"><input className={input} value={c.thankYou.title} onChange={(e) => setConfig((x) => { x.thankYou.title = e.target.value; })} /></Field>
                <Field label="Message"><textarea className={input} rows={3} value={c.thankYou.message} onChange={(e) => setConfig((x) => { x.thankYou.message = e.target.value; })} /></Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Button text (optional)"><input className={input} value={c.thankYou.buttonText || ""} onChange={(e) => setConfig((x) => { x.thankYou.buttonText = e.target.value; })} placeholder="Chat on WhatsApp" /></Field>
                  <Field label="Button link"><input className={input} value={c.thankYou.buttonUrl || ""} onChange={(e) => setConfig((x) => { x.thankYou.buttonUrl = e.target.value; })} placeholder="https://wa.me/91…" /></Field>
                </div>
                <div className="grid grid-cols-[1fr_140px] gap-4">
                  <Field label="Redirect to (optional, {name} allowed)"><input className={input} value={c.thankYou.redirectUrl || ""} onChange={(e) => setConfig((x) => { x.thankYou.redirectUrl = e.target.value; })} placeholder="/request-received" /></Field>
                  <Field label="After (seconds)"><input type="number" min={0} max={60} className={input} value={c.thankYou.redirectDelay ?? 0} onChange={(e) => setConfig((x) => { x.thankYou.redirectDelay = Number(e.target.value); })} /></Field>
                </div>
                <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2.5">
                  The conversion is counted when the lead is saved, before any redirect, so you can redirect anywhere. For a thank-you page use{" "}
                  <code>/request-received</code>. Not <code>/thankyou</code>: GTM counts a conversion there for the Zoho forms, so the lead would be counted twice.
                </p>
                <hr className="border-gray-100" />
                <Toggle label="Show privacy note (on the step that asks for the mobile number)" checked={c.privacy.enabled} onChange={(v) => setConfig((x) => { x.privacy.enabled = v; })} />
                <Field label='Privacy note ("Privacy Policy" becomes a link to /privacy-policy)'>
                  <textarea className={input} rows={2} value={c.privacy.text} onChange={(e) => setConfig((x) => { x.privacy.text = e.target.value; })} />
                </Field>
              </div>
            )}

            {tab === "Tracking" && (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Every lead is sent <strong>straight to Google Ads</strong> by the form itself, with enhanced-conversion data (hashed mobile,
                  email and name). No GTM tag is needed. It fires once per lead, only after the lead is saved. This form counts a lead after{" "}
                  <strong>step {leadStepNumber(c)} of {c.steps.length}</strong>;{" "}
                  <button type="button" onClick={() => setTab("Steps")} className="text-[#023784] underline">change the step</button>.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Google Ads conversion ID"><input className={input} value={c.tracking.googleAdsId || ""} onChange={(e) => setConfig((x) => { x.tracking.googleAdsId = e.target.value; })} placeholder="AW-11508686950" /></Field>
                  <Field label="Conversion label"><input className={input} value={c.tracking.googleAdsLabel || ""} onChange={(e) => setConfig((x) => { x.tracking.googleAdsLabel = e.target.value; })} placeholder="from Google Ads → Conversions → Tag setup" /></Field>
                </div>
                <p className="text-xs text-gray-500">Leave either box empty to stop sending to Google Ads.</p>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Conversion value"><input type="number" min={0} className={input} value={c.tracking.conversionValue ?? 0} onChange={(e) => setConfig((x) => { x.tracking.conversionValue = Number(e.target.value); })} /></Field>
                  <Field label="Currency"><input className={input} value={c.tracking.currency || "INR"} onChange={(e) => setConfig((x) => { x.tracking.currency = e.target.value.toUpperCase().slice(0, 3); })} /></Field>
                </div>
                <Toggle label="Send a Meta pixel Lead event (if the pixel is on the page)" checked={c.tracking.metaLead} onChange={(v) => setConfig((x) => { x.tracking.metaLead = v; })} />
                <Toggle
                  label='Also push a "lead_submitted" event to the dataLayer (for GA4 or other GTM tags)'
                  checked={c.tracking.gtmEvent}
                  onChange={(v) => setConfig((x) => { x.tracking.gtmEvent = v; })}
                />
                <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2.5">
                  Don&apos;t also add a Google Ads conversion tag for <code>lead_submitted</code> in GTM: the form already sends it.
                </p>
              </div>
            )}

            {tab === "Delivery" && (
              <div className="space-y-4">
                <Field label="Email this form's leads to (optional)">
                  <input className={input} value={form.notifyEmails || ""} onChange={(e) => setForm({ ...form, notifyEmails: e.target.value })} placeholder="Leave empty to use the recipients in Lead Email Settings" />
                </Field>
                <Field label="Webhook URL (optional)">
                  <input className={input} value={form.webhookUrl || ""} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} placeholder="https://…" />
                </Field>
                <p className="text-xs text-gray-400">Webhook sending is part of phase 2. The URL is saved now and used once that ships.</p>
              </div>
            )}

            {tab === "Embed code" && <EmbedCode id={form.id} />}
          </div>
        </div>

        <div className="xl:sticky xl:top-6 h-fit">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Live preview</p>
          <div className="bg-gray-100 rounded-2xl p-4 min-h-[300px]">
            {!embedReady && <Loader2 className="animate-spin text-gray-400 mx-auto mt-16" />}
            <div ref={previewRef} />
          </div>
          <p className="text-xs text-gray-400 mt-2">The preview sends nothing to the server.</p>
        </div>
      </div>
    </div>
  );
}

// ── When a lead is counted and emailed ───────────────────────────────────────

function MilestonesEditor({ config: c, setConfig }: { config: FormConfig; setConfig: (fn: (c: FormConfig) => void) => void }) {
  const { steps } = c;
  const last = steps.length;
  const phone = phoneStepNumber(steps);
  const phoneField = phone ? (steps[phone - 1] as FieldsStep).fields.find((f) => f.id === "phone") : undefined;
  const lead = leadStepNumber(c);
  const ignoredValues = steps.some((s, i) => i >= lead && s.type === "choice" && s.options.some((o) => typeof o.value === "number"));

  const picker = (key: "leadStep" | "emailStep", current: number) => (
    <select
      className={input}
      value={current}
      disabled={last === 1 || !phone}
      onChange={(e) => setConfig((x) => {
        const n = Number(e.target.value);
        x.milestones[key] = n >= x.steps.length ? "" : x.steps[n - 1].id;
      })}
    >
      {steps.map((s, i) => {
        const n = i + 1;
        if (n !== last && (!phone || n < phone)) return null;
        return <option key={s.id} value={n}>{n === last ? `Step ${n} (last): ${s.title}` : `Step ${n}: ${s.title}`}</option>;
      })}
    </select>
  );

  return (
    <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 space-y-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={label}>Count the lead after (Google conversion + Meta Lead)</span>{picker("leadStep", lead)}</label>
        <label className="block"><span className={label}>Email the lead after</span>{picker("emailStep", emailStepNumber(c))}</label>
      </div>
      <p className="text-xs text-gray-500">
        {!phone
          ? <>To choose an earlier step, add a field with the ID <code>phone</code>.</>
          : "Steps before the mobile number can't be chosen. Each lead is counted once. If the email goes out before the last step, a second one with all the answers follows when the visitor finishes."}
      </p>
      {phoneField && !phoneField.required && (lead < last || emailStepNumber(c) < last) && (
        <p className="text-xs text-amber-700">The mobile number is optional here. Visitors who skip it are only counted and emailed if they finish the form.</p>
      )}
      {ignoredValues && (
        <p className="text-xs text-amber-700">₹ values on options after step {lead} are ignored, because the lead has already been counted by then.</p>
      )}
    </div>
  );
}

// ── Steps editor ─────────────────────────────────────────────────────────────

function StepsEditor({ steps, leadStep, emailStep, setConfig }: { steps: FormStep[]; leadStep: number; emailStep: number; setConfig: (fn: (c: FormConfig) => void) => void }) {
  const move = (i: number, d: number) =>
    setConfig((c) => { const [s] = c.steps.splice(i, 1); c.steps.splice(i + d, 0, s); });

  return (
    <div className="space-y-4">
      {steps.map((step, i) => (
        <div key={step.id} className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-700">
              Step {i + 1}
              {leadStep === i + 1 && <span className="text-[11px] font-medium bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Lead counted after this</span>}
              {emailStep === i + 1 && <span className="text-[11px] font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Email after this</span>}
            </span>
            <div className="flex items-center gap-1">
              <select
                className="border border-gray-200 rounded-lg px-2 py-1 text-xs"
                value={step.type}
                onChange={(e) => setConfig((c) => {
                  const cur = c.steps[i];
                  c.steps[i] = e.target.value === "choice"
                    ? { id: cur.id, type: "choice", title: cur.title, subtitle: cur.subtitle, answerId: `q_${rid()}`, options: [{ label: "Option 1" }, { label: "Option 2" }] }
                    : { id: cur.id, type: "fields", title: cur.title, subtitle: cur.subtitle, buttonText: "Continue", fields: [{ id: "name", type: "text", label: "Your name", required: true }] };
                })}
              >
                <option value="fields">Questions (fields)</option>
                <option value="choice">Multiple choice</option>
              </select>
              <IconBtn title="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></IconBtn>
              <IconBtn title="Move down" disabled={i === steps.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></IconBtn>
              <IconBtn title="Delete step" disabled={steps.length === 1} onClick={() => setConfig((c) => { c.steps.splice(i, 1); })} danger><Trash2 size={14} /></IconBtn>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 mb-3">
            <Field label="Title"><input className={input} value={step.title} onChange={(e) => setConfig((c) => { c.steps[i].title = e.target.value; })} /></Field>
            <Field label="Subtitle (optional)"><input className={input} value={step.subtitle || ""} onChange={(e) => setConfig((c) => { c.steps[i].subtitle = e.target.value; })} /></Field>
          </div>

          {step.type === "choice" ? <ChoiceEditor step={step} i={i} setConfig={setConfig} /> : <FieldsEditor step={step} i={i} setConfig={setConfig} />}
        </div>
      ))}

      <button
        onClick={() => setConfig((c) => {
          c.steps.push({ id: `s_${rid()}`, type: "choice", title: "Who is this for?", answerId: `q_${rid()}`, options: [{ label: "Myself", emoji: "🙋" }, { label: "A family member", emoji: "👪" }] });
        })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#023784] hover:underline"
      >
        <Plus size={15} /> Add step
      </button>
      <p className="text-xs text-gray-400">
        Field IDs <code>name</code>, <code>phone</code> and <code>email</code> fill the lead&apos;s name, phone and email. Phone numbers must be valid Indian mobiles.
      </p>
    </div>
  );
}

function ChoiceEditor({ step, i, setConfig }: { step: ChoiceStep; i: number; setConfig: (fn: (c: FormConfig) => void) => void }) {
  const s = (c: FormConfig) => c.steps[i] as ChoiceStep;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Answer ID"><input className={input} value={step.answerId} onChange={(e) => setConfig((c) => { s(c).answerId = e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""); })} /></Field>
        <div className="flex items-end pb-2"><Toggle label="Allow several answers" checked={!!step.multi} onChange={(v) => setConfig((c) => { s(c).multi = v; })} /></div>
        {step.multi && <Field label="Continue button"><input className={input} value={step.buttonText || "Continue"} onChange={(e) => setConfig((c) => { s(c).buttonText = e.target.value; })} /></Field>}
      </div>
      <div className="space-y-2">
        {step.options.map((o, k) => (
          <div key={k} className="flex gap-2">
            <input className={`${input} w-16 text-center`} value={o.emoji || ""} placeholder="🙂" onChange={(e) => setConfig((c) => { s(c).options[k].emoji = e.target.value; })} />
            <input className={input} value={o.label} onChange={(e) => setConfig((c) => { s(c).options[k].label = e.target.value; })} />
            <input
              className={`${input} w-24`}
              type="number"
              min={0}
              title="Google Ads conversion value when this option is chosen. Empty = the form's default value."
              placeholder="₹ value"
              value={o.value ?? ""}
              onChange={(e) => setConfig((c) => {
                const v = e.target.value.trim();
                if (v === "" || !(Number(v) >= 0)) delete s(c).options[k].value;
                else s(c).options[k].value = Number(v);
              })}
            />
            <IconBtn title="Remove option" disabled={step.options.length <= 1} onClick={() => setConfig((c) => { s(c).options.splice(k, 1); })} danger><Trash2 size={14} /></IconBtn>
          </div>
        ))}
        <button onClick={() => setConfig((c) => { s(c).options.push({ label: `Option ${step.options.length + 1}` }); })} className="inline-flex items-center gap-1 text-xs font-medium text-[#023784] hover:underline">
          <Plus size={13} /> Add option
        </button>
      </div>
    </div>
  );
}

function FieldsEditor({ step, i, setConfig }: { step: FieldsStep; i: number; setConfig: (fn: (c: FormConfig) => void) => void }) {
  const s = (c: FormConfig) => c.steps[i] as FieldsStep;
  const setField = (k: number, fn: (f: FormField) => void) => setConfig((c) => fn(s(c).fields[k]));
  return (
    <div className="space-y-3">
      {step.fields.map((f, k) => (
        <div key={k} className="bg-gray-50 rounded-lg p-3 grid gap-2 sm:grid-cols-[110px_1fr_1fr_110px_auto] items-end">
          <Field label="Field ID"><input className={input} value={f.id} onChange={(e) => setField(k, (x) => { x.id = e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""); })} /></Field>
          <Field label="Label"><input className={input} value={f.label} onChange={(e) => setField(k, (x) => { x.label = e.target.value; })} /></Field>
          <Field label="Placeholder"><input className={input} value={f.placeholder || ""} onChange={(e) => setField(k, (x) => { x.placeholder = e.target.value; })} /></Field>
          <Field label="Type">
            <select className={input} value={f.type} onChange={(e) => setField(k, (x) => { x.type = e.target.value as FieldType; })}>
              {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <div className="flex items-center gap-1 pb-1.5">
            <label className="inline-flex items-center gap-1 text-xs text-gray-600 mr-1">
              <input type="checkbox" checked={!!f.required} onChange={(e) => setField(k, (x) => { x.required = e.target.checked; })} /> Required
            </label>
            <IconBtn title="Move up" disabled={k === 0} onClick={() => setConfig((c) => { const [x] = s(c).fields.splice(k, 1); s(c).fields.splice(k - 1, 0, x); })}><ArrowUp size={13} /></IconBtn>
            <IconBtn title="Remove field" disabled={step.fields.length <= 1} onClick={() => setConfig((c) => { s(c).fields.splice(k, 1); })} danger><Trash2 size={13} /></IconBtn>
          </div>
          {f.type === "select" && (
            <div className="sm:col-span-5">
              <Field label="Options (comma-separated)">
                <input className={input} value={(f.options || []).join(", ")} onChange={(e) => setField(k, (x) => { x.options = e.target.value.split(",").map((o) => o.trim()).filter(Boolean); })} />
              </Field>
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <button onClick={() => setConfig((c) => { s(c).fields.push({ id: `f_${rid()}`, type: "text", label: "New question" }); })} className="inline-flex items-center gap-1 text-xs font-medium text-[#023784] hover:underline">
          <Plus size={13} /> Add field
        </button>
        <div className="w-56"><Field label="Button text"><input className={input} value={step.buttonText} onChange={(e) => setConfig((c) => { s(c).buttonText = e.target.value; })} /></Field></div>
      </div>
    </div>
  );
}

// ── Small UI helpers ─────────────────────────────────────────────────────────

function Field({ label: text, children }: { label: string; children: React.ReactNode }) {
  return <div><span className={label}>{text}</span>{children}</div>;
}

function ColorField({ label: text, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={text}>
      <div className="flex items-center gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="w-10 h-9 rounded border border-gray-200" />
        <input className={input} value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </Field>
  );
}

function Toggle({ label: text, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-gray-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {text}
    </label>
  );
}

function IconBtn({ children, onClick, disabled, title, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; title: string; danger?: boolean }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} disabled={disabled}
      className={`p-1.5 rounded-md disabled:opacity-30 ${danger ? "text-red-500 hover:bg-red-50" : "text-gray-500 hover:bg-gray-100"}`}>
      {children}
    </button>
  );
}

function EmbedCode({ id }: { id: string }) {
  const snippets = [
    { title: "Turn any link or button into a CTA", code: `<a href="#" data-leadform-open="${id}" data-leadform-cta="hero">Book free hearing test</a>` },
    { title: "In React / Next.js pages", code: `<button type="button" data-leadform-open="${id}" data-leadform-cta="pricing-card">Get price list</button>` },
    { title: "A ready-made styled button", code: `<div data-leadform="${id}"></div>` },
    { title: "The form inline on the page", code: `<div data-leadform-inline="${id}"></div>` },
    { title: "From JavaScript", code: `window.LeadForm.open("${id}", { cta: "sticky-bar" });` },
    { title: "On another website (the script is already on every page of this site)", code: `<script src="https://www.insonohearing.com/lf/embed.js" async data-prefetch="${id}"></script>` },
  ];
  return (
    <div className="space-y-4">
      {snippets.map((s) => <Snippet key={s.title} title={s.title} code={s.code} />)}
      <p className="text-xs text-gray-500">
        Optional attributes: <code>data-leadform-cta</code> names the CTA in reports (otherwise its text is used),{" "}
        <code>data-leadform-cta-prefix</code> on a parent adds a page name, and <code>data-leadform-redirect</code> overrides the thank-you redirect.
      </p>
    </div>
  );
}

function Snippet({ title, code }: { title: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="text-xs font-semibold text-gray-600 mb-1">{title}</p>
      <div className="flex items-start gap-2 bg-gray-900 text-gray-100 rounded-lg p-3">
        <code className="text-xs break-all flex-1">{code}</code>
        <button
          onClick={() => { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="text-gray-400 hover:text-white" title="Copy" aria-label="Copy"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
      </div>
    </div>
  );
}
