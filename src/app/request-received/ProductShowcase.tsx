"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatINR, waLink } from "./whatsapp";

export interface ShowcaseProduct {
  title: string;
  slug: string;
  brand: string;
  brandName: string;
  mrp: number;
  image: string;
}

const SITE = "https://www.insonohearing.com";

export default function ProductShowcase({ products }: { products: ShowcaseProduct[] }) {
  const brands = useMemo(() => {
    const seen = new Map<string, string>();
    products.forEach((p) => seen.set(p.brand, p.brandName));
    return [...seen.entries()];
  }, [products]);
  const [brand, setBrand] = useState<string>("all");

  // "All": the two lowest-priced picks of every brand, interleaved by brand.
  const shown = useMemo(() => {
    if (brand !== "all") return products.filter((p) => p.brand === brand);
    const byBrand = brands.map(([b]) => products.filter((p) => p.brand === b));
    const out: ShowcaseProduct[] = [];
    for (let i = 0; i < 2; i++) byBrand.forEach((list) => list[i] && out.push(list[i]));
    return out;
  }, [brand, brands, products]);

  return (
    <>
      <div className="flex gap-2 overflow-x-auto pb-2 mb-5 -mx-4 px-4 sm:justify-center [scrollbar-width:none]" role="tablist" aria-label="Brand">
        {[["all", "All brands"] as [string, string], ...brands].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={brand === key}
            onClick={() => setBrand(key)}
            className={`flex-none px-4 py-2 rounded-full text-sm font-bold border transition ${
              brand === key ? "bg-[#184A99] text-white border-[#184A99]" : "bg-white text-slate-600 border-slate-200 hover:border-[#184A99]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {shown.map((p) => (
          <div key={p.slug} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-lg hover:border-slate-300 transition">
            <Link href={`/product/${p.slug}`} className="relative block bg-gradient-to-b from-slate-50 to-white aspect-square">
              <Image
                src={p.image}
                alt={p.title}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-contain p-4 group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute top-2.5 left-2.5 bg-white/90 border border-slate-200 text-[11px] font-bold text-[#184A99] px-2 py-0.5 rounded-full">
                {p.brandName}
              </span>
            </Link>
            <div className="p-3 sm:p-4 flex flex-col flex-1">
              <Link href={`/product/${p.slug}`} className="text-[13px] sm:text-[15px] font-bold leading-snug line-clamp-2 hover:text-[#184A99] min-h-[2.6em]">
                {p.title}
              </Link>
              <p className="mt-2 text-[12px] text-slate-500">
                MRP <span className="text-[15px] sm:text-base font-black text-slate-900">{formatINR(p.mrp)}</span>
              </p>
              <p className="text-[11px] sm:text-xs font-semibold text-emerald-700 mt-0.5">Special price on WhatsApp</p>
              <div className="flex-1" />
              <a
                href={waLink(
                  `Hi Insono, I just submitted my details on your website. Please share the best offer on ${p.title} (MRP ${formatINR(p.mrp)}). ${SITE}/product/${p.slug}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-1.5 bg-[#25D366] text-white font-bold text-[12.5px] sm:text-sm leading-tight text-center px-2 py-2.5 sm:py-3 rounded-xl active:scale-[0.98] transition"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white flex-none" aria-hidden="true">
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.115.549 4.1 1.51 5.833L.057 23.057a.75.75 0 0 0 .921.921l5.224-1.453A11.953 11.953 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm5.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
                </svg>
                Get best offer on this model
              </a>
            </div>
          </div>
        ))}
      </div>

      {brand === "all" && (
        <p className="text-center mt-6">
          <Link href="/product" className="text-[#184A99] font-bold text-sm hover:underline">
            See all hearing aids →
          </Link>
        </p>
      )}
    </>
  );
}
