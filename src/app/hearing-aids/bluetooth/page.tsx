import CategoryProductSection from "@/components/CategoryProductSection";
import Image from "next/image";
import { Headphones, Bluetooth, BatteryCharging, Waves } from "lucide-react";
import Link from "next/link";
import { Metadata } from "next";
import Whychoose from "@/components/whychoose"
import FAQ from "@/components/FAQ";
import ImageShowcaseSection from "@/components/ImageShowcaseSection";

// ✅ SEO Meta Tags
export const metadata: Metadata = {
  title: "Bluetooth Hearing Aids in India — Stream Phone, TV & More | Insono Hearing",
  description:
    "Bluetooth hearing aids let you stream audio directly from your phone, TV, and smart devices. Compare Signia Pure, Phonak Audeo & Widex Moment Bluetooth models. Prices from ₹35,000. Free hearing test at Insono Hearing.",
  alternates: {
    canonical: "https://www.insonohearing.com/hearing-aids/bluetooth",
  },
  openGraph: {
    title: "Bluetooth Hearing Aids India — Stream Phone & TV | Insono Hearing",
    description:
      "Stream audio from phone, TV & smart devices directly to your hearing aid. Signia, Phonak & Widex Bluetooth models. Prices from ₹35,000.",
    url: "https://www.insonohearing.com/hearing-aids/bluetooth",
    type: "website",
  },
};

const bluetoothHearingAidFaqs = [
  {
    q: "What are Bluetooth hearing aids and how do they work?",
    a: "Bluetooth hearing aids are smart digital devices that wirelessly connect to your smartphone, TV, or laptop via Bluetooth technology. They let you stream calls, music, and media directly into your ears while amplifying surrounding sounds for clear communication.",
  },
  {
    q: "What is the price of Bluetooth hearing aids in India?",
    a: "Bluetooth hearing aids in India start from around ₹24,999 and can go up to ₹3,00,000 depending on the brand, technology level, and features. Popular options include Signia, Phonak, Widex, and ReSound, which offer premium Bluetooth connectivity and mobile app support.",
  },
  {
    q: "Can I connect Bluetooth hearing aids to my smartphone?",
    a: "Yes, you can connect Bluetooth hearing aids directly to Android and iPhone devices. Once paired, you can take calls, listen to music, and adjust volume through the hearing aid app without touching your phone.",
  },
  {
    q: "Are Bluetooth hearing aids rechargeable?",
    a: "Yes, most modern Bluetooth hearing aids are rechargeable and offer up to 24 hours of battery life on a single charge. A compact portable charging case makes them easy to recharge, just like wireless earbuds.",
  },
  {
    q: "Do Bluetooth hearing aids support TV and laptop streaming?",
    a: "Yes, Bluetooth hearing aids can pair with TVs, laptops, and tablets using built-in Bluetooth or accessories like TV streamers. This lets you enjoy movies, online meetings, and shows with clear, personalized sound directly in your ears.",
  },
  {
    q: "Which are the best Bluetooth hearing aid brands in India?",
    a: "Top Bluetooth hearing aid brands in India include Signia, Widex, Phonak, Oticon, and Starkey. These brands offer advanced noise cancellation, AI speech enhancement, and seamless smartphone integration for users of all ages.",
  },
  {
    q: "Are Bluetooth hearing aids suitable for all types of hearing loss?",
    a: "Bluetooth hearing aids are available in various styles and power levels — from small in-ear models for mild loss to behind-the-ear options for severe hearing loss. An audiologist can help you choose the best model for your hearing profile.",
  },
  {
    q: "Do Bluetooth hearing aids need internet to work?",
    a: "No, Bluetooth hearing aids don’t require internet. They use short-range wireless connectivity to pair directly with your devices. However, the companion mobile app may need the internet for firmware updates or advanced settings.",
  },
  {
    q: "Are Bluetooth hearing aids comfortable to wear?",
    a: "Yes, Bluetooth hearing aids are designed for all-day comfort with lightweight materials and ergonomic designs. Many are custom-fitted to your ear shape, making them comfortable even in India’s humid conditions.",
  },
  {
    q: "Where can I buy Bluetooth hearing aids in India?",
    a: "You can buy Bluetooth hearing aids from authorized hearing aid centers and audiologists in major cities like Delhi, Mumbai, Bangalore, and Chennai. Insono Hearing also offers free hearing tests, expert fitting, and price match guarantees across India.",
  },
];


// ✅ Breadcrumb structured data (optional for SEO)
const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://www.insonohearing.com",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Hearing Aids",
      item: "https://www.insonohearing.com/hearing-aids",
    },
    {
      "@type": "ListItem",
      position: 3,
      name: "Signia",
      item: "https://www.insonohearing.com/hearing-aids/bluetooth",
    },
  ],
};

export default function SigniaPage() {
  return (
    <>
      {/* ✅ Breadcrumb JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* 🟦 HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 mt-30 md:px-20 flex flex-col md:flex-row items-center gap-6">
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold leading-snug mb-3">
            Top Hearing Aids with Bluetooth Connectivity
          </h1>
          <p className="text-gray-700 mb-5 text-sm sm:text-base">
            Top rated digital hearing aids with <strong>Bluetooth connectivity</strong> —
            Signia, Widex, Phonak, Oticon & other top rated hearing aids with smooth bluetooth connectivity options
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
            <Link
              href="/price-download?utm_source=bluetooth-page&utm_medium=hero"
              className="bg-[#184A99] text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-[#0f3a7e] transition text-center"
            >
              Download Price List
            </Link>
            <Link
              href="/appointment?utm_source=bluetooth-page&utm_medium=hero"
              className="border border-[#184A99] text-[#184A99] px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-[#184A99] hover:text-white transition text-center"
            >
              Book Free Consultation
            </Link>
          </div>
        </div>

        <div className="flex-1 flex justify-center">
          <video
    className="rounded-lg w-full max-w-[500px] h-auto object-cover"
    src="/video/signia-bct.mp4"
    autoPlay
    loop
    muted
    playsInline
  />

        </div>
      </section>

       <CategoryProductSection
  category="bluetooth"
  title="Best Bluetooth Digital Hearing Aids"
  description="Explore our top-selling Bluetooth hearing aids. Discreet, powerful, and designed for all-day comfort."
  limit={4}
/>

 
       

<section className="relative overflow-hidden py-14 px-4">
  {/* 🌈 Background blobs (behind content) */}
  <div className="absolute top-0 left-0 w-48 h-48 sm:w-72 sm:h-72 bg-[#E0ECFF] rounded-full blur-3xl opacity-60"></div>
  <div className="absolute bottom-0 right-0 w-56 h-56 sm:w-80 sm:h-80 bg-[#FFF3E0] rounded-full blur-3xl opacity-50"></div>
  <div className="absolute top-1/2 left-1/2 w-72 h-72 sm:w-96 sm:h-96 bg-gradient-to-r from-[#E0ECFF] to-[#FFF3E0] rounded-full blur-2xl opacity-40 -translate-x-1/2 -translate-y-1/2"></div>

  <div className="relative max-w-7xl mx-auto text-center">
    {/* 🧠 Heading */}
    <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold mb-3 sm:mb-4">
      Why Choose <span className="text-[#184A99]">Digital Hearing Aids?</span>
    </h2>
    <p className="text-gray-700 text-sm sm:text-base max-w-2xl mx-auto mb-10">
      <strong>Digital Hearing Aids</strong> blends German innovation with modern hearing
      technology — Bluetooth streaming, rechargeable power, invisible CIC
      designs, and unmatched comfort.
    </p>

    {/* 🌟 Feature Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {/* Card 1 */}
      <div className="flex flex-col items-center p-6 rounded-xl bg-white/80 backdrop-blur-md shadow-md hover:shadow-lg transition">
        <div className="mb-4 bg-[#184A99]/10 p-3 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-[#184A99]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553 2.276A1 1 0 0120 13.17V18a1 1 0 01-1 1H5a1 1 0 01-1-1v-4.83a1 1 0 01.447-.894L9 10m6 0V6a3 3 0 00-6 0v4m6 0H9" />
          </svg>
        </div>
        <h3 className="font-semibold text-gray-900 mb-2 text-base sm:text-lg">
          Bluetooth Streaming
        </h3>
        <p className="text-sm text-gray-600 text-center">
          Connect to smartphones & TVs with crystal-clear sound.
        </p>
      </div>

      {/* Card 2 */}
      <div className="flex flex-col items-center p-6 rounded-xl bg-white/80 backdrop-blur-md shadow-md hover:shadow-lg transition">
        <div className="mb-4 bg-[#FF9800]/10 p-3 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-[#FF9800]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="font-semibold text-gray-900 mb-2 text-base sm:text-lg">
          Rechargeable Power
        </h3>
        <p className="text-sm text-gray-600 text-center">
          Enjoy all-day battery life with quick charging.
        </p>
      </div>

      {/* Card 3 */}
      <div className="flex flex-col items-center p-6 rounded-xl bg-white/80 backdrop-blur-md shadow-md hover:shadow-lg transition">
        <div className="mb-4 bg-[#4CAF50]/10 p-3 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-[#4CAF50]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="font-semibold text-gray-900 mb-2 text-base sm:text-lg">
          Invisible CIC Design
        </h3>
        <p className="text-sm text-gray-600 text-center">
          Practically invisible fit with maximum comfort.
        </p>
      </div>

      {/* Card 4 */}
      <div className="flex flex-col items-center p-6 rounded-xl bg-white/80 backdrop-blur-md shadow-md hover:shadow-lg transition">
        <div className="mb-4 bg-[#673AB7]/10 p-3 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-[#673AB7]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h3 className="font-semibold text-gray-900 mb-2 text-base sm:text-lg">
          German Engineering
        </h3>
        <p className="text-sm text-gray-600 text-center">
          World-class precision tailored for India.
        </p>
      </div>
    </div>
  </div>
</section>



     
     

     

      

     

     

     <Whychoose/>
      <ImageShowcaseSection
        title="Official Certifications from Signia, Phonak & Widex"
        description="Insono Hearing Solutions is an authorized partner for leading global hearing aid brands including Signia, Phonak, Widex, and Oticon. These official certifications reflect our trusted expertise and commitment to world-class hearing care in India"
        images={[
          { src: "/images/certifications/signia.jpg", alt: "Signia Authorised partner" },
          { src: "/images/certifications/phonak.jpeg", alt: "Phonak Certification" },
          { src: "/images/certifications/widex.png", alt: "Widex Authorised Partner" },
        ]}
      />



<FAQ faqs={bluetoothHearingAidFaqs} heading="Bluetooth Hearing Aids : FAQs" />


      {/* 🟤 RELATED LINKS */}
     <section className="bg-gradient-to-br from-[#F7F9FC] to-[#E8EEFB] py-12 px-4">
      <div className="max-w-6xl mx-auto text-center">
        {/* 🧠 Section Title */}
        <h2 className="text-2xl sm:text-3xl font-extrabold mb-3">
          Explore More Hearing Solutions
        </h2>
        <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto mb-10">
          Discover advanced hearing aid technologies and top global brands
          trusted across India.
        </p>

        {/* 🌟 Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1 */}
          <Link
            href="/hearing-aids/phonak"
            className="group flex flex-col items-center bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition"
          >
            <div className="mb-3 bg-[#184A99]/10 p-3 rounded-full">
              <Headphones className="w-7 h-7 text-[#184A99]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-[#184A99]">
              Phonak Hearing Aids
            </h3>
            <p className="text-xs text-gray-600 text-center">
              Swiss precision for exceptional hearing clarity.
            </p>
          </Link>

          {/* Card 2 */}
          <Link
            href="/hearing-aids/widex"
            className="group flex flex-col items-center bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition"
          >
            <div className="mb-3 bg-[#184A99]/10 p-3 rounded-full">
              <Waves className="w-7 h-7 text-[#184A99]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-[#184A99]">
              Widex Hearing Aids
            </h3>
            <p className="text-xs text-gray-600 text-center">
              Natural sound quality with Danish innovation.
            </p>
          </Link>

          {/* Card 3 */}
          <Link
            href="/hearing-aids/bluetooth"
            className="group flex flex-col items-center bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition"
          >
            <div className="mb-3 bg-[#184A99]/10 p-3 rounded-full">
              <Bluetooth className="w-7 h-7 text-[#184A99]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-[#184A99]">
              Bluetooth Hearing Aids
            </h3>
            <p className="text-xs text-gray-600 text-center">
              Seamlessly connect to phones, TVs, and more.
            </p>
          </Link>

          {/* Card 4 */}
          <Link
            href="/hearing-aids/rechargeable"
            className="group flex flex-col items-center bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition"
          >
            <div className="mb-3 bg-[#184A99]/10 p-3 rounded-full">
              <BatteryCharging className="w-7 h-7 text-[#184A99]" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-[#184A99]">
              Rechargeable Hearing Aids
            </h3>
            <p className="text-xs text-gray-600 text-center">
              All-day power with fast and easy charging.
            </p>
          </Link>
        </div>
      </div>
    </section>


    </>
  );
}
