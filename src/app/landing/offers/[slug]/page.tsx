import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HeroSection from "@/components/landingHero/landing";
import ProductSection from "@/components/ProductSection";
import Testomonial from "@/components/testomonial";
import FAQ from "@/components/FAQ";
import Footer from "@/components/landingHero/fotern";
import CtaLink from "@/components/leadform/CtaLink";
import { getPriceLadder } from "@/lib/priceLadder";
import { OFFER_PAGE_SLUGS, getOfferPage } from "../content";

// Display & social ad pages: one template, 4 angles × (self | parent). Every CTA opens the
// "display-offers" qualifying form. GTM (Meta pixel + Google remarketing) loads right after
// page load on /landing/offers/* so every visitor can be retargeted (see GtmLoader).
const LEAD_FORM = "display-offers";
const BASE = "https://www.insonohearing.com/landing/offers";

export const dynamicParams = false;
export const revalidate = 3600; // product cards come from the catalogue

export function generateStaticParams() {
  return OFFER_PAGE_SLUGS.map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getOfferPage((await params).slug);
  if (!page) return {};
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: `${BASE}/${page.slug}` },
    // Ad-only pages: kept out of search results.
    robots: { index: false, follow: true },
  };
}

const stats = [
  { label: "Patients Served", value: "2 Lakh+", icon: "users" as const },
  { label: "Pan-India Cities", value: "100+", icon: "map" as const },
  { label: "Certified Audiologists", value: "100+", icon: "stethoscope" as const },
];

const ctaClass =
  "inline-flex items-center justify-center gap-2 bg-[#e60063] hover:bg-[#c80056] text-white px-7 py-3.5 rounded-xl font-bold text-base shadow-lg w-full sm:w-auto";

export default async function Page({ params }: Props) {
  const page = getOfferPage((await params).slug);
  if (!page) notFound();
  const parent = page.audience === "parent";
  const products = await getPriceLadder(page.products.brands, {
    shapes: page.products.shapes,
    technology: page.products.technology,
  });

  return (
    <div data-leadform-cta-prefix={page.slug}>
      <HeroSection
        title={page.title}
        subtitle={page.subtitle}
        ctaText="Check My Best Price"
        partnerLabel="Brands available at Insono"
        stats={stats}
        heroImages={[page.heroImage]}
        features={page.bullets}
        leadForm={LEAD_FORM}
        mobileImageFirst
      />

      {/* Does this sound familiar? */}
      <section className="w-full bg-white px-4 py-10 md:py-14">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0D2240] mb-5">{page.painTitle}</h2>
          <ul className="space-y-3 mb-6">
            {page.pains.map((p) => (
              <li key={p} className="flex gap-3 items-start text-gray-800 text-base md:text-lg">
                <span className="mt-0.5 flex-none w-6 h-6 rounded-full bg-[#fde7f0] text-[#e60063] flex items-center justify-center text-sm font-bold">✓</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
          <p className="text-gray-700 text-base md:text-lg leading-relaxed">{page.painText}</p>
          <div className="mt-7 text-center sm:text-left">
            <CtaLink href="/price-download" leadForm={LEAD_FORM} cta="article-pain" className={ctaClass}>
              {parent ? "Book a Free Home Hearing Test" : "Check My Best Price"}
            </CtaLink>
          </div>
        </div>
      </section>

      {/* Solution + benefits */}
      <section className="w-full bg-gradient-to-b from-[#f4f8ff] to-white px-4 py-10 md:py-14">
        <div className="max-w-5xl mx-auto">
          <div className="max-w-3xl mx-auto text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#0D2240] mb-3">{page.solutionTitle}</h2>
            <p className="text-gray-700 text-base md:text-lg leading-relaxed">{page.solutionText}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {page.benefits.map((b) => (
              <div key={b.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="text-3xl mb-2">{b.icon}</div>
                <h3 className="font-bold text-[#0D2240] mb-1">{b.title}</h3>
                <p className="text-sm text-gray-600">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Offer box */}
      <section className="w-full px-4 py-10 md:py-12">
        <div className="max-w-4xl mx-auto rounded-3xl bg-[#0D2240] text-white p-6 md:p-10 shadow-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#ff8fbf] mb-2">This month at Insono</p>
          <h2 className="text-2xl md:text-3xl font-extrabold mb-5">Our best-price promise</h2>
          <ul className="grid sm:grid-cols-2 gap-3 mb-7">
            {[
              ["💰", "Save up to ₹31,500 on branded hearing aids"],
              ["🤝", "Price match guarantee: found it cheaper? We'll match it"],
              ["💳", "0% EMI options on selected models"],
              ["🏠", "Free hearing test at home or at a clinic"],
            ].map(([icon, text]) => (
              <li key={text} className="flex gap-3 items-start bg-white/10 rounded-xl p-3 text-sm md:text-base">
                <span className="text-xl">{icon}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
          <CtaLink href="/price-download" leadForm={LEAD_FORM} cta="offer-box" className={ctaClass}>
            Claim My Offer
          </CtaLink>
        </div>
      </section>

      <ProductSection heading={page.productsHeading} brands={page.products.brands} products={products} leadForm={LEAD_FORM} />

      {/* How it works */}
      <section className="w-full bg-white px-4 py-10 md:py-14">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0D2240] text-center mb-8">How it works</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              ["1", parent ? "Free hearing test at their home" : "Free hearing test", parent
                ? "A certified audiologist visits your parent at home, or you visit any Insono clinic."
                : "At an Insono clinic near you, or our audiologist visits you at home."],
              ["2", "Choose with an expert", "See models across budgets and brands, with today's offers, price match and 0% EMI."],
              ["3", "Fitting & aftercare", "Your hearing aid is fitted and fine-tuned for you, with follow-ups and warranty support."],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-2xl border border-slate-200 p-6 bg-slate-50">
                <div className="w-10 h-10 rounded-full bg-[#e60063] text-white font-extrabold flex items-center justify-center mb-3">{n}</div>
                <h3 className="font-bold text-[#0D2240] mb-1">{title}</h3>
                <p className="text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Testomonial />

      <FAQ faqs={page.faqs} heading="Frequently asked questions" leadForm={LEAD_FORM} />

      {/* Final CTA */}
      <section className="w-full px-4 pb-12">
        <div className="max-w-3xl mx-auto text-center rounded-3xl bg-gradient-to-r from-[#fde7f0] to-[#e8f0ff] p-8">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0D2240] mb-3">{page.finalTitle}</h2>
          <p className="text-gray-700 mb-6">Takes 30 seconds. An audiologist calls you back within 30 minutes.</p>
          <CtaLink href="/price-download" leadForm={LEAD_FORM} cta="final" className={ctaClass}>
            {parent ? "Book a Free Home Hearing Test" : "Check My Best Price"}
          </CtaLink>
        </div>
      </section>

      <Footer />
    </div>
  );
}
