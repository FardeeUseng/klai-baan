import type { PartnerListingRecord } from "@/types/klaibaan";

import { ProfileView } from "@/components/views/ProfileView";

import { getCurrentAuthUser } from "@/lib/supabase/auth";
import { getPartnerListingsForUser } from "@/lib/supabase/partner";

export const dynamic = "force-dynamic";

interface ProfilePageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const resolvedParams = await searchParams;
  const user = await getCurrentAuthUser();
  let initialOwnedListings: PartnerListingRecord[] = [];
  if (user) {
    initialOwnedListings = await getPartnerListingsForUser(user);
  }

  let initialTab: string | null = null;
  if (typeof resolvedParams.tab === "string") {
    initialTab = resolvedParams.tab;
  }

  return (
    <ProfileView
      initialOwnedListings={initialOwnedListings}
      initialTab={initialTab}
    />
  );
}
