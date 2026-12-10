import type { Metadata } from "next";
import HeroSection from "@/components/landingHero/landing";
import Whychoose from "@/components/whychoose";
import ProductSection from "@/components/ProductSection";
import Testomonial from "@/components/testomonial";
import FAQ from "@/components/FAQ";
import Footer from "@/components/landingHero/fotern";
import { getPriceLadder } from "@/lib/priceLadder";
import KolkataClinic from "./KolkataClinic";
import { KOLKATA_CLINIC, AREAS_NEAR, AREAS_CITY } from "./clinic";

// Signia Kolkata ad landing page. Every CTA opens the new lead form (full-page) and the
// hero form is the new inline form. The top bar, mobile bottom bar and festive banner
// are switched via LEADFORM_LANDING_PAGES (src/lib/leadforms/pages.ts).
const LEAD_FORM = "default";
const URL = "https://www.insonohearing.com/landing/signia-kolkata";

export const metadata: Metadata = {
  title: "Signia Hearing Aids in Kolkata | Free Hearing Test at Garia Clinic",
  description:
    "Original Signia hearing aids in Kolkata at our Garia clinic. Free hearing test by certified audiologists, best price, warranty & EMI. Serving Jadavpur, Tollygunge, Behala & all of Kolkata.",
  alternates: { canonical: URL },
  openGraph: {
    title: "Signia Hearing Aids in Kolkata – Garia Clinic",
    description: "Free hearing test, best price on Signia hearing aids and expert fitting at our Garia, Kolkata clinic.",
    url: URL,
    type: "website",
    locale: "en_IN",
  },
  robots: { index: true, follow: true },
};

// Product cards come from the catalogue (cheapest first, from ₹15,000); refreshed hourly.
export const revalidate = 3600;

const heroImages = ["/signia_bct2.png"];

const statsList = [
  { label: "Happy Signia Users", value: "2 Lakh+", icon: "users" as const },
  { label: "Pan-India Cities", value: "100+", icon: "map" as const },
  { label: "Certified Audiologists", value: "100+", icon: "stethoscope" as const },
];

const featuresList = [
  { icon: "📍", text: "Signia clinic in <b>Garia, Kolkata</b> (opp. Sreeleathers)" },
  { icon: "💰", text: "Save <b class='text-red-600'>UPTO ₹31,500</b> on Signia Hearing Aids" },
  { icon: "🩺", text: "<b>Free hearing test</b> by certified audiologists" },
  { icon: "🔋", text: "Rechargeable, <b>Bluetooth</b> & app-controlled models" },
];

const faqs = [
  {
    q: "What is the price of Signia hearing aids in Kolkata?",
    a: "Signia hearing aids in Kolkata start from around ₹11,000 for basic models and go above ₹3,00,000 for premium rechargeable models, depending on technology and features. Our audiologist will suggest the right model for your hearing and budget, and share current offers of up to ₹31,500 off.",
  },
  {
    q: "Where is your Signia hearing aid clinic in Kolkata?",
    a: `Our clinic is at ${KOLKATA_CLINIC.street}, Kolkata 700084, opposite Sreeleathers. It is open until 7 PM. Call ${KOLKATA_CLINIC.phoneDisplay} or book online to fix a time.`,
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
    q: "Are Signia hearing aids rechargeable?",
    a: "Yes. Signia offers rechargeable hearing aids with all-day battery life, such as the Pure Charge&Go and Insio Charge&Go series.",
  },
  {
    q: "Do Signia hearing aids work with Bluetooth and mobile phones?",
    a: "Yes. Premium Signia models stream calls, music and TV over Bluetooth, and the Signia App lets you change volume and programs from your phone.",
  },
  {
    q: "What warranty comes with Signia hearing aids?",
    a: "Signia hearing aids come with a 2 to 4 year manufacturer warranty, depending on the model.",
  },
  {
    q: "Is EMI available on Signia hearing aids in Kolkata?",
    a: "Yes, 0% EMI is available on selected Signia models.",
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
    brand: { "@type": "Brand", name: "Signia" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

export default async function Page() {
  const products = await getPriceLadder(["Signia"]);
  return (
    <div data-leadform-cta-prefix="signia-kolkata">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <HeroSection
        title="Signia Hearing Aids in Kolkata"
        subtitle="Original Signia hearing aids at our Garia clinic: free hearing test, best price, warranty and expert fitting by certified audiologists."
        ctaText="Download Signia Price List"
        partnerLabel="Brands available at our Kolkata clinic"
        stats={statsList}
        heroImages={heroImages}
        features={featuresList}
        leadForm={LEAD_FORM}
      />

      <ProductSection heading="Signia Hearing Aid Prices in Kolkata" initialCategory="Signia" products={products} leadForm={LEAD_FORM} />

      <KolkataClinic leadForm={LEAD_FORM} />

      <Whychoose leadForm={LEAD_FORM} />

      <Testomonial />

      <FAQ faqs={faqs} heading="Signia Hearing Aids in Kolkata – FAQs" leadForm={LEAD_FORM} />

      <Footer />
    </div>
  );
}
