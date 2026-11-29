import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off for now: almost every page depends on the signed-in
  // user and live database content, so plain request-time rendering is simpler.
  // Revisit once the catalogue pages are stable enough to cache.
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
