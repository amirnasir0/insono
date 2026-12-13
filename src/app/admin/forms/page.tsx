"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Loader2, Pencil, PlusCircle, Trash2 } from "lucide-react";
import { RANGE_TABS, rangeFor, type RangeKey } from "@/components/admin/leadforms/dates";

interface FormRow {
  id: string;
  name: string;
  status: string;
  isDefault: boolean;
  impressions: number;
  clicks: number;
  uniqueOpeners: number;
  partial: number;
  leads: number;
  conversionRate: number;
}

export default function AdminFormsPage() {
  const router = useRouter();
  const [range, setRange] = useState<Exclude<RangeKey, "custom">>("30d");
  const [forms, setForms] = useState<FormRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newId, setNewId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const { from, to } = rangeFor(range);
    const q = new URLSearchParams();
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    fetch(`/api/admin/lf/forms?${q}`)
      .then((r) => r.json())
      .then((d) => setForms(Array.isArray(d) ? d : []))
      .catch(() => setForms([]));
  }, [range]);

  useEffect(() => { load(); }, [load]);

  async function create(body: Record<string, string>) {
    setError("");
    const res = await fetch("/api/admin/lf/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) { setError(d.error || "Could not create the form."); return null; }
    return d as { id: string };
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy("new");
    const f = await create({ name: newName, id: newId });
    setBusy(null);
    if (f) router.push(`/admin/forms/${f.id}`);
  }

  async function handleDuplicate(id: string) {
    setBusy(id);
    const f = await create({ fromId: id });
    setBusy(null);
    if (f) router.push(`/admin/forms/${f.id}`);
  }

  async function handleDelete(f: FormRow) {
    if (!confirm(`Delete the form "${f.name}"? Its leads are kept. CTAs that still point to "${f.id}" will stop working.`)) return;
    setBusy(f.id);
    const res = await fetch(`/api/admin/lf/forms/${f.id}`, { method: "DELETE" });
    setBusy(null);
    if (res.ok) load();
    else setError((await res.json()).error || "Could not delete.");
  }

  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Lead forms</h1>
          <p className="text-gray-500 text-sm mt-1">Pop-up and inline forms opened by CTA buttons across the site.</p>
        </div>
        <button
          onClick={() => setCreating((c) => !c)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#023784] text-white text-sm font-medium hover:bg-[#012d66] transition shadow-md"
        >
          <PlusCircle size={16} /> New form
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Form name</label>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. Phonak price list" />
          </div>
          <div className="min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Form ID (optional)</label>
            <input value={newId} onChange={(e) => setNewId(e.target.value.toLowerCase())} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. phonak-price" />
          </div>
          <button disabled={busy === "new"} className="px-4 py-2 rounded-lg bg-[#023784] text-white text-sm font-medium disabled:opacity-60">
            {busy === "new" ? "Creating…" : "Create"}
          </button>
        </form>
      )}

      {error && <div className="bg-red-50 text-red-700 rounded-xl p-3 text-sm mb-4">{error}</div>}

      <div className="flex flex-wrap gap-2 mb-4">
        {RANGE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setRange(t.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              range === t.key ? "bg-[#023784] text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-[#023784]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!forms ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-gray-400" size={28} /></div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3">Form</th>
                <th className="text-right px-4 py-3">Impressions</th>
                <th className="text-right px-4 py-3">Opens</th>
                <th className="text-right px-4 py-3">Unique openers</th>
                <th className="text-right px-4 py-3">Partial</th>
                <th className="text-right px-4 py-3">Leads</th>
                <th className="text-right px-4 py-3">Conversion</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {forms.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/forms/${f.id}`} className="font-medium text-gray-800 hover:text-[#023784]">{f.name}</Link>
                    <div className="text-xs text-gray-400 flex items-center gap-2 mt-0.5">
                      <code>{f.id}</code>
                      {f.isDefault && <span className="bg-blue-100 text-blue-700 px-1.5 rounded">default</span>}
                      {f.status === "paused" && <span className="bg-amber-100 text-amber-700 px-1.5 rounded">paused</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">{f.impressions.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">{f.clicks.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">{f.uniqueOpeners.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">{f.partial.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-800">
                    <Link href={`/admin/leads?form=${f.id}&status=leads&range=${range}`} className="hover:text-[#023784]">{f.leads.toLocaleString("en-IN")}</Link>
                  </td>
                  <td className="px-4 py-3 text-right">{pct(f.conversionRate)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/forms/${f.id}`} title="Edit" className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"><Pencil size={15} /></Link>
                      <button title="Duplicate" onClick={() => handleDuplicate(f.id)} disabled={busy === f.id} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"><Copy size={15} /></button>
                      {!f.isDefault && (
                        <button title="Delete" onClick={() => handleDelete(f)} disabled={busy === f.id} className="p-2 rounded-lg hover:bg-red-50 text-red-500"><Trash2 size={15} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-gray-400 mt-3">Leads are counted from the step chosen in each form. Conversion = leads ÷ form opens in the selected period.</p>
    </div>
  );
}
