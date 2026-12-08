import type { Metadata } from "next";
import HearingAidGuide from "@/components/hearingaidsguide";
import HeroSection from "@/components/landingHero/landing";
import Location from "@/components/location";
import Whychoose from "@/components/whychoose";
import ProductSection from "@/components/ProductSection";
import Testomonial from "@/components/testomonial";
import FAQ from "@/components/FAQ";
import Footer from "@/components/landingHero/fotern";
import { HERO_VARIANTS, VARIANT_KEYS } from "./variants";

// Google Display landing page: Signia & Phonak equally. Every CTA opens the qualifying
// lead form (4 intent questions, then name + phone). The headline follows the ad's
// ?type= (invisible | rechargeable | powerful | german); see variants.ts.
const LEAD_FORM = "digital-qualify";
const URL = "https://www.insonohearing.com/landing/digital-hearing-machine";

export const metadata: Metadata = {
  title: "Digital Hearing Aids – Signia & Phonak | Invisible, Rechargeable | Insono Hearing",
  description:
    "Invisible, rechargeable and powerful digital hearing machines from Signia (Germany) and Phonak (Switzerland). Free hearing test, best price, warranty & EMI.",
  alternates: { canonical: URL },
  // Ad landing page: kept out of search so it doesn't compete with the brand pages.
  robots: { index: false, follow: true },
};

const heroImages = ["/lp/signia1.png", "/lp/phonak1.png", "/lp/signia2.png", "/lp/phonak2.png"];

const statsList = [
  { label: "Happy Customers", value: "2 Lakh+", icon: "users" as const },
  { label: "Pan-India Cities", value: "100+", icon: "map" as const },
  { label: "Certified Audiologists", value: "100+", icon: "stethoscope" as const },
];

const featuresList = [
  { icon: "💰", text: "Save <b class='text-red-600'>UPTO ₹31,500</b> on digital hearing aids" },
  { icon: "👂", text: "<b>Invisible</b>, <b>rechargeable</b> & Bluetooth models" },
  { icon: "🔊", text: "German <b>Signia</b> & Swiss <b>Phonak</b> technology" },
  { icon: "🩺", text: "<b>Free hearing test</b> by certified audiologists" },
];

const faqs = [
  {
    q: "What is a digital hearing machine?",
    a: "A digital hearing machine (digital hearing aid) turns sound into digital signals and processes them to suit your hearing loss. It makes speech clearer, reduces background noise and adjusts itself automatically as you move between quiet and noisy places.",
  },
  {
    q: "What is the price of Signia and Phonak digital hearing aids?",
    a: "Basic digital hearing aids start from about ₹15,000. Advanced Signia and Phonak models such as the Signia Pure Charge&Go IX or Phonak Audéo Infinio cost more, and the AI-powered Phonak Audéo Sphere Infinio is a top-end model. Our audiologist suggests the right model for your hearing and budget and shares the current offers.",
  },
  {
    q: "Which is better, Signia or Phonak?",
    a: "Both are among the world's leading brands. Signia (German engineering) is known for natural own-voice sound and stylish rechargeable designs; Phonak (Swiss) is known for strong speech clarity in noise and Bluetooth with any phone. The better choice depends on your hearing test results, lifestyle and budget, which our audiologist checks for free.",
  },
  {
    q: "Do you have invisible hearing aids?",
    a: "Yes. Models like the Signia Silk Charge&Go IX and Phonak Virto Infinio sit inside the ear canal and are hard for others to notice.",
  },
  {
    q: "Are rechargeable hearing aids available?",
    a: "Yes. The Signia Pure Charge&Go and Insio Charge&Go series and the Phonak Audéo Infinio series charge overnight and last all day, so you never need to change tiny batteries.",
  },
  {
    q: "Which hearing aid is best for severe hearing loss?",
    a: "Powerful models such as the Phonak Naída Lumity and Signia Motion Charge&Go IX are designed for severe hearing loss. A hearing test tells us how much power you need.",
  },
  {
    q: "Is the hearing test free?",
    a: "Yes. The hearing test and consultation with a certified audiologist are free, with no obligation to buy.",
  },
  {
    q: "Is EMI available?",
    a: "Yes, 0% EMI is available on selected Signia and Phonak models.",
  },
];

// Runs before the hero paints: shows the headline that matches the ad (no flash).
const pickVariant = `(function(s){var t=(new URLSearchParams(location.search).get("type")||"").toLowerCase();if(!/^(${VARIANT_KEYS.join(
  "|",
)})$/.test(t))t="default";s.parentNode.setAttribute("data-hv",t)})(document.currentScript)`;

const variantCss =
  ".hv{display:none}.hv-default{display:inline}[data-hv]:not([data-hv=default]) .hv-default{display:none}" +
  VARIANT_KEYS.filter((k) => k !== "default")
    .map((k) => `[data-hv=${k}] .hv-${k}{display:inline}`)
    .join("");

function variantText(part: "title" | "subtitle") {
  return (
    <>
      {VARIANT_KEYS.map((k) => (
        <span key={k} className={`hv hv-${k}`}>
          {HERO_VARIANTS[k][part]}
        </span>
      ))}
    </>
  );
}

export default function Page() {
  return (
    <div data-leadform-cta-prefix="digital-hearing-machine" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: pickVariant }} />
      <style dangerouslySetInnerHTML={{ __html: variantCss }} />

      <HeroSection
        title={variantText("title")}
        subtitle={variantText("subtitle")}
        ctaText="Download Price List"
        partnerLabel="Brands available at Insono clinics"
        stats={statsList}
        heroImages={heroImages}
        features={featuresList}
        leadForm={LEAD_FORM}
      />

      <ProductSection heading="Latest Signia & Phonak Digital Hearing Aids" brands={["Signia", "Phonak"]} leadForm={LEAD_FORM} />

      <Whychoose leadForm={LEAD_FORM} />

      <HearingAidGuide leadForm={LEAD_FORM} />

      <Location leadForm={LEAD_FORM} />

      <Testomonial />

      <FAQ faqs={faqs} heading="Digital Hearing Aids – FAQs" leadForm={LEAD_FORM} />

      <Footer />
    </div>
  );
}
