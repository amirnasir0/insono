"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Records one visit per landing page for Admin → Traffic & Engagement: where it came from,
// active time, scroll depth and taps on form / call / WhatsApp buttons. No names, numbers or IPs.

const URL_ = "/api/lf-visit";
const VISIT_MINUTES = 30; // a reload within this time is the same visit
const IDLE_MS = 60_000; // no tap, scroll or key for this long: the clock stops
const CAMPAIGN_PARAM = /[?&](utm_[a-z]+|gclid|gbraid|wbraid|gad_source|fbclid|msclkid|ttclid|li_fat_id|twclid|dclid)=/i;

interface Visit {
  id: string;
  key: string;
  at: number;
  sec: number;
  scroll: number;
  form: number;
  call: number;
  wa: number;
  zs: boolean;
  zd: boolean;
}

const read = <T,>(store: () => Storage, key: string): T | null => {
  try {
    return JSON.parse(store().getItem(key) || "null") as T | null;
  } catch {
    return null;
  }
};
const write = (store: () => Storage, key: string, value: unknown) => {
  try {
    store().setItem(key, JSON.stringify(value));
  } catch {}
};
const session = () => window.sessionStorage;

let pageLoadSeen = false;

/** The source of this visit. Moving between pages of the site keeps the original source. */
function sourceOf(): { q: string; r: string } {
  const firstOnLoad = !pageLoadSeen;
  pageLoadSeen = true;
  const stored = read<{ q: string; r: string }>(session, "lf_src");
  let external = "";
  try {
    if (document.referrer && new URL(document.referrer).hostname !== location.hostname) external = document.referrer;
  } catch {}
  if (stored && !CAMPAIGN_PARAM.test(location.search) && !(firstOnLoad && external)) return stored;
  const src = { q: location.search.slice(0, 2000), r: external.slice(0, 500) };
  write(session, "lf_src", src);
  return src;
}

export default function LandingTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (navigator.webdriver || !window.crypto?.randomUUID) return;
    const src = sourceOf();
    const key = pathname + location.search;
    const old = read<Visit>(session, "lf_visit_now");
    const v: Visit =
      old && old.key === key && Date.now() - old.at < VISIT_MINUTES * 60_000
        ? old
        : { id: crypto.randomUUID(), key, at: Date.now(), sec: 0, scroll: 0, form: 0, call: 0, wa: 0, zs: false, zd: false };
    const win = window as unknown as { __lfVisit?: string };
    win.__lfVisit = v.id;

    let sent = "";
    const send = () => {
      v.at = Date.now();
      write(session, "lf_visit_now", v);
      const visitor = read<{ id?: string }>(() => window.localStorage, "lf_vid")?.id;
      const body = JSON.stringify({ ...v, key: undefined, at: undefined, path: pathname, visitor, ...src });
      if (body === sent) return;
      sent = body;
      // text/plain beacon: survives the page closing and needs no preflight
      if (!navigator.sendBeacon?.(URL_, body)) fetch(URL_, { method: "POST", body, keepalive: true }).catch(() => {});
    };

    let active = Date.now();
    const touch = () => { active = Date.now(); };
    const clock = setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - active > IDLE_MS) return;
      v.sec++;
      if (v.sec === 10 || v.sec === 30) send();
    }, 1000);

    let frame = 0;
    const onScroll = () => {
      touch();
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const room = document.documentElement.scrollHeight - window.innerHeight;
        if (room > 0) v.scroll = Math.max(v.scroll, Math.min(100, Math.round((window.scrollY / room) * 100)));
      });
    };

    const onClick = (e: MouseEvent) => {
      // composedPath also sees links inside the form's shadow DOM
      for (const n of e.composedPath()) {
        if (!(n instanceof Element)) continue;
        const href = n.getAttribute("href") || "";
        if (n.hasAttribute("data-leadform-open") || n.hasAttribute("data-leadform")) v.form++;
        else if (/^tel:/i.test(href)) v.call++;
        else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\/|^whatsapp:/i.test(href)) v.wa++;
        else continue;
        send();
        return;
      }
    };
    const isZoho = (t: EventTarget | null) => t instanceof Element && /zoho/i.test(t.closest("form")?.getAttribute("action") || "");
    const onInput = (e: Event) => {
      touch();
      if (!v.zs && isZoho(e.target)) { v.zs = true; send(); }
    };
    const onSubmit = (e: Event) => { if (isZoho(e.target)) { v.zs = v.zd = true; send(); } };
    const onHide = () => { if (document.visibilityState === "hidden") send(); };

    const opts = { capture: true, passive: true } as const;
    window.addEventListener("click", onClick, opts);
    window.addEventListener("input", onInput, opts);
    window.addEventListener("submit", onSubmit, opts);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", touch, opts);
    window.addEventListener("keydown", touch, opts);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", send);
    send();

    return () => {
      send();
      clearInterval(clock);
      cancelAnimationFrame(frame);
      window.removeEventListener("click", onClick, opts);
      window.removeEventListener("input", onInput, opts);
      window.removeEventListener("submit", onSubmit, opts);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", touch, opts);
      window.removeEventListener("keydown", touch, opts);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", send);
      delete win.__lfVisit;
    };
  }, [pathname]);

  return null;
}
