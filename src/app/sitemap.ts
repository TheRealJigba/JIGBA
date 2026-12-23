import type { MetadataRoute } from "next";
import { getBeats } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const beats = await getBeats();
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/beats`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/bundle`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/studio`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/legal/privacy`, changeFrequency: "yearly", priority: 0.1 },
    ...beats.map((b) => ({
      url: `${SITE_URL}/beats/${b.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
