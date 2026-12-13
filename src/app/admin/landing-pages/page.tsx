import { Fragment } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { LEAD_STATUSES } from "@/lib/leadforms/leads";
import { ADMIN_TOOLS, LANDING_PAGES } from "@/lib/landingPages";

// Admin → Landing Pages: every campaign page built with the new lead forms, with its form
// and lead counts for the last 30 days. /admin/* is login-protected (src/proxy.ts).
export const dynamic = "force-dynamic";

const SITE = "https://www.insonohearing.com";

export default async function LandingPagesAdmin() {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const paths = LANDING_PAGES.map((p) => p.path.split("?")[0]);
  const counts = await prisma.lfSession
    .groupBy({
      by: ["landingPath", "status"],
      where: { createdAt: { gte: since }, landingPath: { in: paths } },
      _count: { _all: true },
    })
    .catch(() => []);
  const stat = (path: string, statuses?: string[]) =>
    counts
      .filter((c) => c.landingPath === path && (!statuses || statuses.includes(c.status)))
      .reduce((n, c) => n + c._count._all, 0);

  const groups = [...new Set(LANDING_PAGES.map((p) => p.group))];
  const th = "px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap";
  const td = "px-3 py-3 text-sm text-gray-700 align-top";

  return (
    <div className="p-6 lg:p-8">
      <h1 className="text-2xl font-bold text-gray-800">Landing Pages</h1>
      <p className="text-gray-500 text-sm mt-1 mb-6">
        Campaign pages built with the new lead forms. Form opens and leads are for the last 30 days.
      </p>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto mb-10">
        <table className="min-w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className={th}>Page</th>
              <th className={th}>Traffic</th>
              <th className={th}>Lead form</th>
              <th className={th}>Form opens</th>
              <th className={th}>Leads</th>
              <th className={th}>Google</th>
              <th className={th}>Notes</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <Fragment key={g}>
                <tr className="bg-slate-50 border-y border-gray-200">
                  <td colSpan={7} className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-[#023784]">{g}</td>
                </tr>
                {LANDING_PAGES.filter((p) => p.group === g).map((p) => {
                  const path = p.path.split("?")[0];
                  return (
                    <tr key={p.path} className="border-b border-gray-100">
                      <td className={td}>
                        <div className="font-semibold text-gray-800">{p.name}</div>
                        <a href={`${SITE}${p.path}`} target="_blank" rel="noreferrer" className="text-xs text-[#023784] underline break-all">
                          {p.path}
                        </a>
                        {p.variants && (
                          <div className="flex flex-wrap gap-x-2 mt-1">
                            {p.variants.map((v) => (
                              <a key={v.href} href={`${SITE}${v.href}`} target="_blank" rel="noreferrer" className="text-[11px] text-gray-500 underline">
                                {v.label}
                              </a>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{p.traffic}</td>
                      <td className={td}>
                        {p.form === "–" ? "–" : (
                          <Link href={`/admin/forms/${p.form}`} className="text-[#023784] underline">{p.form}</Link>
                        )}
                      </td>
                      <td className={td}>{stat(path)}</td>
                      <td className={`${td} font-bold text-[#023784]`}>
                        <Link href={`/admin/leads?landing=${encodeURIComponent(path)}&status=leads&range=30d`} className="underline">{stat(path, LEAD_STATUSES)}</Link>
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{p.indexed ? "Indexed" : "Hidden (ads only)"}</td>
                      <td className={`${td} text-gray-500`}>{p.notes}</td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-lg font-bold text-gray-800 mb-3">Lead form tools</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ADMIN_TOOLS.map((t) => (
          <Link key={t.href} href={t.href} className="block bg-white rounded-2xl border border-gray-200 p-4 hover:border-[#023784] transition">
            <div className="font-semibold text-[#023784]">{t.name}</div>
            <p className="text-sm text-gray-500 mt-1">{t.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
