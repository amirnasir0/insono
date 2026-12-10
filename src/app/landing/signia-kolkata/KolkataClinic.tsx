import CtaLink from "@/components/leadform/CtaLink";
import { KOLKATA_CLINIC, AREAS_NEAR, AREAS_CITY } from "./clinic";

/** Clinic card + areas served. Server component: no JavaScript sent to the browser. */
/** brand: "Signia" on the Signia page; leave empty for a brand-neutral clinic section. */
export default function KolkataClinic({ leadForm, brand = "Signia" }: { leadForm: string; brand?: string }) {
  const c = KOLKATA_CLINIC;
  const b = brand ? `${brand} ` : "";
  return (
    <section id="clinic" className="w-full bg-gradient-to-b from-white to-[#f4f8ff] px-4 py-12 md:py-16">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8 md:mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-[#E83D6D] mb-2">Our Kolkata clinic</p>
          <h2 className="text-2xl md:text-4xl font-extrabold text-[#0D2240]">{b}Hearing Aid Clinic in Garia, Kolkata</h2>
          <p className="text-gray-600 mt-3 max-w-2xl mx-auto text-sm md:text-base">
            Get your hearing tested and your {b}hearing aid fitted by a certified audiologist, all at one clinic in South
            Kolkata.
          </p>
        </div>

        <div className="grid md:grid-cols-5 gap-5 md:gap-6">
          {/* Clinic card */}
          <div className="md:col-span-3 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
            <div className="flex items-start gap-4">
              <span className="flex-none w-12 h-12 rounded-2xl bg-[#E83D6D]/10 text-[#E83D6D] flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <div>
                <h3 className="text-lg md:text-xl font-extrabold text-[#0D2240]">{c.name}</h3>
                <address className="not-italic text-gray-700 mt-1.5 leading-relaxed text-[15px]">
                  {c.addressLines.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </address>
                <p className="mt-2 text-sm text-gray-500">
                  <span className="font-semibold text-gray-700">Landmark:</span> {c.landmark}
                </p>
              </div>
            </div>

            <ul className="grid sm:grid-cols-2 gap-3 mt-6 text-sm">
              {[
                ["🕖", c.hours],
                ["🩺", "Free hearing test by certified audiologists"],
                ["🎧", `Expert ${b}fitting & programming`],
                ["🔧", "Servicing & follow-ups"],
              ].map(([icon, text]) => (
                <li key={text} className="flex items-center gap-2.5 bg-slate-50 rounded-xl px-3.5 py-2.5 text-gray-700">
                  <span className="text-base" aria-hidden="true">
                    {icon}
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="grid sm:grid-cols-3 gap-3 mt-6">
              <CtaLink
                href="/appointment"
                leadForm={leadForm}
                cta="clinic-book-visit"
                className="sm:col-span-3 flex items-center justify-center bg-[#184A99] hover:bg-[#0f3a7e] text-white font-bold py-3.5 rounded-xl transition"
              >
                Book a Free Visit at Garia Clinic
              </CtaLink>
              <a
                href={c.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:col-span-2 flex items-center justify-center gap-2 border-2 border-[#184A99] text-[#184A99] font-bold py-3 rounded-xl hover:bg-blue-50 transition"
              >
                Get Directions
              </a>
              <a
                href={`tel:${c.phoneE164}`}
                className="flex items-center justify-center gap-2 bg-black text-white font-bold py-3 rounded-xl"
              >
                Call {c.phoneDisplay}
              </a>
            </div>
          </div>

          {/* Areas served */}
          <div className="md:col-span-2 bg-[#0D2240] text-white rounded-3xl p-6 md:p-8">
            <h3 className="text-lg md:text-xl font-extrabold">Serving patients across Kolkata</h3>
            <p className="text-white/70 text-sm mt-1.5">Our Garia clinic is easy to reach from all of South Kolkata.</p>

            <p className="text-[11px] font-bold uppercase tracking-widest text-[#ff8fb0] mt-5 mb-2.5">Near the clinic</p>
            <ul className="flex flex-wrap gap-2">
              {AREAS_NEAR.map((a) => (
                <li key={a} className="text-[13px] bg-white/10 border border-white/15 rounded-full px-3 py-1">
                  {a}
                </li>
              ))}
            </ul>

            <p className="text-[11px] font-bold uppercase tracking-widest text-[#ff8fb0] mt-5 mb-2.5">Also visited from</p>
            <ul className="flex flex-wrap gap-2">
              {AREAS_CITY.map((a) => (
                <li key={a} className="text-[13px] text-white/80 bg-white/5 rounded-full px-3 py-1">
                  {a}
                </li>
              ))}
            </ul>

            <CtaLink
              href="/appointment"
              leadForm={leadForm}
              cta="areas-free-test"
              className="mt-6 w-full flex items-center justify-center bg-[#E83D6D] hover:bg-[#eb5a83] text-white font-bold py-3.5 rounded-xl transition"
            >
              Book Free Hearing Test
            </CtaLink>
          </div>
        </div>
      </div>
    </section>
  );
}
