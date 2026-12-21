import { cache } from "react";

import {
  isUuid,
  mapModeFromSupabase,
  mapSubDistrictNameToId,
} from "@/lib/supabase/types";
import type { ListingMode } from "@/types/klaibaan";

import { INITIAL_LISTINGS } from "@/data/mockData";

import { createAdminClient } from "@/lib/supabase/server";
import { getAreaById, getCategoryById } from "@/lib/format";

export {
  RESERVED_SHOP_USERNAMES,
  getServiceShopPath,
  getShopPath,
  normalizeShopUsername,
  normalizeShopUsernameInput,
  validateShopUsername,
} from "@/lib/username";
export type { ShopUsernameValidationResult } from "@/lib/username";

export interface PublicShopListing {
  id: string;
  username: string;
  ownerId: string | null;
  mode: ListingMode;
  name: string;
  category: string;
  subDistrictName: string;
  description: string;
  priceLabel: string;
  phone: string;
  lineId: string;
  avatarUrl: string | null;
  coverImageUrl: string | null;
  ratingAvg: number;
  reviewCount: number;
  approvalStatus: string;
  updatedAt: string;
}

export interface SitemapListingEntry {
  id: string;
  username: string;
  mode: ListingMode;
  updatedAt: string;
}

function buildFallbackPublicListing(rawKey: string): PublicShopListing | null {
  const normalizedKey = rawKey.trim().toLowerCase();
  const matched = INITIAL_LISTINGS.find((item) => {
    if (item.id === rawKey) {
      return true;
    }
    if (item.username && item.username.toLowerCase() === normalizedKey) {
      return true;
    }
    return false;
  });

  if (!matched) {
    return null;
  }

  let username = matched.id;
  if (matched.username && matched.username.trim().length > 0) {
    username = matched.username.trim();
  }

  return {
    id: matched.id,
    username,
    ownerId: matched.ownerId ?? null,
    mode: matched.mode,
    name: matched.name,
    category: getCategoryById(matched.categoryId).label,
    subDistrictName: getAreaById(matched.areaId).shortName,
    description: matched.description,
    priceLabel: matched.priceDisplay,
    phone: matched.phone,
    lineId: matched.lineId,
    avatarUrl: matched.avatarUrl,
    coverImageUrl: matched.coverUrl,
    ratingAvg: matched.baseRating,
    reviewCount: matched.baseReviewCount,
    approvalStatus: "approved",
    updatedAt: matched.updatedAt,
  };
}

function normalizeOptionalUrl(value: unknown): string | null {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

async function resolveSubDistrictShortName(
  supabase: NonNullable<ReturnType<typeof createAdminClient>>,
  subDistrictId: unknown,
): Promise<string> {
  if (typeof subDistrictId !== "string" || !isUuid(subDistrictId)) {
    return "ต.แว้ง";
  }
  const { data, error } = await supabase
    .from("sub_districts")
    .select("name")
    .eq("id", subDistrictId)
    .maybeSingle();

  if (error || !data || typeof data.name !== "string") {
    return "ต.แว้ง";
  }

  const areaId = mapSubDistrictNameToId(data.name);
  return getAreaById(areaId).shortName;
}

export const getListingByUsername = cache(
  async (rawUsername: string): Promise<PublicShopListing | null> => {
    const normalized = rawUsername.trim().toLowerCase();
    if (normalized.length === 0) {
      return null;
    }

    const supabase = createAdminClient();
    if (!supabase) {
      return buildFallbackPublicListing(normalized);
    }

    try {
      const { data, error } = await supabase
        .from("listings")
        .select(
          "id, owner_id, username, mode, name, category, sub_district_id, description, price_label, phone, line_id, avatar_url, cover_image_url, rating_avg, review_count, approval_status, last_active_at, created_at",
        )
        .eq("username", normalized)
        .eq("approval_status", "approved")
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      const subDistrictName = await resolveSubDistrictShortName(
        supabase,
        data.sub_district_id,
      );

      let description = String(data.name);
      if (
        typeof data.description === "string" &&
        data.description.trim().length > 0
      ) {
        description = data.description.trim();
      }

      let priceLabel = "สอบถามราคา";
      if (
        typeof data.price_label === "string" &&
        data.price_label.trim().length > 0
      ) {
        priceLabel = data.price_label.trim();
      }

      let lineId = "@klaibaan";
      if (typeof data.line_id === "string" && data.line_id.trim().length > 0) {
        lineId = data.line_id.trim();
      }

      let ratingAvg = 0;
      if (typeof data.rating_avg === "number") {
        ratingAvg = Number(data.rating_avg);
      }

      let reviewCount = 0;
      if (typeof data.review_count === "number") {
        reviewCount = Number(data.review_count);
      }

      let updatedAt = new Date().toISOString();
      if (
        typeof data.last_active_at === "string" &&
        data.last_active_at.trim().length > 0
      ) {
        updatedAt = data.last_active_at;
      } else if (
        typeof data.created_at === "string" &&
        data.created_at.trim().length > 0
      ) {
        updatedAt = data.created_at;
      }

      let ownerId: string | null = null;
      if (
        typeof data.owner_id === "string" &&
        data.owner_id.trim().length > 0
      ) {
        ownerId = data.owner_id.trim();
      }

      let username = normalized;
      if (
        typeof data.username === "string" &&
        data.username.trim().length > 0
      ) {
        username = data.username.trim();
      }

      return {
        id: String(data.id),
        username,
        ownerId,
        mode: mapModeFromSupabase(String(data.mode)),
        name: String(data.name),
        category: String(data.category),
        subDistrictName,
        description,
        priceLabel,
        phone: String(data.phone ?? ""),
        lineId,
        avatarUrl: normalizeOptionalUrl(data.avatar_url),
        coverImageUrl: normalizeOptionalUrl(data.cover_image_url),
        ratingAvg,
        reviewCount,
        approvalStatus: String(data.approval_status),
        updatedAt,
      };
    } catch {
      return null;
    }
  },
);

export const getListingUsernameById = cache(
  async (rawId: string): Promise<string | null> => {
    const cleanId = rawId.trim();
    if (!isUuid(cleanId)) {
      return null;
    }

    const supabase = createAdminClient();
    if (!supabase) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from("listings")
        .select("username")
        .eq("id", cleanId)
        .eq("approval_status", "approved")
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      if (
        typeof data.username === "string" &&
        data.username.trim().length > 0
      ) {
        return data.username.trim();
      }
      return null;
    } catch {
      return null;
    }
  },
);

export async function getApprovedListingsForSitemap(): Promise<
  SitemapListingEntry[]
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return INITIAL_LISTINGS.map((item) => {
      let username = item.id;
      if (item.username && item.username.trim().length > 0) {
        username = item.username.trim();
      }
      return {
        id: item.id,
        username,
        mode: item.mode,
        updatedAt: item.updatedAt,
      };
    });
  }

  try {
    const { data, error } = await supabase
      .from("listings")
      .select("id, username, mode, last_active_at, created_at")
      .eq("approval_status", "approved")
      .order("last_active_at", { ascending: false });

    if (error || !Array.isArray(data)) {
      return [];
    }

    const entries: SitemapListingEntry[] = [];
    for (const row of data) {
      if (
        typeof row.username !== "string" ||
        row.username.trim().length === 0
      ) {
        continue;
      }
      let updatedAt = new Date().toISOString();
      if (
        typeof row.last_active_at === "string" &&
        row.last_active_at.trim().length > 0
      ) {
        updatedAt = row.last_active_at;
      } else if (
        typeof row.created_at === "string" &&
        row.created_at.trim().length > 0
      ) {
        updatedAt = row.created_at;
      }
      entries.push({
        id: String(row.id),
        username: row.username.trim(),
        mode: mapModeFromSupabase(String(row.mode)),
        updatedAt,
      });
    }
    return entries;
  } catch {
    return [];
  }
}
