import type { MetadataRoute } from "next";
import { getMetadataBaseUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getMetadataBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/service/", "/market/"],
        disallow: [
          "/admin",
          "/partner/dashboard",
          "/profile",
          "/api",
          "/market/checkout",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
