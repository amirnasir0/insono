// Landing pages whose site-wide parts (LandingNav: "Compare Now" + mobile bottom bar)
// open the new lead form instead of the Zoho pop-up. Path → form ID.
// Only these pages are recorded in Admin → Traffic & Engagement: add every new lead-form page here.
export const LEADFORM_LANDING_PAGES: Record<string, string> = {
  "/landing/signia-kolkata": "default",
  "/landing/hearing-aids-kolkata": "default",
  "/landing/digital-hearing-machine": "digital-qualify",
  // Display & social offer pages (src/app/landing/offers/content.ts)
  ...Object.fromEntries(
    [
      "hearing-aid-offer",
      "hearing-aid-offer-for-parents",
      "invisible-hearing-aids",
      "invisible-hearing-aids-for-parents",
      "german-hearing-aids",
      "german-hearing-aids-for-parents",
      "rechargeable-hearing-aids",
      "rechargeable-hearing-aids-for-parents",
    ].map((slug) => [`/landing/offers/${slug}`, "display-offers"]),
  ),
};
