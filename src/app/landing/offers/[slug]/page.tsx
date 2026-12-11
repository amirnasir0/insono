import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Testomonial from "@/components/testomonial";
import FAQ from "@/components/FAQ";
import Footer from "@/components/landingHero/fotern";
import CtaLink from "@/components/leadform/CtaLink";
import { getPriceLadder, type LadderProduct } from "@/lib/priceLadder";
import { OFFER_PAGE_SLUGS, getOfferPage, type Angle } from "../content";

// Display & social ad pages in a blog-post (advertorial) layout: post title, byline, hero
// image and article text with highlighted key points. 4 angles × (self | parent). Every CTA
// opens the "display-offers" qualifying form. GTM (Meta pixel + Google remarketing) loads
// right after page load on /landing/offers/* so every visitor can be retargeted (GtmLoader).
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

const CATEGORY: Record<Angle, string> = {
  offer: "Hearing aid prices",
  invisible: "Invisible hearing aids",
  german: "German hearing technology",
  rechargeable: "Rechargeable hearing aids",
};

/** "text ==key point== text" → text with a highlighter mark on the key point. */
function hl(text: string): ReactNode {
  return text.split(/==(.+?)==/g).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="bg-[#fff1a8] text-inherit px-1 rounded-sm [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** Each brand's cheapest model, lowest price first (one brand: its 4 cheapest). */
function pickCards(products: LadderProduct[], brands: string[]): LadderProduct[] {
  if (brands.length === 1) return products.slice(0, 4);
  return brands
    .map((b) => products.find((p) => p.category.includes(b.toLowerCase())))
    .filter((p): p is LadderProduct => !!p)
    .sort((a, b) => (a.mrp ?? 0) - (b.mrp ?? 0))
    .slice(0, 4);
}

const btn =
  "inline-flex items-center justify-center gap-2 bg-[#e60063] hover:bg-[#c80056] text-white px-7 py-4 rounded-xl font-bold text-base md:text-lg shadow-lg w-full sm:w-auto transition";

function Cta({ cta, children }: { cta: string; children: ReactNode }) {
  return (
    <CtaLink href="/price-download" leadForm={LEAD_FORM} cta={cta} className={btn}>
      {children}
    </CtaLink>
  );
}

export default async function Page({ params }: Props) {
  const page = getOfferPage((await params).slug);
  if (!page) notFound();
  const parent = page.audience === "parent";
  const ctaText = parent ? "Book a Free Home Hearing Test" : "Check My Best Price";
  const products = pickCards(
    await getPriceLadder(page.products.brands, { shapes: page.products.shapes, technology: page.products.technology }),
    page.products.brands,
  );

  const h2 = "text-2xl md:text-[28px] font-extrabold text-[#0D2240] leading-snug mt-10 mb-4";
  const p = "text-[17px] md:text-lg leading-[1.75] text-gray-800 mb-5";

  return (
    <div data-leadform-cta-prefix={page.slug} className="bg-white">
      <article className="max-w-2xl mx-auto px-5 pt-6 md:pt-10 pb-6">
        {/* Post header */}
        <p className="text-xs font-bold uppercase tracking-widest text-[#e60063] mb-3">
          {CATEGORY[page.angle]}
          {parent ? " · For families" : ""}
        </p>
        <h1 className="text-[28px] leading-[1.2] md:text-[40px] md:leading-[1.15] font-extrabold text-[#0D2240] tracking-tight mb-4">
          {page.title}
        </h1>
        <p className="text-lg md:text-xl text-gray-600 leading-relaxed mb-5">{page.subtitle}</p>
        <div className="flex items-center gap-3 pb-5 mb-6 border-b border-gray-100">
          <Image src="/logo.webp" alt="Insono Hearing" width={96} height={32} className="h-7 w-auto" />
          <span className="text-sm text-gray-500">
            By the Insono Hearing team · Updated December 2026 · 3 min read
          </span>
        </div>

        {/* Hero image */}
        <figure className="relative w-full aspect-[4/3] rounded-2xl bg-gradient-to-br from-[#f4f8ff] to-[#fde7f0] overflow-hidden mb-6">
          <Image
            src={page.heroImage}
            alt={page.title}
            fill
            priority
            fetchPriority="high"
            sizes="(min-width: 768px) 672px, 100vw"
            className="object-contain p-6"
          />
        </figure>

        {/* Trust strip */}
        <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-2xl py-4 mb-8">
          {[
            ["2 Lakh+", "patients served"],
            ["100+", "cities"],
            ["100+", "certified audiologists"],
          ].map(([v, l]) => (
            <div key={l}>
              <div className="text-xl md:text-2xl font-extrabold text-[#0D2240]">{v}</div>
              <div className="text-[11px] md:text-xs text-gray-500 uppercase tracking-wide">{l}</div>
            </div>
          ))}
        </div>

        {/* Article */}
        <h2 className={h2}>{page.painTitle}</h2>
        <ul className="mb-6 space-y-3">
          {page.pains.map((x) => (
            <li key={x} className="flex gap-3 text-[17px] md:text-lg leading-relaxed text-gray-800">
              <span className="text-[#e60063] font-bold">✓</span>
              <span>{hl(x)}</span>
            </li>
          ))}
        </ul>
        <p className={p}>{hl(page.painText)}</p>

        <div className="my-8 rounded-2xl border-2 border-dashed border-[#e60063]/40 bg-[#fff7fb] p-5 md:p-6 text-center">
          <p className="font-bold text-[#0D2240] text-lg mb-1">{parent ? "Free hearing test at your parent's home" : "Free hearing test, at home or at a clinic"}</p>
          <p className="text-gray-600 text-sm mb-4">Answer a few quick questions and our audiologist calls you within 30 minutes.</p>
          <Cta cta="article-top">{ctaText}</Cta>
        </div>

        <h2 className={h2}>{page.solutionTitle}</h2>
        <p className={p}>{hl(page.solutionText)}</p>
        <ul className="mb-6 space-y-4">
          {page.benefits.map((b) => (
            <li key={b.title} className="flex gap-3 text-[17px] md:text-lg leading-relaxed text-gray-800">
              <span className="text-2xl leading-none">{b.icon}</span>
              <span>
                <strong className="text-[#0D2240]">{b.title}:</strong> {b.text}
              </span>
            </li>
          ))}
        </ul>

        {/* Offer callout */}
        <aside className="my-9 rounded-2xl bg-[#0D2240] text-white p-6 md:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#ff8fbf] mb-2">This month at Insono</p>
          <h2 className="text-2xl font-extrabold mb-4">Our best-price promise</h2>
          <ul className="space-y-2.5 mb-6 text-base md:text-lg">
            <li>💰 Save <mark className="bg-[#fff1a8] text-[#0D2240] px-1 rounded-sm font-bold">up to ₹31,500</mark> on branded hearing aids</li>
            <li>🤝 <b>Price match guarantee</b>: found it cheaper? We&apos;ll match it</li>
            <li>💳 <b>0% EMI</b> options on selected models</li>
            <li>🏠 <b>Free home visit</b> or clinic visit for your hearing test</li>
          </ul>
          <Cta cta="offer-box">Claim My Offer</Cta>
        </aside>

        {/* Products */}
        {products.length > 0 && (
          <>
            <h2 className={h2}>{page.productsHeading}</h2>
            <p className={p}>
              {hl("Prices are 2026 MRP starting prices per ear. ==Ask for today's offer price==: our audiologist will share it after the free hearing test.")}
            </p>
            <div className="space-y-3 mb-6">
              {products.map((pr) => (
                <div key={pr.id} className="flex items-center gap-4 rounded-2xl border border-gray-200 p-3 md:p-4">
                  <Link href={`/product/${pr.slug}`} className="flex-none w-20 h-20 md:w-24 md:h-24 bg-white rounded-xl flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pr.featuredImage.node.sourceUrl} alt={pr.title} width={96} height={96} loading="lazy" decoding="async" className="max-w-full max-h-full object-contain" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${pr.slug}`} className="font-bold text-[#0D2240] leading-snug block">
                      {pr.title}
                    </Link>
                    {pr.description && <p className="text-xs md:text-sm text-gray-500 mt-0.5">{pr.description}</p>}
                    {pr.mrp ? (
                      <p className="text-sm mt-1">
                        <span className="text-gray-400 text-xs">MRP from </span>
                        <span className="font-extrabold text-[#023784] text-lg">₹{pr.mrp.toLocaleString("en-IN")}</span>
                      </p>
                    ) : null}
                  </div>
                  <CtaLink
                    href="/price-download"
                    leadForm={LEAD_FORM}
                    cta={`product · ${pr.title}`.slice(0, 60)}
                    className="flex-none hidden sm:inline-flex bg-[#0D2240] text-white text-sm font-bold px-4 py-2.5 rounded-lg"
                  >
                    Best price
                  </CtaLink>
                </div>
              ))}
            </div>
          </>
        )}

        {/* How to get tested (clinic or home) */}
        <h2 className={h2}>{parent ? "Two easy ways to get your parent tested" : "Two easy ways to get tested"}</h2>
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <div className="rounded-2xl bg-[#f4f8ff] p-5">
            <div className="text-3xl mb-2">🏠</div>
            <h3 className="font-bold text-[#0D2240] text-lg mb-1">Free home visit</h3>
            <p className="text-gray-700 text-[15px] leading-relaxed">
              {hl(`A certified audiologist comes ${parent ? "to your parent's home" : "to your home"}: hearing test, one-on-one consultation and help choosing a model, ==at a time that suits you==.`)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#fff7fb] p-5">
            <div className="text-3xl mb-2">🏥</div>
            <h3 className="font-bold text-[#0D2240] text-lg mb-1">Visit an Insono clinic</h3>
            <p className="text-gray-700 text-[15px] leading-relaxed">
              Insono clinics across 100+ cities: free hearing test, expert fitting and follow-ups with warranty support.
            </p>
          </div>
        </div>
        <p className={p}>
          {hl("Either way, the hearing test is free and ==there is no obligation to buy==. If you choose a hearing aid, it is fitted and fine-tuned for you, with follow-ups after.")}
        </p>
        <div className="text-center sm:text-left mt-6">
          <Cta cta="article-how">{ctaText}</Cta>
        </div>
      </article>

      <Testomonial />

      <div className="max-w-3xl mx-auto">
        <FAQ faqs={page.faqs} heading="Frequently asked questions" leadForm={LEAD_FORM} />
      </div>

      {/* Final CTA */}
      <section className="w-full px-5 pb-12">
        <div className="max-w-2xl mx-auto text-center rounded-3xl bg-gradient-to-r from-[#fde7f0] to-[#e8f0ff] p-8">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0D2240] mb-3">{page.finalTitle}</h2>
          <p className="text-gray-700 mb-6">Takes 30 seconds. An audiologist calls you back within 30 minutes.</p>
          <Cta cta="final">{ctaText}</Cta>
        </div>
      </section>

      <Footer />
    </div>
  );
}
