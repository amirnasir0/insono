import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.loca.lt", "*.ngrok-free.app", "*.ngrok.io", "localhost:3000"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "mediumslateblue-seahorse-306408.hostingersite.com",
      },
      {
        protocol: "https",
        hostname: "an7bjwndlmaemx4x.public.blob.vercel-storage.com",
      },
    ],
  },

  async redirects() {
    return [
      // Both reports are now part of Admin → Leads
      { source: "/admin/leads/engagement", destination: "/admin/leads", permanent: false },
      { source: "/admin/leads/sources", destination: "/admin/leads", permanent: false },
      {
        // Match ONLY when something comes after /our-clinic/
        source: "/digital-hearing-aid/:path+",
        destination: "/our-clinic",
        permanent: true,
      },
      {
        source: "/our-clinic/insono-hearing-clinic-deoghar",
        destination: "/our-clinic/deoghar",
        permanent: true, // 301 redirect (SEO-friendly)
      },
      {
        source: "/hearing-aid-clinic-deoghar",
        destination: "/our-clinic/deoghar",
        permanent: true, // 301 redirect (SEO-friendly)
      },



      {
        source: "/blog/hearing-aid-prices-in-2025-latest-price-list-and-buying-guide",
        destination: "/hearing-aid-price",
        permanent: true, // 301 redirect (SEO-friendly)
      },
      {
        source: "/product/signia-orion-cg-75-1775113556904",
        destination: "/product/signia-orion-cg-75",
        permanent: true, // 301 redirect (SEO-friendly)
      },
      {
        source: "/product/signia-orion-cg-200-1775112354026",
        destination: "/product/signia-orion-cg-200",
        permanent: true, // 301 redirect (SEO-friendly)
      },
    ];
  },
};

export default nextConfig;
