"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

/** Loads the lead-form embed on every page except /admin, after the page has loaded. */
export default function LeadFormScripts() {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <Script id="lf-embed" src="/lf/embed.js" strategy="lazyOnload" data-prefetch="default" />;
}
