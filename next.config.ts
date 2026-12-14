import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Sanity's CDN resizes images itself, so we skip Vercel's image optimizer.
    loader: "custom",
    loaderFile: "./lib/sanity/imageLoader.ts",
  },
  async headers() {
    const security = [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    ];
    return [
      { source: "/:path*", headers: security },
      // Keep the Studio, the hidden P&L page and the API out of search results.
      { source: "/studio/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  async redirects() {
    // Cabin renamed before old page addresses were tracked in Sanity.
    return ["en", "ar"].map((lang) => ({ source: `/${lang}/cabins/leley-boat`, destination: `/${lang}/cabins/leley-boat-b3`, permanent: true }));
  },
  async rewrites() {
    // Sanity Studio lives in app/studio/page.tsx (no catch-all folder),
    // so every deeper Studio URL is sent to that one page.
    return [{ source: "/studio/:path+", destination: "/studio" }];
  },
};

export default nextConfig;
