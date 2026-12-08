import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Insono Hearing collects, uses and protects your personal data.",
  alternates: { canonical: "/privacy-policy" },
};

// DRAFT – review with the business owner / legal adviser before relying on it.
export default function PrivacyPolicyPage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-12 text-gray-800 leading-relaxed pt-24">
      <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
      <p className="mb-8">Last updated: <span className="font-medium">8 December 2026</span></p>

      <p className="mb-6">
        This policy explains how <span className="font-semibold">Insono Hearing</span> (&quot;we&quot;, &quot;us&quot;) collects, uses,
        shares and protects your personal data when you use our website, fill in our forms, or call or message us. It is
        written in line with India&apos;s Digital Personal Data Protection Act, 2023.
      </p>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">1. What we collect</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li><strong>Details you give us:</strong> your name, mobile number, email address, city, and the answers you choose in our forms (for example, who the hearing test is for).</li>
          <li><strong>How you found us:</strong> the advert or link you came from, including campaign tags (UTM parameters), ad click identifiers (such as Google&apos;s gclid or Meta&apos;s fbclid), the referring website, and the page you first landed on.</li>
          <li><strong>Device and visit details:</strong> IP address, approximate location (city, region, country) derived from it, browser and device type, screen size, language, time zone, the pages where you opened or submitted a form, and the buttons you tapped.</li>
          <li><strong>Cookies and similar identifiers:</strong> a random visitor ID stored in your browser for up to 90 days, and cookies set by Google and Meta advertising and analytics tools.</li>
          <li><strong>Calls and messages:</strong> when you tap our call or WhatsApp buttons we record that the tap happened, on which page, and the visit details above.</li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">2. Why we use it</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>To contact you by call, SMS or WhatsApp about your enquiry, book your hearing test or trial, and provide our services.</li>
          <li>To understand which adverts and pages bring enquiries, so we can improve our website and advertising.</li>
          <li>To measure advertising results with Google and Meta, including by sharing a secure, one-way coded (hashed) version of your phone number or email so they can match it to an ad click.</li>
          <li>To prevent spam and misuse, and to meet legal obligations.</li>
        </ul>
        <p className="mt-3">We process your data on the basis of the consent you give when you submit a form or contact us. You can withdraw it at any time (see section 6).</p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">3. Who we share it with</h2>
        <p className="mb-2">We do not sell your personal data. We share it only with service providers who process it on our behalf:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Our clinics and audiologists, to serve your enquiry.</li>
          <li>Google (Analytics, Ads and Tag Manager) and Meta (Facebook/Instagram), to measure and improve advertising.</li>
          <li>Our email delivery provider, form and CRM providers (for example Zoho), and our website hosting and database providers.</li>
          <li>Authorities, where the law requires it.</li>
        </ul>
        <p className="mt-3">Some of these providers may store data outside India, with safeguards required by law.</p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">4. How long we keep it</h2>
        <p>
          We keep enquiry details for as long as needed to serve you and for our records, and for no longer than 3 years
          after your last contact with us unless the law requires longer. The visitor ID in your browser expires after 90 days.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">5. How we protect it</h2>
        <p>
          Data is sent over encrypted connections (HTTPS). Access to our lead records is limited to authorised staff
          with password-protected accounts.
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">6. Your rights</h2>
        <p className="mb-2">You can ask us to:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>tell you what personal data we hold about you and how it is used;</li>
          <li>correct or update it;</li>
          <li>delete it, or stop contacting you (withdraw consent);</li>
          <li>nominate someone to exercise these rights on your behalf.</li>
        </ul>
        <p className="mt-3">You can also clear cookies and site data in your browser at any time.</p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">7. Grievance officer and contact</h2>
        <p>
          For any request or complaint about your personal data, contact our Grievance Officer at{" "}
          <a href="mailto:contact@insonohearing.com" className="text-blue-700 underline">contact@insonohearing.com</a>{" "}
          or call <a href="tel:+916204260510" className="text-blue-700 underline">+91 62042 60510</a>. We will respond
          within 30 days. If you are not satisfied, you may approach the Data Protection Board of India.
        </p>
        <p className="mt-3">
          See also our <Link href="/terms" className="text-blue-700 underline">Terms and Conditions</Link> and{" "}
          <Link href="/contact-us" className="text-blue-700 underline">Contact us</Link> page.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">8. Changes to this policy</h2>
        <p>We may update this policy. The date at the top shows when it last changed.</p>
      </section>
    </main>
  );
}
