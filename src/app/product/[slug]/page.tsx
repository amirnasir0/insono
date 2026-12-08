import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import HearingAidTypes from "@/components/HearingaidType";
import ImageShowcaseSection from "@/components/ImageShowcaseSection";
import ProductContent from "./ProductContent";
import ImageGallery from "./ImageGallery";
import { getSwatchColor } from "@/lib/colors";

import { prisma } from "@/lib/prisma";

export const revalidate = 60;
export const dynamicParams = true;

// Define the Prisma enum manually to avoid Vercel build issues where it isn't exported
type ProductCategory = "signia" | "phonak" | "widex" | "oticon" | "starkey" | "resound";

// Type definition for the product returned by Prisma
type Product = {
  id: string;
  title: string;
  slug: string;
  category: string;
  mrp: number | null;
  description: string | null;
  isFeatured: boolean;
  suitableFor: string[];
  technology: string[];
  shape: string[];
  colors: string[];
  youtubeUrl: string | null;
  images: string[];
};

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.insonohearing.com";

// Unique meta descriptions for products whose descriptions start with the same text
const SEO_DESCRIPTIONS: Record<string, string> = {
  "terra-ric-r": "Phonak Terra RIC-R receiver-in-canal hearing aid with universal connectivity. Free hearing test & expert fitting at Insono Hearing.",
  "terra-ric-312": "Phonak TERRA+ RIC-312 receiver-in-canal hearing aid with universal connectivity. Genuine product with manufacturer warranty & expert fitting at Insono.",
  "terra-ric": "Phonak Kit Terra RIC-R receiver-in-canal hearing aid with universal connectivity. Check price, features & book a free hearing test at Insono Hearing.",
  "terra-bte": "Phonak Terra+ BTE behind-the-ear hearing aid with universal connectivity. 100% genuine, expert fitting & free hearing test available at Insono Hearing.",
  "signia-orion-psp-75": "Signia Orion P/SP 75 rechargeable BTE hearing aid for moderate to severe-to-profound hearing loss. Free hearing test & expert fitting at Insono Hearing.",
  "signia-orion-cg-psp-50": "Signia Orion C&G P/SP 50 rechargeable behind-the-ear hearing aid. 100% genuine with manufacturer warranty, expert fitting & free hearing test at Insono.",
  "go-pro-power-d-bte": "Oticon Go Pro Power D behind-the-ear hearing aid. 100% genuine with manufacturer warranty, expert fitting & free hearing test at Insono Hearing.",
  "go-pro-d-vc-bte-go-pro-d-bte": "Oticon Go Pro D VC / Go Pro D BTE hearing aid. Check price, features & book a free hearing test with expert fitting at Insono Hearing.",
};

// Unique titles for products listed twice with the same name
const SEO_TITLES: Record<string, string> = {
  "signia-orion-cg-75": "Signia Orion Charge&Go 75 RIC Rechargeable Hearing Aid | Insono",
  "signia-orion-cg-200": "Signia Orion Charge&Go 200 RIC Rechargeable Hearing Aid | Insono",
  "virto-p70-312": "Phonak Virto P70-312 Custom-Made ITC Hearing Aid | Insono",
  "virto-p70-312-1774343488971": "Phonak Virto P70-312 Premium Custom Hearing Aid | Insono",
  "cic-220": "Widex MOMENT CIC 220 Completely-in-Canal Hearing Aid | Insono",
  "cic-m-220": "Widex CIC-M 220 Hearing Aid Price & Review | Insono",
};

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const product = await prisma.product.findUnique({
      where: { slug }
    });
    return product as Product | null;
  } catch (error) {
    console.error("Error fetching product:", error);
    return null;
  }
}

async function getRelatedProducts(category: ProductCategory, excludeSlug: string): Promise<Product[]> {
  try {
    const products = await prisma.product.findMany({
      where: {
        category: category as any,
        slug: { not: excludeSlug }
      },
      take: 6,
    });
    return products as unknown as Product[];
  } catch (error) {
    console.error("Error fetching related products:", error);
    return [];
  }
}

// Generate FAQ questions based on product attributes
function generateFAQs(product: Product): { question: string; answer: string }[] {
  const faqs: { question: string; answer: string }[] = [];
  const brandName = product.category.charAt(0).toUpperCase() + product.category.slice(1);

  faqs.push({
    question: `What is a ${brandName} hearing aid?`,
    answer: `${brandName} is a world-leading hearing aid brand known for its advanced technology, exceptional sound quality, and reliability. The ${product.title} is one of their premium models designed to help people with hearing loss experience clear, natural sound.`,
  });

  if (product.technology.length > 0) {
    const tech = product.technology.join(", ");
    faqs.push({
      question: `What technology does the ${product.title} use?`,
      answer: `The ${product.title} features ${tech}. These technologies work together to deliver outstanding clarity, comfort, and connectivity for the wearer.`,
    });
  }

  if (product.technology.includes("Bluetooth") || product.technology.some((t) => t.toLowerCase().includes("bluetooth"))) {
    faqs.push({
      question: `Can I connect the ${product.title} to my phone via Bluetooth?`,
      answer: `Yes, the ${product.title} supports Bluetooth connectivity, allowing you to stream audio directly from your smartphone, TV, or other compatible devices.`,
    });
  }

  if (product.shape.length > 0) {
    const shapes = product.shape.join(", ");
    faqs.push({
      question: `What is the style and shape of the ${product.title}?`,
      answer: `The ${product.title} is available in ${shapes} style(s). ${product.shape.includes("IIC") || product.shape.includes("CIC") ? "This makes it extremely discreet and nearly invisible when worn." : product.shape.includes("RIC") ? "RIC (Receiver-in-Canal) designs offer a comfortable fit with excellent sound quality." : "This style balances comfort, discretion, and performance."}`,
    });
  }

  if (product.technology.some((t) => t.toLowerCase().includes("invisible")) || product.shape.some((s) => ["IIC", "CIC"].includes(s))) {
    faqs.push({
      question: `Is the ${product.title} invisible or discreet?`,
      answer: `Yes, the ${product.title} is designed for maximum discretion. Its compact form factor sits deep in the ear canal or close to it, making it nearly invisible to others.`,
    });
  }

  if (product.suitableFor.length > 0) {
    const levels = product.suitableFor.join(", ");
    faqs.push({
      question: `What level of hearing loss is the ${product.title} suitable for?`,
      answer: `The ${product.title} is recommended for individuals with ${levels}. We advise getting a professional hearing assessment to confirm the best solution for your specific needs.`,
    });
  }

  if (product.mrp) {
    faqs.push({
      question: `What is the price of the ${product.title}?`,
      answer: `The ${product.title} is priced at ₹${product.mrp.toLocaleString()}. Insono Hearing offers flexible EMI options and financing. Contact us for the latest offers and to book a free hearing test.`,
    });
  }

  faqs.push({
    question: `Where can I buy the ${product.title} in India?`,
    answer: `You can buy the ${product.title} at Insono Hearing clinics across India. Book a free hearing test online or call us, and our audiologist will check whether it suits your hearing.`,
  });

  return faqs;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: "Product Not Found | Insono Hearing",
      description: "This product could not be found.",
    };
  }

  const brandName = product.category.charAt(0).toUpperCase() + product.category.slice(1);
  const techStr = product.technology.slice(0, 2).join(" & ");
  const priceStr = product.mrp ? ` at ₹${product.mrp.toLocaleString()}` : "";
  const description =
    SEO_DESCRIPTIONS[product.slug] ||
    (product.description?.replace(/<[^>]+>/g, "").trim().slice(0, 155)) ||
    `${product.title} — ${techStr ? `${techStr} hearing aid` : `${brandName} hearing aid`}${priceStr}. Free hearing test & expert fitting available at Insono Hearing. 100% genuine with manufacturer warranty.`;

  const image = product.images[0] || `${BASE_URL}/logo.webp`;
  const canonicalUrl = `https://www.insonohearing.com/product/${product.slug}`;

  return {
    title: SEO_TITLES[product.slug]
      ? { absolute: SEO_TITLES[product.slug] }
      : `${product.title} | ${brandName} Hearing Aid Price & Review | Insono`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.title} | ${brandName} Hearing Aid`,
      description,
      url: canonicalUrl,
      type: "website",
      siteName: "Insono Hearing Solutions",
      images: [{ url: image }],
      locale: "en_IN",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} | ${brandName} Hearing Aid`,
      description,
      images: [image],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return notFound();

  const related = await getRelatedProducts(product.category as ProductCategory, product.slug);
  const faqs = generateFAQs(product);
  const brandName = product.category.charAt(0).toUpperCase() + product.category.slice(1);
  const imageSrc = product.images[0] || `${BASE_URL}/default-og.jpg`;
  const cleanDescription =
    product.description?.replace(/<[^>]+>/g, "").slice(0, 160) || "";

  const productUrl = `${BASE_URL}/product/${product.slug}`;
  const priceValidUntil = new Date();
  priceValidUntil.setFullYear(priceValidUntil.getFullYear() + 1);

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: cleanDescription || `${product.title} by ${brandName} — available at Insono Hearing Solutions.`,
    brand: { "@type": "Brand", name: brandName },
    image: product.images.length > 0 ? product.images : [`${BASE_URL}/logo.webp`],
    url: productUrl,
    sku: product.slug,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.9",
      reviewCount: "1200",
      bestRating: "5",
      worstRating: "1",
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      price: product.mrp ?? 0,
      priceCurrency: "INR",
      priceValidUntil: priceValidUntil.toISOString().split("T")[0],
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "Insono Hearing Solutions",
        url: BASE_URL,
      },
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 mt-16">
      {/* JSON-LD Schemas — must be plain <script> tags (not Next.js Script) so they are in the initial HTML for Google Merchant Center */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Product top section */}
      <section className="flex flex-col lg:flex-row items-start gap-10 mb-16">
        {/* Image gallery */}
        <div className="lg:w-1/2 w-full flex flex-col">
          <ImageGallery images={product.images} title={product.title} />
          {/* YouTube Link */}
          {product.youtubeUrl && (
            <div className="mt-3 flex justify-center">
              <a
                href={product.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
                View on YouTube
              </a>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:w-1/2 w-full flex flex-col justify-start mt-6 lg:mt-0">
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#023784]/10 text-[#023784] capitalize">
              {brandName}
            </span>
            {product.isFeatured && (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-yellow-100 text-yellow-700">
                ★ Featured
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#023784] mb-4 leading-snug">
            {product.title}
          </h1>

          {product.mrp && (
            <p className="text-2xl font-black text-gray-800 mb-4">
              ₹{product.mrp.toLocaleString()}
              <span className="text-sm font-normal text-gray-400 ml-2">MRP</span>
            </p>
          )}

          {/* Attributes */}
          {product.technology.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Technology</p>
              <div className="flex flex-wrap gap-1.5">
                {product.technology.map((t) => (
                  <span key={t} className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full font-medium">{t}</span>
                ))}
              </div>
            </div>
          )}

          {product.shape.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Style</p>
              <div className="flex flex-wrap gap-1.5">
                {product.shape.map((s) => (
                  <span key={s} className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs rounded-full font-medium">{s}</span>
                ))}
              </div>
            </div>
          )}

          {product.colors && product.colors.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Available Colors</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <span key={color} className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 text-gray-700 text-xs rounded-full font-medium border border-gray-200">
                    <span
                      className="w-3 h-3 rounded-full border border-gray-300 flex-shrink-0"
                      style={{ backgroundColor: getSwatchColor(color) }}
                    />
                    {color}
                  </span>
                ))}
              </div>
            </div>
          )}

          {product.suitableFor.length > 0 && (
            <div className="mb-5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Suitable For</p>
              <div className="flex flex-wrap gap-1.5">
                {product.suitableFor.map((s) => (
                  <span key={s} className="px-2.5 py-1 bg-green-50 text-green-700 text-xs rounded-full font-medium">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Primary CTAs — above the fold, clearly visible */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6 pt-1">
            <Link
              href={`/order/${product.slug}`}
              className="flex-1 bg-[#023784] text-white px-6 py-3.5 rounded-xl font-bold hover:bg-[#012d66] transition text-center text-base shadow-sm"
            >
              Buy Now
            </Link>
            <Link
              href={`/appointment?utm_source=product&utm_medium=single_product&utm_campaign=${encodeURIComponent(product.title)}`}
              className="flex-1 border-2 border-[#023784] text-[#023784] px-6 py-3.5 rounded-xl font-bold hover:bg-[#023784] hover:text-white transition text-center text-base"
            >
              Book Free Hearing Test
            </Link>
          </div>

          <div className="flex items-center gap-4 text-xs text-gray-500 mb-6">
            <span>✅ Free hearing test</span>
            <span>·</span>
            <span>🚚 Cash on delivery</span>
            <span>·</span>
            <span>🛡️ Genuine warranty</span>
          </div>

          {product.description && (
            <div className="border-t border-gray-100 pt-5">
              <ProductContent content={product.description} />
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-14 mb-14">
          <h2 className="text-2xl font-bold text-[#023784] mb-6 text-center">
            More {brandName} Hearing Aids
          </h2>
          <div className="hidden sm:grid grid-cols-3 lg:grid-cols-6 gap-4">
            {related.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                className="bg-white border rounded-lg overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition duration-300 block"
              >
                <div className="relative h-40 flex items-center justify-center bg-white">
                  {p.images[0] ? (
                    <Image src={p.images[0]} alt={p.title} fill loading="lazy" className="object-contain p-2" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">No Image</div>
                  )}
                </div>
                <div className="p-2 text-sm font-medium text-center line-clamp-2">{p.title}</div>
              </Link>
            ))}
          </div>
          <div className="flex sm:hidden overflow-x-auto gap-4 pb-2 -mx-4 px-4">
            {related.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                className="min-w-[180px] bg-white border rounded-lg overflow-hidden hover:shadow-lg hover:-translate-y-1 transition duration-300 block flex-shrink-0"
              >
                <div className="relative h-40 bg-white">
                  {p.images[0] ? (
                    <Image src={p.images[0]} alt={p.title} fill loading="lazy" className="object-contain p-2" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">No Image</div>
                  )}
                </div>
                <div className="p-2 text-sm font-medium text-center line-clamp-2">{p.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Section */}
      {faqs.length > 0 && (
        <section className="my-14">
          <h2 className="text-2xl font-bold text-[#023784] mb-7 text-center">
            Frequently Asked Questions
          </h2>
          <div className="max-w-3xl mx-auto space-y-4">
            {faqs.map((faq, i) => (
              <details
                key={i}
                className="group bg-white border border-gray-100 rounded-xl shadow-sm cursor-pointer"
              >
                <summary className="flex items-center justify-between px-5 py-4 font-semibold text-gray-800 text-sm select-none list-none">
                  {faq.question}
                  <span className="text-gray-400 group-open:rotate-180 transition-transform duration-200 flex-shrink-0 ml-3">▼</span>
                </summary>
                <div className="px-5 pb-4 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-3">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Brand Certifications */}
      <ImageShowcaseSection
        title="Official Certifications from Widex, Signia & Phonak"
        description="Insono Hearing Solutions is an authorized partner for leading global hearing aid brands including Widex, Signia, Phonak, and Oticon. These certifications reflect our trusted expertise and commitment to world-class hearing care in India."
        images={[
          { src: "/images/certifications/widex.png", alt: "Widex Certification" },
          { src: "/images/certifications/signia.jpg", alt: "Signia Certification" },
          { src: "/images/certifications/phonak.jpeg", alt: "Phonak Certification" },
        ]}
      />

      <HearingAidTypes />
    </main>
  );
}
