"use server";

import { revalidatePath } from "next/cache";

import type {
  AreaOption,
  CategoryId,
  QuickTagId,
  ReviewItem,
  ListingItem,
  ListingMode,
  QuestionItem,
  AlertSeverity,
  SubDistrictId,
  PendingPartner,
  DeliveryOrderItem,
  BatchDeliveryGroup,
  EmergencyAlertState,
} from "@/types/klaibaan";

import { AREAS, DEFAULT_EMERGENCY_ALERT } from "@/data/mockData";

import {
  isUuid,
  mapModeToSupabase,
  mapReviewRowToItem,
  mapListingRowToItem,
  mapSubDistrictNameToId,
  mapSubDistrictRowToArea,
  mapCategoryIdToThaiLabel,
  mapCommentRowsToQuestions,
  mapDeliverySlotStringToId,
  mapSubDistrictIdToThaiName,
} from "@/lib/supabase/types";
import type {
  SupabaseReviewRow,
  SupabaseCommentRow,
  SupabaseListingRow,
  SupabaseSubDistrictRow,
  SupabaseBatchSummaryRow,
  SupabaseAnnouncementRow,
  CommunityAnnouncementItem,
} from "@/lib/supabase/types";
import {
  requireAdminUser,
  getCurrentAuthUser,
  getProfileSnapshotById,
  requireListingOwnerOrAdmin,
} from "@/lib/supabase/auth";
import {
  loginSchema,
  registerSchema,
  getFirstZodErrorMessage,
} from "@/lib/validations/auth";
import type { AuthUserInfo } from "@/lib/auth";
import { generateOrderCode } from "@/lib/orders";
import { formatThaiTimeLabel } from "@/lib/format";
import { validateShopUsername } from "@/lib/username";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getSafeNextUrl, mapSupabaseAuthErrorToThai } from "@/lib/auth";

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
  order_code?: string | null;
  listing_id: string;
  customer_id?: string | null;
  order_type?: string | null;
  status: string;
  payment_method?: string | null;
  items_summary: string;
  note?: string | null;
  scheduled_at?: string | null;
  service_address?: string | null;
  sub_district?: string | null;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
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
  username: string;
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
  avatarDataUrl?: string | null;
  coverDataUrl?: string | null;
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
  rawSubDistrictId: string,
): Promise<string | null> {
  if (isUuid(rawSubDistrictId)) {
    return rawSubDistrictId;
  }
  const thaiName = mapSubDistrictIdToThaiName(
    rawSubDistrictId as Exclude<SubDistrictId, "all">,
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
  input: SubmitReviewActionInput,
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
  input: SubmitCommentActionInput,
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

  let dbClient = supabase;
  if (isOwnerReply) {
    const authCheck = await requireListingOwnerOrAdmin(input.listingId);
    if (!authCheck.user) {
      return {
        ok: false,
        mode: "supabase",
        message: authCheck.errorMessage ?? "กรุณาเข้าสู่ระบบก่อนตอบกลับคำถาม",
      };
    }
    const adminClient = createAdminClient();
    if (adminClient) {
      dbClient = adminClient;
    }
  }

  let parentId: string | null = null;
  if (input.parentId && isUuid(input.parentId)) {
    parentId = input.parentId.trim();
  }

  const { data, error } = await dbClient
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

async function uploadPartnerMediaItem(
  supabase: NonNullable<ReturnType<typeof createAdminClient>>,
  rawPhoto: string | null | undefined,
  filePrefix: string,
): Promise<string | null> {
  if (!rawPhoto || rawPhoto.trim().length === 0) {
    return null;
  }
  const parsed = parseBase64DataUrl(rawPhoto);
  if (!parsed) {
    return rawPhoto.trim();
  }
  const filePath = `partners/${filePrefix}.${parsed.ext}`;
  const uploadResult = await supabase.storage
    .from("klaibaan-media")
    .upload(filePath, parsed.buffer, {
      contentType: parsed.contentType,
      upsert: false,
    });
  if (uploadResult.error) {
    return null;
  }
  const publicUrlResult = supabase.storage
    .from("klaibaan-media")
    .getPublicUrl(filePath);
  if (publicUrlResult.data.publicUrl) {
    return publicUrlResult.data.publicUrl;
  }
  return null;
}

/**
 * Upload partner photos to Supabase Storage bucket `klaibaan-media`
 * and insert a new listing with `approval_status = 'pending'`.
 */
export async function registerPartnerAction(
  input: RegisterPartnerActionInput,
): Promise<
  ActionResult<{ id: string; username: string; photoUrls: string[] }>
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่า Supabase จึงส่งเข้าคิว localStorage ชั่วคราว",
    };
  }

  const currentUser = await getCurrentAuthUser();
  if (!currentUser) {
    return {
      ok: false,
      mode: "supabase",
      message: "กรุณาเข้าสู่ระบบก่อนลงทะเบียนร้านค้าหรือบริการ",
    };
  }

  const usernameCheck = validateShopUsername(input.username);
  if (!usernameCheck.isValid) {
    return {
      ok: false,
      mode: "supabase",
      message: usernameCheck.errorMessage,
    };
  }

  const { data: existingUsernameRows, error: usernameCheckError } =
    await supabase
      .from("listings")
      .select("id")
      .eq("username", usernameCheck.normalized)
      .limit(1);

  if (
    !usernameCheckError &&
    Array.isArray(existingUsernameRows) &&
    existingUsernameRows.length > 0
  ) {
    return {
      ok: false,
      mode: "supabase",
      message: "ชื่อลิงก์นี้ถูกใช้งานแล้ว กรุณาเปลี่ยนเป็นชื่ออื่น",
    };
  }

  if (currentUser.role !== "admin") {
    const { data: pendingRows, error: pendingCheckError } = await supabase
      .from("listings")
      .select("id")
      .eq("owner_id", currentUser.id)
      .eq("approval_status", "pending")
      .limit(1);

    if (
      !pendingCheckError &&
      Array.isArray(pendingRows) &&
      pendingRows.length > 0
    ) {
      return {
        ok: false,
        mode: "supabase",
        message:
          "⏳ คุณมีร้านค้าที่กำลังรอแอดมินตรวจสอบอยู่ กรุณารอการอนุมัติร้านแรกให้เรียบร้อยก่อน จึงจะสามารถลงทะเบียนร้านเพิ่มเติมได้ครับ",
      };
    }
  }

  const batchTimestamp = Date.now();
  const uploadedAvatarUrl = await uploadPartnerMediaItem(
    supabase,
    input.avatarDataUrl,
    `${batchTimestamp}-avatar`,
  );
  const uploadedCoverUrl = await uploadPartnerMediaItem(
    supabase,
    input.coverDataUrl,
    `${batchTimestamp}-cover`,
  );

  const uploadedUrls: string[] = [];
  const sourcePhotos = input.photoDataUrls ?? [];

  for (let index = 0; index < sourcePhotos.length; index += 1) {
    const uploadedUrl = await uploadPartnerMediaItem(
      supabase,
      sourcePhotos[index],
      `${batchTimestamp}-gallery-${index}`,
    );
    if (uploadedUrl) {
      uploadedUrls.push(uploadedUrl);
    }
  }

  const subDistrictUuid = await resolveSubDistrictUuid(
    supabase,
    input.subDistrictId,
  );

  let avatarUrl: string | null = uploadedAvatarUrl;
  if (!avatarUrl && uploadedUrls.length > 0) {
    avatarUrl = uploadedUrls[0];
  }
  if (!avatarUrl && uploadedCoverUrl) {
    avatarUrl = uploadedCoverUrl;
  }

  let coverImageUrl: string | null = uploadedCoverUrl;
  if (!coverImageUrl && uploadedUrls.length > 0) {
    coverImageUrl = uploadedUrls[0];
  }
  if (!coverImageUrl && avatarUrl) {
    coverImageUrl = avatarUrl;
  }

  const priceLabel = `${input.priceUnitLabel} ${Math.max(0, input.startingPrice)}.-`;

  const { data, error } = await supabase
    .from("listings")
    .insert({
      owner_id: currentUser.id,
      username: usernameCheck.normalized,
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
    .select("id, username")
    .single();

  if (error || !data) {
    if (error && error.code === "23505") {
      return {
        ok: false,
        mode: "supabase",
        message: "ชื่อลิงก์นี้ถูกใช้งานแล้ว กรุณาเปลี่ยนเป็นชื่ออื่น",
      };
    }
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถบันทึกคำขอลงทะเบียนได้",
    };
  }

  let savedUsername = usernameCheck.normalized;
  if (typeof data.username === "string" && data.username.trim().length > 0) {
    savedUsername = data.username.trim();
  }

  if (currentUser.role !== "admin") {
    try {
      await supabase
        .from("profiles")
        .update({ role: "partner" })
        .eq("id", currentUser.id)
        .eq("role", "user");
    } catch {
      // Keep listing creation successful even if profile role promotion fails
    }
  }

  revalidatePath("/admin");
  revalidatePath("/partner/dashboard");
  revalidatePath("/", "layout");
  revalidatePath(`/service/${savedUsername}`);
  revalidatePath(`/market/${savedUsername}`);
  revalidatePath("/sitemap.xml");
  return {
    ok: true,
    mode: "supabase",
    message: "ส่งคำขอลงทะเบียนเรียบร้อยแล้ว",
    data: {
      id: String(data.id),
      username: savedUsername,
      photoUrls: uploadedUrls,
    },
  };
}

export interface UpdatePartnerListingActionInput {
  listingId: string;
  username?: string;
  name: string;
  mode: ListingMode;
  categoryId: CategoryId;
  subDistrictId: Exclude<SubDistrictId, "all">;
  phone: string;
  lineId: string;
  startingPrice: number;
  priceUnitLabel: string;
  deliverySlot?: string | null;
  description: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  galleryUrls?: string[];
  resubmit?: boolean;
}

export async function updatePartnerListingAction(
  input: UpdatePartnerListingActionInput,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(input.listingId)) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถอัปเดตข้อมูลร้านค้าได้ในขณะนี้",
    };
  }

  const authCheck = await requireListingOwnerOrAdmin(input.listingId);
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "คุณไม่มีสิทธิ์แก้ไขรายการนี้",
    };
  }

  const subDistrictUuid = await resolveSubDistrictUuid(
    supabase,
    input.subDistrictId,
  );

  const priceLabel = `${input.priceUnitLabel} ${Math.max(0, input.startingPrice)}.-`;
  const cleanGallery = (input.galleryUrls ?? []).filter((url) => {
    return typeof url === "string" && url.trim().length > 0;
  });

  const { data: currentListingRow } = await supabase
    .from("listings")
    .select("username")
    .eq("id", input.listingId)
    .maybeSingle();

  let previousUsername: string | null = null;
  if (
    currentListingRow &&
    typeof currentListingRow.username === "string" &&
    currentListingRow.username.trim().length > 0
  ) {
    previousUsername = currentListingRow.username.trim();
  }

  let nextUsername: string | null = previousUsername;
  if (input.username !== undefined) {
    const usernameCheck = validateShopUsername(input.username);
    if (!usernameCheck.isValid) {
      return {
        ok: false,
        mode: "supabase",
        message: usernameCheck.errorMessage,
      };
    }

    if (usernameCheck.normalized !== previousUsername) {
      const { data: conflictRows, error: conflictError } = await supabase
        .from("listings")
        .select("id")
        .eq("username", usernameCheck.normalized)
        .neq("id", input.listingId)
        .limit(1);

      if (
        !conflictError &&
        Array.isArray(conflictRows) &&
        conflictRows.length > 0
      ) {
        return {
          ok: false,
          mode: "supabase",
          message: "ชื่อลิงก์นี้ถูกใช้งานแล้ว กรุณาเปลี่ยนเป็นชื่ออื่น",
        };
      }
    }

    nextUsername = usernameCheck.normalized;
  }

  const updatePayload: Record<string, unknown> = {
    name: input.name.trim(),
    mode: mapModeToSupabase(input.mode),
    category: mapCategoryIdToThaiLabel(input.categoryId),
    sub_district_id: subDistrictUuid,
    phone: input.phone.trim(),
    line_id: input.lineId.trim(),
    price_label: priceLabel,
    description: input.description.trim(),
    delivery_slot: input.deliverySlot ?? null,
    avatar_url: input.avatarUrl ?? null,
    cover_image_url: input.coverUrl ?? null,
    gallery_urls: cleanGallery,
    last_active_at: new Date().toISOString(),
  };

  if (nextUsername !== null) {
    updatePayload.username = nextUsername;
  }

  if (input.resubmit) {
    updatePayload.approval_status = "pending";
  }

  const { error } = await supabase
    .from("listings")
    .update(updatePayload)
    .eq("id", input.listingId);

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        mode: "supabase",
        message: "ชื่อลิงก์นี้ถูกใช้งานแล้ว กรุณาเปลี่ยนเป็นชื่ออื่น",
      };
    }
    return {
      ok: false,
      mode: "supabase",
      message: "บันทึกการแก้ไขข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  }

  revalidatePath("/");
  revalidatePath(`/service/${input.listingId}`);
  revalidatePath(`/market/${input.listingId}`);
  if (previousUsername) {
    revalidatePath(`/service/${previousUsername}`);
    revalidatePath(`/market/${previousUsername}`);
  }
  if (nextUsername) {
    revalidatePath(`/service/${nextUsername}`);
    revalidatePath(`/market/${nextUsername}`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/partner/dashboard");
  revalidatePath("/partner/register");
  revalidatePath("/admin");

  let successMessage = "บันทึกการแก้ไขข้อมูลร้านค้าเรียบร้อยแล้ว";
  if (input.resubmit) {
    successMessage = "ส่งข้อมูลให้แอดมินตรวจสอบใหม่อีกครั้งเรียบร้อยแล้ว";
  }
  return {
    ok: true,
    mode: "supabase",
    message: successMessage,
  };
}

/**
 * Update partner availability status and refresh `last_active_at`.
 */
export async function toggleAvailabilityAction(
  input: ToggleAvailabilityActionInput,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message:
        "ยังไม่ได้ตั้งค่า Supabase จึงอัปเดตสถานะใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(input.listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "รายการจำลองยังไม่มี UUID ใน Supabase จึงอัปเดตใน localStorage",
    };
  }

  const authCheck = await requireListingOwnerOrAdmin(input.listingId);
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "กรุณาเข้าสู่ระบบก่อนอัปเดตสถานะ",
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
  input: CreateOrderActionInput,
): Promise<ActionResult<{ id: string; orderCode: string }>> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message:
        "ยังไม่ได้ตั้งค่า Supabase จึงบันทึกออเดอร์ใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(input.listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "ร้านค้าจำลองยังไม่มี UUID ใน Supabase จึงบันทึกใน localStorage",
    };
  }

  const currentUser = await getCurrentAuthUser();
  if (!currentUser) {
    return {
      ok: false,
      mode: "supabase",
      message: "กรุณาเข้าสู่ระบบก่อนยืนยันคำสั่งซื้อเพื่อติดตามสถานะได้",
    };
  }

  let normalizedPayment: "cash" | "promptpay" = "cash";
  if (input.paymentMethod === "promptpay") {
    normalizedPayment = "promptpay";
  }

  const subDistrictLabel = mapSubDistrictIdToThaiName(input.subDistrictId);
  const orderCode = generateOrderCode();

  const { data, error } = await supabase
    .from("orders")
    .insert({
      order_code: orderCode,
      listing_id: input.listingId,
      customer_id: currentUser.id,
      order_type: "market",
      status: "pending",
      payment_method: normalizedPayment,
      items_summary: input.itemsSummary,
      scheduled_at: input.deliverySlot,
      service_address: input.deliveryAddress.trim(),
      sub_district: subDistrictLabel,
      customer_name: input.customerName.trim(),
      customer_phone: input.customerPhone.trim(),
      total_amount: input.totalAmount,
    })
    .select("id, order_code")
    .single();

  if (error || !data) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถบันทึกคำสั่งซื้อได้",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/profile");
  revalidatePath("/partner/dashboard/orders");
  revalidatePath(`/orders/${String(data.order_code)}`);
  return {
    ok: true,
    mode: "supabase",
    message: "บันทึกคำสั่งซื้อเรียบร้อยแล้ว",
    data: {
      id: String(data.id),
      orderCode: String(data.order_code),
    },
  };
}

/**
 * Approve a pending partner listing (admin only via service role).
 */
export async function approvePartnerAction(
  listingId: string,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message:
        "ยังไม่ได้ตั้งค่า Supabase Service Role จึงอนุมัติใน localStorage ชั่วคราว",
    };
  }
  if (!isUuid(listingId)) {
    return {
      ok: true,
      mode: "fallback",
      message: "รายการจำลองยังไม่มี UUID ใน Supabase จึงอนุมัติใน localStorage",
    };
  }

  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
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
  revalidatePath("/sitemap.xml");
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
  input: ToggleEmergencyAlertActionInput,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message:
        "ยังไม่ได้ตั้งค่า Supabase Service Role จึงบันทึกใน localStorage ชั่วคราว",
    };
  }

  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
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
    listingUsernamesResult,
    pendingResult,
    reviewsResult,
    commentsResult,
    ordersResult,
  ] = await Promise.all([
    supabase
      .from("sub_districts")
      .select("*")
      .order("name", { ascending: true }),
    supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("ranked_listings")
      .select("*")
      .order("rank_score", { ascending: false }),
    supabase.from("listings").select("id, username"),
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

  const usernameById = new Map<string, string>();
  if (
    !listingUsernamesResult.error &&
    Array.isArray(listingUsernamesResult.data)
  ) {
    for (const row of listingUsernamesResult.data) {
      if (
        typeof row.id === "string" &&
        typeof row.username === "string" &&
        row.username.trim().length > 0
      ) {
        usernameById.set(row.id, row.username.trim());
      }
    }
  }

  const rankedRows = (rankedResult.data ?? []) as SupabaseListingRow[];
  const listings: ListingItem[] = [];
  const listingNameById = new Map<string, string>();
  for (const row of rankedRows) {
    const resolvedUsername = usernameById.get(row.id) ?? row.username ?? null;
    const item = mapListingRowToItem({
      ...row,
      username: resolvedUsername,
    });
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
      username: item.username ?? null,
      ownerId: row.owner_id ?? null,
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
    if (order.order_type === "service") {
      continue;
    }
    if (order.status === "cancelled") {
      continue;
    }
    let areaId: Exclude<SubDistrictId, "all"> = "waeng";
    if (
      typeof order.sub_district === "string" &&
      order.sub_district.trim().length > 0
    ) {
      areaId = mapSubDistrictNameToId(order.sub_district.trim());
    }
    const slotLabel = order.scheduled_at ?? "รอบส่งเย็น 16:30 น.";
    const slotId = mapDeliverySlotStringToId(slotLabel);
    const key = `${slotId}:${areaId}`;

    let shopName = "ตลาดชุมชนใกล้บ้าน";
    const matchedShop = listingNameById.get(order.listing_id);
    if (matchedShop) {
      shopName = matchedShop;
    }

    let displayOrderId = order.id.slice(0, 8).toUpperCase();
    if (
      typeof order.order_code === "string" &&
      order.order_code.trim().length > 0
    ) {
      displayOrderId = order.order_code.trim();
    }

    const orderItem: DeliveryOrderItem = {
      id: displayOrderId,
      customerName: order.customer_name,
      houseAddress: order.service_address ?? "",
      phone: order.customer_phone,
      shopName,
      itemsSummary: order.items_summary,
      totalPrice: Number(order.total_amount),
      isCod: order.payment_method !== "promptpay",
      note: order.note ?? "",
    };

    const existing = groupMap.get(key);
    if (existing) {
      existing.orders.push(orderItem);
      continue;
    }

    groupMap.set(key, {
      id: `batch-${slotId}-${areaId}`,
      slotId,
      slotLabel,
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
  listingId: string,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(listingId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
    };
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
  nextHidden: boolean,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(reviewId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
    };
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
  revalidatePath("/sitemap.xml");
  return { ok: true, mode: "supabase", message: "อัปเดตสถานะรีวิวแล้ว" };
}

export async function deleteReviewAction(
  reviewId: string,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(reviewId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
    };
  }
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) {
    return { ok: false, mode: "supabase", message: "ลบรีวิวไม่สำเร็จ" };
  }
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
  return { ok: true, mode: "supabase", message: "ลบรีวิวเรียบร้อยแล้ว" };
}

export async function toggleCommentHiddenAction(
  commentId: string,
  nextHidden: boolean,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(commentId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
    };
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
  commentId: string,
): Promise<ActionResult> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(commentId)) {
    return { ok: true, mode: "fallback", message: "ใช้ localStorage" };
  }
  const authCheck = await requireAdminUser();
  if (!authCheck.user) {
    return {
      ok: false,
      mode: "supabase",
      message: authCheck.errorMessage ?? "สิทธิ์ไม่เพียงพอ",
    };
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

export interface AuthFormActionInput {
  email: string;
  password: string;
  confirmPassword?: string;
  fullName?: string;
  phone?: string;
  nextPath?: string | null;
}

export interface SignInResultData {
  user: AuthUserInfo;
  redirectTo: string;
}

export interface SignUpResultData {
  user: AuthUserInfo | null;
  needsEmailConfirm: boolean;
  redirectTo: string | null;
}

async function ensureProfileRowSafe(input: {
  userId: string;
  email: string;
  fullName?: string | null;
  phone?: string | null;
}): Promise<void> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return;
  }

  const fullPayload: {
    id: string;
    email: string;
    role: string;
    full_name?: string;
    phone?: string;
  } = {
    id: input.userId,
    email: input.email,
    role: "user",
  };
  if (typeof input.fullName === "string" && input.fullName.trim().length > 0) {
    fullPayload.full_name = input.fullName.trim();
  }
  if (typeof input.phone === "string" && input.phone.trim().length > 0) {
    fullPayload.phone = input.phone.trim();
  }

  const { error } = await adminClient
    .from("profiles")
    .upsert(fullPayload, { onConflict: "id", ignoreDuplicates: true });

  if (!error) {
    return;
  }

  await adminClient.from("profiles").upsert(
    {
      id: input.userId,
      email: input.email,
      role: "user",
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
}

function readOptionalMetaField(rawMeta: unknown, key: string): string | null {
  if (!rawMeta || typeof rawMeta !== "object") {
    return null;
  }
  const value = (rawMeta as Record<string, unknown>)[key];
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

export async function signInAction(
  input: AuthFormActionInput,
): Promise<ActionResult<SignInResultData>> {
  const parsed = loginSchema.safeParse({
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    return {
      ok: false,
      mode: "supabase",
      message: getFirstZodErrorMessage(parsed.error),
    };
  }

  const cleanEmail = parsed.data.email.toLowerCase();
  const cleanPassword = parsed.data.password;

  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase Auth",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPassword,
  });

  if (error || !data.user) {
    let rawError = "Invalid login credentials";
    if (error && error.message) {
      rawError = error.message;
    }
    console.error("[auth] signIn failed:", rawError);
    return {
      ok: false,
      mode: "supabase",
      message: mapSupabaseAuthErrorToThai(rawError),
    };
  }

  const rawMeta = data.user.user_metadata;
  const metaFullName =
    readOptionalMetaField(rawMeta, "full_name") ??
    readOptionalMetaField(rawMeta, "display_name");
  const metaPhone = readOptionalMetaField(rawMeta, "phone");

  await ensureProfileRowSafe({
    userId: data.user.id,
    email: cleanEmail,
    fullName: metaFullName,
    phone: metaPhone,
  });

  const profile = await getProfileSnapshotById(data.user.id);
  let displayName: string | null = profile.fullName;
  if (!displayName) {
    displayName = metaFullName;
  }
  let phone: string | null = profile.phone;
  if (!phone) {
    phone = metaPhone;
  }

  const authUser: AuthUserInfo = {
    id: data.user.id,
    email: cleanEmail,
    role: profile.role,
    displayName,
    phone,
    tambon: profile.tambon,
  };

  let redirectTo = getSafeNextUrl(input.nextPath);
  if (redirectTo.startsWith("/admin") && profile.role !== "admin") {
    redirectTo = "/";
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    mode: "supabase",
    message: "เข้าสู่ระบบเรียบร้อยแล้ว",
    data: {
      user: authUser,
      redirectTo,
    },
  };
}

export async function signUpAction(
  input: AuthFormActionInput,
): Promise<ActionResult<SignUpResultData>> {
  let rawFullName = "";
  if (typeof input.fullName === "string") {
    rawFullName = input.fullName;
  }
  let rawPhone = "";
  if (typeof input.phone === "string") {
    rawPhone = input.phone;
  }
  let rawConfirmPassword = "";
  if (typeof input.confirmPassword === "string") {
    rawConfirmPassword = input.confirmPassword;
  }

  const parsed = registerSchema.safeParse({
    full_name: rawFullName,
    phone: rawPhone,
    email: input.email,
    password: input.password,
    confirm_password: rawConfirmPassword,
  });

  if (!parsed.success) {
    return {
      ok: false,
      mode: "supabase",
      message: getFirstZodErrorMessage(parsed.error),
    };
  }

  const cleanEmail = parsed.data.email.toLowerCase();
  const cleanPassword = parsed.data.password;
  const cleanFullName = parsed.data.full_name;
  const cleanPhone = parsed.data.phone;

  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase Auth",
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: cleanPassword,
    options: {
      data: {
        full_name: cleanFullName,
        phone: cleanPhone,
      },
    },
  });

  if (error) {
    console.error("[auth] signUp failed:", error.message);
    return {
      ok: false,
      mode: "supabase",
      message: mapSupabaseAuthErrorToThai(error.message),
    };
  }

  if (!data.user) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถสร้างบัญชีได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  await ensureProfileRowSafe({
    userId: data.user.id,
    email: cleanEmail,
    fullName: cleanFullName,
    phone: cleanPhone,
  });

  if (!data.session) {
    return {
      ok: true,
      mode: "supabase",
      message:
        "สมัครสมาชิกเรียบร้อยแล้ว กรุณาตรวจสอบกล่องข้อความอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ",
      data: {
        user: null,
        needsEmailConfirm: true,
        redirectTo: null,
      },
    };
  }

  const profile = await getProfileSnapshotById(data.user.id);
  let displayName: string | null = profile.fullName;
  if (!displayName) {
    displayName = cleanFullName;
  }
  let phone: string | null = profile.phone;
  if (!phone) {
    phone = cleanPhone;
  }

  const authUser: AuthUserInfo = {
    id: data.user.id,
    email: cleanEmail,
    role: profile.role,
    displayName,
    phone,
    tambon: profile.tambon,
  };

  let redirectTo = getSafeNextUrl(input.nextPath);
  if (redirectTo.startsWith("/admin") && profile.role !== "admin") {
    redirectTo = "/";
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    mode: "supabase",
    message: "สมัครสมาชิกและเข้าสู่ระบบเรียบร้อยแล้ว",
    data: {
      user: authUser,
      needsEmailConfirm: false,
      redirectTo,
    },
  };
}

export async function signOutAction(): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: true,
      mode: "fallback",
      message: "ออกจากระบบเรียบร้อยแล้ว",
    };
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: "ไม่สามารถออกจากระบบได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    mode: "supabase",
    message: "ออกจากระบบเรียบร้อยแล้ว",
  };
}

export interface UpdateUserProfileActionInput {
  displayName: string;
  nickname: string;
  phone: string;
  tambon?: string | null;
  lineId: string;
  avatarUrl: string | null;
}

export async function updateUserProfileAction(
  input: UpdateUserProfileActionInput,
): Promise<ActionResult<{ user: AuthUserInfo }>> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase Auth",
    };
  }

  const currentUser = await getCurrentAuthUser();
  if (!currentUser) {
    return {
      ok: false,
      mode: "supabase",
      message: "กรุณาเข้าสู่ระบบก่อนแก้ไขข้อมูลโปรไฟล์",
    };
  }

  const nextDisplayName = input.displayName.trim();
  const nextNickname = input.nickname.trim();
  const nextPhone = input.phone.trim();
  const nextLineId = input.lineId.trim();
  let nextTambon: string | null = null;
  if (typeof input.tambon === "string" && input.tambon.trim().length > 0) {
    nextTambon = input.tambon.trim();
  }
  let nextAvatarUrl: string | null = null;
  if (input.avatarUrl && input.avatarUrl.trim().length > 0) {
    nextAvatarUrl = input.avatarUrl.trim();
  }

  const { error } = await supabase.auth.updateUser({
    data: {
      full_name: nextDisplayName,
      display_name: nextDisplayName,
      nickname: nextNickname,
      phone: nextPhone,
      tambon: nextTambon,
      line_id: nextLineId,
      avatar_url: nextAvatarUrl,
    },
  });

  if (error) {
    console.error("[auth] updateUserProfile failed:", error.message);
    return {
      ok: false,
      mode: "supabase",
      message: mapSupabaseAuthErrorToThai(error.message),
    };
  }

  const adminClient = createAdminClient();
  const profileClient = adminClient ?? supabase;
  try {
    let profilePhoneValue: string | null = null;
    if (nextPhone.length > 0) {
      profilePhoneValue = nextPhone.replace(/\D/g, "");
    }
    let profileFullNameValue: string | null = null;
    if (nextDisplayName.length > 0) {
      profileFullNameValue = nextDisplayName;
    }
    await profileClient
      .from("profiles")
      .update({
        full_name: profileFullNameValue,
        phone: profilePhoneValue,
        tambon: nextTambon,
      })
      .eq("id", currentUser.id);
  } catch {
    // Keep auth metadata update successful even if profiles update fails
  }

  const updatedUser: AuthUserInfo = {
    ...currentUser,
    displayName: nextDisplayName || null,
    nickname: nextNickname || null,
    phone: nextPhone || null,
    tambon: nextTambon,
    lineId: nextLineId || null,
    avatarUrl: nextAvatarUrl,
  };

  revalidatePath("/", "layout");
  return {
    ok: true,
    mode: "supabase",
    message: "บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว",
    data: { user: updatedUser },
  };
}

export async function updateUserPasswordAction(
  newPassword: string,
): Promise<ActionResult> {
  if (newPassword.length < 6) {
    return {
      ok: false,
      mode: "supabase",
      message: "รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร",
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "fallback",
      message: "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase Auth",
    };
  }

  const currentUser = await getCurrentAuthUser();
  if (!currentUser) {
    return {
      ok: false,
      mode: "supabase",
      message: "กรุณาเข้าสู่ระบบก่อนเปลี่ยนรหัสผ่าน",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    console.error("[auth] updateUserPassword failed:", error.message);
    return {
      ok: false,
      mode: "supabase",
      message: mapSupabaseAuthErrorToThai(error.message),
    };
  }

  return {
    ok: true,
    mode: "supabase",
    message: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว",
  };
}
