"use client";

import { useState } from "react";
import ProductCard from "./ProductCard";

interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: string;
  category: string[];
  featuredImage?: {
    node?: { sourceUrl?: string | null };
  };
  mrp?: number | null;
  unit?: string;
}

type ProductSectionProps = {
  heading?: string;
  /** Lead form ID: product CTAs open the new form. */
  leadForm?: string;
  /** Tab selected on load, e.g. "Signia" on a Signia page (default "All"). */
  initialCategory?: string;
  /** Only these brands, e.g. ["Signia", "Phonak"]: tabs become All + these, and "All" mixes them equally. */
  brands?: string[];
  /** Cards from the catalogue, cheapest first per brand (see getPriceLadder). With these,
   *  "All" shows each brand's cheapest model, lowest price first, and one brand hides the tabs. */
  products?: Product[];
};

const categories = ["All", "Signia", "Phonak", "Widex", "Oticon", "Starkey", "Bluetooth"];

import { STATIC_PRODUCTS } from "@/lib/staticProducts";

export default function ProductSection({ heading, leadForm, initialCategory = "All", brands, products }: ProductSectionProps) {
  const ladderBrands = products ? brands || [...new Set(products.map((p) => p.category[0]))] : [];
  const tabs = products
    ? ladderBrands.length > 1 ? ["All", ...ladderBrands] : []
    : brands && brands.length ? ["All", ...brands] : categories;
  const [activeCategory, setActiveCategory] = useState(initialCategory);

  let filteredProducts: Product[] = [];

  if (products) {
    const ofBrand = (b: string) => products.filter((p) => p.category.includes(b.toLowerCase()));
    filteredProducts =
      activeCategory === "All" && ladderBrands.length > 1
        ? ladderBrands
            .map((b) => ofBrand(b)[0])
            .filter(Boolean)
            .sort((a, b) => (a.mrp ?? 0) - (b.mrp ?? 0))
            .slice(0, 4)
        : ofBrand(activeCategory === "All" ? ladderBrands[0] || "" : activeCategory).slice(0, 4);
  } else if (activeCategory === "All" && brands && brands.length) {
    // Equal mix: alternate one model from each brand.
    const lists = brands.map((b) => STATIC_PRODUCTS.filter((p) => p.category.includes(b.toLowerCase())));
    for (let i = 0; filteredProducts.length < 4 && i < 4; i++)
      lists.forEach((l) => l[i] && filteredProducts.length < 4 && filteredProducts.push(l[i] as Product));
  } else if (activeCategory === "All") {
    // Show the first product of each brand
    const picks = [
      STATIC_PRODUCTS.find((p) => p.category.includes("signia")),
      STATIC_PRODUCTS.find((p) => p.category.includes("phonak")),
      STATIC_PRODUCTS.find((p) => p.category.includes("widex")),
      STATIC_PRODUCTS.find((p) => p.category.includes("oticon")),
      STATIC_PRODUCTS.find((p) => p.category.includes("starkey")),
    ].filter(Boolean) as Product[];
    filteredProducts = picks.slice(0, 4);
  } else {
    filteredProducts = STATIC_PRODUCTS.filter((p) =>
      p.category.includes(activeCategory.toLowerCase())
    ).slice(0, 4);
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-20 py-8">
      {/* Heading */}
      <div className="text-center mb-8">
        <h2 className="text-lg sm:text-xl md:text-3xl font-extrabold mb-3">
          <span className="bg-gradient-to-r from-[#E83D6D] via-[#184A99] to-[#7C7C7C] bg-clip-text text-transparent">
            {heading || "Explore Our Range of Digital Hearing Aids"}
          </span>
        </h2>
        <p className="text-sm sm:text-base text-gray-600 max-w-xl mx-auto">
          Discover the latest models — from powerful BTE to discreet CIC.
        </p>
      </div>

      {/* Categories */}
      {tabs.length > 0 && (
      <div className="flex justify-center mb-8">
        <div className="flex gap-2 bg-[#184A99] p-1 rounded-full overflow-x-auto no-scrollbar">
          {tabs.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 text-sm rounded-full transition whitespace-nowrap ${
                activeCategory === cat
                  ? "bg-[#0E1015] text-white"
                  : "text-[#C7BCE0] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      )}

      {/* Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {filteredProducts.map((p) => (
          <ProductCard
            key={p.id}
            title={p.title}
            slug={p.slug}
            imageUrl={p.featuredImage?.node?.sourceUrl || "/placeholder.png"}
            mrp={p.mrp}
            feature={p.description}
            unit={p.unit}
            leadForm={leadForm}
          />
        ))}
      </div>
    </section>
  );
}
