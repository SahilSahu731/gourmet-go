import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/today", "/week", "/progress", "/log", "/profile", "/onboarding"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
