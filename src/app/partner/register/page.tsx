import { redirect } from "next/navigation";

import { PartnerRegisterScreen } from "@/components/partner/PartnerRegisterScreen";

import { getCurrentAuthUser } from "@/lib/supabase/auth";
import { hasPendingListingForUser } from "@/lib/supabase/partner";

export const dynamic = "force-dynamic";

export default async function PartnerRegisterPage() {
  const user = await getCurrentAuthUser();
  if (user && user.role !== "admin") {
    const hasPending = await hasPendingListingForUser(user.id);
    if (hasPending) {
      redirect("/partner/dashboard?notice=pending_limit");
    }
  }

  return <PartnerRegisterScreen />;
}
