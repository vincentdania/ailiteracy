import type { NextConfig } from "next";

// Public files are not content-hashed, so cache them for a week (and serve stale while revalidating)
// rather than revalidating on every view.
const publicAssetCache = { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" };

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "45mb",
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Optimised images come from static files in /public; keep them for 30 days instead of 60 seconds.
    minimumCacheTTL: 2592000,
    remotePatterns: [],
  },
  async redirects() {
    // Old two-track and legacy URLs that search engines may still list.
    return ["/join", "/hermes-agent", "/onboarding", "/referrals", "/achievements", "/challenge/:path*", "/tracks/:path*", "/certificates"].map((source) => ({ source, destination: "/", statusCode: 301 }));
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      ],
    },
    ...["/icons/:path*", "/brand/:path*", "/fonts/:path*", "/og.png", "/favicon.ico"].map((source) => ({ source, headers: [publicAssetCache] })),
    {
      source: "/manifest.json",
      headers: [{ key: "Content-Type", value: "application/manifest+json" }, { key: "Cache-Control", value: "public, max-age=3600" }],
    }];
  },
};

export default nextConfig;
