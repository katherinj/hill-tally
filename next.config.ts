import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads the locale cookie, so pages render per request and upstream data is cached at the
  // fetch level (`next.revalidate`). Cache Components / PPR can return once locale moves into the URL
  // (/en, /es) — see docs/PLAN.md §3.
  cacheComponents: false,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The ZIP→district table is read from disk at request time; make sure deployments include it.
  outputFileTracingIncludes: { "/representatives": ["./data/zip-cd119.json"] },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "www.congress.gov" }],
  },
};

export default nextConfig;
