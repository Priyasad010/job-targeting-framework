import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Portfolio records: they change only when the seed is run. Browsers may reuse a page for
    // 5 minutes, the server refreshes it after an hour, and it never outlives a day.
    portfolio: { stale: 300, revalidate: 3600, expire: 86400 },
  },
  // Only the Docker build asks for a self-contained server (BUILD_STANDALONE=1). Vercel and
  // local builds are unaffected.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
