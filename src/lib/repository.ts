import type {
  SupabaseReviewRow,
  SupabaseCommentRow,
  SupabaseListingRow,
  SupabaseSubDistrictRow,
  AnnouncementFeedResult,
  SupabaseAnnouncementRow,
  CommunityAnnouncementItem,
} from "@/lib/supabase/types";
import type {
  FeedMode,
  ReviewItem,
  AreaOption,
  CategoryId,
  ListingItem,
  QuestionItem,
  SubDistrictId,
  DeliverySlotId,
  NotificationItem,
  PersistedAppState,
  DeliveryOrderItem,
  BatchDeliveryGroup,
} from "@/types/klaibaan";

import {
  AREAS,
  INITIAL_REVIEWS,
  INITIAL_LISTINGS,
  INITIAL_QUESTIONS,
  BATCH_DELIVERY_GROUPS,
  INITIAL_NOTIFICATIONS,
  DEFAULT_EMERGENCY_ALERT,
} from "@/data/mockData";

import {
  isUuid,
  mapModeToSupabase,
  mapReviewRowToItem,
  mapListingRowToItem,
  mapSubDistrictRowToArea,
  mapCategoryIdToThaiLabel,
  mapCommentRowsToQuestions,
  mapSubDistrictIdToThaiName,
} from "@/lib/supabase/types";
import { createClient } from "@/lib/supabase/client";
import { matchListingSearch, rankListings } from "@/lib/ranking";

/**
 * Data access repository designed to isolate mock data + localStorage state
 * so Phase 2 can replace these methods with Supabase queries without
 * rewriting UI components.
 */
export function getAllListings(state: PersistedAppState): ListingItem[] {
  const combined = [...INITIAL_LISTINGS, ...state.customListings];
  const overrides = state.listingOverrides;

  return combined.map((listing) => {
    const override = overrides[listing.id];
    if (!override) {
      return listing;
    }

    let nextIsAvailable = listing.isAvailable;
    if (typeof override.isAvailable === "boolean") {
      nextIsAvailable = override.isAvailable;
    }

    let nextAvailabilityLabel = listing.availabilityLabel;
    if (typeof override.availabilityLabel === "string") {
      nextAvailabilityLabel = override.availabilityLabel;
    }

    let nextAvailabilityDetail = listing.availabilityDetail;
    if (typeof override.availabilityDetail === "string") {
      nextAvailabilityDetail = override.availabilityDetail;
    }

    let nextUpdatedAt = listing.updatedAt;
    if (typeof override.updatedAt === "string") {
      nextUpdatedAt = override.updatedAt;
    }

    let nextPortfolio = listing.portfolio;
    if (
      Array.isArray(override.extraPortfolio) &&
      override.extraPortfolio.length > 0
    ) {
      nextPortfolio = [...override.extraPortfolio, ...listing.portfolio];
    }

    return {
      ...listing,
      isAvailable: nextIsAvailable,
      availabilityLabel: nextAvailabilityLabel,
      availabilityDetail: nextAvailabilityDetail,
      updatedAt: nextUpdatedAt,
      portfolio: nextPortfolio,
    };
  });
}

export function getAllReviews(state: PersistedAppState): ReviewItem[] {
  const deletedSet = new Set(state.deletedReviewIds);
  const hiddenSet = new Set(state.hiddenReviewIds);
  const combined = [...state.reviews, ...INITIAL_REVIEWS];

  const result: ReviewItem[] = [];
  for (const review of combined) {
    if (deletedSet.has(review.id)) {
      continue;
    }
    result.push({
      ...review,
      isHidden: review.isHidden || hiddenSet.has(review.id),
    });
  }

  return result.toSorted((a, b) => {
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

export function getAllQuestions(state: PersistedAppState): QuestionItem[] {
  const deletedSet = new Set(state.deletedQuestionIds);
  const hiddenSet = new Set(state.hiddenQuestionIds);
  const ownerReplies = state.ownerReplies;
  const combined = [...state.questions, ...INITIAL_QUESTIONS];

  const result: QuestionItem[] = [];
  for (const question of combined) {
    if (deletedSet.has(question.id)) {
      continue;
    }

    let resolvedReply = question.reply;
    const savedReply = ownerReplies[question.id];
    if (savedReply) {
      resolvedReply = savedReply;
    }

    result.push({
      ...question,
      reply: resolvedReply,
      isHidden: question.isHidden || hiddenSet.has(question.id),
    });
  }

  return result.toSorted((a, b) => {
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

function getRiderForArea(areaId: Exclude<SubDistrictId, "all">): string {
  if (areaId === "waeng") {
    return "บังรอซี (วินชุมชนสายตลาดแว้ง)";
  }
  if (areaId === "lojut") {
    return "น้องอาฟัน (สายบูเก๊ะตา-โละจูด)";
  }
  if (areaId === "kayukla" || areaId === "kholo") {
    return "บังอิสมาแอ (สายกายูคละ-ฆอเลาะ)";
  }
  return "พี่มูซา (สายแม่ดง-เอราวัณ)";
}

function getSlotLabelForId(slotId: DeliverySlotId): string {
  if (slotId === "slot_0800") {
    return "รอบเช้า 08:00 น.";
  }
  if (slotId === "slot_1800") {
    return "รอบ 18:00 น.";
  }
  return "รอบ 16:30 น.";
}

export function getBatchDeliveryGroups(
  state?: PersistedAppState,
): BatchDeliveryGroup[] {
  const groups: BatchDeliveryGroup[] = BATCH_DELIVERY_GROUPS.map((group) => {
    return {
      ...group,
      orders: group.orders.map((order) => {
        return { ...order };
      }),
    };
  });

  if (
    !state ||
    !Array.isArray(state.marketOrders) ||
    state.marketOrders.length === 0
  ) {
    return groups;
  }

  for (const order of state.marketOrders) {
    let orderNote = order.note.trim();
    if (order.paymentMethod === "promptpay") {
      if (orderNote.length > 0) {
        orderNote = `พร้อมเพย์ (รอตรวจสลิป) • ${orderNote}`;
      } else {
        orderNote = "พร้อมเพย์ (รอตรวจสลิป)";
      }
    }

    const deliveryItem: DeliveryOrderItem = {
      id: order.id,
      customerName: order.customerName,
      houseAddress: order.houseAddress,
      phone: order.phone,
      shopName: order.shopName,
      itemsSummary: order.itemsSummary,
      totalPrice: order.totalPrice,
      isCod: order.paymentMethod === "cod",
      note: orderNote,
    };

    const existing = groups.find((group) => {
      return group.slotId === order.slotId && group.areaId === order.areaId;
    });

    if (existing) {
      existing.orders.unshift(deliveryItem);
      continue;
    }

    groups.unshift({
      id: `batch-${order.slotId}-${order.areaId}`,
      slotId: order.slotId,
      slotLabel: getSlotLabelForId(order.slotId),
      areaId: order.areaId,
      riderName: getRiderForArea(order.areaId),
      orders: [deliveryItem],
    });
  }

  return groups;
}

export function getAllNotifications(
  state: PersistedAppState,
): NotificationItem[] {
  const readSet = new Set(state.readNotificationIds);
  const notifications: NotificationItem[] = INITIAL_NOTIFICATIONS.map(
    (item) => {
      if (item.id === "notif-1") {
        return {
          ...item,
          body: state.emergencyAlert.message,
          createdAtLabel: state.emergencyAlert.updatedAtLabel,
          isRead: readSet.has(item.id),
        };
      }

      if (item.id === "notif-4") {
        const pendingCount = state.pendingPartners.filter((partner) => {
          return (
            !state.approvedPartnerIds.includes(partner.id) &&
            !state.rejectedPartnerIds.includes(partner.id)
          );
        }).length;
        return {
          ...item,
          body: `พบรายการสมัครใหม่ ${pendingCount} รายการในระบบจัดการแอดมิน`,
          isRead: readSet.has(item.id),
        };
      }

      return {
        ...item,
        isRead: readSet.has(item.id),
      };
    },
  );

  return notifications;
}

export interface RankedListingsFilter {
  mode?: FeedMode;
  subDistrictId?: SubDistrictId;
  categoryId?: CategoryId | null;
  onlyAvailable?: boolean;
  searchQuery?: string;
}

export interface ListingDetailResult {
  listing: ListingItem | null;
  reviews: ReviewItem[];
  questions: QuestionItem[];
  source: "supabase" | "fallback";
}

/**
 * Fetch listings from the Supabase `ranked_listings` view (sorted by Bayesian Average,
 * availability, and recency), with Thai fuzzy search and graceful mock fallback.
 */
export async function getRankedListings(
  filters?: RankedListingsFilter,
): Promise<{ items: ListingItem[]; source: "supabase" | "fallback" }> {
  let mode: FeedMode = "all";
  let subDistrictId: SubDistrictId = "all";
  let categoryId: CategoryId | null = null;
  let onlyAvailable = false;
  let searchQuery = "";

  if (filters) {
    if (filters.mode) {
      mode = filters.mode;
    }
    if (filters.subDistrictId) {
      subDistrictId = filters.subDistrictId;
    }
    if (filters.categoryId !== undefined) {
      categoryId = filters.categoryId;
    }
    if (filters.onlyAvailable === true) {
      onlyAvailable = true;
    }
    if (filters.searchQuery) {
      searchQuery = filters.searchQuery;
    }
  }

  const supabase = createClient();
  if (supabase) {
    let query = supabase
      .from("ranked_listings")
      .select("*")
      .order("rank_score", { ascending: false });

    if (mode !== "all") {
      query = query.eq("mode", mapModeToSupabase(mode));
    }
    if (subDistrictId !== "all") {
      query = query.eq(
        "sub_district_name",
        mapSubDistrictIdToThaiName(subDistrictId),
      );
    }
    if (categoryId !== null) {
      query = query.eq("category", mapCategoryIdToThaiLabel(categoryId));
    }
    if (onlyAvailable) {
      query = query.eq("is_available", true);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      const mapped = (data as SupabaseListingRow[]).map((row) => {
        return mapListingRowToItem(row);
      });
      const filtered = mapped.filter((item) => {
        return matchListingSearch(item, searchQuery).matched;
      });
      return { items: filtered, source: "supabase" };
    }
  }

  const rankedFallback = rankListings({
    listings: INITIAL_LISTINGS,
    reviews: INITIAL_REVIEWS,
    selectedArea: subDistrictId,
    categoryClicks: {},
    searchQuery,
    selectedCategory: categoryId,
    onlyAvailable,
    nowMs: Date.now(),
  });

  const fallbackItems: ListingItem[] = [];
  for (const entry of rankedFallback) {
    if (mode !== "all" && entry.listing.mode !== mode) {
      continue;
    }
    if (subDistrictId !== "all" && entry.listing.areaId !== subDistrictId) {
      continue;
    }
    fallbackItems.push(entry.listing);
  }

  return { items: fallbackItems, source: "fallback" };
}

/**
 * Fetch active emergency alerts and community news from Supabase `announcements`.
 */
export async function getAnnouncements(): Promise<
  AnnouncementFeedResult & { source: "supabase" | "fallback" }
> {
  const supabase = createClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const rows = data as SupabaseAnnouncementRow[];
      const items: CommunityAnnouncementItem[] = [];
      let emergencyAlert = {
        isEnabled: false,
        severity: DEFAULT_EMERGENCY_ALERT.severity,
        message: DEFAULT_EMERGENCY_ALERT.message,
        updatedAtLabel: DEFAULT_EMERGENCY_ALERT.updatedAtLabel,
      };

      for (const row of rows) {
        let contentText = "";
        if (row.content) {
          contentText = row.content;
        }
        let categoryTag = "ข่าวสาร";
        if (row.category_tag && row.category_tag.trim().length > 0) {
          categoryTag = row.category_tag.trim();
        }
        let createdAt = new Date().toISOString();
        if (row.created_at) {
          createdAt = row.created_at;
        }

        if (row.type === "emergency") {
          emergencyAlert = {
            isEnabled: row.is_active,
            severity: "amber",
            message: row.title,
            updatedAtLabel: createdAt,
          };
          continue;
        }

        items.push({
          id: row.id,
          type: row.type,
          categoryTag,
          title: row.title,
          content: contentText,
          isActive: row.is_active,
          severity: "amber",
          createdAt,
        });
      }

      return { emergencyAlert, items, source: "supabase" };
    }
  }

  const fallbackItems: CommunityAnnouncementItem[] = [
    {
      id: "news-1",
      type: "market",
      categoryTag: "ตลาดนัด",
      title: "ตลาดคนเดินแว้ง พรุ่งนี้ 16:00 น.",
      content:
        "รวมของกินฮาลาล ผลไม้สดจากสวนบูเก๊ะตา และผ้าบาติกบ้านแว้งครบครัน",
      isActive: true,
      severity: "amber",
      createdAt: "2 ชม. ที่แล้ว",
    },
    {
      id: "news-2",
      type: "news",
      categoryTag: "ประกาศ",
      title: "หน่วยแพทย์เคลื่อนที่ ต.แว้ง",
      content: "ตรวจสุขภาพประจำปีฟรี ณ หน้าที่ว่าการอำเภอแว้ง",
      isActive: true,
      severity: "amber",
      createdAt: "วันนี้ 10:00 น.",
    },
    {
      id: "news-3",
      type: "event",
      categoryTag: "กิจกรรม",
      title: "อบรมแปรรูปสมุนไพรและชาดาหลา ต.โละจูด",
      content:
        "เชิญสมาชิกกลุ่มแม่บ้านร่วมเรียนรู้การบรรจุภัณฑ์ ณ ศาลาชุมชนบ้านบาลา",
      isActive: true,
      severity: "amber",
      createdAt: "เมื่อวาน",
    },
  ];

  return {
    emergencyAlert: { ...DEFAULT_EMERGENCY_ALERT },
    items: fallbackItems,
    source: "fallback",
  };
}

/**
 * Fetch sub-districts from Supabase `sub_districts` with mock AREAS fallback.
 */
export async function getSubDistricts(): Promise<{
  items: AreaOption[];
  source: "supabase" | "fallback";
}> {
  const supabase = createClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("sub_districts")
      .select("*")
      .order("name", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      const mapped = (data as SupabaseSubDistrictRow[]).map((row) => {
        return mapSubDistrictRowToArea(row);
      });
      return {
        items: [AREAS[0], ...mapped],
        source: "supabase",
      };
    }
  }

  return {
    items: AREAS,
    source: "fallback",
  };
}

/**
 * Fetch listing details along with non-hidden reviews and comments.
 */
export async function getListingById(id: string): Promise<ListingDetailResult> {
  const supabase = createClient();
  if (supabase && isUuid(id)) {
    const listingResult = await supabase
      .from("ranked_listings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!listingResult.error && listingResult.data) {
      const listing = mapListingRowToItem(
        listingResult.data as SupabaseListingRow,
      );

      const reviewsResult = await supabase
        .from("reviews")
        .select("*")
        .eq("listing_id", listing.id)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false });

      const commentsResult = await supabase
        .from("comments")
        .select("*")
        .eq("listing_id", listing.id)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false });

      const mappedReviews: ReviewItem[] = [];
      if (!reviewsResult.error && Array.isArray(reviewsResult.data)) {
        for (const row of reviewsResult.data as SupabaseReviewRow[]) {
          mappedReviews.push(mapReviewRowToItem(row));
        }
      }

      let mappedQuestions: QuestionItem[] = [];
      if (!commentsResult.error && Array.isArray(commentsResult.data)) {
        mappedQuestions = mapCommentRowsToQuestions(
          commentsResult.data as SupabaseCommentRow[],
        );
      }

      return {
        listing,
        reviews: mappedReviews,
        questions: mappedQuestions,
        source: "supabase",
      };
    }
  }

  const fallbackListing = INITIAL_LISTINGS.find((item) => {
    return item.id === id;
  });

  if (!fallbackListing) {
    return {
      listing: null,
      reviews: [],
      questions: [],
      source: "fallback",
    };
  }

  const fallbackReviews = INITIAL_REVIEWS.filter((review) => {
    return review.listingId === fallbackListing.id && !review.isHidden;
  });
  const fallbackQuestions = INITIAL_QUESTIONS.filter((question) => {
    return question.listingId === fallbackListing.id && !question.isHidden;
  });

  return {
    listing: fallbackListing,
    reviews: fallbackReviews,
    questions: fallbackQuestions,
    source: "fallback",
  };
}
