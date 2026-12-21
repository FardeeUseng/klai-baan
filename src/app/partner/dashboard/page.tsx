import type { PartnerListingRecord } from "@/types/klaibaan";

import { PartnerDashboardScreen } from "@/components/partner/PartnerDashboardScreen";

import { getCurrentAuthUser } from "@/lib/supabase/auth";
import { getPartnerListingsForUser } from "@/lib/supabase/partner";

export const dynamic = "force-dynamic";

interface PartnerDashboardPageProps {
  searchParams: Promise<{ notice?: string }>;
}

export default async function PartnerDashboardPage({
  searchParams,
}: PartnerDashboardPageProps) {
  const resolvedParams = await searchParams;
  const user = await getCurrentAuthUser();

  let initialOwnedListings: PartnerListingRecord[] = [];
  if (user) {
    initialOwnedListings = await getPartnerListingsForUser(user);
  }

  let initialNotice: string | null = null;
  if (typeof resolvedParams.notice === "string") {
    initialNotice = resolvedParams.notice;
  }

  return (
    <PartnerDashboardScreen
      initialOwnedListings={initialOwnedListings}
      initialNotice={initialNotice}
    />
  );
}
