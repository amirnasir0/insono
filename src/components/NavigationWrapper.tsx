"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { LEADFORM_LANDING_PAGES } from "@/lib/leadforms/pages";

// Split per site section so landing pages don't download the main-site nav
// (which pulls in framer-motion) and footer, and vice versa. SSR stays on.
const Navigation = dynamic(() => import("./Navigation"));
const LandingNav = dynamic(() => import("./LandingNav"));
const Footer = dynamic(() => import("./Footer"));

export default function NavigationWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Hide global nav & footer for all /landing/* pages (they have their own headers)
  const isLandingPage =
    pathname === "/landing" || pathname.startsWith("/landing/");

  // Hide global nav & footer for all /admin/* pages
  const isAdminPage =
    pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminPage) {
    return <>{children}</>;
  }

  return (
    <>
      {isLandingPage ? (
        LEADFORM_LANDING_PAGES[pathname] ? (
          // display:contents keeps the nav's sticky positioning; the prefix names its CTAs per page
          <div className="contents" data-leadform-cta-prefix={pathname.split("/").pop()}>
            <LandingNav leadForm={LEADFORM_LANDING_PAGES[pathname]} />
          </div>
        ) : (
          <LandingNav />
        )
      ) : (
        <Navigation />
      )}

      <main className={!isLandingPage ? "pt-9 md:pt-12" : ""}>
        {children}
      </main>

      {!isLandingPage && <Footer />}
    </>
  );
}
