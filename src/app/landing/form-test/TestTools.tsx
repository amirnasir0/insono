"use client";

import { useEffect, useState } from "react";

/** Waits for /lf/embed.js (it loads after the page). */
function useLeadForm() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (window.LeadForm) { setReady(true); return; }
    const t = setInterval(() => { if (window.LeadForm) { setReady(true); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  }, []);
  return ready;
}

export function JsOpenButton() {
  const ready = useLeadForm();
  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => window.LeadForm?.open("default", { cta: "js-open" })}
      className="bg-slate-800 text-white font-bold px-6 py-3 rounded-xl disabled:opacity-50"
    >
      {ready ? "Open with LeadForm.open()" : "Loading embed…"}
    </button>
  );
}

export function TrackingPanel() {
  const ready = useLeadForm();
  const [data, setData] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    if (ready) setData(window.LeadForm!.getTracking());
  }, [ready]);

  if (!data) return <p className="text-sm text-slate-400">Waiting for the embed to load…</p>;
  const keys = Object.keys(data).sort();
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <tbody className="divide-y divide-slate-200">
          {keys.map((k) => (
            <tr key={k}>
              <td className="px-3 py-2 text-slate-500 font-mono whitespace-nowrap align-top">{k}</td>
              <td className="px-3 py-2 break-all">{data[k]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-3 py-2 text-xs text-slate-400 bg-white">
        IP address and city are added by the server when the form opens. To reset the &quot;first visit&quot;, clear this
        site&apos;s data in your browser.
      </div>
    </div>
  );
}
