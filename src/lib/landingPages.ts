// Landing pages built for paid campaigns with the new lead forms (shown in Admin → Landing Pages).
// Add a row here whenever a new campaign page is created.

export interface LandingPageInfo {
  path: string;
  name: string;
  group: string;
  /** Lead form ID (Admin → Lead Forms). */
  form: string;
  traffic: string;
  notes?: string;
  /** Extra links, e.g. headline variants. */
  variants?: { label: string; href: string }[];
  indexed: boolean;
}

const offer = (slug: string, name: string, notes: string): LandingPageInfo => ({
  path: `/landing/offers/${slug}`,
  name,
  group: "Display & social offer articles",
  form: "display-offers",
  traffic: "Meta / Google Display",
  notes,
  indexed: false,
});

export const LANDING_PAGES: LandingPageInfo[] = [
  offer("hearing-aid-offer", "Offer: best price (for yourself)", "Persona: retired 60–70, price-conscious"),
  offer("hearing-aid-offer-for-parents", "Offer: best price (for parents)", "Son/daughter buying for a parent"),
  offer("invisible-hearing-aids", "Invisible + clear sound (for yourself)", "45–60, embarrassed to wear a visible aid"),
  offer("invisible-hearing-aids-for-parents", "Invisible + clear sound (for parents)", "Parent refuses a visible hearing aid"),
  offer("german-hearing-aids", "German technology, Signia (for yourself)", "Quality-minded 55–70"),
  offer("german-hearing-aids-for-parents", "German technology, Signia (for parents)", "Child wants a reliable brand"),
  offer("rechargeable-hearing-aids", "Rechargeable + Bluetooth (for yourself)", "Phone/WhatsApp user 50–65"),
  offer("rechargeable-hearing-aids-for-parents", "Rechargeable + Bluetooth (for parents)", "Parents miss calls, batteries are hard"),
  {
    path: "/landing/digital-hearing-machine",
    name: "Digital hearing aids: Signia & Phonak",
    group: "Google Display",
    form: "digital-qualify",
    traffic: "Google Display",
    notes: "Headline follows the ad's ?type=",
    variants: ["invisible", "rechargeable", "powerful", "german"].map((t) => ({
      label: `?type=${t}`,
      href: `/landing/digital-hearing-machine?type=${t}`,
    })),
    indexed: false,
  },
  {
    path: "/landing/signia-kolkata",
    name: "Signia hearing aids in Kolkata",
    group: "Google Search, Kolkata",
    form: "default",
    traffic: "Google Search",
    notes: "Garia clinic, areas served, Signia price cards",
    indexed: true,
  },
  {
    path: "/landing/hearing-aids-kolkata",
    name: "Hearing aids in Kolkata (all brands)",
    group: "Google Search, Kolkata",
    form: "default",
    traffic: "Google Search",
    notes: "Garia clinic, areas served, all-brand price cards",
    indexed: true,
  },
  {
    path: "/request-received?name=Test",
    name: "Thank-you page after a lead",
    group: "Lead flow",
    form: "–",
    traffic: "After form submit",
    notes: "Does not fire a conversion itself",
    indexed: false,
  },
  {
    path: "/landing/form-test",
    name: "Lead form test page (internal)",
    group: "Internal",
    form: "default",
    traffic: "Internal only",
    notes: "A real submit here creates a real lead and conversion",
    indexed: false,
  },
];

/** Admin tools added for the lead forms. */
export const ADMIN_TOOLS = [
  { href: "/admin/leads", name: "Leads", text: "Every lead with answers, CTA, UTMs, click IDs and email status; CSV export." },
  { href: "/admin/leads/engagement", name: "Traffic & Engagement", text: "Charts: visits, time on page, scrolling, button taps and form results by channel, page, campaign or keyword." },
  { href: "/admin/leads/sources", name: "Leads by Source", text: "Visitors, form opens, leads and qualified leads by platform, placement, campaign, ad set, ad or page." },
  { href: "/admin/forms", name: "Lead Forms", text: "Edit questions, lead values, trust elements, email recipients and tracking per form." },
  { href: "/admin/lead-settings", name: "Lead Email Settings", text: "Sender and fallback recipients for lead emails." },
  { href: "/lp.html", name: "All landing pages + tracking guide", text: "Every landing page, how conversions are sent and the UTM templates for ads." },
];
