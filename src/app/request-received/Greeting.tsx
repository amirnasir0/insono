"use client";

import { useEffect, useState } from "react";

/** "Thank you, Amit!" when the form redirect passes ?name=… (first name only). */
export default function Greeting() {
  const [name, setName] = useState("");
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("name") || "";
    const first = raw.trim().split(/\s+/)[0] || "";
    // letters only (any script), max 20 characters
    if (/^[\p{L}\p{M}'.-]{1,20}$/u.test(first)) setName(first.charAt(0).toUpperCase() + first.slice(1));
  }, []);
  return (
    <h1 className="rr-up text-[30px] sm:text-4xl font-black text-[#0D2240] tracking-tight mb-2" style={{ animationDelay: ".1s" }}>
      Thank you{name ? `, ${name}` : ""}!
    </h1>
  );
}
