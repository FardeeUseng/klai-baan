import type {
  AreaOption,
  CategoryId,
  QuickTagId,
  ReviewItem,
  ListingItem,
  ListingMode,
  QuestionItem,
  SubDistrictId,
  AlertSeverity,
  PortfolioItem,
  DeliverySlotId,
} from "@/types/klaibaan";

import { CATEGORIES } from "@/data/mockData";

import { maskPhoneNumber } from "@/lib/format";

export type SupabaseAnnouncementType =
  | "emergency"
  | "market"
  | "news"
  | "event";

export interface CommunityAnnouncementItem {
  id: string;
  type: SupabaseAnnouncementType;
  categoryTag: string;
  title: string;
  content: string;
  isActive: boolean;
  severity: AlertSeverity;
  createdAt: string;
}

export interface SupabaseSubDistrictRow {
  id: string;
  name: string;
  district_name: string;
  delivery_zone: string;
  created_at?: string;
}

export interface SupabaseAnnouncementRow {
  id: string;
  type: SupabaseAnnouncementType;
  category_tag?: string | null;
  title: string;
  content?: string | null;
  is_active: boolean;
  created_at?: string | null;
}

export interface SupabaseListingRow {
  id: string;
  username?: string | null;
  owner_id?: string | null;
  mode: string;
  name: string;
  category: string;
  sub_district_id?: string | null;
  sub_district_name?: string | null;
  description?: string | null;
  price_label?: string | null;
  phone: string;
  line_id?: string | null;
  avatar_url?: string | null;
  cover_image_url?: string | null;
  gallery_urls?: string[] | null;
  tags?: string[] | null;
  is_verified: boolean;
  is_available: boolean;
  delivery_slot?: string | null;
  approval_status: string;
  rejection_reason?: string | null;
  rating_avg?: number | null;
  review_count?: number | null;
  last_active_at?: string | null;
  created_at?: string | null;
  rank_score?: number | null;
}

export interface SupabaseReviewRow {
  id: string;
  listing_id: string;
  author_name: string;
  rating: number;
  quick_tags?: string[] | null;
  comment?: string | null;
  photo_urls?: string[] | null;
  is_hidden: boolean;
  created_at: string;
}

export interface SupabaseCommentRow {
  id: string;
  listing_id: string;
  parent_id?: string | null;
  author_name: string;
  is_owner_reply: boolean;
  content: string;
  is_hidden: boolean;
  created_at: string;
}

export interface SupabaseBatchSummaryRow {
  delivery_slot: string;
  sub_district_name: string;
  delivery_zone: string;
  total_orders: number;
  total_sales: number;
}

export interface AnnouncementFeedResult {
  emergencyAlert: {
    isEnabled: boolean;
    severity: AlertSeverity;
    message: string;
    updatedAtLabel: string;
  };
  items: CommunityAnnouncementItem[];
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value.trim(),
  );
}

export function mapModeToSupabase(
  mode: ListingMode,
): "service" | "marketplace" {
  if (mode === "market") {
    return "marketplace";
  }
  return "service";
}

export function mapModeFromSupabase(rawMode: string): ListingMode {
  if (rawMode === "marketplace" || rawMode === "market") {
    return "market";
  }
  return "service";
}

export function mapCategoryIdToThaiLabel(categoryId: CategoryId): string {
  const matched = CATEGORIES.find((item) => {
    return item.id === categoryId;
  });
  if (matched) {
    return matched.label;
  }
  return "ช่างไฟฟ้า";
}

export function mapThaiCategoryToId(rawCategory: string): CategoryId {
  const clean = rawCategory.trim();
  const exact = CATEGORIES.find((item) => {
    return item.label === clean || item.shortLabel === clean;
  });
  if (exact) {
    return exact.id;
  }
  if (clean.includes("ไฟ")) {
    return "electrician";
  }
  if (clean.includes("แอร์")) {
    return "ac";
  }
  if (clean.includes("ประปา") || clean.includes("ท่อ")) {
    return "plumber";
  }
  if (
    clean.includes("หญ้า") ||
    clean.includes("สวน") ||
    clean.includes("รถไถ")
  ) {
    return "garden";
  }
  if (clean.includes("รถ")) {
    return "transport";
  }
  if (
    clean.includes("อาหาร") ||
    clean.includes("กับข้าว") ||
    clean.includes("แกง")
  ) {
    return "food";
  }
  if (clean.includes("ผัก") || clean.includes("ผลไม้")) {
    return "produce";
  }
  if (
    clean.includes("otop") ||
    clean.includes("OTOP") ||
    clean.includes("ของใช้")
  ) {
    return "otop";
  }
  return "electrician";
}

export function mapSubDistrictNameToId(
  rawName: string,
): Exclude<SubDistrictId, "all"> {
  if (rawName.includes("กายูคละ")) {
    return "kayukla";
  }
  if (rawName.includes("ฆอเลาะ")) {
    return "kholo";
  }
  if (rawName.includes("โละจูด")) {
    return "lojut";
  }
  if (rawName.includes("แม่ดง")) {
    return "maedong";
  }
  if (rawName.includes("เอราวัณ")) {
    return "erawan";
  }
  return "waeng";
}

export function mapSubDistrictIdToThaiName(
  areaId: Exclude<SubDistrictId, "all">,
): string {
  if (areaId === "kayukla") {
    return "ต.กายูคละ";
  }
  if (areaId === "kholo") {
    return "ต.ฆอเลาะ";
  }
  if (areaId === "lojut") {
    return "ต.โละจูด";
  }
  if (areaId === "maedong") {
    return "ต.แม่ดง";
  }
  if (areaId === "erawan") {
    return "ต.เอราวัณ";
  }
  return "ต.แว้ง";
}

function parseStartingPrice(priceLabel: string): number {
  const digits = priceLabel.replace(/\D/g, "");
  if (digits.length === 0) {
    return 300;
  }
  return Number(digits);
}

function makeInitialsFromName(thaiName: string): string {
  const cleaned = thaiName.trim();
  if (cleaned.length === 0) {
    return "ลค";
  }
  const stripped = cleaned.replace(/^(คุณ|ป้า|ลุง|พี่|น้อง|ครู)/, "").trim();
  if (stripped.length >= 2) {
    return stripped.slice(0, 2);
  }
  return cleaned.slice(0, 2);
}

function getDefaultImageForCategory(categoryId: CategoryId): string {
  if (categoryId === "ac") {
    return "/images/service-ac.jpg";
  }
  if (categoryId === "plumber") {
    return "/images/service-plumber.jpg";
  }
  if (categoryId === "garden") {
    return "/images/service-garden.jpg";
  }
  if (categoryId === "transport") {
    return "/images/service-truck.jpg";
  }
  if (categoryId === "food") {
    return "/images/market-food.jpg";
  }
  if (categoryId === "produce") {
    return "/images/market-produce.jpg";
  }
  if (categoryId === "otop") {
    return "/images/market-otop.jpg";
  }
  return "/images/service-electrician.jpg";
}

export function mapSubDistrictRowToArea(
  row: SupabaseSubDistrictRow,
): AreaOption {
  const areaId = mapSubDistrictNameToId(row.name);
  return {
    id: areaId,
    name: `${row.district_name} • ${row.name}`,
    shortName: row.name,
    district: `${row.district_name} (${row.delivery_zone})`,
  };
}

export function mapListingRowToItem(row: SupabaseListingRow): ListingItem {
  const mode = mapModeFromSupabase(row.mode);
  const categoryId = mapThaiCategoryToId(row.category);

  let subDistrictLabel = "ต.แว้ง";
  if (row.sub_district_name && row.sub_district_name.trim().length > 0) {
    subDistrictLabel = row.sub_district_name.trim();
  }
  const areaId = mapSubDistrictNameToId(subDistrictLabel);

  let cleanLineId = "@klaibaan";
  if (row.line_id && row.line_id.trim().length > 0) {
    cleanLineId = row.line_id.trim();
  }
  let linePath = cleanLineId;
  if (linePath.startsWith("@")) {
    linePath = linePath.slice(1);
  }

  let priceDisplay = "สอบถามราคา";
  if (row.price_label && row.price_label.trim().length > 0) {
    priceDisplay = row.price_label.trim();
  }
  const startingPrice = parseStartingPrice(priceDisplay);

  let availabilityLabel = "ว่างวันนี้";
  let availabilityDetail = `วันนี้ว่างรับงาน (${subDistrictLabel} + พื้นที่ใกล้เคียง)`;
  if (mode === "market") {
    if (row.delivery_slot && row.delivery_slot.trim().length > 0) {
      availabilityLabel = `เปิดรับออเดอร์ (${row.delivery_slot.trim()})`;
      availabilityDetail = `เปิดรับออเดอร์${row.delivery_slot.trim()} (${subDistrictLabel})`;
    } else {
      availabilityLabel = "รอบส่งเย็นนี้";
      availabilityDetail = `เปิดรับออเดอร์รอบส่ง 16:30 น. (${subDistrictLabel})`;
    }
  }
  if (!row.is_available) {
    availabilityLabel = "พักรับงานชั่วคราว";
    availabilityDetail = "ปิดรับงานชั่วคราว กรุณาสอบถามล่วงหน้า";
  }

  const defaultImage = getDefaultImageForCategory(categoryId);
  let avatarUrl = defaultImage;
  if (row.avatar_url && row.avatar_url.trim().length > 0) {
    avatarUrl = row.avatar_url.trim();
  }
  let coverUrl = "";
  if (row.cover_image_url && row.cover_image_url.trim().length > 0) {
    coverUrl = row.cover_image_url.trim();
  }

  const portfolio: PortfolioItem[] = [];
  if (Array.isArray(row.gallery_urls)) {
    row.gallery_urls.forEach((url, index) => {
      portfolio.push({
        id: `${row.id}-gallery-${index}`,
        imageUrl: url,
        caption: `ผลงาน ${row.name} #${index + 1}`,
      });
    });
  }

  let tags: string[] = [];
  if (Array.isArray(row.tags)) {
    tags = row.tags;
  }

  let ratingAvg = 0;
  if (typeof row.rating_avg === "number") {
    ratingAvg = Number(row.rating_avg);
  }
  let reviewCount = 0;
  if (typeof row.review_count === "number") {
    reviewCount = Number(row.review_count);
  }

  let updatedAt = new Date().toISOString();
  if (row.last_active_at) {
    updatedAt = row.last_active_at;
  } else if (row.created_at) {
    updatedAt = row.created_at;
  }

  let description = row.name;
  if (row.description && row.description.trim().length > 0) {
    description = row.description.trim();
  }

  let priceUnitLabel = "เริ่มต้น";
  if (priceDisplay.includes("ถุงละ")) {
    priceUnitLabel = "ถุงละ";
  } else if (priceDisplay.includes("เหมา")) {
    priceUnitLabel = "เหมา/รายวัน";
  }

  let ownerId: string | null = null;
  if (typeof row.owner_id === "string" && row.owner_id.trim().length > 0) {
    ownerId = row.owner_id.trim();
  }

  let username: string | null = null;
  if (typeof row.username === "string" && row.username.trim().length > 0) {
    username = row.username.trim();
  }

  return {
    id: row.id,
    username,
    ownerId,
    mode,
    categoryId,
    name: row.name,
    shortTitle: row.name,
    tagline: description,
    description,
    areaId,
    serviceAreasLabel: `${subDistrictLabel} + พื้นที่ใกล้เคียง`,
    startingPrice,
    priceUnitLabel,
    priceDisplay,
    phone: row.phone,
    phoneDisplay: maskPhoneNumber(row.phone),
    lineId: cleanLineId,
    lineUrl: `https://line.me/R/ti/p/${linePath}`,
    avatarUrl,
    coverUrl,
    imageUrl: avatarUrl,
    isVerified: row.is_verified,
    isAvailable: row.is_available,
    availabilityLabel,
    availabilityDetail,
    baseRating: ratingAvg,
    baseReviewCount: reviewCount,
    baseTagCounts: {},
    keywords: tags,
    portfolio,
    updatedAt,
    completedJobsToday: 0,
    responseTimeLabel: "ตอบกลับไว",
    workingHours: "08:00 - 18:00 น.",
  };
}

export function mapReviewRowToItem(row: SupabaseReviewRow): ReviewItem {
  let tags: QuickTagId[] = [];
  if (Array.isArray(row.quick_tags)) {
    tags = row.quick_tags as QuickTagId[];
  }

  let photoUrl: string | null = null;
  if (Array.isArray(row.photo_urls) && row.photo_urls.length > 0) {
    photoUrl = row.photo_urls[0];
  }

  let commentText = "";
  if (row.comment) {
    commentText = row.comment;
  }

  return {
    id: row.id,
    listingId: row.listing_id,
    authorName: row.author_name,
    authorInitials: makeInitialsFromName(row.author_name),
    rating: row.rating,
    comment: commentText,
    tags,
    photoUrl,
    createdAt: row.created_at,
    isHidden: row.is_hidden,
    ownerReply: null,
  };
}

export function mapCommentRowsToQuestions(
  rows: SupabaseCommentRow[],
): QuestionItem[] {
  const repliesByParent = new Map<string, SupabaseCommentRow>();
  const rootComments: SupabaseCommentRow[] = [];

  for (const row of rows) {
    if (row.is_owner_reply && row.parent_id) {
      repliesByParent.set(row.parent_id, row);
      continue;
    }
    rootComments.push(row);
  }

  return rootComments.map((comment) => {
    const matchedReply = repliesByParent.get(comment.id);
    let reply: QuestionItem["reply"] = null;
    if (matchedReply) {
      reply = {
        authorName: matchedReply.author_name,
        message: matchedReply.content,
        createdAt: matchedReply.created_at,
      };
    }
    return {
      id: comment.id,
      listingId: comment.listing_id,
      authorName: comment.author_name,
      message: comment.content,
      createdAt: comment.created_at,
      reply,
      isHidden: comment.is_hidden,
    };
  });
}

export function mapDeliverySlotStringToId(slot: string): DeliverySlotId {
  if (slot.includes("08:00")) {
    return "slot_0800";
  }
  if (slot.includes("18:00")) {
    return "slot_1800";
  }
  return "slot_1630";
}
