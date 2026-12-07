import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "www.themealdb.com" }],
  },
  /** The old fast-food tools were retired; send any saved links somewhere useful. */
  async redirects() {
    return [
      { source: "/order", destination: "/today", permanent: true },
      { source: "/tools", destination: "/", permanent: true },
      { source: "/chains/:path*", destination: "/", permanent: true },
      { source: "/rankings/:path*", destination: "/recipes?sort=protein", permanent: true },
      { source: "/:tool(spin|budget|compare|craving|damage)", destination: "/fridge", permanent: true },
      { source: "/explore", destination: "/fridge", permanent: true },
      { source: "/places/:path*", destination: "/fridge", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
