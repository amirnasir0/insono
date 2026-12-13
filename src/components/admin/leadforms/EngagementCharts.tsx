"use client";

import { createContext, useCallback, useContext, useState } from "react";

// Charts for Admin → Traffic & Engagement. One colour rule everywhere: pale blue = everyone,
// dark blue = the part that did it. (Pair checked with the palette validator, ordinal, light.)
export const PALE = "#84b9f3";
export const MID = "#338ced";
export const DARK = "#0f4a96";
export const GRAY = "#c2c2c2";

export const num = (n: number) => n.toLocaleString("en-IN");
export const rate = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const pct = (a: number, b: number) => (b ? `${rate(a, b)}%` : "–");

// ── Tooltip (mouse and keyboard focus) ───────────────────────────────────────

type Tip = { x: number; y: number; title: string; rows: [string, string][] } | null;
const TipContext = createContext<(t: Tip) => void>(() => {});

export function TipProvider({ children }: { children: React.ReactNode }) {
  const [tip, setTip] = useState<Tip>(null);
  return (
    <TipContext.Provider value={setTip}>
      {children}
      {tip && (
        <div
          role="tooltip"
          className="fixed z-50 pointer-events-none bg-white border border-gray-200 shadow-lg rounded-lg px-3 py-2 text-xs max-w-[260px]"
          style={{ left: Math.min(tip.x + 12, window.innerWidth - 272), top: tip.y + 14 }}
        >
          <div className="text-gray-500 mb-1 break-words">{tip.title}</div>
          {tip.rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4"><span className="text-gray-500">{k}</span><strong className="text-gray-900">{v}</strong></div>
          ))}
        </div>
      )}
    </TipContext.Provider>
  );
}

function useTip() {
  const set = useContext(TipContext);
  return useCallback(
    (title: string, rows: [string, string][]) => ({
      tabIndex: 0,
      "aria-label": `${title}: ${rows.map((r) => r.join(" ")).join(", ")}`,
      onPointerMove: (e: React.PointerEvent) => set({ x: e.clientX, y: e.clientY, title, rows }),
      onPointerLeave: () => set(null),
      onFocus: (e: React.FocusEvent) => {
        const r = e.currentTarget.getBoundingClientRect();
        set({ x: r.left, y: r.bottom, title, rows });
      },
      onBlur: () => set(null),
    }),
    [set],
  );
}

// ── Building blocks ──────────────────────────────────────────────────────────

export function Card({ title, note, children, className = "" }: { title: string; note?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`bg-white rounded-2xl border border-gray-200 p-5 min-w-0 ${className}`}>
      <h2 className="font-semibold text-gray-800">{title}</h2>
      {note && <p className="text-xs text-gray-500 mt-0.5">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 mb-3">
      {items.map(([color, name]) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} /> {name}
        </span>
      ))}
    </div>
  );
}

export const Empty = ({ text = "Nothing recorded for this selection yet." }: { text?: string }) => (
  <p className="text-sm text-gray-400 py-6 text-center">{text}</p>
);

/** Steps from visit to lead: each bar is a share of all visits. */
export function Funnel({ steps }: { steps: { name: string; hint: string; n: number }[] }) {
  const tip = useTip();
  const all = steps[0].n;
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => (
        <li key={s.name} {...tip(s.name, [["Visits", num(s.n)], ["Of all visits", pct(s.n, all)], ["", s.hint]])}
          className="grid grid-cols-[104px_1fr_76px] sm:grid-cols-[180px_1fr_84px] items-center gap-3 rounded focus:outline-2 focus:outline-blue-300">
          <span className="text-sm text-gray-700">{s.name}</span>
          <span className="h-5">
            <span className="block h-full rounded-r" style={{ width: `${all ? (s.n / all) * 100 : 0}%`, minWidth: s.n ? 3 : 0, background: i === 0 ? PALE : DARK }} />
          </span>
          <span className="text-sm text-right tabular-nums"><strong className="text-gray-900">{num(s.n)}</strong> <span className="text-gray-500">{i ? pct(s.n, all) : ""}</span></span>
        </li>
      ))}
    </ol>
  );
}

/** One row per item: pale bar = total, dark part = how many did it, figure = the rate. */
export function ShareBars({ rows, total, part, onPick }: {
  rows: { key: string; name: string; total: number; part: number }[];
  total: string;
  part: string;
  onPick?: (key: string) => void;
}) {
  const tip = useTip();
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <div>
      <Legend items={[[PALE, total], [DARK, part]]} />
      <ul className="space-y-2">
        {rows.map((r) => {
          const inner = (
            <>
              <span className="text-sm text-gray-700 text-left break-words">{r.name}</span>
              <span className="relative h-4 block">
                <span className="absolute inset-y-0 left-0 rounded-r" style={{ width: `${(r.total / max) * 100}%`, minWidth: 3, background: PALE }} />
                <span className="absolute inset-y-0 left-0 rounded-r" style={{ width: `${(r.part / max) * 100}%`, background: DARK }} />
              </span>
              <span className="text-sm text-right font-semibold text-gray-900 tabular-nums">{pct(r.part, r.total)}</span>
            </>
          );
          const cls = "w-full grid grid-cols-[112px_1fr_44px] sm:grid-cols-[190px_1fr_48px] items-center gap-3 rounded px-1 py-0.5 focus:outline-2 focus:outline-blue-300";
          const t = tip(r.name, [[total, num(r.total)], [part, num(r.part)], ["Rate", pct(r.part, r.total)]]);
          return (
            <li key={r.key}>
              {onPick
                ? <button type="button" onClick={() => onPick(r.key)} className={`${cls} hover:bg-blue-50 cursor-pointer`} {...t}>{inner}</button>
                : <div className={cls} {...t}>{inner}</div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const niceMax = (n: number) => {
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 6, 8, 10].map((m) => m * p).find((m) => m >= n)!;
};
const label = (t: string, hourly: boolean) => {
  if (hourly) return `${Number(t.slice(11))}:00`;
  const [, m, d] = t.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`;
};

/** Visits per day (or hour), with the engaged part in dark. */
export function Trend({ data, hourly }: { data: { t: string; visits: number; engaged: number }[]; hourly: boolean }) {
  const tip = useTip();
  const max = niceMax(Math.max(0, ...data.map((d) => d.visits)));
  const every = Math.ceil(data.length / 6);
  return (
    <div>
      <Legend items={[[PALE, "Visits"], [DARK, "Engaged"]]} />
      <div className="flex gap-2">
        <div className="relative w-8 h-44 text-[11px] text-gray-500 tabular-nums">
          {[1, 0.5, 0].map((f) => <span key={f} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - f) * 100}%` }}>{num(max * f)}</span>)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative h-44">
            {[0, 50].map((y) => <div key={y} className="absolute inset-x-0 border-t border-[#e7e7e7]" style={{ top: `${y}%` }} />)}
            <div className="absolute inset-0 flex items-end border-b border-[#c2c2c2]">
              {data.map((d) => (
                <div key={d.t} {...tip(label(d.t, hourly), [["Visits", num(d.visits)], ["Engaged", num(d.engaged)], ["Rate", pct(d.engaged, d.visits)]])}
                  className="flex-1 min-w-0 h-full flex items-end justify-center px-px hover:bg-gray-100 focus:bg-gray-100 outline-none">
                  <span className="relative w-full max-w-[24px] rounded-t block" style={{ height: `${(d.visits / max) * 100}%`, background: PALE }}>
                    <span className="absolute inset-x-0 bottom-0 rounded-t" style={{ height: `${d.visits ? (d.engaged / d.visits) * 100 : 0}%`, background: DARK }} />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex h-5 mt-1 text-[11px] text-gray-500">
            {data.map((d, i) => (
              <span key={d.t} className="flex-1 min-w-0 relative">
                {i % every === 0 && <span className={`absolute whitespace-nowrap ${i === 0 && data.length > 14 ? "left-0" : "left-1/2 -translate-x-1/2"}`}>{label(d.t, hourly)}</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A thin bar split into parts; the table beside it carries the figures. */
export function SplitBar({ name, parts }: { name: string; parts: { name: string; n: number; color: string }[] }) {
  const tip = useTip();
  const all = parts.reduce((a, p) => a + p.n, 0);
  return (
    <div {...tip(name, parts.map((p) => [p.name, `${num(p.n)} (${pct(p.n, all)})`]))} className="flex gap-0.5 py-2 min-w-[160px] focus:outline-2 focus:outline-blue-300 rounded">
      {parts.filter((p) => p.n).map((p) => <span key={p.name} className="h-2 first:rounded-l-full last:rounded-r-full" style={{ flex: p.n, background: p.color }} />)}
    </div>
  );
}
