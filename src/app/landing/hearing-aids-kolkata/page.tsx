import type { Metadata } from "next";
import HeroSection from "@/components/landingHero/landing";
import Whychoose from "@/components/whychoose";
import ProductSection from "@/components/ProductSection";
import Testomonial from "@/components/testomonial";
import FAQ from "@/components/FAQ";
import Footer from "@/components/landingHero/fotern";
import { getPriceLadder } from "@/lib/priceLadder";
import KolkataClinic from "../signia-kolkata/KolkataClinic";
import { KOLKATA_CLINIC, AREAS_NEAR, AREAS_CITY } from "../signia-kolkata/clinic";

// Hearing aids in Kolkata ad landing page (all brands). Same layout as /landing/signia-kolkata:
// every CTA opens the new lead form; the top bar, mobile bottom bar and festive banner are
// switched via LEADFORM_LANDING_PAGES (src/lib/leadforms/pages.ts).
const LEAD_FORM = "default";
const URL = "https://www.insonohearing.com/landing/hearing-aids-kolkata";

export const metadata: Metadata = {
  title: "Hearing Aids in Kolkata | Free Hearing Test at Garia Clinic",
  description:
    "Digital hearing aids in Kolkata from Signia, Phonak, Oticon, Widex & Starkey at our Garia clinic. Free hearing test by certified audiologists, best price, warranty & EMI. Serving Jadavpur, Tollygunge, Behala & all of Kolkata.",
  alternates: { canonical: URL },
  openGraph: {
    title: "Hearing Aids in Kolkata – Garia Clinic",
    description: "Free hearing test, best price on top hearing aid brands and expert fitting at our Garia, Kolkata clinic.",
    url: URL,
    type: "website",
    locale: "en_IN",
  },
  robots: { index: true, follow: true },
};

// Product cards come from the catalogue (cheapest first, from ₹15,000); refreshed hourly.
export const revalidate = 3600;

const BRANDS = ["Signia", "Phonak", "Oticon", "Widex", "ReSound", "Starkey"];

const heroImages = ["/signia_bct2.png"];

const statsList = [
  { label: "Happy Customers", value: "2 Lakh+", icon: "users" as const },
  { label: "Pan-India Cities", value: "100+", icon: "map" as const },
  { label: "Certified Audiologists", value: "100+", icon: "stethoscope" as const },
];

const featuresList = [
  { icon: "💰", text: "Save <b class='text-red-600'>UPTO ₹31,500</b> on hearing aids" },
  { icon: "🩺", text: "<b>Free hearing test</b> by certified audiologists" },
  { icon: "🔋", text: "<b>Signia, Phonak, Oticon, Widex</b> & Starkey models" },
];

const faqs = [
  {
    q: "What is the price of hearing aids in Kolkata?",
    a: "Digital hearing aids in Kolkata start from around ₹11,000 for basic models and go above ₹3,00,000 for premium rechargeable models, depending on brand, technology and features. Our audiologist will suggest the right model for your hearing and budget, and share current offers of up to ₹31,500 off.",
  },
  {
    q: "Where is your hearing aid clinic in Kolkata?",
    a: `Our clinic is at ${KOLKATA_CLINIC.street}, Kolkata 700084, opposite Sreeleathers. It is open until 7 PM. Call ${KOLKATA_CLINIC.phoneDisplay} or book online to fix a time.`,
  },
  {
    q: "Which hearing aid brands are available at your Kolkata clinic?",
    a: "We offer Signia, Phonak, Oticon, Widex and Starkey hearing aids, from basic digital models to invisible, rechargeable and Bluetooth models.",
  },
  {
    q: "Which areas of Kolkata do you serve?",
    a: `Patients visit our Garia clinic from ${AREAS_NEAR.slice(1, 9).join(", ")} and the rest of South Kolkata, as well as ${AREAS_CITY.slice(0, 6).join(", ")} and other parts of the city.`,
  },
  {
    q: "Is the hearing test free at your Kolkata clinic?",
    a: "Yes. The hearing test and consultation with a certified audiologist are free, with no obligation to buy.",
  },
  {
    q: "Are rechargeable and invisible hearing aids available?",
    a: "Yes. Rechargeable models last all day on one overnight charge, and invisible models sit inside the ear canal so others hardly notice them. Our audiologist will tell you which styles suit your ears and hearing loss.",
  },
  {
    q: "What warranty comes with hearing aids?",
    a: "Every hearing aid comes with a manufacturer warranty. The period depends on the brand and model, and our audiologist will confirm it before you buy.",
  },
  {
    q: "Is EMI available on hearing aids in Kolkata?",
    a: "Yes, 0% EMI is available on selected models.",
  },
];

// Structured data: the clinic (local business) and the FAQs.
const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    name: "Insono Hearing Solutions – Garia, Kolkata",
    url: URL,
    telephone: KOLKATA_CLINIC.phoneE164,
    image: "https://www.insonohearing.com/logo.webp",
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: KOLKATA_CLINIC.street,
      addressLocality: KOLKATA_CLINIC.locality,
      addressRegion: KOLKATA_CLINIC.region,
      postalCode: KOLKATA_CLINIC.postalCode,
      addressCountry: "IN",
    },
    areaServed: [...AREAS_NEAR, ...AREAS_CITY].map((name) => ({ "@type": "Place", name: `${name}, Kolkata` })),
    brand: ["Signia", "Phonak", "Oticon", "Widex", "Starkey"].map((name) => ({ "@type": "Brand", name })),
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

// Hero: areas we serve (one line on mobile, pills on desktop). The hero renders the subtitle inside a <p>, so spans only.
const HERO_AREAS = [
  "Garia", "Jadavpur", "Tollygunge", "Behala", "Kasba", "Ballygunge", "Gariahat",
  "Park Street", "Salt Lake", "New Town", "Dum Dum", "Howrah", "Sonarpur",
];

const heroAreas = (
  <>
    {/* Mobile: one short line */}
    <span className="lg:hidden block text-sm text-[#0D2240]">
      📍 <b>Serving</b> Garia, Jadavpur, Salt Lake &amp; Howrah
    </span>
    {/* Desktop: all areas as pills */}
    <span className="hidden lg:block text-xs font-bold uppercase tracking-widest text-[#0D2240] mb-2">Areas we serve in Kolkata</span>
    <span className="hidden lg:flex flex-wrap justify-start gap-1.5">
      {HERO_AREAS.map((a) => (
        <span key={a} className="rounded-full border border-[#023784]/20 bg-[#f4f8ff] px-2.5 py-1 text-xs font-medium text-[#023784]">
          {a}
        </span>
      ))}
    </span>
  </>
);

export default async function Page() {
  const products = await getPriceLadder(BRANDS);
  return (
    <div data-leadform-cta-prefix="hearing-aids-kolkata">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <HeroSection
        title="Hearing Aids in Kolkata"
        subtitle={heroAreas}
        ctaText="Download Price List"
        partnerLabel="Brands available at our Kolkata clinic"
        stats={statsList}
        heroImages={heroImages}
        features={featuresList}
        leadForm={LEAD_FORM}
        mobileImageFirst
      />

      <ProductSection heading="Hearing Aid Prices in Kolkata" brands={BRANDS} products={products} leadForm={LEAD_FORM} />

      <KolkataClinic leadForm={LEAD_FORM} brand="" />

      <Whychoose leadForm={LEAD_FORM} />

      <Testomonial />

      <FAQ faqs={faqs} heading="Hearing Aids in Kolkata – FAQs" leadForm={LEAD_FORM} />

      <Footer />
    </div>
  );
}
