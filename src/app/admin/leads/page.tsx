"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download, Loader2, Search, X } from "lucide-react";
import { RANGE_TABS, formatIST, rangeFor, type RangeKey } from "@/components/admin/leadforms/dates";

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
  landingPath: string | null;
  hasClickId: boolean;
  maxStep: number;
  totalSteps: number;
  emailStatus: string | null;
  createdAt: string;
  completedAt: string | null;
  channel: string | null;
  utmCampaign: string | null;
}

interface Facet { value: string; count: number }
interface LeadsResponse {
  total: number;
  page: number;
  pageSize: number;
  leads: LeadRow[];
  facets: { landing: Facet[]; cta: Facet[] };
  forms: { id: string; name: string }[];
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

const FILTER_KEYS = ["range", "from", "to", "form", "landing", "cta", "gclid", "status", "q"];

const STATUS_BADGE: Record<string, string> = {
  completed: "bg-green-100 text-green-700",
  lead: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  partial: "bg-amber-100 text-amber-700",
  opened: "bg-gray-100 text-gray-600",
};

function LeadsPageInner() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const range = (sp.get("range") as RangeKey) || "7d";
  const page = Number(sp.get("page")) || 1;
  const [searchText, setSearchText] = useState(sp.get("q") || "");
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Query sent to the API: preset ranges become IST from/to dates.
  const apiQuery = useMemo(() => {
    const q = new URLSearchParams();
    const { from, to } = range === "custom" ? { from: sp.get("from") || "", to: sp.get("to") || "" } : rangeFor(range);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    for (const k of ["form", "landing", "cta", "gclid", "status", "q"]) {
      const v = sp.get(k);
      if (v) q.set(k, v);
    }
    q.set("page", String(page));
    return q.toString();
  }, [sp, range, page]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/admin/lf/leads?${apiQuery}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Error ${r.status}`);
        return r.json();
      })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [apiQuery]);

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
    const current = sp.get("q") || "";
    if (searchText === current) return;
    const t = setTimeout(() => setParams({ q: searchText.trim() || null }), 400);
    return () => clearTimeout(t);
  }, [searchText, sp, setParams]);

  const hasFilters = FILTER_KEYS.some((k) => k !== "range" && sp.get(k)) || range !== "7d";
  const exportHref = `/api/admin/lf/leads/export?${apiQuery.replace(/(^|&)page=\d+/, "")}`;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const formName = (id: string) => data?.forms.find((f) => f.id === id)?.name || id;

  const select = "border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 max-w-[220px]";

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Leads</h1>
          <p className="text-gray-500 text-sm mt-1">Leads from the pop-up and inline lead forms. Dates are in Indian time.</p>
        </div>
        <a
          href={exportHref}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#023784] text-white text-sm font-medium hover:bg-[#012d66] transition shadow-md"
        >
          <Download size={16} /> Export CSV
        </a>
      </div>

      {/* Date tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {RANGE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setParams({ range: t.key, from: null, to: null })}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              range === t.key ? "bg-[#023784] text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-[#023784]"
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="flex items-center gap-1.5 text-sm text-gray-500 ml-1">
          <span>From</span>
          <input
            type="date"
            value={range === "custom" ? sp.get("from") || "" : rangeFor(range).from}
            onChange={(e) => setParams({ range: "custom", from: e.target.value, to: sp.get("to") || (range === "custom" ? "" : rangeFor(range).to) })}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
          />
          <span>To</span>
          <input
            type="date"
            value={range === "custom" ? sp.get("to") || "" : rangeFor(range).to}
            onChange={(e) => setParams({ range: "custom", to: e.target.value, from: sp.get("from") || (range === "custom" ? "" : rangeFor(range).from) })}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search name, phone, email, answers"
            className="w-full border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select className={select} value={sp.get("form") || ""} onChange={(e) => setParams({ form: e.target.value })}>
          <option value="">All forms</option>
          {data?.forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select className={select} value={sp.get("landing") || ""} onChange={(e) => setParams({ landing: e.target.value })}>
          <option value="">All landing pages</option>
          {data?.facets.landing.map((f) => <option key={f.value} value={f.value}>{f.value} ({f.count})</option>)}
        </select>
        <select className={select} value={sp.get("cta") || ""} onChange={(e) => setParams({ cta: e.target.value })}>
          <option value="">All CTAs</option>
          {data?.facets.cta.map((f) => <option key={f.value} value={f.value}>{f.value} ({f.count})</option>)}
        </select>
        <select className={select} value={sp.get("gclid") || ""} onChange={(e) => setParams({ gclid: e.target.value })}>
          <option value="">Google click ID: any</option>
          <option value="yes">Has Google click ID</option>
          <option value="no">No Google click ID</option>
        </select>
        <select className={select} value={sp.get("status") || "cp"} onChange={(e) => setParams({ status: e.target.value === "cp" ? null : e.target.value })}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div className="flex items-center gap-3 mb-3 text-sm text-gray-500">
        <span>{data ? `${data.total.toLocaleString("en-IN")} lead${data.total === 1 ? "" : "s"}` : "…"}</span>
        {hasFilters && (
          <button
            onClick={() => { setSearchText(""); router.replace(pathname, { scroll: false }); }}
            className="inline-flex items-center gap-1 text-[#023784] hover:underline"
          >
            <X size={14} /> Clear
          </button>
        )}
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
                <th className="text-left px-4 py-3">Form / CTA</th>
                <th className="text-left px-4 py-3">Source</th>
                <th className="text-left px-4 py-3">Landing page</th>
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
                  <td className="px-4 py-3">
                    <div className="text-gray-700">{formName(l.formId)}</div>
                    <div className="text-xs text-gray-400 max-w-[220px] truncate">{l.cta || ""}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-gray-700">{l.channel || "—"}{l.hasClickId && <span className="ml-1.5 text-[10px] font-semibold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">GCLID</span>}</div>
                    <div className="text-xs text-gray-400 max-w-[180px] truncate">{l.utmCampaign || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-[220px] truncate">{l.landingPath || "—"}</td>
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
