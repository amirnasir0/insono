import type { VisitSource } from "./channels";

// The fields Admin → Leads can filter and group by. Visits and leads both carry them.
export const DIMENSIONS = {
  source: "Source",
  campaign: "Campaign",
  term: "Keyword",
  landing: "Landing page",
  content: "Ad",
  placement: "Placement",
  device: "Device",
  form: "Form",
  cta: "Button",
} as const;
export type Dimension = keyof typeof DIMENSIONS;
export type Dims = Record<Dimension, string>;

export const DIMENSION_KEYS = Object.keys(DIMENSIONS) as Dimension[];
/** Shown unless the admin chooses otherwise. */
export const MAIN_DIMENSIONS: Dimension[] = ["source", "campaign", "term", "landing"];
export const NONE = "(none)";

/** Form sessions that count as a lead: "lead" = counted at an earlier step, "completed" = finished the form. */
export const LEAD_STATUSES = ["lead", "completed"];

/** "google / cpc" from utm_source / utm_medium; worked out from the click ID or referrer when there are no UTMs. */
export function sourceLabel(s: Pick<VisitSource, "channel" | "source" | "medium">): string {
  const src = (s.source || "").toLowerCase();
  const med = (s.medium || "").toLowerCase();
  const of = (name: string, kind: string) => `${src || name} / ${med || kind}`;
  switch (s.channel) {
    case "google_ads":
      return of("google", "ads");
    case "microsoft_ads":
      return of("bing", "ads");
    case "meta_ads":
      return of("facebook", "ads");
    case "organic_search":
      return `${/google|bing|yahoo|duckduckgo|yandex|baidu|ecosia|brave/.exec(src)?.[0] || src || "search"} / ${med || "organic"}`;
    case "facebook":
    case "other_social": // "l.facebook.com" and "facebook.com" are the same place
      return `${src.replace(/^(l|lm|m|www)\./, "").replace(/\.com$/, "") || "facebook"} / ${med || "social"}`;
    case "other_paid":
      return of(NONE, "ads");
    case "direct":
      return med ? of(NONE, "") : "(direct)";
    default:
      return of(NONE, "referral");
  }
}
