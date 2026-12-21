import type { Metadata } from "next";
import type { ListingMode } from "@/types/klaibaan";
import type { PublicShopListing } from "@/lib/listings";

import { getMetadataBaseUrl } from "@/lib/site";

const MAX_DESCRIPTION_LENGTH = 155;

export function truncateShopDescription(
  rawText: string,
  maxLength: number,
): string {
  const clean = rawText.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, maxLength - 3).trim()}...`;
}

export function resolveShopShareImage(
  coverImageUrl: string | null,
  avatarUrl: string | null,
): string {
  if (coverImageUrl && coverImageUrl.trim().length > 0) {
    return coverImageUrl.trim();
  }
  if (avatarUrl && avatarUrl.trim().length > 0) {
    return avatarUrl.trim();
  }
  return "/og-default.jpg";
}

function toAbsoluteUrl(rawUrl: string, siteUrl: string): string {
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
    return rawUrl;
  }
  if (rawUrl.startsWith("/")) {
    return `${siteUrl}${rawUrl}`;
  }
  return `${siteUrl}/${rawUrl}`;
}

export function buildShopMetadata(
  listing: PublicShopListing,
  routePrefix: ListingMode,
): Metadata {
  const title = `${listing.name} — ${listing.category} ${listing.subDistrictName}`;
  const prefix = `${listing.priceLabel} • ให้บริการ ${listing.subDistrictName} อ.แว้ง — `;
  const remainingLength = Math.max(40, MAX_DESCRIPTION_LENGTH - prefix.length);
  const description = `${prefix}${truncateShopDescription(listing.description, remainingLength)}`;
  const shareImageUrl = resolveShopShareImage(
    listing.coverImageUrl,
    listing.avatarUrl,
  );
  const canonicalPath = `/${routePrefix}/${listing.username}`;
  const images = [
    {
      url: shareImageUrl,
      width: 1200,
      height: 630,
      alt: title,
    },
  ];

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "th_TH",
      siteName: "ใกล้บ้าน (KlaiBaan)",
      url: canonicalPath,
      title,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImageUrl],
    },
  };
}

export function buildShopJsonLd(
  listing: PublicShopListing,
  routePrefix: ListingMode,
): Record<string, unknown> {
  const siteUrl = getMetadataBaseUrl();
  const canonicalUrl = `${siteUrl}/${routePrefix}/${listing.username}`;
  const shareImageUrl = toAbsoluteUrl(
    resolveShopShareImage(listing.coverImageUrl, listing.avatarUrl),
    siteUrl,
  );

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: listing.name,
    description: truncateShopDescription(
      listing.description,
      MAX_DESCRIPTION_LENGTH,
    ),
    image: shareImageUrl,
    telephone: listing.phone,
    url: canonicalUrl,
    areaServed: "อำเภอแว้ง, จังหวัดนราธิวาส",
    priceRange: listing.priceLabel,
  };

  if (listing.reviewCount > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(listing.ratingAvg.toFixed(1)),
      reviewCount: listing.reviewCount,
    };
  }

  return jsonLd;
}
