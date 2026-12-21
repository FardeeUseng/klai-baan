import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PartnerDetailScreen } from "@/components/detail/PartnerDetailScreen";
import {
  getListingByUsername,
  getListingUsernameById,
} from "@/lib/listings";
import { buildShopJsonLd, buildShopMetadata } from "@/lib/shopSeo";
import { isUuid } from "@/lib/supabase/types";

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

  return buildShopMetadata(listing, "service");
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

  const jsonLd = buildShopJsonLd(listing, "service");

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
