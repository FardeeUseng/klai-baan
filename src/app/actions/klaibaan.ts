"use server";

import { revalidatePath } from "next/cache";
import { AREAS, DEFAULT_EMERGENCY_ALERT } from "@/data/mockData";
import { formatThaiTimeLabel } from "@/lib/format";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  isUuid,
  mapCategoryIdToThaiLabel,
  mapCommentRowsToQuestions,
  mapDeliverySlotStringToId,
  mapListingRowToItem,
  mapModeToSupabase,
  mapReviewRowToItem,
  mapSubDistrictIdToThaiName,
  mapSubDistrictRowToArea,
} from "@/lib/supabase/types";
import type {
  CommunityAnnouncementItem,
  SupabaseAnnouncementRow,
  SupabaseBatchSummaryRow,
  SupabaseCommentRow,
  SupabaseListingRow,
  SupabaseReviewRow,
  SupabaseSubDistrictRow,
} from "@/lib/supabase/types";
import type {
  AlertSeverity,
  AreaOption,
  BatchDeliveryGroup,
  CategoryId,
  DeliveryOrderItem,
  EmergencyAlertState,
  ListingItem,
  ListingMode,
  PendingPartner,
  QuestionItem,
  QuickTagId,
  ReviewItem,
  SubDistrictId,
} from "@/types/klaibaan";

export interface LiveSupabaseSnapshot {
  areas: AreaOption[];
  listings: ListingItem[];
  pendingPartners: PendingPartner[];
  reviews: ReviewItem[];
  questions: QuestionItem[];
  deliveryGroups: BatchDeliveryGroup[];
  emergencyAlert: EmergencyAlertState;
  communityNews: CommunityAnnouncementItem[];
}

interface SupabaseOrderRow {
  id: string;
  listing_id: string;
  sub_district_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_slot: string;
  items_summary: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  mode: "supabase" | "fallback";
  message: string;
  data?: T;
}

export interface SubmitReviewActionInput {
  listingId: string;
  authorName: string;
  rating: number;
  comment: string;
  tags: QuickTagId[];
  photoUrl: string | null;
}

export interface SubmitCommentActionInput {
  listingId: string;
  authorName: string;
  message: string;
  isOwnerReply?: boolean;
  parentId?: string | null;
}

export interface RegisterPartnerActionInput {
  name: string;
  mode: ListingMode;
  categoryId: CategoryId;
  subDistrictId: Exclude<SubDistrictId, "all">;
  phone: string;
  lineId: string;
  startingPrice: number;
  priceUnitLabel: string;
  deliverySlot?: string;
  note: string;
  photoDataUrls?: string[];
}

export interface ToggleAvailabilityActionInput {
  listingId: string;
  isAvailable: boolean;
}

export interface CreateOrderActionInput {
  listingId: string;
  subDistrictId: Exclude<SubDistrictId, "all">;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliverySlot: string;
  itemsSummary: string;
  totalAmount: number;
  paymentMethod?: "cod" | "promptpay";
}

export interface ToggleEmergencyAlertActionInput {
  isActive: boolean;
  title: string;
  severity?: AlertSeverity;
}

function parseBase64DataUrl(dataUrl: string): {
  buffer: Buffer;
  contentType: string;
  ext: string;
} | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return null;
  }
  const contentType = match[1];
  const base64Payload = match[2];
  let ext = "jpg";
  if (contentType.includes("png")) {
    ext = "png";
  } else if (contentType.includes("webp")) {
    ext = "webp";
  }
  return {
    buffer: Buffer.from(base64Payload, "base64"),
    contentType,
    ext,
  };
}

function revalidateListingRoutes(listingId: string) {
  revalidatePath("/");
  revalidatePath(`/service/${listingId}`);
  revalidatePath(`/market/${listingId}`);
  revalidatePath(`/listings/${listingId}`);
}

async function resolveSubDistrictUuid(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  rawSubDistrictId: string
): Promise<string | null> {
  if (isUuid(rawSubDistrictId)) {
    return rawSubDistrictId;
  }
  const thaiName = mapSubDistrictIdToThaiName(
    rawSubDistrictId as Exclude<SubDistrictId, "all">
  );
  const { data } = await supabase
    .from("sub_districts")
    .select("id")
    .eq("name", thaiName)
    .maybeSingle();
  if (data && data.id) {
    return String(data.id);
  }
  return null;
}

/**
 * Insert a new customer review.
 * Database trigger `trg_update_listing_rating` recalculates `rating_avg` and `review_count`.
 */
export async function submitReviewAction(
  input: SubmitReviewActionInput
): Promise<ActionResult<{ id: string }>> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงบันทึกไว้ใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(input.listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "รายการจำลองยังไม่มี UUID ใน Supabase จึงบันทึกใน localStorage",
    };
  }

  const photoUrls: string[] = [];
  if (input.photoUrl && input.photoUrl.trim().length > 0) {
    photoUrls.push(input.photoUrl.trim());
  }

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      listing_id: input.listingId,
      author_name: input.authorName.trim(),
      rating: input.rating,
      comment: input.comment.trim(),
      quick_tags: input.tags,
      photo_urls: photoUrls,
      is_hidden: false,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถบันทึกรีวิวลงฐานข้อมูลได้",
    };
  }

  revalidateListingRoutes(input.listingId);
  return {
    ok: true,
    mode: "supabase",
    message: "บันทึกรีวิวเรียบร้อยแล้ว",
    data: { id: String(data.id) },
  };
}

/**
 * Insert a public Q&A question or an owner reply (`is_owner_reply = true`).
 */
export async function submitCommentAction(
  input: SubmitCommentActionInput
): Promise<ActionResult<{ id: string }>> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงบันทึกไว้ใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(input.listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "รายการจำลองยังไม่มี UUID ใน Supabase จึงบันทึกใน localStorage",
    };
  }

  let isOwnerReply = false;
  if (input.isOwnerReply === true) {
    isOwnerReply = true;
  }

  let parentId: string | null = null;
  if (input.parentId && isUuid(input.parentId)) {
    parentId = input.parentId.trim();
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      listing_id: input.listingId,
      parent_id: parentId,
      author_name: input.authorName.trim(),
      content: input.message.trim(),
      is_owner_reply: isOwnerReply,
      is_hidden: false,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถบันทึกข้อความถาม-ตอบได้",
    };
  }

  revalidateListingRoutes(input.listingId);
  revalidatePath("/partner/dashboard");
  return {
    ok: true,
    mode: "supabase",
    message: "บันทึกข้อความเรียบร้อยแล้ว",
    data: { id: String(data.id) },
  };
}

/**
 * Upload partner photos to Supabase Storage bucket `klaibaan-media`
 * and insert a new listing with `approval_status = 'pending'`.
 */
export async function registerPartnerAction(
  input: RegisterPartnerActionInput
): Promise<ActionResult<{ id: string; photoUrls: string[] }>> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงส่งเข้าคิว localStorage ชั่วคราว",
    };
  }

  const uploadedUrls: string[] = [];
  const sourcePhotos = input.photoDataUrls ?? [];

  for (let index = 0; index < sourcePhotos.length; index += 1) {
    const rawPhoto = sourcePhotos[index];
    const parsed = parseBase64DataUrl(rawPhoto);
    if (!parsed) {
      if (rawPhoto.trim().length > 0) {
        uploadedUrls.push(rawPhoto.trim());
      }
      continue;
    }

    const filePath = `partners/${Date.now()}-${index}.${parsed.ext}`;
    const uploadResult = await supabase.storage
      .from("klaibaan-media")
      .upload(filePath, parsed.buffer, {
        contentType: parsed.contentType,
        upsert: false,
      });

    if (uploadResult.error) {
      continue;
    }

    const publicUrlResult = supabase.storage
      .from("klaibaan-media")
      .getPublicUrl(filePath);
    if (publicUrlResult.data.publicUrl) {
      uploadedUrls.push(publicUrlResult.data.publicUrl);
    }
  }

  const subDistrictUuid = await resolveSubDistrictUuid(
    supabase,
    input.subDistrictId
  );

  let avatarUrl: string | null = null;
  let coverImageUrl: string | null = null;
  if (uploadedUrls.length > 0) {
    avatarUrl = uploadedUrls[0];
    coverImageUrl = uploadedUrls[0];
  }
  if (uploadedUrls.length > 1) {
    coverImageUrl = uploadedUrls[1];
  }

  const priceLabel = `${input.priceUnitLabel} ${Math.max(0, input.startingPrice)}.-`;

  const { data, error } = await supabase
    .from("listings")
    .insert({
      name: input.name.trim(),
      mode: mapModeToSupabase(input.mode),
      category: mapCategoryIdToThaiLabel(input.categoryId),
      sub_district_id: subDistrictUuid,
      phone: input.phone.trim(),
      line_id: input.lineId.trim(),
      price_label: priceLabel,
      description: input.note.trim(),
      avatar_url: avatarUrl,
      cover_image_url: coverImageUrl,
      gallery_urls: uploadedUrls,
      delivery_slot: input.deliverySlot ?? null,
      is_available: true,
      is_verified: false,
      approval_status: "pending",
      last_active_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถบันทึกคำขอลงทะเบียนได้",
    };
  }

  revalidatePath("/admin");
  return {
    ok: true,
    mode: "supabase",
    message: "ส่งคำขอลงทะเบียนเรียบร้อยแล้ว",
    data: { id: String(data.id), photoUrls: uploadedUrls },
  };
}

/**
 * Update partner availability status and refresh `last_active_at`.
 */
export async function toggleAvailabilityAction(
  input: ToggleAvailabilityActionInput
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงอัปเดตสถานะใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(input.listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "รายการจำลองยังไม่มี UUID ใน Supabase จึงอัปเดตใน localStorage",
    };
  }

  const { error } = await supabase
    .from("listings")
    .update({
      is_available: input.isAvailable,
      last_active_at: new Date().toISOString(),
    })
    .eq("id", input.listingId);

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถอัปเดตสถานะรับงานได้",
    };
  }

  revalidateListingRoutes(input.listingId);
  revalidatePath("/partner/dashboard");
  return {
    ok: true,
    mode: "supabase",
    message: "อัปเดตสถานะรับงานเรียบร้อยแล้ว",
  };
}

/**
 * Create a new marketplace checkout order in `orders` table.
 */
export async function createOrderAction(
  input: CreateOrderActionInput
): Promise<ActionResult<{ id: string }>> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงบันทึกออเดอร์ใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(input.listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "ร้านค้าจำลองยังไม่มี UUID ใน Supabase จึงบันทึกใน localStorage",
    };
  }

  const subDistrictUuid = await resolveSubDistrictUuid(
    supabase,
    input.subDistrictId
  );
  if (!subDistrictUuid) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่พบข้อมูลตำบลในฐานข้อมูล",
    };
  }

  const { data, error } = await supabase
    .from("orders")
    .insert({
      listing_id: input.listingId,
      sub_district_id: subDistrictUuid,
      customer_name: input.customerName.trim(),
      customer_phone: input.customerPhone.trim(),
      delivery_address: input.deliveryAddress.trim(),
      delivery_slot: input.deliverySlot,
      items_summary: input.itemsSummary,
      total_amount: input.totalAmount,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถบันทึกคำสั่งซื้อได้",
    };
  }

  revalidatePath("/admin");
  return {
    ok: true,
    mode: "supabase",
    message: "บันทึกคำสั่งซื้อเรียบร้อยแล้ว",
    data: { id: String(data.id) },
  };
}

/**
 * Approve a pending partner listing (admin only via service role).
 */
export async function approvePartnerAction(
  listingId: string
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase Service Role จึงอนุมัติใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "รายการจำลองยังไม่มี UUID ใน Supabase จึงอนุมัติใน localStorage",
    };
  }

  const { error } = await supabase
    .from("listings")
    .update({
      approval_status: "approved",
      is_verified: true,
    })
    .eq("id", listingId);

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถอนุมัติพาร์ตเนอร์ได้",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return {
    ok: true,
    mode: "supabase",
    message: "อนุมัติพาร์ตเนอร์เรียบร้อยแล้ว",
  };
}

/**
 * Toggle or edit the emergency alert banner row in `announcements`.
 */
export async function toggleEmergencyAlertAction(
  input: ToggleEmergencyAlertActionInput
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase Service Role จึงบันทึกใน localStorage ชั่วคราว",
    };
  }

  const { error } = await supabase
    .from("announcements")
    .update({
      is_active: input.isActive,
      title: input.title.trim(),
    })
    .eq("type", "emergency");

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถอัปเดตแถบแจ้งเตือนฉุกเฉินได้",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/notifications");
  return {
    ok: true,
    mode: "supabase",
    message: "อัปเดตแถบแจ้งเตือนฉุกเฉินเรียบร้อยแล้ว",
  };
}

/**
 * Admin read helper: fetch pending listings via service role client.
 */
export async function getAdminPendingListingsAction(): Promise<
  ActionResult<SupabaseListingRow[]>
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ใช้ข้อมูลจำลองเนื่องจากยังไม่ได้ตั้งค่า Service Role Key",
      data: [],
    };
  }

  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("approval_status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถโหลดคิวอนุมัติได้",
      data: [],
    };
  }

  return {
    ok: true,
    mode: "supabase",
    message: "โหลดคิวอนุมัติเรียบร้อย",
    data: (data ?? []) as SupabaseListingRow[],
  };
}

/**
 * Admin read helper: fetch aggregated batch deliveries from `admin_batch_delivery_summary`.
 */
export async function getAdminBatchDeliverySummaryAction(): Promise<
  ActionResult<SupabaseBatchSummaryRow[]>
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ใช้ข้อมูลจำลองเนื่องจากยังไม่ได้ตั้งค่า Service Role Key",
      data: [],
    };
  }

  const { data, error } = await supabase
    .from("admin_batch_delivery_summary")
    .select("*");

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถโหลดสรุปรอบจัดส่งได้",
      data: [],
    };
  }

  return {
    ok: true,
    mode: "supabase",
    message: "โหลดสรุปรอบจัดส่งเรียบร้อย",
    data: (data ?? []) as SupabaseBatchSummaryRow[],
  };
}

function getRiderForLiveArea(areaId: Exclude<SubDistrictId, "all">): string {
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

/**
 * Load the full live Supabase snapshot (listings, pending approvals, reviews,
 * Q&A comments, orders/batch summary, announcements, and sub-districts).
 */
export async function fetchLiveSupabaseStateAction(): Promise<
  ActionResult<LiveSupabaseSnapshot | null>
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงใช้ข้อมูลจำลองในเครื่อง",
      data: null,
    };
  }

  const [
    subsResult,
    announcementsResult,
    rankedResult,
    pendingResult,
    reviewsResult,
    commentsResult,
    ordersResult,
  ] = await Promise.all([
    supabase.from("sub_districts").select("*").order("name", { ascending: true }),
    supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("ranked_listings")
      .select("*")
      .order("rank_score", { ascending: false }),
    supabase
      .from("listings")
      .select("*")
      .eq("approval_status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("comments")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  if (rankedResult.error || subsResult.error || announcementsResult.error) {
    return {
      ok: false,
      mode: "supabase",
      message: "โหลดข้อมูลจาก Supabase ไม่สำเร็จ",
      data: null,
    };
  }

  const subDistrictRows = (subsResult.data ?? []) as SupabaseSubDistrictRow[];
  const areaByUuid = new Map<string, AreaOption>();
  const mappedAreas: AreaOption[] = [AREAS[0]];
  for (const row of subDistrictRows) {
    const mapped = mapSubDistrictRowToArea(row);
    areaByUuid.set(row.id, mapped);
    mappedAreas.push(mapped);
  }

  const rankedRows = (rankedResult.data ?? []) as SupabaseListingRow[];
  const listings: ListingItem[] = [];
  const listingNameById = new Map<string, string>();
  for (const row of rankedRows) {
    const item = mapListingRowToItem(row);
    listings.push(item);
    listingNameById.set(row.id, row.name);
  }

  const pendingRows = (pendingResult.data ?? []) as SupabaseListingRow[];
  const pendingPartners: PendingPartner[] = [];
  for (const row of pendingRows) {
    let enrichedRow = row;
    if (row.sub_district_id) {
      const subArea = areaByUuid.get(row.sub_district_id);
      if (subArea) {
        enrichedRow = { ...row, sub_district_name: subArea.shortName };
      }
    }
    const item = mapListingRowToItem(enrichedRow);
    pendingPartners.push({
      id: item.id,
      name: item.name,
      categoryId: item.categoryId,
      mode: item.mode,
      areaId: item.areaId,
      phone: item.phone,
      lineId: item.lineId,
      startingPrice: item.startingPrice,
      priceUnitLabel: item.priceUnitLabel,
      deliverySlot: row.delivery_slot ?? undefined,
      samplePhotos: row.gallery_urls ?? [],
      submittedAt: row.created_at ?? new Date().toISOString(),
      idCardVerified: row.is_verified,
      note: item.description,
      avatarUrl: item.avatarUrl,
      coverUrl: item.coverUrl,
    });
  }

  const announcementRows = (announcementsResult.data ??
    []) as SupabaseAnnouncementRow[];
  let emergencyAlert: EmergencyAlertState = {
    isEnabled: false,
    severity: "amber",
    message: DEFAULT_EMERGENCY_ALERT.message,
    updatedAtLabel: "ล่าสุด",
  };
  const communityNews: CommunityAnnouncementItem[] = [];

  for (const row of announcementRows) {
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
        updatedAtLabel: formatThaiTimeLabel(createdAt),
      };
      continue;
    }

    if (!row.is_active) {
      continue;
    }

    communityNews.push({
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

  const reviewRows = (reviewsResult.data ?? []) as SupabaseReviewRow[];
  const reviews: ReviewItem[] = [];
  for (const row of reviewRows) {
    reviews.push(mapReviewRowToItem(row));
  }

  const commentRows = (commentsResult.data ?? []) as SupabaseCommentRow[];
  const questions = mapCommentRowsToQuestions(commentRows);

  const orderRows = (ordersResult.data ?? []) as SupabaseOrderRow[];
  const groupMap = new Map<string, BatchDeliveryGroup>();
  for (const order of orderRows) {
    const areaOption = areaByUuid.get(order.sub_district_id);
    let areaId: Exclude<SubDistrictId, "all"> = "waeng";
    if (areaOption && areaOption.id !== "all") {
      areaId = areaOption.id;
    }
    const slotId = mapDeliverySlotStringToId(order.delivery_slot);
    const key = `${slotId}:${areaId}`;

    let shopName = "ตลาดชุมชนใกล้บ้าน";
    const matchedShop = listingNameById.get(order.listing_id);
    if (matchedShop) {
      shopName = matchedShop;
    }

    const orderItem: DeliveryOrderItem = {
      id: order.id.slice(0, 8).toUpperCase(),
      customerName: order.customer_name,
      houseAddress: order.delivery_address,
      phone: order.customer_phone,
      shopName,
      itemsSummary: order.items_summary,
      totalPrice: Number(order.total_amount),
      isCod: true,
      note: "",
    };

    const existing = groupMap.get(key);
    if (existing) {
      existing.orders.push(orderItem);
      continue;
    }

    groupMap.set(key, {
      id: `batch-${slotId}-${areaId}`,
      slotId,
      slotLabel: order.delivery_slot,
      areaId,
      riderName: getRiderForLiveArea(areaId),
      orders: [orderItem],
    });
  }

  return {
    ok: true,
    mode: "supabase",
    message: "โหลดข้อมูลจาก Supabase เรียบร้อยแล้ว",
    data: {
      areas: mappedAreas,
      listings,
      pendingPartners,
      reviews,
      questions,
      deliveryGroups: Array.from(groupMap.values()),
      emergencyAlert,
      communityNews,
    },
  };
}

export async function rejectPartnerAction(
  listingId: string
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(listingId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const { error } = await supabase
    .from("listings")
    .update({ approval_status: "rejected" })
    .eq("id", listingId);
  if (error) {
    return { ok: false, mode: "supabase", message: "อัปเดตสถานะไม่สำเร็จ" };
  }
  revalidatePath("/admin");
  return { ok: true, mode: "supabase", message: "ขอเอกสารเพิ่มเติมเรียบร้อย" };
}

export async function toggleReviewHiddenAction(
  reviewId: string,
  nextHidden: boolean
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(reviewId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const { error } = await supabase
    .from("reviews")
    .update({ is_hidden: nextHidden })
    .eq("id", reviewId);
  if (error) {
    return { ok: false, mode: "supabase", message: "อัปเดตรีวิวไม่สำเร็จ" };
  }
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, mode: "supabase", message: "อัปเดตสถานะรีวิวแล้ว" };
}

export async function deleteReviewAction(
  reviewId: string
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(reviewId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) {
    return { ok: false, mode: "supabase", message: "ลบรีวิวไม่สำเร็จ" };
  }
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, mode: "supabase", message: "ลบรีวิวเรียบร้อยแล้ว" };
}

export async function toggleCommentHiddenAction(
  commentId: string,
  nextHidden: boolean
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(commentId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const { error } = await supabase
    .from("comments")
    .update({ is_hidden: nextHidden })
    .eq("id", commentId);
  if (error) {
    return { ok: false, mode: "supabase", message: "อัปเดตคำถามไม่สำเร็จ" };
  }
  revalidatePath("/admin");
  return { ok: true, mode: "supabase", message: "อัปเดตสถานะคำถามแล้ว" };
}

export async function deleteCommentAction(
  commentId: string
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(commentId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId);
  if (error) {
    return { ok: false, mode: "supabase", message: "ลบคำถามไม่สำเร็จ" };
  }
  revalidatePath("/admin");
  return { ok: true, mode: "supabase", message: "ลบคำถามเรียบร้อยแล้ว" };
}
