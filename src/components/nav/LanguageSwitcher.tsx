"use client";

import { useEffect, useRef, useState } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";

/**
 * Lightweight Google Translate switcher.
 * - Loads nothing until a visitor picks a language (zero PageSpeed cost).
 * - Remembers the choice via Google's own `googtrans` cookie, and only then
 *   loads the script automatically on later page views.
 * - Hides Google's top banner (see globals.css) and patches React's DOM ops so
 *   Google's text rewriting can't crash the page.
 */

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
  { code: "te", label: "తెలుగు" },
  { code: "ta", label: "தமிழ்" },
] as const;

type LangCode = (typeof LANGUAGES)[number]["code"];

const SCRIPT_ID = "google-translate-script";
const CONTAINER_ID = "google_translate_element";

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: new (
          options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
          elementId: string
        ) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
    __gtDomPatched?: boolean;
  }
}

function readLangFromCookie(): LangCode {
  const match = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]+\/([^;]+)/);
  const code = match?.[1] as LangCode | undefined;
  return code && LANGUAGES.some((l) => l.code === code) ? code : "en";
}

function cookieDomains(): string[] {
  const host = window.location.hostname;
  // Google reads the cookie from both the bare host and the parent domain.
  const parts = host.split(".");
  const parent = parts.length > 2 ? "." + parts.slice(-2).join(".") : "." + host;
  return host === "localhost" ? [""] : ["", parent];
}

function setLangCookie(code: LangCode) {
  for (const domain of cookieDomains()) {
    const d = domain ? `; domain=${domain}` : "";
    if (code === "en") {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
    } else {
      document.cookie = `googtrans=/en/${code}; path=/; max-age=31536000${d}`;
    }
  }
}

/**
 * Google Translate wraps text nodes in <font> tags, which makes React throw
 * "Failed to execute 'removeChild'/'insertBefore'" on re-render.
 * Standard workaround: make those calls tolerant of moved nodes.
 */
function patchDomForTranslate() {
  if (window.__gtDomPatched || typeof Node !== "function") return;
  window.__gtDomPatched = true;

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(
    this: Node,
    newNode: T,
    referenceNode: Node | null
  ): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

function loadGoogleTranslate() {
  patchDomForTranslate();

  if (!document.getElementById(CONTAINER_ID)) {
    const container = document.createElement("div");
    container.id = CONTAINER_ID;
    container.style.display = "none";
    document.body.appendChild(container);
  }

  if (document.getElementById(SCRIPT_ID)) return;

  window.googleTranslateElementInit = () => {
    if (!window.google?.translate) return;
    new window.google.translate.TranslateElement(
      {
        pageLanguage: "en",
        includedLanguages: LANGUAGES.filter((l) => l.code !== "en").map((l) => l.code).join(","),
        autoDisplay: false,
      },
      CONTAINER_ID
    );
  };

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.async = true;
  document.body.appendChild(script);
}

/** Switch language on an already-initialised widget via its hidden <select>. */
function applyLanguage(code: LangCode): boolean {
  const select = document.querySelector<HTMLSelectElement>("select.goog-te-combo");
  if (!select) return false;
  select.value = code;
  select.dispatchEvent(new Event("change"));
  return true;
}

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const [current, setCurrent] = useState<LangCode>("en");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Restore a previous choice (only then is Google's script loaded on page view).
  useEffect(() => {
    const saved = readLangFromCookie();
    setCurrent(saved);
    if (saved !== "en") loadGoogleTranslate();
  }, []);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (code: LangCode) => {
    setOpen(false);
    if (code === current) return;

    setLangCookie(code);
    setCurrent(code);

    if (code === "en") {
      // Restoring the original page is only reliable with a reload.
      window.location.reload();
      return;
    }

    // Widget already running: switch in place. Otherwise load it; it reads the
    // cookie on init and translates automatically.
    if (!applyLanguage(code)) loadGoogleTranslate();
  };

  const currentLabel = LANGUAGES.find((l) => l.code === current)?.label ?? "English";

  return (
    <div ref={rootRef} className="relative notranslate" translate="no">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change language"
        className={
          compact
            ? "flex items-center gap-1 text-[#023784]"
            : "flex items-center gap-1.5 text-gray-800 font-medium px-3 py-2 rounded-md border border-gray-200 hover:border-[#023784] hover:text-[#023784] transition"
        }
      >
        <Globe size={compact ? 20 : 16} className="text-[#023784]" />
        {!compact && <span className="text-sm">{currentLabel}</span>}
        {!compact && <ChevronDown size={14} />}
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Languages"
          className="absolute right-0 top-full mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-[60]"
        >
          {LANGUAGES.map((lang) => (
            <li key={lang.code}>
              <button
                type="button"
                role="option"
                aria-selected={current === lang.code}
                onClick={() => choose(lang.code)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-sm text-left hover:bg-[#023784]/5 ${
                  current === lang.code ? "text-[#023784] font-semibold" : "text-gray-700"
                }`}
              >
                {lang.label}
                {current === lang.code && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
