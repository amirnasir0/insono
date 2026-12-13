/*!
 * Insono lead forms – embed script (no dependencies, ES5 syntax).
 *
 * Triggers:
 *   <a href="#" data-leadform-open="FORM_ID" data-leadform-cta="hero">Book now</a>
 *   <div data-leadform="FORM_ID"></div>            renders a styled button
 *   <div data-leadform-inline="FORM_ID"></div>     renders the form inline
 *   window.LeadForm.open("FORM_ID", { cta: "sticky-bar", redirectUrl: "/thanks?name={name}" })
 * Load: <script src="/lf/embed.js" async data-prefetch="FORM_ID"></script>
 */
(function () {
  "use strict";
  var win = window;
  var doc = document;
  if (win.LeadForm && win.LeadForm.ready) return;

  // ── Setup ──────────────────────────────────────────────────────────────────
  var script = doc.currentScript || doc.querySelector('script[src*="/lf/embed.js"]');
  var BASE = (function () {
    try { return new URL(script.src, location.href).origin; } catch (e) { return location.origin; }
  })();
  var API = BASE + "/api/lf/";
  var DAY = 864e5;
  var NINETY_DAYS = 90 * DAY;
  var IS_ADMIN = /^\/admin(\/|$)/.test(location.pathname);

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (src) for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }
  function lsGet(k) { try { return win.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { win.localStorage.setItem(k, v); } catch (e) {} }
  function ssGet(k) { try { return win.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { win.sessionStorage.setItem(k, v); } catch (e) {} }
  function readJSON(raw) { if (!raw) return null; try { return JSON.parse(raw); } catch (e) { return null; } }
  function nowIso() { return new Date().toISOString(); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function uuid() {
    if (win.crypto && typeof win.crypto.randomUUID === "function") return win.crypto.randomUUID();
    var b = new Uint8Array(16);
    if (win.crypto && win.crypto.getRandomValues) win.crypto.getRandomValues(b);
    else for (var i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    var h = [];
    for (var j = 0; j < 16; j++) h.push((b[j] + 0x100).toString(16).slice(1));
    return h.slice(0, 4).join("") + "-" + h.slice(4, 6).join("") + "-" + h.slice(6, 8).join("") + "-" +
      h.slice(8, 10).join("") + "-" + h.slice(10, 16).join("");
  }

  // ── Visitor & attribution ──────────────────────────────────────────────────
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"];
  var CLICK_ID_KEYS = ["gclid", "gbraid", "wbraid", "gad_source", "fbclid", "msclkid", "ttclid",
    "li_fat_id", "twclid", "sccid", "dclid", "yclid", "epik", "rdt_cid"];
  var COOKIE_KEYS = ["_fbp", "_fbc", "_ga", "_gcl_aw", "_gcl_au", "_ttp", "_uetvid", "_uetmsclkid"];
  var FT_KEYS = UTM_KEYS.concat(["gclid", "gbraid", "wbraid", "fbclid", "msclkid", "channel", "referrer", "landing_page"]);
  var AI_RE = /chatgpt|openai|perplexity|gemini|bard|copilot|claude|anthropic/i;
  var SEARCH_RE = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia|naver|ask|aol)\.[a-z.]+$|(^|\.)search\.brave\.com$/i;
  var SOCIAL_RE = /(^|\.)(facebook|instagram|twitter|linkedin|youtube|pinterest|reddit|tiktok|snapchat|quora|threads|whatsapp)\.[a-z.]+$|(^|\.)(t\.co|x\.com|lnkd\.in|youtu\.be|fb\.me|l\.facebook\.com|lm\.facebook\.com)$/i;

  function visitorId() {
    var v = readJSON(lsGet("lf_vid"));
    var id = v && v.id && Date.now() - v.at < NINETY_DAYS ? v.id : uuid();
    lsSet("lf_vid", JSON.stringify({ id: id, at: Date.now() })); // rolling 90 days
    return id;
  }

  function hostOf(url) { try { return new URL(url).hostname.toLowerCase(); } catch (e) { return ""; } }
  function bare(h) { return h.replace(/^www\./, ""); }

  function detectChannel(p, refHost) {
    var src = (p.utm_source || "").toLowerCase();
    var med = (p.utm_medium || "").toLowerCase();
    if (AI_RE.test(src) || AI_RE.test(refHost)) return "ai_assistant";
    if (p.gclid || p.gbraid || p.wbraid) return "google_ads";
    if (p.fbclid) return "meta_ads";
    if (p.msclkid) return "microsoft_ads";
    if (/cpc|ppc|paid/.test(med)) return "paid";
    if (SEARCH_RE.test(refHost) || SEARCH_RE.test(src + ".com")) return "organic_search";
    if (SOCIAL_RE.test(refHost) || SOCIAL_RE.test(src + ".com")) return "social";
    if (!refHost || bare(refHost) === bare(location.hostname)) return src ? "referral" : "direct";
    return "referral";
  }

  function captureAttribution() {
    var params;
    try { params = new URL(location.href).searchParams; } catch (e) { return; }
    var p = {};
    var hasCampaign = false;
    var extra = 0;
    params.forEach(function (value, key) {
      var k = key.toLowerCase();
      if (!value) return;
      if (UTM_KEYS.indexOf(k) > -1 || CLICK_ID_KEYS.indexOf(k) > -1) {
        p[k] = value.slice(0, 500);
        hasCampaign = true;
      } else if (extra < 20 && /^[a-z0-9_.-]{1,40}$/.test(k)) {
        p["q_" + k] = value.slice(0, 200);
        extra++;
      }
    });
    var refHost = hostOf(doc.referrer);
    var external = !!refHost && bare(refHost) !== bare(location.hostname);
    var firstPageOfVisit = !ssGet("lf_visit");
    ssSet("lf_visit", "1");

    var lt = readJSON(lsGet("lf_lt"));
    if (lt && Date.now() - (lt._at || 0) > NINETY_DAYS) lt = null;

    // A new touch: campaign params or an external referrer, or no touch stored yet.
    // A plain direct visit does not overwrite an earlier campaign touch.
    if (hasCampaign || external || !lt || (firstPageOfVisit && !lt)) {
      lt = assign({}, p, {
        channel: detectChannel(p, external ? refHost : ""),
        referrer: external ? doc.referrer.slice(0, 1000) : "",
        landing_page: location.href.slice(0, 1000),
        last_touch_at: nowIso(),
        _at: Date.now()
      });
      lsSet("lf_lt", JSON.stringify(lt));
    }

    var ft = readJSON(lsGet("lf_ft"));
    if (!ft || Date.now() - (ft._at || 0) > NINETY_DAYS) {
      ft = { first_touch_at: lt.last_touch_at, _at: Date.now() };
      for (var i = 0; i < FT_KEYS.length; i++) if (lt[FT_KEYS[i]]) ft["ft_" + FT_KEYS[i]] = lt[FT_KEYS[i]];
      lsSet("lf_ft", JSON.stringify(ft));
    }
  }

  function readCookies() {
    var out = {};
    var parts = (doc.cookie || "").split(/;\s*/);
    for (var i = 0; i < parts.length; i++) {
      var eq = parts[i].indexOf("=");
      if (eq < 1) continue;
      var name = parts[i].slice(0, eq);
      if (COOKIE_KEYS.indexOf(name) > -1) {
        try { out["ck_" + name] = decodeURIComponent(parts[i].slice(eq + 1)).slice(0, 500); }
        catch (e) { out["ck_" + name] = parts[i].slice(eq + 1).slice(0, 500); }
      }
    }
    return out;
  }

  function deviceType() {
    var ua = navigator.userAgent || "";
    if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
    if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) return "mobile";
    return "desktop";
  }

  function getTracking() {
    var t = {};
    var lt = readJSON(lsGet("lf_lt")) || {};
    var ft = readJSON(lsGet("lf_ft")) || {};
    var k;
    for (k in lt) if (k !== "_at" && lt[k]) t[k] = String(lt[k]);
    for (k in ft) if (k !== "_at" && ft[k]) t[k] = String(ft[k]);
    assign(t, readCookies());
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    assign(t, {
      page_title: (doc.title || "").slice(0, 300),
      language: navigator.language || "",
      timezone: tz,
      screen: (win.screen ? win.screen.width + "x" + win.screen.height : ""),
      device: deviceType()
    });
    // Links the lead to its visit in the Traffic & Engagement report (LandingTracker.tsx).
    if (win.__lfVisit) t.visit_id = win.__lfVisit;
    for (k in t) if (!t[k]) delete t[k];
    return t;
  }

  // ── Network ────────────────────────────────────────────────────────────────
  function post(formId, payload, useBeacon) {
    var url = API + encodeURIComponent(formId);
    var body = JSON.stringify(payload);
    if (useBeacon && navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }))) return Promise.resolve(null);
      } catch (e) {}
    }
    return fetch(url, {
      method: "POST",
      body: body,
      headers: { "Content-Type": "text/plain" },
      keepalive: body.length < 60000,
      credentials: "omit"
    });
  }

  var designs = {};
  var loading = {};
  function loadDesign(formId) {
    if (designs[formId]) return Promise.resolve(designs[formId]);
    if (loading[formId]) return loading[formId];
    loading[formId] = fetch(API + encodeURIComponent(formId), { credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("Form " + formId + ": " + r.status); return r.json(); })
      .then(function (d) { designs[formId] = d; delete loading[formId]; return d; },
        function (e) { delete loading[formId]; throw e; });
    return loading[formId];
  }

  // ── Validation (mirrors the server) ───────────────────────────────────────
  function normalizePhone(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? "+91" + d : null;
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim()); }
  function isEmpty(v) {
    if (v == null) return true;
    if (typeof v === "string") return v.replace(/^\s+|\s+$/g, "") === "";
    if (Object.prototype.toString.call(v) === "[object Array]") return v.length === 0;
    if (typeof v === "boolean") return v === false;
    return false;
  }
  function validateFields(fields, answers) {
    var errors = {};
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var v = answers[f.id];
      if (isEmpty(v)) {
        if (f.required) errors[f.id] = "Please enter " + String(f.label || "this field").toLowerCase() + ".";
        continue;
      }
      if ((f.type === "tel" || f.id === "phone") && !normalizePhone(v)) errors[f.id] = "Please enter a valid 10-digit mobile number.";
      else if ((f.type === "email" || f.id === "email") && !validEmail(v)) errors[f.id] = "Please enter a valid email address.";
    }
    return errors;
  }

  // ── Enhanced conversions: user data in Google's format ─────────────────────
  // Normalised per Google's rules, then SHA-256 hashed in the browser so no raw
  // personal data sits in the dataLayer (address country/postal code stay plain).
  function normEmail(v) {
    var e = String(v || "").replace(/\s+/g, "").toLowerCase();
    if (!validEmail(e)) return "";
    var at = e.lastIndexOf("@"), local = e.slice(0, at), domain = e.slice(at + 1);
    if (domain === "gmail.com" || domain === "googlemail.com") local = local.split("+")[0].replace(/\./g, "");
    return local + "@" + domain;
  }
  function normName(v) { return String(v || "").toLowerCase().replace(/[0-9.,!?@#$%^&*()_+=\[\]{}|\\\/:;"<>~`]/g, "").replace(/\s+/g, " ").replace(/^\s|\s$/g, ""); }
  function nameParts(full) {
    var parts = normName(full).split(" ").filter(Boolean);
    if (parts.length > 1 && /^(mr|mrs|ms|miss|dr|shri|sri|smt|kumari|prof)$/.test(parts[0])) parts.shift(); // titles aren't names
    return { first: parts[0] || "", last: parts.length > 1 ? parts.slice(1).join(" ") : "" };
  }
  function rawUserData(answers) {
    var u = {}, n = nameParts(answers.name), phone = normalizePhone(answers.phone), email = normEmail(answers.email);
    if (email) u.email = email;
    if (phone) u.phone_number = phone;
    if (n.first) {
      u.address = { first_name: n.first, country: "IN" };
      if (n.last) u.address.last_name = n.last;
    }
    return u;
  }
  function sha256(str) {
    return win.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
      var b = new Uint8Array(buf), hex = "";
      for (var i = 0; i < b.length; i++) hex += (b[i] < 16 ? "0" : "") + b[i].toString(16);
      return hex;
    });
  }
  function enhancedUserData(answers) {
    if (!(win.crypto && win.crypto.subtle && win.TextEncoder)) return Promise.resolve(rawUserData(answers));
    var raw = rawUserData(answers), u = {}, jobs = [];
    var add = function (obj, key, v) { if (v) jobs.push(sha256(v).then(function (h) { obj[key] = h; })); };
    add(u, "sha256_email_address", raw.email);
    add(u, "sha256_phone_number", raw.phone_number);
    if (raw.address) {
      u.address = { country: "IN" };
      add(u.address, "sha256_first_name", raw.address.first_name);
      add(u.address, "sha256_last_name", raw.address.last_name);
    }
    return Promise.all(jobs).then(function () { return u; });
  }

  // ── Google Ads, sent directly by the form (no GTM tag needed) ──────────────
  // The Google tag is loaded when a form opens (not on page load, so PageSpeed is
  // unaffected) and is ready by the time the visitor submits.
  var googleTags = {};
  function adsTarget(design) {
    var t = (design.config && design.config.tracking) || {};
    return /^AW-\d+$/.test(t.googleAdsId || "") && t.googleAdsLabel ? { id: t.googleAdsId, label: t.googleAdsLabel } : null;
  }
  function googleTag(adsId) {
    win.dataLayer = win.dataLayer || [];
    if (typeof win.gtag !== "function") win.gtag = function () { win.dataLayer.push(arguments); };
    if (!googleTags[adsId]) {
      googleTags[adsId] = true;
      win.gtag("js", new Date());
      win.gtag("config", adsId, { send_page_view: false, allow_enhanced_conversions: true });
      var sc = doc.createElement("script");
      sc.async = true;
      sc.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(adsId);
      (doc.head || doc.documentElement).appendChild(sc);
    }
    return win.gtag;
  }

  // ── Milestones (mirrors config.ts; step numbers are 1-based) ───────────────
  /** The step that asks for the mobile number; 0 if there is none. */
  function phoneStepNumber(steps) {
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].type !== "fields") continue;
      for (var f = 0; f < steps[i].fields.length; f++) if (steps[i].fields[f].id === "phone") return i + 1;
    }
    return 0;
  }
  /** The lead is counted once this step is done: the admin's choice, never before the mobile number. */
  function leadStepNumber(config) {
    var steps = config.steps || [];
    var id = (config.milestones || {}).leadStep;
    var phone = phoneStepNumber(steps);
    if (id && phone) for (var i = 0; i < steps.length; i++) if (steps[i].id === id) return Math.max(i + 1, phone);
    return steps.length;
  }

  // ── Conversion (Google Ads + dataLayer + Meta pixel) ───────────────────────
  // Lead value: the form's default, unless a chosen option sets its own value
  // (e.g. "Just researching" = lower). The lowest chosen option value wins.
  // Only steps up to the one that counts the lead matter (mirrors the server).
  function conversionValue(config, answers) {
    var value = Number((config.tracking || {}).conversionValue) || 0;
    var low = null;
    var steps = config.steps || [];
    var upTo = leadStepNumber(config);
    for (var i = 0; i < upTo; i++) {
      var st = steps[i];
      if (st.type !== "choice") continue;
      var chosen = answers[st.answerId];
      for (var o = 0; o < st.options.length; o++) {
        var opt = st.options[o];
        if (typeof opt.value !== "number" || opt.value < 0) continue;
        var on = st.multi ? (chosen && chosen.indexOf && chosen.indexOf(opt.label) > -1) : chosen === opt.label;
        if (on && (low === null || opt.value < low)) low = opt.value;
      }
    }
    return low === null ? value : low;
  }
  // Meta pixel may still be loading (GTM loads it): retry for a few seconds instead of losing the event.
  function whenFbq(cb, tries) {
    if (typeof win.fbq === "function") { try { cb(win.fbq); } catch (e) {} return; }
    if ((tries || 0) < 20) setTimeout(function () { whenFbq(cb, (tries || 0) + 1); }, 500);
  }

  // Funnel events for retargeting ("opened the form", "reached the contact step").
  // No answers are sent: health details stay out of the ad platforms.
  function funnelEvent(design, metaName, googleName) {
    var cfg = (design.config && design.config.tracking) || {};
    if (cfg.metaLead !== false) whenFbq(function (fbq) { fbq("trackCustom", metaName, { form_id: design.id }); });
    var ads = adsTarget(design);
    if (ads) try { googleTag(ads.id)("event", googleName, { send_to: ads.id, form_id: design.id }); } catch (e) {}
  }

  function firedIds() { return readJSON(lsGet("lf_fired")) || []; }
  function fireConversion(leadId, design, answers, cta, done) {
    var called = false;
    function finish() { if (!called) { called = true; if (done) done(); } }
    var cfg = design.config.tracking || {};
    var fired = firedIds();
    if (fired.indexOf(leadId) > -1) { finish(); return; }
    fired.push(leadId);
    lsSet("lf_fired", JSON.stringify(fired.slice(-50)));

    var value = conversionValue(design.config, answers);
    var currency = cfg.currency || "INR";
    var ads = adsTarget(design);
    var push = function (userData) {
      if (ads) {
        var g = googleTag(ads.id);
        g("set", "user_data", userData); // enhanced conversions (hashed)
        g("event", "conversion", {
          send_to: ads.id + "/" + ads.label,
          value: value,
          currency: currency,
          transaction_id: leadId, // Google de-duplicates by this
          event_callback: finish // a redirect waits for Google to confirm the hit
        });
      }
      if (cfg.gtmEvent === false) return;
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ user_data: null }); // clear any earlier lead's data from GTM's model
      var ev = {
        event: "lead_submitted",
        lead_id: leadId,
        transaction_id: leadId, // Google de-duplicates conversions by this
        form_id: design.id,
        form_name: design.name,
        cta: cta || "",
        value: value,
        currency: currency,
        user_data: userData // enhanced conversions: gtag/GTM "user-provided data" format
      };
      // Without a direct Google Ads target, a redirect waits for GTM's tags instead.
      if (!ads) { ev.eventCallback = finish; ev.eventTimeout = 2000; }
      win.dataLayer.push(ev);
    };
    // Hashing takes a few ms; if it fails for any reason, still count the conversion.
    enhancedUserData(answers).then(push, function () { push(rawUserData(answers)); });
    // eventID = lead ID: Meta de-duplicates this against the server-side (Conversions API) Lead.
    if (cfg.metaLead !== false) {
      whenFbq(function (fbq) { fbq("track", "Lead", { content_name: design.name, value: value, currency: currency }, { eventID: leadId }); });
    }
    setTimeout(finish, 2000); // never keep the visitor waiting more than 2 s
  }

  // ── Styles ────────────────────────────────────────────────────────────────
  function css(theme) {
    var p = theme.primary || "#023784";
    var r = theme.radius == null ? 14 : theme.radius;
    var bg = theme.background || "#fff";
    return "" +
      ":host{all:initial}" +
      "*{box-sizing:border-box}" +
      // Pop-up = a complete full-page screen on every device: sticky top bar (brand + ×),
      // content in a centred column, safe areas respected (notch / home bar).
      ".ov{position:fixed;inset:0;z-index:2147483647;background:" + bg + ";display:flex;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;animation:fade .18s ease-out}" +
      ".top{position:sticky;top:0;z-index:2;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:env(safe-area-inset-top,0px) max(6px,env(safe-area-inset-right,0px)) 0 max(20px,env(safe-area-inset-left,0px));background:" + bg + ";border-bottom:1px solid #eef2f7}" +
      ".top .hd,.top .logo{margin:0}.top .logo{max-height:28px}" +
      ".card{position:relative;width:100%;background:" + bg + ";color:" + (theme.text || "#0f172a") + ";border-radius:" + r + "px;padding:28px 24px 22px}" +
      ".card:focus{outline:none}" +
      ".ov .card{flex:none;max-width:480px;margin:auto;border-radius:0;padding:28px 24px calc(40px + env(safe-area-inset-bottom,0px));animation:rise .25s cubic-bezier(.16,1,.3,1)}" +
      ".inline .card{border:1px solid #e2e8f0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}" +
      "@media (max-width:640px){.ov .card{margin:0 auto;padding:20px max(20px,env(safe-area-inset-right,0px)) calc(28px + env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px))}h2{font-size:24px}}" +
      "@keyframes fade{from{opacity:0}to{opacity:1}}@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes spin{to{transform:rotate(360deg)}}" +
      "@media (prefers-reduced-motion:reduce){.ov,.ov .card{animation:none}}" +
      ".x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;background:transparent;font-size:30px;line-height:1;color:#64748b;cursor:pointer;border-radius:50%;-webkit-tap-highlight-color:transparent}.x:hover{background:#f1f5f9}" +
      ".top .x{position:static;flex:none;margin-left:auto}" +
      // Trust elements
      ".rt{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:14px;color:#475569;margin:0 0 12px}.rt b{font-size:15px;color:#0f172a}.rt .st{color:#f59e0b;font-size:15px;letter-spacing:1px}.rt svg{width:18px;height:18px;flex:none}" +
      ".pts{list-style:none;padding:0;margin:0 0 20px;display:flex;flex-wrap:wrap;gap:8px}.pts li{font-size:13px;font-weight:600;color:#065f46;background:#ecfdf5;border-radius:999px;padding:6px 11px;line-height:1.2}.pts li:before{content:'\\2713';font-weight:800;margin-right:5px}" +
      ".safe{font-size:13px;line-height:1.45;color:#047857;margin:12px 0 0;text-align:center}.safe svg{width:14px;height:14px;vertical-align:-2px;margin-right:5px}" +
      ".tr2{margin-top:26px;padding-top:20px;border-top:1px solid #eef2f7;text-align:center}" +
      ".stats{font-size:14px;font-weight:600;color:#334155;margin:0 0 14px;line-height:1.4}" +
      ".bl{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#64748b;margin:0 0 10px}" +
      // Brand logos: one row, slow marquee (two identical halves → seamless loop), faded edges.
      ".brands{overflow:hidden;max-width:340px;margin:0 auto 18px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}" +
      ".brands .mq{display:flex;align-items:center;width:max-content;animation:lfmq 22s linear infinite}" +
      ".brands img{flex:none;height:15px;width:auto;margin-right:30px;opacity:.5;filter:grayscale(1)}.brands img.sk{height:22px}" +
      "@keyframes lfmq{to{transform:translateX(-50%)}}" +
      "@media (prefers-reduced-motion:reduce){.brands{-webkit-mask-image:none;mask-image:none}.brands .mq{animation:none;width:auto;justify-content:center}.brands img{height:12px;margin:0 7px}.brands img.sk{height:18px}.brands img.dup{display:none}}" +
      ".call{font-size:14px;color:#475569;margin:0}.call a{color:" + p + ";font-weight:700;text-decoration:none;white-space:nowrap;display:inline-block;padding:6px 2px}" +
      // Small phones (iPhone SE / short screens): tighter spacing so the button stays above the fold.
      "@media (max-width:380px),(max-height:620px){.top{min-height:48px}.ov .card{padding-top:14px}.rt{margin-bottom:8px;font-size:13px}h2{font-size:21px}.sub{font-size:14px;margin-bottom:12px}" +
      ".pts{gap:4px 12px;margin-bottom:14px}.pts li{background:none;padding:0;font-size:12.5px}.f{margin-bottom:10px}label.l{margin-bottom:4px}input.i{padding-top:11px;padding-bottom:11px}}" +
      // +91 prefix on mobile number fields
      ".ph{position:relative}.ph .cc{position:absolute;left:1.5px;top:1.5px;bottom:1.5px;display:flex;align-items:center;padding:0 10px 0 13px;font-size:16px;color:#334155;border-right:1px solid #e2e8f0;pointer-events:none}.ph input.i{padding-left:60px}" +
      ".back{border:0;background:none;color:#64748b;font-size:14px;padding:4px 0;margin-bottom:8px;cursor:pointer}" +
      ".logo{display:block;max-height:36px;max-width:160px;margin-bottom:10px}" +
      ".hd{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:" + p + ";margin:0 0 10px}" +
      ".bar{height:4px;background:#e2e8f0;border-radius:4px;margin:0 0 18px;overflow:hidden}.bar i{display:block;height:100%;background:" + p + ";transition:width .25s}" +
      "h2{font-size:22px;line-height:1.25;margin:0 0 6px;font-weight:800}" +
      ".sub{font-size:15px;line-height:1.45;color:#475569;margin:0 0 18px}" +
      ".opts{display:grid;gap:10px;margin-bottom:8px}" +
      ".opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:15px 16px;border:2px solid #e2e8f0;background:#fff;border-radius:" + Math.min(r, 14) + "px;font-size:16px;font-weight:600;color:inherit;cursor:pointer;transition:border-color .15s,background .15s}" +
      ".opt:hover{border-color:" + p + "}.opt.on{border-color:" + p + ";background:" + p + "12}.opt .em{font-size:22px}" +
      "label.l{display:block;font-size:14px;font-weight:600;margin:0 0 6px}" +
      ".f{margin-bottom:14px}" +
      "input.i,select.i,textarea.i{width:100%;font:inherit;font-size:16px;padding:13px 14px;border:1.5px solid #cbd5e1;border-radius:" + Math.min(r, 12) + "px;background:#fff;color:#0f172a;outline:none}" +
      "textarea.i{min-height:90px;resize:vertical}" +
      ".i:focus{border-color:" + p + ";box-shadow:0 0 0 3px " + p + "22}" +
      ".i.bad{border-color:#dc2626}" +
      ".err{color:#dc2626;font-size:13px;margin-top:5px}" +
      ".chk{display:flex;gap:10px;align-items:flex-start;font-size:15px}.chk input{width:20px;height:20px;margin-top:1px}" +
      ".btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:15px 18px;border:0;border-radius:" + Math.min(r, 12) + "px;background:" + p + ";color:#fff;font:inherit;font-size:17px;font-weight:700;cursor:pointer;text-decoration:none;margin-top:6px}" +
      ".btn[disabled]{opacity:.65;cursor:default}" +
      ".btn.wa{background:#16a34a}" +
      ".pv{font-size:12px;line-height:1.5;color:#64748b;margin:12px 0 0;text-align:center}.pv a{color:inherit;text-decoration:underline}" +
      ".spin{width:36px;height:36px;border:3px solid #e2e8f0;border-top-color:" + p + ";border-radius:50%;animation:spin .8s linear infinite;margin:40px auto}" +
      ".btn .spin{width:18px;height:18px;border-width:2px;margin:0;border-color:rgba(255,255,255,.4);border-top-color:#fff}" +
      ".ty{text-align:center;padding:12px 0}.ty .ok{width:64px;height:64px;border-radius:50%;background:#dcfce7;color:#16a34a;font-size:34px;line-height:64px;margin:0 auto 14px}" +
      ".msg{font-size:15px;line-height:1.5;color:#475569;margin:0 0 18px;white-space:pre-line}";
  }

  // ── Per-form session state (one page view) ────────────────────────────────
  var sessions = {}; // formId -> { id, step, answers, completed }

  function getSession(formId) {
    var s = sessions[formId];
    if (!s || s.completed) {
      s = sessions[formId] = { id: uuid(), step: 0, answers: {}, completed: false, started: false };
    }
    return s;
  }

  // ── Renderer ──────────────────────────────────────────────────────────────
  // mode: "modal" | "inline" | "preview"
  function Form(host, design, opts) {
    this.design = design;
    this.opts = opts || {};
    this.mode = this.opts.mode || "modal";
    this.root = host.shadowRoot || host.attachShadow({ mode: "open" });
    this.formId = design.id;
    this.session = this.mode === "preview"
      ? { id: "preview", step: 0, answers: {}, completed: false, started: true }
      : getSession(this.formId);
    this.errors = {};
    var theme = design.config.theme || {};
    this.root.innerHTML = "<style>" + css(theme) + "</style>" +
      (this.mode === "modal" ? '<div class="ov" part="overlay">' + topBar(theme) +
          '<div class="card" role="dialog" aria-modal="true" tabindex="-1"' + (theme.heading ? ' aria-label="' + esc(theme.heading) + '"' : "") + "></div></div>"
        : '<div class="inline"><div class="card"></div></div>');
    this.card = this.root.querySelector(".card");
    // Full-page screen: closes only with the × button or Escape (no click-outside).
    var self = this;
    var x = this.root.querySelector(".top .x");
    if (x) x.onclick = function () { self.close(); };
  }

  // Sticky bar at the top of the full-page screen: brand on the left, × on the right.
  function topBar(theme) {
    var brand = theme.logoUrl ? '<img class="logo" alt="' + esc(theme.heading || "") + '" src="' + esc(theme.logoUrl) + '">'
      : theme.heading ? '<p class="hd">' + esc(theme.heading) + "</p>" : "";
    return '<div class="top">' + brand + '<button class="x" type="button" aria-label="Close">&times;</button></div>';
  }

  var IS_TOUCH = !!(win.matchMedia && win.matchMedia("(pointer:coarse)").matches);
  var BRANDS = [["signia", "Signia"], ["phonaklogo", "Phonak"], ["widex", "Widex"], ["oticon", "Oticon"], ["resound", "ReSound"], ["starkey", "Starkey"]];
  var G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  var LOCK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  function trustTop(t) {
    var h = "";
    if (t.ratingScore) {
      h += '<div class="rt">' + G_ICON + "<b>" + esc(t.ratingScore) + '</b><span class="st" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span>' +
        (t.ratingText ? "<span>" + esc(t.ratingText) + "</span>" : "") + "</div>";
    }
    if (t.points && t.points.length) {
      h += '<ul class="pts">';
      for (var k = 0; k < t.points.length; k++) h += "<li>" + esc(t.points[k]) + "</li>";
      h += "</ul>";
    }
    return h;
  }

  function trustBottom(t) {
    var h = "";
    // With the logo row on, it is introduced as "Authorised partner of" (the stats line is
    // only shown when the logos are off).
    if (t.stats && !t.brands) h += '<p class="stats">' + esc(t.stats) + "</p>";
    if (t.brands) {
      h += '<p class="bl">Authorised partner of</p><div class="brands" aria-label="Authorised partner of these brands"><div class="mq">';
      for (var k = 0; k < BRANDS.length * 2; k++) { // second set: copy for the seamless loop
        var br = BRANDS[k % BRANDS.length], dup = k >= BRANDS.length;
        var cls = (br[0] === "starkey" ? "sk" : "") + (dup ? " dup" : "");
        h += '<img' + (cls ? ' class="' + cls.replace(/^ /, "") + '"' : "") + ' src="' + BASE + "/brands/" + br[0] + '.svg" alt="' + (dup ? "" : br[1]) + '"' + (dup ? ' aria-hidden="true"' : "") + ' loading="lazy" decoding="async">';
      }
      h += "</div></div>";
    }
    var digits = String(t.callNumber || "").replace(/[^\d+]/g, "");
    if (digits.replace(/\D/g, "").length >= 10) {
      h += '<p class="call">Prefer to talk? <a href="tel:' + esc(digits) + '">Call ' + esc(t.callNumber) + "</a></p>";
    }
    return h ? '<div class="tr2">' + h + "</div>" : "";
  }

  Form.prototype.track = function (type, extra, beacon) {
    if (this.mode === "preview") return Promise.resolve(null);
    var self = this;
    var s = this.session;
    var payload = assign({
      t: type, v: visitorId(), s: s.id, cta: this.opts.cta || "",
      page: location.href.slice(0, 1000), total: this.design.config.steps.length
    }, extra || {});
    // Everything after "click" waits for it, so the lead row exists before
    // answers are saved (a fast tap could otherwise overtake it).
    if (type === "click" || !s.clickP || beacon) return post(this.formId, payload, beacon);
    var send = function () { return post(self.formId, payload, false); };
    return s.clickP.then(send, send);
  };

  Form.prototype.start = function () {
    if (this.session.started || this.mode === "preview") return;
    this.session.started = true;
    var ads = adsTarget(this.design);
    if (ads) try { googleTag(ads.id); } catch (e) {}
    this.session.clickP = this.track("click", { tracking: getTracking() })["catch"](function () {});
    funnelEvent(this.design, "FormStart", "form_start");
  };

  Form.prototype.render = function () {
    var cfg = this.design.config;
    if (this.session.completed) return this.renderThanks();
    var steps = cfg.steps;
    var i = Math.min(this.session.step, steps.length - 1);
    var step = steps[i];
    var theme = cfg.theme || {};
    var trust = cfg.trust && cfg.trust.enabled && this.mode !== "inline" ? cfg.trust : null;
    var h = "";
    if (i > 0) h += '<button class="back" type="button">&larr; Back</button>';
    if (this.mode !== "modal") { // the full-page screen shows these in its top bar
      if (theme.logoUrl) h += '<img class="logo" alt="" src="' + esc(theme.logoUrl) + '">';
      if (theme.heading) h += '<p class="hd">' + esc(theme.heading) + "</p>";
    }
    if (theme.progress && steps.length > 1) {
      h += '<div class="bar"><i style="width:' + Math.round(((i + 1) / steps.length) * 100) + '%"></i></div>';
    }
    if (trust && i === 0 && trust.ratingScore) h += trustTop({ ratingScore: trust.ratingScore, ratingText: trust.ratingText });
    h += "<h2>" + esc(step.title) + "</h2>";
    if (step.subtitle) h += '<p class="sub">' + esc(step.subtitle) + "</p>";
    if (trust && i === 0) h += trustTop({ points: trust.points });

    if (step.type === "choice") {
      var chosen = this.session.answers[step.answerId];
      h += '<div class="opts">';
      for (var o = 0; o < step.options.length; o++) {
        var opt = step.options[o];
        var on = step.multi ? (chosen && chosen.indexOf && chosen.indexOf(opt.label) > -1) : chosen === opt.label;
        h += '<button type="button" class="opt' + (on ? " on" : "") + '" data-v="' + esc(opt.label) + '">' +
          (opt.emoji ? '<span class="em">' + esc(opt.emoji) + "</span>" : "") + "<span>" + esc(opt.label) + "</span></button>";
      }
      h += "</div>";
      if (this.errors[step.answerId]) h += '<div class="err">' + esc(this.errors[step.answerId]) + "</div>";
      if (step.multi) h += '<button class="btn go" type="button">' + esc(step.buttonText || "Continue") + "</button>";
    } else {
      h += '<form novalidate>';
      for (var f = 0; f < step.fields.length; f++) h += this.fieldHtml(step.fields[f]);
      h += '<button class="btn" type="submit">' + esc(step.buttonText || "Continue") + "</button>";
      var asksPhone = false;
      for (var q = 0; q < step.fields.length; q++) if (step.fields[q].type === "tel") asksPhone = true;
      if (trust && trust.safeNote && asksPhone) h += '<p class="safe">' + LOCK_ICON + esc(trust.safeNote) + "</p>";
      h += "</form>";
    }
    if (i + 1 === (phoneStepNumber(steps) || steps.length) && cfg.privacy && cfg.privacy.enabled && cfg.privacy.text) {
      h += '<p class="pv">' + esc(cfg.privacy.text).replace("Privacy Policy",
        '<a href="' + BASE + '/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a>') + "</p>";
    }
    if (trust) h += trustBottom(trust);
    this.card.innerHTML = h;
    this.bind(step, i);
    if (this.mode !== "preview" && this.session.started && this.lastTracked !== i) {
      this.lastTracked = i;
      this.track("step", { step: i + 1 })["catch"](function () {});
    }
  };

  Form.prototype.fieldHtml = function (f) {
    var v = this.session.answers[f.id];
    var id = "lf-" + f.id;
    var bad = this.errors[f.id] ? " bad" : "";
    var req = f.required ? " required" : "";
    var ph = f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "";
    var h = '<div class="f">';
    if (f.type === "checkbox") {
      h += '<label class="chk"><input type="checkbox" name="' + esc(f.id) + '"' + (v ? " checked" : "") + req + "><span>" + esc(f.label) + "</span></label>";
    } else {
      h += '<label class="l" for="' + id + '">' + esc(f.label) + (f.required ? "" : ' <span style="font-weight:400;color:#94a3b8">(optional)</span>') + "</label>";
      if (f.type === "textarea") {
        h += '<textarea class="i' + bad + '" id="' + id + '" name="' + esc(f.id) + '"' + ph + req + ">" + esc(v || "") + "</textarea>";
      } else if (f.type === "select") {
        h += '<select class="i' + bad + '" id="' + id + '" name="' + esc(f.id) + '"' + req + '><option value="">' + esc(f.placeholder || "Select…") + "</option>";
        var opts = f.options || [];
        for (var k = 0; k < opts.length; k++) h += '<option' + (v === opts[k] ? " selected" : "") + ">" + esc(opts[k]) + "</option>";
        h += "</select>";
      } else {
        var type = f.type === "tel" ? "tel" : f.type === "email" ? "email" : f.type === "number" ? "number" : f.type === "date" ? "date" : "text";
        var extra = f.type === "tel" ? ' inputmode="numeric" autocomplete="tel-national" maxlength="16"' :
          f.type === "email" ? ' autocomplete="email" autocapitalize="off" spellcheck="false"' :
          f.id === "name" ? ' autocomplete="name" autocapitalize="words" spellcheck="false"' : "";
        var input = '<input class="i' + bad + '" id="' + id + '" type="' + type + '" name="' + esc(f.id) + '" value="' + esc(v || "") + '"' + ph + extra + req +
          (this.errors[f.id] ? ' aria-invalid="true"' : "") + ">";
        h += f.type === "tel" ? '<div class="ph"><span class="cc" aria-hidden="true">+91</span>' + input + "</div>" : input;
      }
    }
    if (this.errors[f.id]) h += '<div class="err" role="alert">' + esc(this.errors[f.id]) + "</div>";
    return h + "</div>";
  };

  Form.prototype.bind = function (step, i) {
    var self = this;
    var back = this.card.querySelector(".back");
    if (back) back.onclick = function () { self.errors = {}; self.session.step = i - 1; self.render(); };

    if (step.type === "choice") {
      var btns = this.card.querySelectorAll(".opt");
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function () {
          var v = this.getAttribute("data-v");
          self.start();
          if (step.multi) {
            var cur = self.session.answers[step.answerId] || [];
            var at = cur.indexOf(v);
            if (at > -1) cur.splice(at, 1); else cur.push(v);
            self.session.answers[step.answerId] = cur;
            this.className = "opt" + (at > -1 ? "" : " on");
          } else {
            self.session.answers[step.answerId] = v;
            self.next(i);
          }
        };
      }
      var go = this.card.querySelector(".go");
      if (go) go.onclick = function () {
        if (isEmpty(self.session.answers[step.answerId])) {
          self.errors = {}; self.errors[step.answerId] = "Please choose at least one option."; self.render(); return;
        }
        self.next(i);
      };
    } else {
      var form = this.card.querySelector("form");
      form.addEventListener("focusin", function () { self.start(); });
      // Keyboard "Next" moves to the next box; the last box shows "Send" and submits.
      var boxes = form.querySelectorAll("input.i,select.i");
      for (var n = 0; n < boxes.length; n++) {
        boxes[n].setAttribute("enterkeyhint", n < boxes.length - 1 ? "next" : "send");
        if (n < boxes.length - 1) (function (nextBox) {
          boxes[n].addEventListener("keydown", function (e) {
            if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); nextBox.focus(); }
          });
        })(boxes[n + 1]);
      }
      form.onsubmit = function (e) {
        e.preventDefault();
        self.start();
        for (var k = 0; k < step.fields.length; k++) {
          var f = step.fields[k];
          var el = form.elements[f.id];
          if (!el) continue;
          self.session.answers[f.id] = f.type === "checkbox" ? !!el.checked : el.value;
        }
        var errs = validateFields(step.fields, self.session.answers);
        if (Object.keys(errs).length) { self.errors = errs; self.render(); self.focusFirst(true); return; }
        self.errors = {};
        self.next(i, form.querySelector('button[type="submit"]'));
      };
      // On phones, don't pop the keyboard up on open: it would hide the form and the
      // trust points. Focus the dialog itself so screen readers still land inside it.
      if (this.mode === "modal") {
        if (IS_TOUCH) try { this.card.focus({ preventScroll: true }); } catch (e) {}
        else this.focusFirst(false);
      }
    }
  };

  Form.prototype.focusFirst = function (errorsOnly) {
    var el = this.card.querySelector(errorsOnly ? ".bad" : "input.i,select.i,textarea.i");
    if (el) try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  };

  Form.prototype.next = function (i, submitBtn) {
    var steps = this.design.config.steps;
    if (i < steps.length - 1) {
      this.session.step = i + 1;
      // Answered the questions before the mobile number. Contact-first forms have none, so no event.
      if (this.mode !== "preview" && i + 2 === (phoneStepNumber(steps) || steps.length) && !this.session.contactSent) {
        this.session.contactSent = true;
        funnelEvent(this.design, "FormQualified", "form_qualified");
      }
      if (this.mode !== "preview") this.save(i + 1);
      this.render();
      return;
    }
    this.submit(submitBtn);
  };

  /** Save the answers so far. The server says whether this makes it a lead; if so, count it now. */
  Form.prototype.save = function (doneStep) {
    var self = this, s = this.session;
    var extra = { step: doneStep, answers: s.answers };
    if (normalizePhone(s.answers.phone)) extra.tracking = getTracking(); // may become a lead: keep its source
    this.track("save", extra).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (d) {
      if (d && d.lead) fireConversion(s.id, self.design, s.answers, self.opts.cta, null); // once per lead
    })["catch"](function () {});
  };

  Form.prototype.submit = function (btn) {
    var self = this;
    var s = this.session;
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Sending…'; }
    if (this.mode === "preview") { s.completed = true; this.renderThanks(); return; }

    this.track("submit", { step: this.design.config.steps.length, answers: s.answers, tracking: getTracking() })
      .then(function (r) {
        if (r && r.status === 422) {
          return r.json().then(function (d) {
            self.errors = (d && d.errors) || {};
            // jump to the first step that holds an error
            var steps = self.design.config.steps;
            for (var k = 0; k < steps.length; k++) {
              var st = steps[k];
              var keys = st.type === "choice" ? [st.answerId] : st.fields.map(function (f) { return f.id; });
              for (var j = 0; j < keys.length; j++) if (self.errors[keys[j]]) { s.step = k; self.render(); self.focusFirst(true); return; }
            }
            self.render();
          });
        }
        var ok = r && r.ok;
        s.completed = true;
        self.finished(ok);
      })
      ["catch"](function () {
        // A network failure must never block the visitor.
        s.completed = true;
        self.finished(false);
      });
  };

  Form.prototype.finished = function (saved) {
    var s = this.session;
    var ty = this.design.config.thankYou || {};
    var redirect = this.opts.redirectUrl || ty.redirectUrl;
    var delay = redirect ? Math.max(0, Number(ty.redirectDelay) || 0) : 0;
    if (redirect && /thankyou/i.test(redirect) && win.console) {
      console.warn("[LeadForm] Redirecting to a 'thankyou' URL makes GTM count this lead a second time. Use /request-received.");
    }
    var go = function () {
      if (redirect) location.href = redirect.replace(/\{name\}/g, encodeURIComponent(s.answers.name || ""));
    };
    if (redirect && delay === 0) {
      // Immediate redirect: wait (max 2 s) until Google confirms the conversion hit.
      if (saved) fireConversion(s.id, this.design, s.answers, this.opts.cta, go);
      else go();
      this.card.innerHTML = '<div class="spin"></div>';
      return;
    }
    if (saved) fireConversion(s.id, this.design, s.answers, this.opts.cta, null);
    this.renderThanks();
    if (redirect) setTimeout(go, delay * 1000);
    if (this.opts.onComplete) try { this.opts.onComplete(); } catch (e) {}
  };

  Form.prototype.renderThanks = function () {
    var self = this;
    var ty = this.design.config.thankYou || {};
    var name = String(this.session.answers.name || "").split(" ")[0];
    var fill = function (t) {
      return esc(String(t || "")).replace(/\{name\}/g, esc(name)).replace(/,\s*!/, "!").replace(/\s+!/, "!");
    };
    var h = "";
    h += '<div class="ty"><div class="ok">&#10003;</div><h2>' + fill(ty.title || "Thank you!") + "</h2>";
    if (ty.message) h += '<p class="msg">' + fill(ty.message) + "</p>";
    if (ty.buttonText && ty.buttonUrl) {
      var wa = /wa\.me|whatsapp/i.test(ty.buttonUrl);
      h += '<a class="btn' + (wa ? " wa" : "") + '" href="' + esc(ty.buttonUrl) + '" target="_blank" rel="noopener">' + esc(ty.buttonText) + "</a>";
    }
    if (this.mode === "preview" || this.mode === "inline") {
      h += '<button class="back again" type="button" style="margin-top:14px">Start again</button>';
    }
    h += "</div>";
    this.card.innerHTML = h;
    var again = this.card.querySelector(".again");
    if (again) again.onclick = function () {
      if (self.mode === "preview") self.session = { id: "preview", step: 0, answers: {}, completed: false, started: true };
      else self.session = getSession(self.formId);
      self.render();
    };
  };

  Form.prototype.close = function () {
    if (this.opts.onClose) this.opts.onClose();
    if (this.mode !== "preview" && this.session.started) this.track("close", { step: this.session.step + 1 }, true);
  };

  // ── Modal management ──────────────────────────────────────────────────────
  var modal = null; // { host, form, prevOverflow }

  function lockScroll() {
    var b = doc.body;
    var prev = { overflow: b.style.overflow, touch: b.style.touchAction };
    b.style.overflow = "hidden";
    return prev;
  }

  function closeModal() {
    if (!modal) return;
    var m = modal;
    modal = null;
    doc.body.style.overflow = m.prev.overflow;
    if (m.host.parentNode) m.host.parentNode.removeChild(m.host);
    doc.removeEventListener("keydown", onKey, true);
    if (m.returnFocus && m.returnFocus.focus) try { m.returnFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  function onKey(e) {
    if (e.key === "Escape" && modal) {
      if (modal.form) modal.form.close(); else closeModal();
    }
  }

  function removeBootOverlay() {
    var o = doc.getElementById("lf-boot");
    if (o && o.parentNode) o.parentNode.removeChild(o);
  }

  function open(formId, options) {
    options = options || {};
    if (!formId || IS_ADMIN) return;
    if (modal) closeModal();
    var host = doc.createElement("div");
    host.setAttribute("data-leadform-host", formId);
    doc.body.appendChild(host);
    modal = { host: host, form: null, prev: lockScroll(), returnFocus: doc.activeElement };
    doc.addEventListener("keydown", onKey, true);

    var show = function (design) {
      if (!modal || modal.host !== host) return;
      var form = new Form(host, design, {
        mode: "modal",
        cta: options.cta || "",
        redirectUrl: options.redirectUrl || "",
        onClose: closeModal
      });
      modal.form = form;
      form.start();
      form.render();
      removeBootOverlay();
    };

    if (designs[formId]) { show(designs[formId]); return; }
    // Not cached yet: show a spinner inside the modal while the design loads.
    var root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<style>" + css({}) + '</style><div class="ov">' + topBar({}) + '<div class="card"><div class="spin"></div></div></div>';
    root.querySelector(".x").onclick = closeModal;
    removeBootOverlay();
    loadDesign(formId).then(function (d) { root.innerHTML = ""; show(d); }, function () {
      if (!modal || modal.host !== host) return;
      root.querySelector(".card").innerHTML =
        '<p class="msg" style="padding:24px 8px 0">Sorry, the form could not be loaded. Please try again in a moment.</p>';
    });
  }

  // ── CTA discovery: clicks, buttons, inline forms, impressions ─────────────
  function ctaName(el) {
    var name = el.getAttribute("data-leadform-cta") ||
      String(el.textContent || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").replace(/^\s|\s$/g, "").slice(0, 60);
    var pre = el.closest ? el.closest("[data-leadform-cta-prefix]") : null;
    var prefix = pre ? pre.getAttribute("data-leadform-cta-prefix") : "";
    return (prefix ? prefix + " · " : "") + name;
  }

  function onDocClick(e) {
    var t = e.target;
    var el = t && t.closest ? t.closest("[data-leadform-open]") : null;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    open(el.getAttribute("data-leadform-open"), {
      cta: ctaName(el),
      redirectUrl: el.getAttribute("data-leadform-redirect") || ""
    });
  }

  var seenImpressions = {};
  var io = "IntersectionObserver" in win ? new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      var en = entries[i];
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      var el = en.target;
      var formId = el.getAttribute("data-leadform-open") || el.getAttribute("data-leadform") || el.getAttribute("data-leadform-inline");
      var cta = el.getAttribute("data-leadform-inline") ? "inline" : ctaName(el);
      var key = formId + "|" + cta + "|" + location.pathname;
      if (seenImpressions[key]) continue;
      seenImpressions[key] = 1;
      post(formId, { t: "impression", v: visitorId(), cta: cta, page: location.href.slice(0, 1000) })["catch"](function () {});
    }
  }, { threshold: 0.5 }) : null;

  function renderButton(el) {
    var formId = el.getAttribute("data-leadform");
    loadDesign(formId).then(function (d) {
      var b = d.config.button || {};
      var root = el.shadowRoot || el.attachShadow({ mode: "open" });
      var r = (d.config.theme && d.config.theme.radius) || 12;
      root.innerHTML = "<style>:host{display:inline-block}button{font:700 16px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;padding:14px 22px;border:0;border-radius:" +
        Math.min(r, 14) + "px;cursor:pointer;background:" + esc(b.background || "#023784") + ";color:" + esc(b.color || "#fff") + "}</style>" +
        '<button type="button">' + esc(el.getAttribute("data-leadform-text") || b.text || "Get started") + "</button>";
      root.querySelector("button").onclick = function () {
        open(formId, { cta: el.getAttribute("data-leadform-cta") || b.text || "button", redirectUrl: el.getAttribute("data-leadform-redirect") || "" });
      };
    })["catch"](function () {});
  }

  function renderInline(el) {
    var formId = el.getAttribute("data-leadform-inline");
    loadDesign(formId).then(function (d) {
      var form = new Form(el, d, { mode: "inline", cta: el.getAttribute("data-leadform-cta") || "inline", redirectUrl: el.getAttribute("data-leadform-redirect") || "" });
      form.render();
    })["catch"](function () {});
  }

  function scan() {
    var nodes = doc.querySelectorAll("[data-leadform-open],[data-leadform],[data-leadform-inline]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute("data-lf-init") === location.pathname) continue;
      el.setAttribute("data-lf-init", location.pathname);
      if (el.hasAttribute("data-leadform")) renderButton(el);
      if (el.hasAttribute("data-leadform-inline")) renderInline(el);
      if (io) io.observe(el);
    }
  }

  var scanTimer = null;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () { scanTimer = null; scan(); }, 250);
  }

  // ── Public API & boot ─────────────────────────────────────────────────────
  win.LeadForm = {
    ready: true,
    version: "1.0.0",
    open: open,
    close: closeModal,
    getTracking: getTracking,
    prefetch: function (id) { return loadDesign(id); },
    /** Admin builder: render a config into a container without any network calls. */
    preview: function (container, design) {
      var api = {
        update: function (d) {
          container.innerHTML = "";
          var host = doc.createElement("div");
          container.appendChild(host);
          new Form(host, d, { mode: "preview" }).render();
        }
      };
      api.update(design);
      return api;
    }
  };

  if (!IS_ADMIN) {
    captureAttribution();
    visitorId();
  }
  doc.addEventListener("click", onDocClick, true);

  function boot() {
    if (!IS_ADMIN) {
      scan();
      if ("MutationObserver" in win) new MutationObserver(scheduleScan).observe(doc.body, { childList: true, subtree: true });
    }
    var pre = script && script.getAttribute("data-prefetch");
    if (pre && !IS_ADMIN) {
      var ids = pre.split(",");
      for (var i = 0; i < ids.length; i++) if (ids[i]) loadDesign(ids[i].replace(/\s/g, ""))["catch"](function () {});
    }
    // A CTA tapped before this script loaded (see the inline bootstrap).
    var pending = win.__lfPending;
    win.__lfPending = null;
    if (pending && pending.getAttribute) {
      open(pending.getAttribute("data-leadform-open"), {
        cta: ctaName(pending),
        redirectUrl: pending.getAttribute("data-leadform-redirect") || ""
      });
    }
  }

  // A form open in the background when the page is closed: record the close.
  win.addEventListener("pagehide", function () {
    if (modal && modal.form && modal.form.session.started && !modal.form.session.completed) {
      modal.form.track("close", { step: modal.form.session.step + 1 }, true);
    }
  });

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
