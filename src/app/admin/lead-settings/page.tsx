"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

interface EmailSettings {
  fromName: string;
  fromEmail: string;
  replyTo: string;
  recipients: string;
}

export default function LeadSettingsPage() {
  const [email, setEmail] = useState<EmailSettings | null>(null);
  const [resendConfigured, setResendConfigured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/lf/settings")
      .then((r) => r.json())
      .then((d) => { setEmail(d.email); setResendConfigured(d.resendConfigured); });
  }, []);

  async function save() {
    if (!email) return;
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/admin/lf/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) { setEmail(d.email); setMessage({ ok: true, text: "Saved." }); }
    else setMessage({ ok: false, text: d.error || "Could not save." });
  }

  async function sendTest() {
    setTesting(true);
    setMessage(null);
    const res = await fetch("/api/admin/lf/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: testTo }),
    });
    const d = await res.json();
    setTesting(false);
    setMessage(res.ok ? { ok: true, text: `Test email sent to ${d.to.join(", ")}.` } : { ok: false, text: d.error || "Could not send." });
  }

  if (!email) return <div className="flex justify-center py-24"><Loader2 className="animate-spin text-gray-400" size={28} /></div>;

  const input = "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm";
  const set = (k: keyof EmailSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setEmail({ ...email, [k]: e.target.value });

  return (
    <div className="p-6 lg:p-8 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800">Lead email settings</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">
        Every completed lead is emailed to these recipients (a form can override them in its Delivery tab). Emails are sent with Resend.
      </p>

      {!resendConfigured && (
        <div className="bg-amber-50 text-amber-800 rounded-xl p-4 text-sm mb-6">
          <strong>RESEND_API_KEY</strong> is not set on the server, so lead emails will be skipped until it is added.
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Send leads to</label>
          <textarea className={input} rows={2} value={email.recipients} onChange={set("recipients")} placeholder="sales@example.com, owner@example.com" />
          <p className="text-xs text-gray-400 mt-1">Separate several addresses with commas.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">From name</label>
            <input className={input} value={email.fromName} onChange={set("fromName")} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">From email</label>
            <input className={input} value={email.fromEmail} onChange={set("fromEmail")} />
            <p className="text-xs text-gray-400 mt-1">Its domain must be verified in Resend.</p>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Reply-to (optional)</label>
          <input className={input} value={email.replyTo} onChange={set("replyTo")} placeholder="Where replies to lead emails should go" />
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#023784] text-white text-sm font-medium hover:bg-[#012d66] disabled:opacity-60"
        >
          {saving && <Loader2 size={15} className="animate-spin" />} Save settings
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mt-6">
        <h2 className="font-semibold text-gray-800 mb-1">Send a test email</h2>
        <p className="text-sm text-gray-500 mb-4">Sends a sample lead using the saved settings. Leave the address empty to use the recipients above.</p>
        <div className="flex flex-wrap gap-3">
          <input className={`${input} flex-1 min-w-[200px]`} value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com (optional)" />
          <button
            onClick={sendTest}
            disabled={testing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#023784] text-[#023784] text-sm font-medium hover:bg-blue-50 disabled:opacity-60"
          >
            {testing ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send test email
          </button>
        </div>
      </div>

      {message && (
        <div className={`mt-4 rounded-xl p-3 text-sm flex items-center gap-2 ${message.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {message.ok && <CheckCircle2 size={16} />} {message.text}
        </div>
      )}
    </div>
  );
}
