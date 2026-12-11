import "server-only";
import { prisma } from "@/lib/prisma";
import type { ProductCategory } from "@prisma/client";

/** A product card for ProductSection, from the Product catalogue (admin-managed prices). */
export interface LadderProduct {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: string;
  category: string[];
  featuredImage: { node: { sourceUrl: string } };
  mrp: number | null;
  unit?: string;
}

const STYLE: Record<string, string> = {
  BTE: "Behind-the-ear",
  RIC: "Receiver-in-canal",
  RIE: "Receiver-in-ear",
  ITE: "In-the-ear",
  ITC: "In-the-canal",
  CIC: "Completely-in-canal",
  IIC: "Invisible-in-canal",
};

/** "OTICON GO PRO D Behind-The-Ear (BTE) Hearing Aid" → "Oticon GO PRO D BTE". */
function cardTitle(title: string): string {
  return title
    .replace(/hearing aids?/gi, "")
    .replace(/\b(behind|in|completely|receiver|invisible)[- ](the[- ])?[a-z-]*(ear|canal)\b/gi, "")
    .replace(/\(\s*([A-Z/]+)\s*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^([A-Z]{4,})\b/, (b) => b[0] + b.slice(1).toLowerCase());
}

function hearingRange(suitableFor: string[]): string {
  const levels = ["Mild", "Moderate", "Severe", "Profound"].filter((l) =>
    suitableFor.some((s) => s.toLowerCase().startsWith(l.toLowerCase())),
  );
  if (!levels.length) return "";
  return levels.length === 1 ? `${levels[0]} hearing loss` : `${levels[0]} to ${levels[levels.length - 1].toLowerCase()} loss`;
}

/** Small optimised copy of a catalogue image (blob host is allowed in next.config images). */
function cardImage(url: string): string {
  return `/_next/image?url=${encodeURIComponent(url)}&w=384&q=75`;
}

/**
 * Cheapest-first models per brand, from `minPrice` up: one model per price point so the
 * cards climb in price instead of repeating near-identical models.
 */
export async function getPriceLadder(
  brands: string[],
  {
    minPrice = 15000,
    perBrand = 4,
    shapes,
    technology,
  }: {
    minPrice?: number;
    perBrand?: number;
    /** Only these styles, e.g. ["CIC", "IIC", "ITC"] for invisible models. */
    shapes?: string[];
    /** Models with all of these, e.g. ["Rechargeable", "Bluetooth"]. */
    technology?: string[];
  } = {},
) {
  const rows = await Promise.all(
    brands.map((b) =>
      prisma.product.findMany({
        where: {
          category: b.toLowerCase() as ProductCategory,
          mrp: { gte: minPrice },
          NOT: { images: { isEmpty: true } },
          ...(shapes?.length ? { shape: { hasSome: shapes } } : {}),
          ...(technology?.length ? { technology: { hasEvery: technology } } : {}),
        },
        orderBy: [{ mrp: "asc" }, { title: "asc" }],
        take: 40,
        select: { id: true, slug: true, title: true, mrp: true, images: true, shape: true, suitableFor: true },
      }),
    ),
  );
  const out: LadderProduct[] = [];
  rows.forEach((list, i) => {
    const seen = new Set<number>();
    for (const p of list) {
      if (p.mrp == null || seen.has(p.mrp)) continue;
      seen.add(p.mrp);
      const style = STYLE[(p.shape[0] || "").toUpperCase()] || "";
      out.push({
        id: p.id,
        slug: p.slug,
        title: cardTitle(p.title),
        description: [style, hearingRange(p.suitableFor)].filter(Boolean).join(" · "),
        price: "",
        category: [brands[i].toLowerCase()],
        featuredImage: { node: { sourceUrl: cardImage(p.images[0]) } },
        mrp: p.mrp,
      });
      if (seen.size >= perBrand) break;
    }
  });
  return out;
}
