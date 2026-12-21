import type { MetadataRoute } from "next";

import { getMetadataBaseUrl } from "@/lib/site";
import { getApprovedListingsForSitemap } from "@/lib/listings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getMetadataBaseUrl();

  const now = new Date();

  const listings = await getApprovedListingsForSitemap();

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${siteUrl}/partner/register`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];

  for (const item of listings) {
    const parsedDate = new Date(item.updatedAt);
    let lastModified = now;

    if (!Number.isNaN(parsedDate.getTime())) {
      lastModified = parsedDate;
    }

    let routePrefix = "service";
    if (item.mode === "market") {
      routePrefix = "market";
    }

    entries.push({
      url: `${siteUrl}/${routePrefix}/${item.username}`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    });
  }

  return entries;
}
