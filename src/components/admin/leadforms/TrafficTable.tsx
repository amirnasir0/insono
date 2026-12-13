"use client";

import { useState } from "react";
import { DIMENSIONS, DIMENSION_KEYS, NONE, type Dimension } from "@/lib/leadforms/dimensions";
import type { Stats, TrafficReport } from "@/lib/leadforms/traffic";

// Admin → Leads: totals, then one table with a row per source, campaign, keyword and landing page.

const FEW = 30; // below this many visits a rate says little
const FIRST_ROWS = 25;
const num = (n: number) => n.toLocaleString("en-IN");
const share = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const pct = (a: number, b: number) => {
  if (!b) return "–";
  const p = share(a, b);
  return `${p > 0 && p < 10 ? p.toFixed(1) : Math.round(p)}%`;
};

function Rate({ a, b, scale = 100 }: { a: number; b: number; scale?: number }) {
  return (
    <span className="flex items-center justify-end gap-2">
      <span className="w-10 h-1.5 rounded-full overflow-hidden bg-[#cce3fd]" aria-hidden>
        <span className="block h-full rounded-full bg-[#0f4a96]" style={{ width: `${Math.min(100, (share(a, b) / scale) * 100)}%` }} />
      </span>
      <span className="min-w-[38px]">{pct(a, b)}</span>
    </span>
  );
}

type Column = { key: string; label: string; hint: string; value: (s: Stats) => number };
const COLUMNS: Column[] = [
  { key: "visits", label: "Visits", hint: "One person on one landing page in one sitting", value: (s) => s.visits },
  { key: "leads", label: "Leads", hint: "Lead forms submitted", value: (s) => s.leads },
  { key: "rate", label: "Conv. rate", hint: "Visits that became a lead ÷ all visits", value: (s) => (s.visits ? s.converted / s.visits : -1) },
  { key: "engaged", label: "Engaged", hint: "Visits that stayed 10 seconds, or scrolled half the page, or tapped a button", value: (s) => (s.visits ? s.engaged / s.visits : -1) },
  { key: "opened", label: "Form opens", hint: "Times a lead form was opened", value: (s) => s.opened },
  { key: "partial", label: "Part filled", hint: "Form started but not submitted", value: (s) => s.partial },
  { key: "calls", label: "Calls", hint: "Visits with a tap on the phone number", value: (s) => s.calls },
  { key: "whatsapp", label: "WhatsApp", hint: "Visits with a tap on WhatsApp", value: (s) => s.whatsapp },
];

export function TrafficTable({ data, onFilter, onBy }: {
  data: TrafficReport;
  onFilter: (d: Dimension, value: string) => void;
  onBy: (by: Dimension[]) => void;
}) {
  const [sort, setSort] = useState("visits");
  const [all, setAll] = useState(false);
  const t = data.total;
  const col = COLUMNS.find((c) => c.key === sort)!;
  const sorted = [...data.rows].sort((a, b) => col.value(b) - col.value(a) || b.visits - a.visits || b.leads - a.leads);
  const rows = all ? sorted : sorted.slice(0, FIRST_ROWS);
  const scale = Math.max(1, ...data.rows.filter((r) => r.visits >= FEW).map((r) => share(r.converted, r.visits)), share(t.converted, t.visits));
  const nameOf = (d: Dimension, v: string) => (d === "form" ? data.forms.find((f) => f.id === v)?.name || v : v);

  const cell = (key: string, s: Stats) => {
    switch (key) {
      case "engaged": return pct(s.engaged, s.visits);
      case "rate": return <span className={s.visits < FEW ? "text-gray-400" : "font-semibold text-[#023784]"} title={s.visits < FEW ? "Fewer than 30 visits: too early to judge" : undefined}><Rate a={s.converted} b={s.visits} scale={scale} /></span>;
      case "leads": return <strong className="text-[#023784]">{num(s.leads)}</strong>;
      default: return num(s[key as keyof Stats]);
    }
  };

  const tiles: [string, string, string][] = [
    ["Visits", num(t.visits), `${pct(t.engaged, t.visits)} engaged`],
    ["Leads", num(t.leads), `${num(t.partial)} more part filled`],
    ["Conversion rate", pct(t.converted, t.visits), `${num(t.converted)} of ${num(t.visits)} visits`],
    ["Form opened", num(t.opened), `${pct(t.leads, t.opened)} became a lead`],
    ["Call taps", num(t.calls), `${pct(t.calls, t.visits)} of visits`],
    ["WhatsApp taps", num(t.whatsapp), `${pct(t.whatsapp, t.visits)} of visits`],
  ];
  const th = "px-2 py-2.5 text-xs font-semibold text-gray-500 whitespace-nowrap";
  const td = "px-2 py-2.5 text-sm text-gray-700 whitespace-nowrap tabular-nums";

  return (
    <>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-6 mb-4">
        {tiles.map(([label, value, note]) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-200 p-4">
            <div className="text-sm text-gray-500">{label}</div>
            <div className="text-2xl font-semibold text-gray-900 mt-1">{value}</div>
            <div className="text-xs text-gray-500 mt-1">{note}</div>
          </div>
        ))}
      </div>
      {data.leadsWithoutVisit > 0 && (
        <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2 mb-4">
          {num(data.leadsWithoutVisit)} of these {num(t.leads)} leads {data.leadsWithoutVisit === 1 ? "has" : "have"} no recorded visit, so the conversion rate leaves {data.leadsWithoutVisit === 1 ? "it" : "them"} out.
          {data.visitsSince && ` Visits are counted since ${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" }).format(new Date(data.visitsSince))}.`}
        </p>
      )}

      <section className="bg-white rounded-2xl border border-gray-200 mb-8">
        <div className="p-4 flex flex-wrap items-center gap-2 border-b border-gray-100">
          <span className="text-sm text-gray-500 mr-1">Show</span>
          {DIMENSION_KEYS.map((d) => {
            const on = data.by.includes(d);
            return (
              <button key={d} aria-pressed={on} disabled={on && data.by.length === 1}
                onClick={() => onBy(on ? data.by.filter((x) => x !== d) : DIMENSION_KEYS.filter((x) => x === d || data.by.includes(x)))}
                className={`px-3 py-1 rounded-full text-sm border ${on ? "bg-[#023784] text-white border-[#023784]" : "bg-white text-gray-600 border-gray-200"}`}>
                {DIMENSIONS[d]}
              </button>
            );
          })}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                {data.by.map((d) => <th key={d} className={`${th} text-left`}>{DIMENSIONS[d]}</th>)}
                {COLUMNS.map((c) => (
                  <th key={c.key} className={`${th} text-right`} title={c.hint} aria-sort={sort === c.key ? "descending" : undefined}>
                    <button onClick={() => setSort(c.key)} className={sort === c.key ? "text-[#023784]" : ""}>{c.label}{sort === c.key ? " ↓" : ""}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-200 font-semibold">
                <td className={td} colSpan={data.by.length}>Total</td>
                {COLUMNS.map((c) => <td key={c.key} className={`${td} text-right`}>{cell(c.key, t)}</td>)}
              </tr>
              {rows.map((r) => (
                <tr key={JSON.stringify(r.dims)} className="border-b border-gray-100 hover:bg-blue-50/50">
                  {data.by.map((d) => {
                    const v = r.dims[d] ?? NONE;
                    return (
                      <td key={d} className={`${td} max-w-[155px]`}>
                        <button onClick={() => onFilter(d, v)} title={`Show only ${nameOf(d, v)}`}
                          className={`block max-w-full truncate text-left hover:underline ${v === NONE ? "text-gray-400" : "text-[#023784]"}`}>
                          {d === "landing" ? v.replace(/^\/landing\//, "") : nameOf(d, v)}
                        </button>
                      </td>
                    );
                  })}
                  {COLUMNS.map((c) => <td key={c.key} className={`${td} text-right`}>{cell(c.key, r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="text-sm text-gray-400 py-10 text-center">No visits or leads for this selection.</p>}
        <div className="px-4 py-3 text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
          {sorted.length > FIRST_ROWS && <button onClick={() => setAll(!all)} className="text-[#023784] underline">{all ? "Show fewer" : `Show all ${num(sorted.length)} rows`}</button>}
          <span>Tap a value to filter by it, or a column title to sort. Rates in gray have fewer than {FEW} visits.</span>
          {data.truncated && <span className="text-amber-700">Large period: not everything is included. Pick shorter dates.</span>}
        </div>
      </section>
    </>
  );
}
