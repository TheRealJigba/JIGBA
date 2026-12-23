import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or personal pages: admin, accounts, sign-in, delivery and selection links.
      disallow: ["/admin", "/account", "/auth", "/d/", "/s/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
