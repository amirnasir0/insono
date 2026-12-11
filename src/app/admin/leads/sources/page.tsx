"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { RANGE_TABS, rangeFor, type RangeKey } from "@/components/admin/leadforms/dates";

interface Row { key: string; views: number; opens: number; qualifiedStep: number; leads: number; qualifiedLeads: number }
interface Report { group: string; rows: Row[]; total: Row; truncated: boolean; forms: { id: string; name: string }[] }

const GROUPS: { key: string; label: string; hint: string }[] = [
  { key: "platform", label: "Platform", hint: "utm_source (fb / ig / google …)" },
  { key: "placement", label: "Placement", hint: "placement= in the ad URL (Feed, Reels, Story …)" },
  { key: "campaign", label: "Campaign", hint: "utm_campaign" },
  { key: "adset", label: "Ad set / ad group", hint: "utm_term" },
  { key: "ad", label: "Ad", hint: "utm_content" },
  { key: "landing", label: "Landing page", hint: "page the visitor landed on" },
];

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "–");

function SourcesInner() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const range = (sp.get("range") as RangeKey) || "7d";
  const group = sp.get("group") || "platform";
  const form = sp.get("form") || "";
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const apiQuery = useMemo(() => {
    const q = new URLSearchParams();
    const { from, to } = rangeFor(range);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    q.set("group", group);
    if (form) q.set("form", form);
    return q.toString();
  }, [range, group, form]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/admin/lf/report?${apiQuery}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Error ${r.status}`);
        return r.json();
      })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [apiQuery]);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(sp.toString());
    if (v) next.set(k, v); else next.delete(k);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const th = "px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap";
  const td = "px-3 py-2.5 text-sm text-gray-700 whitespace-nowrap";
  const rows = data ? [...data.rows, data.total] : [];

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Leads by source</h1>
          <p className="text-gray-500 text-sm mt-1">
            Which platform, placement, campaign, ad set and ad bring leads. Based on the UTM parameters in your ad URLs. Dates are in Indian time.
          </p>
        </div>
        <Link href="/admin/leads" className="text-sm text-[#023784] underline">← All leads</Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {RANGE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => set("range", t.key)}
            className={`px-3 py-1.5 rounded-full text-sm border ${range === t.key ? "bg-[#023784] text-white border-[#023784]" : "bg-white text-gray-600 border-gray-200"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <span className="text-sm text-gray-500">Group by</span>
        {GROUPS.map((g) => (
          <button
            key={g.key}
            title={g.hint}
            onClick={() => set("group", g.key)}
            className={`px-3 py-1.5 rounded-lg text-sm border ${group === g.key ? "bg-[#e60063] text-white border-[#e60063]" : "bg-white text-gray-700 border-gray-200"}`}
          >
            {g.label}
          </button>
        ))}
        <select value={form} onChange={(e) => set("form", e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 max-w-[260px]">
          <option value="">All forms</option>
          {data?.forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        {loading && !data ? (
          <div className="p-10 flex justify-center text-gray-400"><Loader2 className="animate-spin" /></div>
        ) : (
          <table className="min-w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className={th}>{GROUPS.find((g) => g.key === group)?.label}</th>
                <th className={th} title="Unique visitors who saw a form button">Visitors</th>
                <th className={th}>Form opens</th>
                <th className={th} title="Form opens ÷ visitors">Open rate</th>
                <th className={th} title="Answered every question and reached name + phone">Reached contact</th>
                <th className={th}>Leads</th>
                <th className={th} title="Leads ÷ form opens">Lead rate</th>
                <th className={th} title="Leads not 'Just researching'">Qualified leads</th>
                <th className={th} title="Leads ÷ visitors">Leads / visitor</th>
              </tr>
            </thead>
            <tbody className={loading ? "opacity-50" : ""}>
              {rows.length <= 1 && (
                <tr><td colSpan={9} className="p-8 text-center text-sm text-gray-400">No data for this period.</td></tr>
              )}
              {rows.length > 1 &&
                rows.map((r) => {
                  const total = r === data?.total;
                  return (
                    <tr key={(total ? "__total" : "") + r.key} className={total ? "bg-gray-50 font-semibold border-t-2 border-gray-200" : "border-b border-gray-100"}>
                      <td className={`${td} max-w-[360px] truncate`} title={r.key}>{r.key}</td>
                      <td className={td}>{r.views}</td>
                      <td className={td}>{r.opens}</td>
                      <td className={td}>{pct(r.opens, r.views)}</td>
                      <td className={td}>{r.qualifiedStep}</td>
                      <td className={`${td} text-[#023784] font-bold`}>{r.leads}</td>
                      <td className={td}>{pct(r.leads, r.opens)}</td>
                      <td className={td}>{r.qualifiedLeads}</td>
                      <td className={td}>{pct(r.leads, r.views)}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>
      {data?.truncated && <p className="text-xs text-amber-600 mt-3">Large period: only the first 50,000 records were counted. Pick a shorter range.</p>}
      <p className="text-xs text-gray-400 mt-4">
        Visitors are counted per group, so one person who visits from two ads counts once in each. Use the URL templates in /lp.html#conversions in every ad so these columns fill in.
      </p>
    </div>
  );
}

export default function LeadSourcesPage() {
  return (
    <Suspense>
      <SourcesInner />
    </Suspense>
  );
}
