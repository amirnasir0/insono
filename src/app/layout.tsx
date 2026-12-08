// app/layout.tsx
import NavigationWrapper from "@/components/NavigationWrapper";
import ChatWidgetLoader from "@/components/ChatWidgetLoader";
import NewsPublisherScript from "@/components/NewsPublisherScript";
import "./globals.css";
import type { Metadata } from "next";
import GtmLoader from "@/components/GtmLoader";
import LeadFormScripts from "@/components/LeadFormScripts";
import { LEADFORM_BOOTSTRAP } from "@/lib/leadforms/bootstrap";

export const metadata: Metadata = {
  title: {
    default: "Insono Hearing",
    template: "%s | Insono Hearing",
  },
  description: "Affordable, reliable hearing aids with local support.",
  keywords: [
    "Hearing Aids",
    "Affordable Hearing Solutions",
    "Insono Hearing",
    "Digital Hearing Aids",
    "Hearing Care",
  ],
  authors: [{ name: "Insono Hearing" }],
  creator: "Insono Hearing",
  metadataBase: new URL("https://insonohearing.com"),
  openGraph: {
    title: "Insono Hearing",
    description: "Affordable, reliable hearing aids with local support.",
    url: "https://insonohearing.com",
    siteName: "Insono Hearing",
    images: [
      {
        url: "https://insonohearing.com/logo.webp",
        width: 1200,
        height: 630,
        alt: "Insono Hearing",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Insono Hearing",
    description: "Affordable, reliable hearing aids with local support.",
    images: ["https://insonohearing.com/logo.webp"],
    creator: "@insonohearing",
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta
          name="google-site-verification"
          content="_w3rNIazk1WMe-urSCcrtpzyAcqTeopxMU1qqLd0p6k"
        />
        {/* Preconnect to third-party origins to eliminate connection setup latency */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="dns-prefetch" href="https://chat-xbot.webspecia.in" />
        <link rel="dns-prefetch" href="https://wa.me" />
        {/* Preload primary font so it's fetched in parallel with CSS */}
        <link
          rel="preload"
          href="/fonts/Webspecia-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />

        {/* Lead forms: open instantly even if a CTA is tapped before /lf/embed.js loads */}
        <script dangerouslySetInnerHTML={{ __html: LEADFORM_BOOTSTRAP }} />
      </head>

      <body className="font-museo text-gray-900 antialiased bg-gradient-to-b from-[#eaf5ff] to-white min-h-screen">
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-T3FWLWC8"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <NavigationWrapper>{children}</NavigationWrapper>

        {/* ✅ Global chat widget – loads once, after hydration */}
        <ChatWidgetLoader />
        <NewsPublisherScript />
        {/* GTM: on first interaction for /landing/*, after load+idle everywhere else */}
        <GtmLoader />
        <LeadFormScripts />
      </body>
    </html>
  );
}
