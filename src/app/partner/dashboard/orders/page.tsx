import { getPartnerIncomingOrdersAction } from "@/app/actions/orders";
import { PartnerOrdersScreen } from "@/components/orders/PartnerOrdersScreen";

export const dynamic = "force-dynamic";

export default async function PartnerOrdersPage() {
  const result = await getPartnerIncomingOrdersAction();

  let initialError = "";
  if (!result.ok) {
    initialError = result.message;
  }

  return (
    <PartnerOrdersScreen
      initialOrders={result.data?.orders ?? []}
      initialOwnedListingIds={result.data?.ownedListingIds ?? []}
      initialError={initialError}
      initialTableMissing={Boolean(result.tableMissing)}
    />
  );
}
