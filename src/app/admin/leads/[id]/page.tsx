"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { formatIST } from "@/components/admin/leadforms/dates";

interface Section { title: string; rows: [string, string][] }
interface LeadDetail {
  lead: {
    id: string;
    status: string;
    name: string | null;
    phone: string | null;
    cta: string | null;
    maxStep: number;
    totalSteps: number;
    emailStatus: string | null;
    createdAt: string;
    completedAt: string | null;
  };
  form: { id: string; name: string };
  sections: Section[];
  events: { type: string; step: number | null; cta: string | null; createdAt: string }[];
}

const EVENT_LABEL: Record<string, string> = {
  click: "Opened the form",
  step_view: "Viewed step",
  lead: "Counted as a lead",
  meta_capi: "Meta server event",
  submit: "Submitted",
  close: "Closed the form",
};

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [data, setData] = useState<LeadDetail | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/lf/leads/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 404 ? "This lead doesn't exist (it may have been deleted)." : `Error ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  async function handleDelete() {
    if (!confirm("Delete this lead permanently? Use this for test leads or deletion requests. It cannot be undone.")) return;
    setDeleting(true);
    const res = await fetch(`/api/admin/lf/leads/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/admin/leads");
    else { setDeleting(false); alert("Could not delete the lead."); }
  }

  if (error) return <div className="p-8"><BackLink /><div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm">{error}</div></div>;
  if (!data) return <div className="flex justify-center py-24"><Loader2 className="animate-spin text-gray-400" size={28} /></div>;

  const { lead, form, sections, events } = data;
  const emailOk = lead.emailStatus === "sent";

  return (
    <div className="p-6 lg:p-8 max-w-5xl">
      <BackLink />
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{lead.name || "Unnamed lead"}</h1>
          <p className="text-gray-500 mt-1">
            {lead.phone && <a href={`tel:${lead.phone}`} className="text-[#023784] font-medium mr-3">{lead.phone}</a>}
            <span className="capitalize">{lead.status}</span> · {form.name} · {formatIST(lead.completedAt || lead.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
        <a
          href={`/api/admin/lf/leads/${lead.id}?view=email`}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50"
        >
          View email
        </a>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
        >
          {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Delete lead
        </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Stat label="Step reached" value={`${lead.maxStep} of ${lead.totalSteps}`} />
        <Stat label="CTA clicked" value={lead.cta || "—"} />
        <Stat
          label="Email notification"
          value={lead.emailStatus || (lead.status === "completed" ? "pending" : "not sent yet")}
          tone={lead.emailStatus ? (emailOk ? "good" : lead.emailStatus === "sending" ? undefined : "bad") : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {sections.map((s) => (
            <div key={s.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm">
              <h2 className="px-5 py-3 border-b border-gray-100 text-sm font-semibold text-[#023784] uppercase tracking-wide">{s.title}</h2>
              <dl className="divide-y divide-gray-50">
                {s.rows.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-5 py-2.5 text-sm">
                    <dt className="text-gray-500 break-words">{k}</dt>
                    <dd className="col-span-2 text-gray-800 break-all">
                      {/^https?:\/\//.test(v) ? <a href={v} target="_blank" rel="noopener noreferrer" className="text-[#023784] hover:underline">{v}</a> : v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm h-fit">
          <h2 className="px-5 py-3 border-b border-gray-100 text-sm font-semibold text-[#023784] uppercase tracking-wide">Activity</h2>
          {events.length === 0 ? (
            <p className="px-5 py-4 text-sm text-gray-500">No events recorded.</p>
          ) : (
            <ol className="px-5 py-3 space-y-2.5 text-sm">
              {events.map((e, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="text-gray-700">{EVENT_LABEL[e.type] || e.type}{e.type === "step_view" && e.step ? ` ${e.step}` : ""}{e.type === "meta_capi" && e.cta ? `: ${e.cta}` : ""}</span>
                  <span className="text-gray-400 whitespace-nowrap">{formatIST(e.createdAt)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/admin/leads" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#023784] mb-4">
      <ArrowLeft size={15} /> All leads
    </Link>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-green-700" : tone === "bad" ? "text-red-600" : "text-gray-800";
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-sm font-medium break-words ${color}`}>{value}</p>
    </div>
  );
}
