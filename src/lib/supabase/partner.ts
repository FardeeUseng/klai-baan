import {
  mapListingRowToItem,
  mapSubDistrictRowToArea,
} from "@/lib/supabase/types";
import type {
  SupabaseListingRow,
  SupabaseSubDistrictRow,
} from "@/lib/supabase/types";
import type {
  SubDistrictId,
  PartnerApprovalStatus,
  PartnerListingRecord,
} from "@/types/klaibaan";
import type { AuthUserInfo } from "@/lib/auth";

import { createAdminClient } from "@/lib/supabase/server";

function normalizeApprovalStatus(raw: string): PartnerApprovalStatus {
  if (raw === "approved") {
    return "approved";
  }
  if (raw === "rejected") {
    return "rejected";
  }
  return "pending";
}

export async function hasPendingListingForUser(
  userId: string,
): Promise<boolean> {
  const supabase = createAdminClient();
  if (!supabase) {
    return false;
  }

  const { data, error } = await supabase
    .from("listings")
    .select("id")
    .eq("owner_id", userId)
    .eq("approval_status", "pending")
    .limit(1);

  if (error || !data) {
    return false;
  }
  return data.length > 0;
}

export async function getPartnerListingsForUser(
  user: AuthUserInfo,
): Promise<PartnerListingRecord[]> {
  const supabase = createAdminClient();
  if (!supabase) {
    return [];
  }

  const subDistrictsResult = await supabase
    .from("sub_districts")
    .select("*")
    .order("name", { ascending: true });

  let listingsQuery = supabase
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false });

  if (user.role !== "admin") {
    listingsQuery = listingsQuery.eq("owner_id", user.id);
  }

  const listingsResult = await listingsQuery;
  if (listingsResult.error || !listingsResult.data) {
    return [];
  }

  const subDistrictRows = (subDistrictsResult.data ??
    []) as SupabaseSubDistrictRow[];
  const areaNameByUuid = new Map<
    string,
    { id: Exclude<SubDistrictId, "all">; shortName: string }
  >();
  for (const row of subDistrictRows) {
    const area = mapSubDistrictRowToArea(row);
    if (area.id !== "all") {
      areaNameByUuid.set(row.id, {
        id: area.id,
        shortName: area.shortName,
      });
    }
  }

  const rows = listingsResult.data as SupabaseListingRow[];
  const records: PartnerListingRecord[] = [];

  for (const row of rows) {
    let enrichedRow = row;
    let subDistrictShortName = "ต.แว้ง";
    if (row.sub_district_id) {
      const matched = areaNameByUuid.get(row.sub_district_id);
      if (matched) {
        subDistrictShortName = matched.shortName;
        enrichedRow = {
          ...row,
          sub_district_name: matched.shortName,
        };
      }
    }

    const mapped = mapListingRowToItem(enrichedRow);
    let rawAvatarUrl: string | null = null;
    if (
      typeof row.avatar_url === "string" &&
      row.avatar_url.trim().length > 0
    ) {
      rawAvatarUrl = row.avatar_url.trim();
    }
    let rawCoverUrl: string | null = null;
    if (
      typeof row.cover_image_url === "string" &&
      row.cover_image_url.trim().length > 0
    ) {
      rawCoverUrl = row.cover_image_url.trim();
    }

    let galleryUrls: string[] = [];
    if (Array.isArray(row.gallery_urls)) {
      galleryUrls = row.gallery_urls.filter((url) => {
        return typeof url === "string" && url.trim().length > 0;
      });
    }

    let rejectionReason: string | null = null;
    if (
      typeof row.rejection_reason === "string" &&
      row.rejection_reason.trim().length > 0
    ) {
      rejectionReason = row.rejection_reason.trim();
    }

    let username: string | null = null;
    if (typeof row.username === "string" && row.username.trim().length > 0) {
      username = row.username.trim();
    }

    records.push({
      id: mapped.id,
      username,
      ownerId: row.owner_id ?? null,
      name: mapped.name,
      mode: mapped.mode,
      categoryId: mapped.categoryId,
      areaId: mapped.areaId,
      subDistrictShortName,
      phone: mapped.phone,
      lineId: mapped.lineId,
      startingPrice: mapped.startingPrice,
      priceUnitLabel: mapped.priceUnitLabel,
      deliverySlot: row.delivery_slot ?? null,
      description: mapped.description,
      rawAvatarUrl,
      rawCoverUrl,
      avatarUrl: mapped.avatarUrl,
      coverUrl: mapped.coverUrl,
      galleryUrls,
      isVerified: mapped.isVerified,
      isAvailable: mapped.isAvailable,
      ratingAvg: Number(row.rating_avg ?? 0),
      reviewCount: Number(row.review_count ?? 0),
      approvalStatus: normalizeApprovalStatus(row.approval_status),
      rejectionReason,
      createdAt: row.created_at ?? new Date().toISOString(),
      lastActiveAt:
        row.last_active_at ?? row.created_at ?? new Date().toISOString(),
    });
  }

  return records;
}
