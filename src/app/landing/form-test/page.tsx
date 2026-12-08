import type { Metadata } from "next";
import { TrackingPanel, JsOpenButton } from "./TestTools";

export const metadata: Metadata = {
  title: "Lead form test",
  robots: { index: false, follow: false },
};

// A page for trying every way of opening the lead form (CTA → pop-up).
// Leads submitted here are real leads: delete them in Admin → Leads afterwards.
export default function FormTestPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 pt-24 pb-24 text-slate-800" data-leadform-cta-prefix="form-test">
      {/* Hide LandingNav's own mobile bottom bar so the test sticky bar is reachable (same as other landing pages) */}
      <style>{`@media (max-width: 768px){ .md\\:hidden.fixed.bottom-0:not(.custom-bottom-bar){ display:none !important; } }`}</style>
      <h1 className="text-3xl font-black mb-2">Lead form test page</h1>
      <p className="text-slate-500 mb-6">
        Every button below opens the <code className="bg-slate-100 px-1 rounded">default</code> form. Each one is reported
        with its own CTA name, so you can check them in <strong>Admin → Leads</strong> (filter &quot;CTA clicked&quot;).
      </p>

      <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm mb-10">
        <strong>These are real leads.</strong> They are saved, emailed to your lead recipients, and sent to GTM as a
        <code className="mx-1">lead_submitted</code> conversion. Use an obviously fake name such as &quot;Test&quot;, then delete
        the lead in Admin → Leads. Tip: open this page with <code>?gclid=TEST&amp;utm_source=google&amp;utm_campaign=form-test</code>{" "}
        to test ad attribution.
      </div>

      <Section n={1} title="A button (data-leadform-open)">
        <button
          type="button"
          data-leadform-open="default"
          data-leadform-cta="hero-button"
          className="bg-[#023784] text-white font-bold px-6 py-3.5 rounded-xl shadow-md hover:bg-[#012d66] transition"
        >
          Book Free Hearing Test
        </button>
      </Section>

      <Section n={2} title="A text link">
        <p>
          Not sure which hearing aid suits you?{" "}
          <a href="#" data-leadform-open="default" data-leadform-cta="text-link" className="text-[#023784] font-semibold underline">
            Talk to an audiologist
          </a>
          .
        </p>
      </Section>

      <Section n={3} title="A CTA with no name (the button text is used)">
        <button
          type="button"
          data-leadform-open="default"
          className="border-2 border-[#023784] text-[#023784] font-bold px-6 py-3 rounded-xl hover:bg-blue-50 transition"
        >
          Get Price List on WhatsApp
        </button>
      </Section>

      <Section n={4} title="A ready-made button drawn by the embed (data-leadform)">
        <div data-leadform="default" data-leadform-cta="embed-button" />
      </Section>

      <Section n={5} title="Opened from JavaScript (LeadForm.open)">
        <JsOpenButton />
      </Section>

      <Section n={6} title="The form inline on the page (data-leadform-inline)">
        <div className="max-w-md">
          <div data-leadform-inline="default" data-leadform-cta="inline-form" />
        </div>
      </Section>

      <Section n={7} title="What the form will record about this visit">
        <TrackingPanel />
      </Section>

      {/* Sticky mobile bar, a common real-world CTA */}
      <div className="custom-bottom-bar fixed bottom-0 inset-x-0 z-40 md:hidden bg-white border-t border-slate-200 p-3">
        <button
          type="button"
          data-leadform-open="default"
          data-leadform-cta="sticky-bar"
          className="w-full bg-[#E83D6D] text-white font-bold py-3.5 rounded-xl"
        >
          Book Free Hearing Test (sticky bar)
        </button>
      </div>
    </main>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400 mb-3">
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}
