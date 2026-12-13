"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ClipboardList, Download, Loader2, Search, X } from "lucide-react";
import { RANGE_TABS, formatIST, rangeFor, type RangeKey } from "@/components/admin/leadforms/dates";
import { TrafficTable } from "@/components/admin/leadforms/TrafficTable";
import { DIMENSIONS, DIMENSION_KEYS, MAIN_DIMENSIONS, type Dimension, type Dims } from "@/lib/leadforms/dimensions";
import type { TrafficReport } from "@/lib/leadforms/traffic";

// Admin → Leads: one page for traffic, key events, conversion rate and the leads themselves.
// The filters at the top apply to both the report and the list.

interface LeadRow {
  id: string;
  formId: string;
  status: string;
  cta: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  region: string | null;
  hasClickId: boolean;
  maxStep: number;
  totalSteps: number;
  createdAt: string;
  completedAt: string | null;
  dims?: Dims;
}
interface LeadsResponse {
  total: number;
  page: number;
  pageSize: number;
  leads: LeadRow[];
}

const STATUS_OPTIONS = [
  { value: "cp", label: "Leads + partial" },
  { value: "leads", label: "All leads" },
  { value: "completed", label: "Leads: finished the form" },
  { value: "lead", label: "Leads: didn't finish" },
  { value: "partial", label: "Partial (dropped off)" },
  { value: "opened", label: "Opened only" },
  { value: "all", label: "Everything" },
];
const STATUS_BADGE: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  lead: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  partial: "bg-amber-100 text-amber-700",
  opened: "bg-gray-100 text-gray-600",
};
const MORE_DIMENSIONS = DIMENSION_KEYS.filter((d) => !MAIN_DIMENSIONS.includes(d));

function useJson<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(url)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
        return d as T;
      })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [url]);
  return { data, loading, error };
}

function LeadsPageInner() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const range = (sp.get("range") as RangeKey) || "7d";
  const page = Number(sp.get("page")) || 1;
  const [searchText, setSearchText] = useState(sp.get("q") || "");
  const [more, setMore] = useState(() => MORE_DIMENSIONS.some((d) => sp.get(d)));

  // Preset ranges become IST from/to dates.
  const [reportQuery, leadsQuery] = useMemo(() => {
    const q = new URLSearchParams();
    const { from, to } = range === "custom" ? { from: sp.get("from") || "", to: sp.get("to") || "" } : rangeFor(range);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    for (const d of DIMENSION_KEYS) if (sp.get(d)) q.set(d, sp.get(d)!);
    const list = new URLSearchParams(q);
    if (sp.get("by")) q.set("by", sp.get("by")!);
    for (const k of ["gclid", "status", "q"]) if (sp.get(k)) list.set(k, sp.get(k)!);
    return [q.toString(), list.toString()];
  }, [sp, range]);

  const report = useJson<TrafficReport>(`/api/admin/lf/report?${reportQuery}`);
  const { data, loading, error } = useJson<LeadsResponse>(`/api/admin/lf/leads?${leadsQuery}&page=${page}`);

  const setParams = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(changes)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      if (!("page" in changes)) next.delete("page");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [sp, router, pathname]
  );

  // Debounced search box
  useEffect(() => {
    if (searchText.trim() === (sp.get("q") || "")) return;
    const t = setTimeout(() => setParams({ q: searchText.trim() || null }), 400);
    return () => clearTimeout(t);
  }, [searchText, sp, setParams]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const formName = (id: string) => report.data?.forms.find((f) => f.id === id)?.name || id;
  const active = DIMENSION_KEYS.filter((d) => sp.get(d));
  const dates = range === "custom" ? { from: sp.get("from") || "", to: sp.get("to") || "" } : rangeFor(range);
  const select = "border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700";

  const filter = (d: Dimension) => {
    const value = sp.get(d) || "";
    const options = report.data?.facets[d] || [];
    return (
      <label key={d} className="text-xs text-gray-500 min-w-0">{DIMENSIONS[d]}
        <select className={`${select} w-full mt-1`} value={value} onChange={(e) => setParams({ [d]: e.target.value })}>
          <option value="">All</option>
          {(value && !options.includes(value) ? [value, ...options] : options).map((v) => <option key={v} value={v}>{d === "form" ? formName(v) : v}</option>)}
        </select>
      </label>
    );
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Leads</h1>
          <p className="text-gray-500 text-sm mt-1">Where visitors come from, what they do and who became a lead. Dates are in Indian time.</p>
        </div>
        <Link href="/admin/forms" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:border-[#023784]">
          <ClipboardList size={16} /> Edit forms
        </Link>
      </div>

      {/* Filters: for everything below */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {RANGE_TABS.map((t) => (
            <button key={t.key} onClick={() => setParams({ range: t.key, from: null, to: null })}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${range === t.key ? "bg-[#023784] text-white border-[#023784]" : "bg-white border-gray-200 text-gray-600 hover:border-[#023784]"}`}>
              {t.label}
            </button>
          ))}
          <span className="flex items-center gap-1.5 text-sm text-gray-500">
            <input type="date" aria-label="From" value={dates.from} onChange={(e) => setParams({ range: "custom", from: e.target.value, to: dates.to })} className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
            to
            <input type="date" aria-label="To" value={dates.to} onChange={(e) => setParams({ range: "custom", from: dates.from, to: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
          </span>
        </div>
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">{MAIN_DIMENSIONS.map(filter)}</div>
        {more && <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">{MORE_DIMENSIONS.map(filter)}</div>}
        <div className="flex gap-4 text-sm">
          <button onClick={() => setMore(!more)} className="text-[#023784] hover:underline">{more ? "Fewer filters" : "More filters"}</button>
          {active.length > 0 && (
            <button onClick={() => setParams(Object.fromEntries(active.map((d) => [d, null])))} className="inline-flex items-center gap-1 text-[#023784] hover:underline">
              <X size={14} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {report.error && <div role="alert" className="bg-red-50 text-red-700 rounded-xl p-4 text-sm mb-4">{report.error}</div>}
      {report.data ? (
        <div className={report.loading ? "opacity-60" : ""}>
          <TrafficTable data={report.data} onFilter={(d, v) => setParams({ [d]: v })}
            onBy={(by) => setParams({ by: by.join() === MAIN_DIMENSIONS.join() ? null : by.join() })} />
        </div>
      ) : report.loading && <div className="flex justify-center py-16"><Loader2 className="animate-spin text-gray-400" size={28} /></div>}

      {/* The leads behind those numbers */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <h2 className="text-lg font-bold text-gray-800 mr-auto">
          Lead list {data && <span className="text-sm font-normal text-gray-500">({data.total.toLocaleString("en-IN")})</span>}
        </h2>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search name, phone, email, answers" aria-label="Search leads"
            className="w-64 border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm bg-white" />
        </div>
        <select aria-label="Google click ID" className={select} value={sp.get("gclid") || ""} onChange={(e) => setParams({ gclid: e.target.value })}>
          <option value="">Google click ID: any</option>
          <option value="yes">Has Google click ID</option>
          <option value="no">No Google click ID</option>
        </select>
        <select aria-label="Status" className={select} value={sp.get("status") || "cp"} onChange={(e) => setParams({ status: e.target.value === "cp" ? null : e.target.value })}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <a href={`/api/admin/lf/leads/export?${leadsQuery}`} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#023784] text-white text-sm font-medium hover:bg-[#012d66]">
          <Download size={16} /> Export CSV
        </a>
      </div>

      {error ? (
        <div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm">{error}</div>
      ) : loading && !data ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-gray-400" size={28} /></div>
      ) : !data || data.leads.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center text-gray-500">No leads match these filters.</div>
      ) : (
        <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto ${loading ? "opacity-60" : ""}`}>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3">When</th>
                <th className="text-left px-4 py-3">Lead</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Source</th>
                <th className="text-left px-4 py-3">Campaign</th>
                <th className="text-left px-4 py-3">Keyword</th>
                <th className="text-left px-4 py-3">Landing page</th>
                <th className="text-left px-4 py-3">Form / button</th>
                <th className="text-left px-4 py-3">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.leads.map((l) => (
                <tr key={l.id} className="hover:bg-blue-50/40 cursor-pointer" onClick={() => router.push(`/admin/leads/${l.id}`)}>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-500">{formatIST(l.completedAt || l.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${l.id}`} className="font-medium text-gray-800 hover:text-[#023784]" onClick={(e) => e.stopPropagation()}>
                      {l.name || <span className="text-gray-400">No name</span>}
                    </Link>
                    <div className="text-gray-500">{l.phone || l.email || ""}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[l.status] || "bg-gray-100"}`}>{l.status}</span>
                    {l.status !== "completed" && l.totalSteps > 1 && (
                      <div className="text-xs text-gray-400 mt-0.5">step {l.maxStep}/{l.totalSteps}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{l.dims?.source}{l.hasClickId && <span className="ml-1.5 text-[10px] font-semibold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">GCLID</span>}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-[180px] truncate" title={l.dims?.campaign}>{l.dims?.campaign}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-[180px] truncate" title={l.dims?.term}>{l.dims?.term}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-[220px] truncate" title={l.dims?.landing}>{l.dims?.landing.replace(/^\/landing\//, "")}</td>
                  <td className="px-4 py-3">
                    <div className="text-gray-700">{formName(l.formId)}</div>
                    <div className="text-xs text-gray-400 max-w-[220px] truncate">{l.cta || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{[l.city, l.region].filter(Boolean).join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-5 text-sm">
          <button disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })} className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white disabled:opacity-40">Previous</button>
          <span className="text-gray-500">Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setParams({ page: String(page + 1) })} className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}

export default function AdminLeadsPage() {
  return (
    <Suspense fallback={<div className="p-8"><Loader2 className="animate-spin text-gray-400" /></div>}>
      <LeadsPageInner />
    </Suspense>
  );
}
