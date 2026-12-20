import { PartnerDetailScreen } from "@/components/detail/PartnerDetailScreen";

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PartnerDetailScreen listingId={id} expectedMode="service" />;
}
