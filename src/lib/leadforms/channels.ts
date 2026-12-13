// Where a visit came from, worked out from the page URL and the referrer.
// Used by /api/lf-visit (to store it) and the Traffic & Engagement report (labels).

export const CHANNELS = {
  google_ads: "Google Ads",
  meta_ads: "Facebook / Instagram ads",
  microsoft_ads: "Microsoft (Bing) Ads",
  other_paid: "Other paid ads",
  organic_search: "Organic search",
  facebook: "Facebook / Instagram (not tagged as ad)",
  chatgpt: "ChatGPT",
  other_ai: "Other AI assistants",
  other_social: "Other social",
  referral: "Other websites",
  direct: "Direct / unknown",
} as const;
export type Channel = keyof typeof CHANNELS;

const PAID_MEDIUM = /cpc|ppc|cpm|cpv|paid|display|remarketing|retargeting|shopping|^ads?$/;
const META_SOURCE = /^(fb|ig|an|msg|facebook|instagram|messenger|audience_network|meta|facebook\.com|instagram\.com)$/;
const META_HOST = /(^|\.)(facebook|instagram|messenger|threads)\.(com|net)$|(^|\.)fb\.(me|com)$/;
const CHATGPT = /(^|\.)(chatgpt|openai)(\.com)?$/;
const OTHER_AI = /perplexity|gemini|copilot|claude|anthropic|deepseek|grok/;
const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia)\.[a-z.]+$|^search\.brave\.com$/;
const SOCIAL = /(^|\.)(twitter|linkedin|youtube|pinterest|reddit|tiktok|snapchat|quora|whatsapp)\.[a-z.]+$|^(t\.co|x\.com|lnkd\.in|youtu\.be|wa\.me)$/;

export interface VisitSource {
  channel: Channel;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  term: string | null;
  content: string | null;
  placement: string | null;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** @param query the landing URL's query string · @param referrer empty for direct or internal */
export function visitSource(query: string, referrer: string): VisitSource {
  const p = new Map<string, string>();
  new URLSearchParams(query).forEach((v, k) => {
    // An unfilled ad macro ("{keyword}", "{{ad.name}}") is not a value.
    if (v.trim() && !/^\{.*\}$/.test(v.trim())) p.set(k.toLowerCase(), v.trim().slice(0, 300));
  });
  const has = (...keys: string[]) => keys.some((k) => p.has(k));
  const src = (p.get("utm_source") || "").toLowerCase();
  const med = (p.get("utm_medium") || "").toLowerCase();
  const ref = hostOf(referrer);
  const paid = PAID_MEDIUM.test(med);

  const channel = ((): Channel => {
    if (has("msclkid")) return "microsoft_ads";
    if (has("gclid", "gbraid", "wbraid")) return "google_ads";
    if (CHATGPT.test(src) || CHATGPT.test(ref)) return "chatgpt";
    if (OTHER_AI.test(src) || OTHER_AI.test(ref)) return "other_ai";
    if (META_SOURCE.test(src) || has("fbclid") || META_HOST.test(ref)) {
      // Facebook adds fbclid to ordinary posts too, so an ad needs ad tags as well.
      const ad = paid || has("ad_id", "adset_id", "campaign_id") || (/^(fb|ig|an|msg)$/.test(src) && has("utm_campaign"));
      if (!src || META_SOURCE.test(src)) return ad ? "meta_ads" : "facebook";
    }
    if (paid && /google|youtube/.test(src)) return "google_ads";
    if (paid && /bing|microsoft/.test(src)) return "microsoft_ads";
    if (paid || has("ttclid", "li_fat_id", "twclid", "dclid")) return "other_paid";
    if (has("gad_source", "gad_campaignid")) return "google_ads";
    if (SEARCH.test(ref) || SEARCH.test(`${src}.com`)) return "organic_search";
    if (SOCIAL.test(ref) || SOCIAL.test(`${src}.com`)) return "other_social";
    return src || ref ? "referral" : "direct";
  })();

  return {
    channel,
    source: p.get("utm_source") || ref || null,
    medium: p.get("utm_medium") || null,
    campaign: p.get("utm_campaign") || null,
    term: p.get("utm_term") || p.get("keyword") || null,
    content: p.get("utm_content") || null,
    placement: p.get("placement") || null,
  };
}
