import { ProfileView } from "@/components/views/ProfileView";
import { getCurrentAuthUser } from "@/lib/supabase/auth";
import { getPartnerListingsForUser } from "@/lib/supabase/partner";
import type { PartnerListingRecord } from "@/types/klaibaan";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentAuthUser();
  let initialOwnedListings: PartnerListingRecord[] = [];
  if (user) {
    initialOwnedListings = await getPartnerListingsForUser(user);
  }

  return <ProfileView initialOwnedListings={initialOwnedListings} />;
}
