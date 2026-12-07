import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages: [string, number][] = [
    ["", 1],
    ["/recipes", 0.9],
    ["/fridge", 0.9],
    ["/lab", 0.9],
    ["/about-data", 0.5],
    ["/sign-up", 0.6],
  ];
  return pages.map(([path, priority]) => ({ url: `${base}${path}`, changeFrequency: "weekly", priority }));
}
