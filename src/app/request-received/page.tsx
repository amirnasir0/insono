import type { Metadata } from "next";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import Greeting from "./Greeting";
import ProductShowcase, { type ShowcaseProduct } from "./ProductShowcase";
import { WA_NUMBER, waLink } from "./whatsapp";

// Thank-you page for the lead forms. Its URL must NOT contain "thankyou": GTM counts a
// conversion on those URLs for the Zoho forms, and the lead form has already sent its own.
export const metadata: Metadata = {
  title: "Request received | Insono Hearing",
  robots: { index: false, follow: false },
};

export const revalidate = 3600; // product picks refresh hourly

const BRANDS = ["signia", "phonak", "widex", "oticon", "resound", "starkey"] as const;
const BRAND_NAMES: Record<string, string> = {
  signia: "Signia",
  phonak: "Phonak",
  widex: "Widex",
  oticon: "Oticon",
  resound: "ReSound",
  starkey: "Starkey",
};
const NOT_A_HEARING_AID = /transmitter|remote|connector|streamer|clip|cleaning|battery|batteries|dome|wax|accessor|tv\b|charger only/i;
const PER_BRAND = 6;

/** Per brand: featured models first, then a spread of prices, shown cheapest first. */
function pickProducts(rows: { title: string; slug: string; category: string; mrp: number | null; isFeatured: boolean; images: string[] }[]) {
  const out: ShowcaseProduct[] = [];
  for (const brand of BRANDS) {
    const all = rows
      .filter((p) => p.category === brand && p.mrp && p.mrp > 0 && p.images[0] && !NOT_A_HEARING_AID.test(p.title))
      .sort((a, b) => (a.mrp ?? 0) - (b.mrp ?? 0));
    const picked = new Map<string, (typeof all)[number]>();
    for (const p of all.filter((x) => x.isFeatured).slice(0, 3)) picked.set(p.slug, p);
    // Fill the rest evenly across the price range: entry, mid-range and premium models.
    const rest = all.filter((p) => !picked.has(p.slug));
    const slots = Math.min(PER_BRAND - picked.size, rest.length);
    for (let j = 0; j < slots; j++) {
      const p = rest[Math.floor(((j + 0.5) * rest.length) / slots)];
      picked.set(p.slug, p);
    }
    [...picked.values()]
      .sort((a, b) => (a.mrp ?? 0) - (b.mrp ?? 0))
      .forEach((p) =>
        out.push({
          title: p.title.replace(/\s+/g, " ").trim(),
          slug: p.slug,
          brand,
          brandName: BRAND_NAMES[brand],
          mrp: p.mrp as number,
          image: p.images[0],
        }),
      );
  }
  return out;
}

const STEPS = [
  { title: "Request received", desc: "We have your details.", done: true },
  { title: "Audiologist calls you", desc: "Within 30 minutes, 10 AM – 7 PM." },
  { title: "Free hearing test & 3-day home trial", desc: "At a clinic near you or at home." },
];

const TRUST = [
  { big: "4.9★", small: "1,200+ Google reviews" },
  { big: "2,00,000+", small: "patients served" },
  { big: "100+", small: "cities" },
  { big: "Up to 4 yrs", small: "warranty" },
];

export default async function RequestReceivedPage() {
  const rows = await prisma.product
    .findMany({ select: { title: true, slug: true, category: true, mrp: true, isFeatured: true, images: true } })
    .catch(() => []);
  const products = pickProducts(rows);

  return (
    <div className="bg-white font-sans text-slate-900 pb-24 md:pb-0">
      {/* ── Thank you ── */}
      <section className="bg-gradient-to-b from-[#eaf5ff] via-[#f5faff] to-white px-4 pt-16 md:pt-14 pb-8 text-center">
        <div className="rr-pop w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-200">
          <svg viewBox="0 0 24 24" className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="rr-tick" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <Greeting />
        <p className="rr-up text-slate-600 text-[15px] sm:text-base max-w-md mx-auto leading-relaxed" style={{ animationDelay: ".15s" }}>
          Your request is received. Our audiologist will call you <strong className="text-slate-900">within 30 minutes</strong> to
          book your <strong className="text-slate-900">free hearing test</strong>.
        </p>

        {/* What happens next */}
        <ol className="rr-up max-w-md mx-auto mt-7 text-left bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4" style={{ animationDelay: ".3s" }}>
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3.5">
              <span
                className={`flex-none w-8 h-8 rounded-full flex items-center justify-center text-sm font-black ${
                  s.done ? "bg-emerald-500 text-white" : "bg-[#eaf1fb] text-[#184A99]"
                }`}
              >
                {s.done ? "✓" : i + 1}
              </span>
              <div>
                <p className="font-bold text-[15px] leading-tight">{s.title}</p>
                <p className="text-[13px] text-slate-500 mt-0.5">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── WhatsApp offer ── */}
      <section className="px-4 max-w-3xl mx-auto mb-10">
        <div className="rounded-3xl bg-gradient-to-br from-[#0b7a3e] to-[#16a34a] text-white p-6 sm:p-8 shadow-xl shadow-green-200/60 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" aria-hidden="true" />
          <div className="absolute -right-4 bottom-[-50px] w-28 h-28 rounded-full bg-white/10" aria-hidden="true" />
          <p className="text-xs font-bold uppercase tracking-widest text-green-100 mb-2">Exclusive for you</p>
          <h2 className="text-2xl sm:text-3xl font-black leading-tight mb-2">
            Save up to ₹31,500 on your hearing aid
          </h2>
          <p className="text-green-50 text-[15px] leading-relaxed mb-5 max-w-lg">
            Our best prices are never listed online. Chat with an audiologist on WhatsApp now and get the offer on any model, plus
            a free price list of all brands.
          </p>
          <a
            href={waLink("Hi Insono, I just submitted my details on your website. Please share the best offers and the price list.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto bg-white text-[#0b7a3e] font-black text-[16px] px-7 py-4 rounded-2xl shadow-md active:scale-[0.98] transition"
          >
            <WhatsAppIcon className="w-6 h-6 fill-[#16a34a]" />
            Get offers on WhatsApp
          </a>
        </div>
      </section>

      {/* ── Products ── */}
      {products.length > 0 && (
        <section className="px-4 max-w-6xl mx-auto mb-12">
          <div className="text-center mb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-[#184A99] mb-1.5">While you wait</p>
            <h2 className="text-2xl sm:text-3xl font-black">Explore popular hearing aids</h2>
            <p className="text-slate-500 text-[15px] mt-1.5">Tap any model to get its best offer on WhatsApp.</p>
          </div>
          <ProductShowcase products={products} />
        </section>
      )}

      {/* ── Trust ── */}
      <section className="bg-slate-50 border-y border-slate-100 px-4 py-10">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-center text-xl sm:text-2xl font-black mb-6">Why people choose Insono Hearing</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TRUST.map((t) => (
              <div key={t.small} className="bg-white rounded-2xl border border-slate-100 p-4 text-center">
                <p className="text-2xl font-black text-[#184A99]">{t.big}</p>
                <p className="text-[13px] text-slate-500 mt-0.5">{t.small}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-6 gap-y-5 items-center justify-items-center mt-8 opacity-60 grayscale">
            {["signia", "phonaklogo", "widex", "oticon", "resound", "starkey"].map((b) => (
              <Image key={b} src={`/brands/${b}.svg`} alt={b.replace("logo", "")} width={110} height={26} className={b === "starkey" ? "h-8 w-auto" : "h-5 w-auto"} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Closing ── */}
      <section className="px-4 py-10 text-center max-w-lg mx-auto">
        <h2 className="text-xl font-black mb-2">Can&apos;t wait for our call?</h2>
        <p className="text-slate-500 text-[15px] mb-5">Talk to an audiologist right now. It&apos;s free, with no obligation.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={`tel:+${WA_NUMBER}`}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap bg-[#184A99] text-white font-bold px-6 py-3.5 rounded-2xl active:scale-[0.98] transition"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Call +91 62042 60510
          </a>
          <a
            href={waLink("Hi Insono, I just submitted my details on your website. I'd like to talk to an audiologist.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap bg-[#25D366] text-white font-bold px-6 py-3.5 rounded-2xl active:scale-[0.98] transition"
          >
            <WhatsAppIcon className="w-5 h-5 fill-white" />
            Chat on WhatsApp
          </a>
        </div>
      </section>

      {/* ── Sticky WhatsApp bar (phones) ── */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))]">
        <a
          href={waLink("Hi Insono, I just submitted my details on your website. Please share the best offers on hearing aids.")}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2.5 w-full bg-[#25D366] text-white font-black text-[16px] py-3.5 rounded-2xl shadow-md active:scale-[0.98] transition"
        >
          <WhatsAppIcon className="w-6 h-6 fill-white" />
          Get best price on WhatsApp
        </a>
      </div>

      <style>{`
        @keyframes rrPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
        @keyframes rrTick{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
        @keyframes rrUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
        .rr-pop{animation:rrPop .5s cubic-bezier(.2,1.4,.4,1) both}
        .rr-tick{stroke-dasharray:24;animation:rrTick .4s .35s ease-out both}
        .rr-up{animation:rrUp .5s ease-out both}
        @media (prefers-reduced-motion:reduce){.rr-pop,.rr-tick,.rr-up{animation:none}}
      `}</style>
    </div>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12 0C5.373 0 0 5.373 0 12c0 2.115.549 4.1 1.51 5.833L.057 23.057a.75.75 0 0 0 .921.921l5.224-1.453A11.953 11.953 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.75a9.724 9.724 0 0 1-4.962-1.354l-.356-.212-3.697 1.029 1.029-3.697-.212-.356A9.724 9.724 0 0 1 2.25 12C2.25 6.615 6.615 2.25 12 2.25S21.75 6.615 21.75 12 17.385 21.75 12 21.75z" />
    </svg>
  );
}
