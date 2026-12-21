import type { MetadataRoute } from "next";
import { getMetadataBaseUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getMetadataBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/service/"],
        disallow: ["/admin", "/partner/dashboard", "/profile", "/api"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
