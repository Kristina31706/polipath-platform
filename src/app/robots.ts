import type { MetadataRoute } from "next";

// Read the site address when asked, not when the site is built.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or personal areas have nothing for search engines.
      disallow: ["/admin", "/manage", "/moderation", "/account", "/dashboard", "/attempts", "/api", "/files", "/reset-password", "/verify-email", "/onboarding"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
