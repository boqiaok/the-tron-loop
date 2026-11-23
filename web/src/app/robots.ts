import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Past weeks hold only expired listings; links always put scope first.
      disallow: ["/admin", "/whats-on?scope=past"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
