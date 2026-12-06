import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships WebAssembly + data files that must be loaded from node_modules.
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "www.themealdb.com" }],
  },
};

export default nextConfig;
