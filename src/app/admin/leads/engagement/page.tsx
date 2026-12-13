"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, X } from "lucide-react";
import { RANGE_TABS, rangeFor, type RangeKey } from "@/components/admin/leadforms/dates";
import {
  Card, DARK, Empty, Funnel, GRAY, Legend, MID, PALE, ShareBars, SplitBar, TipProvider, Trend, num, pct,
} from "@/components/admin/leadforms/EngagementCharts";
import { CHANNELS, type Channel } from "@/lib/leadforms/channels";
import type { Dimension, EngagementReport, Stats } from "@/lib/leadforms/engagement";

const DIMS: { key: Dimension; label: string }[] = [
  { key: "channel", label: "Channel" },
  { key: "page", label: "Landing page" },
  { key: "campaign", label: "Campaign" },
  { key: "term", label: "Keyword / ad set" },
  { key: "source", label: "Source" },
  { key: "medium", label: "Medium" },
  { key: "content", label: "Ad" },
  { key: "placement", label: "Placement" },
  { key: "device", label: "Device" },
];
const FEW = 30; // below this many visits, a rate says little

const nameOf = (d: string, v: string) => (d === "channel" ? CHANNELS[v as Channel] || v : v);
const duration = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);

type Column = { key: string; label: string; hint: string; sort: (s: Stats) => number; show: (s: Stats) => React.ReactNode };
const COLUMNS: Column[] = [
  { key: "visits", label: "Visits", hint: "One person on one landing page in one sitting", sort: (s) => s.visits, show: (s) => num(s.visits) },
  {
    key: "engaged", label: "Engaged", hint: "Stayed 10 seconds, or scrolled half the page, or tapped a button",
    sort: (s) => s.engaged / s.visits,
    show: (s) => (
      <span className="flex items-center gap-2">
        <span className="w-12 h-2 rounded-full overflow-hidden" style={{ background: "#cce3fd" }}>
          <span className="block h-full rounded-full" style={{ width: pct(s.engaged, s.visits), background: DARK }} />
        </span>
        {pct(s.engaged, s.visits)}
      </span>
    ),
  },
  { key: "time", label: "Typical time", hint: "Half of the visits were longer, half shorter", sort: (s) => s.medianSeconds, show: (s) => duration(s.medianSeconds) },
  { key: "scroll", label: "Scrolled half", hint: "Scrolled at least 50% of the page", sort: (s) => s.scroll50 / s.visits, show: (s) => pct(s.scroll50, s.visits) },
  { key: "cta", label: "Tapped a button", hint: "Form, call or WhatsApp", sort: (s) => s.cta / s.visits, show: (s) => pct(s.cta, s.visits) },
  { key: "calls", label: "Call / WhatsApp", hint: "Visits with a tap on a phone number / WhatsApp", sort: (s) => s.called + s.whatsapp, show: (s) => `${num(s.called)} / ${num(s.whatsapp)}` },
  { key: "opened", label: "Opened form", hint: "Visits that opened a form", sort: (s) => s.opened, show: (s) => num(s.opened) },
  { key: "leads", label: "Leads", hint: "Visits that became a lead", sort: (s) => s.submitted, show: (s) => <strong className="text-[#023784]">{num(s.submitted)}</strong> },
  { key: "submit", label: "Submit rate", hint: "Leads ÷ opened form", sort: (s) => (s.opened ? s.submitted / s.opened : -1), show: (s) => pct(s.submitted, s.opened) },
];

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-semibold text-gray-900 mt-1">{value}</div>
      <div className="text-xs text-gray-500 mt-1">{note}</div>
    </div>
  );
}

function EngagementInner() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const range = (sp.get("range") as RangeKey) || "7d";
  const group = (sp.get("group") as Dimension) || "channel";
  const [data, setData] = useState<EngagementReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState("visits");

  const apiQuery = useMemo(() => {
    const q = new URLSearchParams(sp.toString());
    const { from, to } = range === "custom" ? { from: sp.get("from") || "", to: sp.get("to") || "" } : rangeFor(range);
    q.delete("range");
    q.set("from", from);
    q.set("to", to);
    return q.toString();
  }, [sp, range]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/admin/lf/engagement?${apiQuery}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
        return d;
      })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [apiQuery]);

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const active = [...DIMS.map((d) => d.key as string), "form"].filter((k) => sp.get(k));
  const formName = (id: string) => data?.formList.find((f) => f.id === id)?.name || id;
  const select = "border border-gray-200 rounded-lg px-2.5 py-2 text-sm bg-white text-gray-700 w-full";
  const th = "px-2 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap";
  const td = "px-2 py-2.5 text-sm text-gray-700 whitespace-nowrap tabular-nums";
  const t = data?.total;
  const column = COLUMNS.find((c) => c.key === sort)!;
  const groups = data ? [...data.groups].sort((a, b) => column.sort(b) - column.sort(a) || b.visits - a.visits) : [];
  const groupLabel = DIMS.find((d) => d.key === data?.group)?.label || "";

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Traffic &amp; Engagement</h1>
          <p className="text-gray-500 text-sm mt-1 max-w-2xl">
            Who comes to your landing pages, whether they stay, and whether they become leads. Dates are in Indian time. Visits by logged-in admins are not counted.
          </p>
        </div>
        <Link href="/admin/leads" className="text-sm text-[#023784] underline">All leads</Link>
      </div>

      {/* Filters: everything below follows them */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {RANGE_TABS.map((r) => (
            <button key={r.key} onClick={() => set({ range: r.key, from: "", to: "" })}
              className={`px-3 py-1.5 rounded-full text-sm border ${range === r.key ? "bg-[#023784] text-white border-[#023784]" : "bg-white text-gray-600 border-gray-200"}`}>
              {r.label}
            </button>
          ))}
          <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
            <input type="date" aria-label="From" value={range === "custom" ? sp.get("from") || "" : ""} onChange={(e) => set({ range: "custom", from: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1" />
            to
            <input type="date" aria-label="To" value={range === "custom" ? sp.get("to") || "" : ""} onChange={(e) => set({ range: "custom", to: e.target.value })} className="border border-gray-200 rounded-lg px-2 py-1" />
          </span>
        </div>
        <div className="grid gap-2 grid-cols-2 md:grid-cols-5">
          {DIMS.map((d) => (
            <label key={d.key} className="text-xs text-gray-500">{d.label}
              <select className={select} value={sp.get(d.key) || ""} onChange={(e) => set({ [d.key]: e.target.value })}>
                <option value="">All</option>
                {sp.get(d.key) && !data?.facets[d.key].some((f) => f.value === sp.get(d.key)) && <option value={sp.get(d.key)!}>{nameOf(d.key, sp.get(d.key)!)}</option>}
                {data?.facets[d.key].map((f) => <option key={f.value} value={f.value}>{nameOf(d.key, f.value)} ({f.count})</option>)}
              </select>
            </label>
          ))}
          <label className="text-xs text-gray-500">Form
            <select className={select} value={sp.get("form") || ""} onChange={(e) => set({ form: e.target.value })}>
              <option value="">All</option>
              {data?.formList.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        </div>
        {active.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {active.map((k) => (
              <button key={k} onClick={() => set({ [k]: "" })} className="inline-flex items-center gap-1 max-w-full bg-blue-50 text-[#023784] rounded-full px-3 py-1 text-xs" title="Remove this filter">
                <span className="truncate">{DIMS.find((d) => d.key === k)?.label || "Form"}: {k === "form" ? formName(sp.get(k)!) : nameOf(k, sp.get(k)!)}</span> <X size={12} className="shrink-0" />
              </button>
            ))}
            <button onClick={() => set(Object.fromEntries(active.map((k) => [k, ""])))} className="text-xs text-gray-500 underline">Clear filters</button>
            {sp.get("form") && <span className="text-xs text-gray-500">With a form chosen, only visits that opened it are shown.</span>}
          </div>
        )}
      </div>

      {error && <p role="alert" className="bg-red-50 text-red-700 rounded-xl p-3 text-sm mb-4">{error}</p>}
      {!data && loading && <div className="p-16 flex justify-center text-gray-400"><Loader2 className="animate-spin" /></div>}
      {data && t && t.visits === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200"><Empty text="No landing-page visits for this selection. Visits are recorded from the day this report went live." /></div>
      )}

      {data && t && t.visits > 0 && (
        <TipProvider>
          <div className={`space-y-5 transition-opacity ${loading ? "opacity-50" : ""}`}>
            <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <Tile label="Visits" value={num(t.visits)} note={`Typical time ${duration(t.medianSeconds)}`} />
              <Tile label="Engagement rate" value={pct(t.engaged, t.visits)} note={`${num(t.engaged)} of ${num(t.visits)} visits`} />
              <Tile label="Tapped a button" value={pct(t.cta, t.visits)} note={`${num(t.cta)} visits`} />
              <Tile label="Opened a form" value={pct(t.opened, t.visits)} note={`${num(t.opened)} visits`} />
              <Tile label="Form submit rate" value={pct(t.submitted, t.opened)} note={`${num(t.submitted)} of ${num(t.opened)} who opened`} />
              <Tile label="Call / WhatsApp taps" value={`${num(t.called)} / ${num(t.whatsapp)}`} note="visits with a tap" />
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <Card title="From visit to lead" note="How many visits reached each step, as a share of all visits">
                <Funnel steps={[
                  { name: "Visits", hint: "Everyone who came", n: t.visits },
                  { name: "Stayed 10 seconds", hint: "Page open and in use", n: t.stayed10 },
                  { name: "Scrolled half the page", hint: "50% or deeper", n: t.scroll50 },
                  { name: "Tapped a button", hint: "Form, call or WhatsApp", n: t.cta },
                  { name: "Opened a form", hint: "The form was on screen", n: t.opened },
                  { name: "Started filling it", hint: "Gave at least one answer", n: t.filled },
                  { name: "Became a lead", hint: "Form submitted", n: t.submitted },
                ]} />
              </Card>
              <Card title="Which channel brings engaged visitors" note="Click a channel to filter the whole page">
                <ShareBars total="Visits" part="Engaged" onPick={(k) => set({ channel: sp.get("channel") === k ? "" : k })}
                  rows={data.channels.map((c) => ({ key: c.key, name: nameOf("channel", c.key), total: c.visits, part: c.engaged }))} />
              </Card>
              <Card title={data.hourly ? "Visits per hour" : "Visits per day"}>
                <Trend data={data.trend} hourly={data.hourly} />
              </Card>
              <Card title="How long they stayed and how far they scrolled" note="Share of all visits">
                <ShareBars total="Visits" part="Did this" rows={([
                  ["10 seconds or more", t.stayed10], ["30 seconds or more", t.stayed30], ["1 minute or more", t.stayed60],
                  ["Scrolled 25%", t.scroll25], ["Scrolled 50%", t.scroll50], ["Scrolled 75%", t.scroll75], ["Reached the end (90%)", t.scroll90],
                ] as [string, number][]).map(([name, part]) => ({ key: name, name, total: t.visits, part }))} />
              </Card>
            </div>

            <Card title="Compare your forms" note="What happened after each form was opened. The submit rate counts a lead from the step you chose in each form.">
              {data.forms.length === 0 ? <Empty text="No form was opened in this selection." /> : (
                <>
                  <Legend items={[[DARK, "Completed"], [MID, "Lead, not finished"], [PALE, "Partially filled"], [GRAY, "Opened only"]]} />
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead><tr className="border-b border-gray-200">
                        {["Form", "", "Opens", "Submit rate", "Completed", "Lead, not finished", "Partially filled", "Partial with mobile no.", "Opened only"].map((h, i) => <th key={i} className={th}>{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {data.forms.map((f) => (
                          <tr key={f.id} className="border-b border-gray-100">
                            <td className={td}><button onClick={() => set({ form: f.id })} className="text-[#023784] underline">{f.name}</button></td>
                            <td className={`${td} w-1/4`}>
                              <SplitBar name={f.name} parts={[
                                { name: "Completed", n: f.completed, color: DARK }, { name: "Lead, not finished", n: f.leadUnfinished, color: MID },
                                { name: "Partially filled", n: f.partial, color: PALE }, { name: "Opened only", n: f.openedOnly, color: GRAY },
                              ]} />
                            </td>
                            <td className={td}>{num(f.opens)}</td>
                            <td className={`${td} font-bold text-[#023784]`}>{pct(f.completed + f.leadUnfinished, f.opens)}</td>
                            <td className={td}>{num(f.completed)}</td>
                            <td className={td}>{num(f.leadUnfinished)}</td>
                            <td className={td}>{num(f.partial)}</td>
                            <td className={td}>{f.id === "zoho" ? "–" : num(f.partialWithPhone)}</td>
                            <td className={td}>{f.id === "zoho" ? "–" : num(f.openedOnly)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {data.forms.some((f) => f.id === "zoho") && (
                    <p className="text-xs text-gray-500 mt-3">Old Zoho forms are counted from the first typed letter, so their submit rate looks higher than a form counted from opening. The sent count is the Send button being accepted on the page; the leads themselves are in Zoho.</p>
                  )}
                </>
              )}
            </Card>

            {data.buttons.length > 0 && (
              <Card title="Which buttons open the form, and which bring leads" note="Form opens per button, and how many became a lead">
                <ShareBars total="Form opens" part="Became a lead" rows={data.buttons.map((b) => ({ key: b.name, name: b.name, total: b.opens, part: b.submitted }))} />
              </Card>
            )}

            <Card title="Break down by" note="Click a row to filter the page by it. Click a column title to sort.">
              <div className="flex flex-wrap gap-2 mb-4">
                {DIMS.map((d) => (
                  <button key={d.key} onClick={() => set({ group: d.key })}
                    className={`px-3 py-1.5 rounded-lg text-sm border ${group === d.key ? "bg-[#023784] text-white border-[#023784]" : "bg-white text-gray-700 border-gray-200"}`}>{d.label}</button>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50"><tr>
                    <th className={th}>{groupLabel}</th>
                    {COLUMNS.map((c) => (
                      <th key={c.key} className={th} title={c.hint} aria-sort={sort === c.key ? "descending" : undefined}>
                        <button onClick={() => setSort(c.key)} className={sort === c.key ? "text-[#023784]" : ""}>{c.label}{sort === c.key ? " ↓" : ""}</button>
                      </th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {groups.map((g) => (
                      <tr key={g.key} className="border-b border-gray-100 hover:bg-blue-50/50">
                        <td className={`${td} max-w-[260px]`}>
                          <button onClick={() => set({ [data.group]: g.key })} className="block max-w-full truncate text-left text-[#023784] hover:underline" title={nameOf(data.group, g.key)}>{nameOf(data.group, g.key)}</button>
                          {g.visits < FEW && <span className="text-[11px] text-amber-700">Few visits: too early to judge</span>}
                        </td>
                        {COLUMNS.map((c) => <td key={c.key} className={td}>{c.show(g)}</td>)}
                      </tr>
                    ))}
                    <tr className="bg-gray-50 font-semibold">
                      <td className={td}>Total</td>
                      {COLUMNS.map((c) => <td key={c.key} className={td}>{c.show(t)}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500 mt-3">
                Keywords appear only for ads whose URL carries <code>utm_term={"{keyword}"}</code> (templates in <a className="underline" href="/lp.html#conversions">the tracking guide</a>). Google does not share the words people typed in organic search.
              </p>
            </Card>
            {data.truncated && <p className="text-xs text-amber-700">Large period: only the latest 50,000 records were counted. Pick a shorter range.</p>}
          </div>
        </TipProvider>
      )}
    </div>
  );
}

export default function EngagementPage() {
  return (
    <Suspense>
      <EngagementInner />
    </Suspense>
  );
}
