import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PartnerDetailScreen } from "@/components/detail/PartnerDetailScreen";
import {
  getListingByUsername,
  getListingUsernameById,
} from "@/lib/listings";
import { getMetadataBaseUrl } from "@/lib/site";
import { isUuid } from "@/lib/supabase/types";

const MAX_DESCRIPTION_LENGTH = 155;

function truncateThaiText(rawText: string, maxLength: number): string {
  const clean = rawText.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, maxLength - 3).trim()}...`;
}

function resolveShareImageUrl(
  coverImageUrl: string | null,
  avatarUrl: string | null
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;

  if (isUuid(username)) {
    const foundUsername = await getListingUsernameById(username);
    if (foundUsername) {
      permanentRedirect(`/service/${foundUsername}`);
    }
    return {
      title: "ไม่พบร้านค้าหรือบริการ",
      robots: { index: false, follow: false },
    };
  }

  const listing = await getListingByUsername(username);
  if (!listing) {
    return {
      title: "ไม่พบร้านค้าหรือบริการ",
      robots: { index: false, follow: false },
    };
  }

  const title = `${listing.name} — ${listing.category} ${listing.subDistrictName}`;
  const prefix = `${listing.priceLabel} • ให้บริการ ${listing.subDistrictName} อ.แว้ง — `;
  const remainingLength = Math.max(40, MAX_DESCRIPTION_LENGTH - prefix.length);
  const description = `${prefix}${truncateThaiText(listing.description, remainingLength)}`;
  const shareImageUrl = resolveShareImageUrl(
    listing.coverImageUrl,
    listing.avatarUrl
  );
  const canonicalPath = `/service/${listing.username}`;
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

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  if (isUuid(username)) {
    const foundUsername = await getListingUsernameById(username);
    if (foundUsername) {
      permanentRedirect(`/service/${foundUsername}`);
    }
    notFound();
  }

  const listing = await getListingByUsername(username);
  if (!listing) {
    notFound();
  }

  const siteUrl = getMetadataBaseUrl();
  const canonicalUrl = `${siteUrl}/service/${listing.username}`;
  const shareImageUrl = toAbsoluteUrl(
    resolveShareImageUrl(listing.coverImageUrl, listing.avatarUrl),
    siteUrl
  );

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: listing.name,
    description: truncateThaiText(listing.description, MAX_DESCRIPTION_LENGTH),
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

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PartnerDetailScreen
        listingId={listing.id}
        expectedMode={listing.mode}
      />
    </>
  );
}
