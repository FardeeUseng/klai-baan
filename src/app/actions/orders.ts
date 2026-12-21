"use server";

import { revalidatePath } from "next/cache";

import type {
  OrderType,
  OrderRecord,
  PaymentMethod,
  OrderWithDetails,
  OrderActionResult,
  OrderListingSummary,
  OrderStatusLogRecord,
} from "@/types/order";
import { OrderStatus } from "@/types/order";

import {
  generateOrderCode,
  normalizeOrderType,
  normalizeOrderStatus,
  normalizePaymentMethod,
  canCustomerCancelOrder,
  canTransitionOrderStatus,
} from "@/lib/orders";

import { isUuid } from "@/lib/supabase/types";
import { validateThaiPhone } from "@/lib/format";
import { getCurrentAuthUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/server";

function isMissingOrdersTableError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) {
    return false;
  }

  if (error.code === "PGRST205" || error.code === "42P01") {
    return true;
  }

  if (
    typeof error.message === "string" &&
    error.message.includes("public.orders")
  ) {
    return true;
  }

  return false;
}

function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  let note: string | null = null;
  if (typeof row.note === "string" && row.note.trim().length > 0) {
    note = row.note.trim();
  }

  let scheduledAt: string | null = null;
  if (
    typeof row.scheduled_at === "string" &&
    row.scheduled_at.trim().length > 0
  ) {
    scheduledAt = row.scheduled_at.trim();
  }

  let paymentSlipPath: string | null = null;
  if (
    typeof row.payment_slip_path === "string" &&
    row.payment_slip_path.trim().length > 0
  ) {
    paymentSlipPath = row.payment_slip_path.trim();
  }

  let cancelReason: string | null = null;
  if (
    typeof row.cancel_reason === "string" &&
    row.cancel_reason.trim().length > 0
  ) {
    cancelReason = row.cancel_reason.trim();
  }

  return {
    id: String(row.id),
    order_code: String(row.order_code),
    listing_id: String(row.listing_id),
    customer_id: String(row.customer_id),
    order_type: normalizeOrderType(String(row.order_type)),
    status: normalizeOrderStatus(String(row.status)),
    payment_method: normalizePaymentMethod(String(row.payment_method)),
    items_summary: String(row.items_summary ?? ""),
    note,
    scheduled_at: scheduledAt,
    service_address: String(row.service_address ?? ""),
    sub_district: String(row.sub_district ?? ""),
    customer_name: String(row.customer_name ?? ""),
    customer_phone: String(row.customer_phone ?? ""),
    total_amount: Number(row.total_amount ?? 0),
    payment_slip_path: paymentSlipPath,
    cancel_reason: cancelReason,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(
      row.updated_at ?? row.created_at ?? new Date().toISOString(),
    ),
  };
}

function mapLogRow(row: Record<string, unknown>): OrderStatusLogRecord {
  let fromStatus: OrderStatus | null = null;
  if (typeof row.from_status === "string" && row.from_status.length > 0) {
    fromStatus = normalizeOrderStatus(row.from_status);
  }

  let changedBy: string | null = null;
  if (typeof row.changed_by === "string" && row.changed_by.length > 0) {
    changedBy = row.changed_by;
  }

  let note: string | null = null;
  if (typeof row.note === "string" && row.note.trim().length > 0) {
    note = row.note.trim();
  }

  return {
    id: String(row.id),
    order_id: String(row.order_id),
    from_status: fromStatus,
    to_status: normalizeOrderStatus(String(row.to_status)),
    changed_by: changedBy,
    note,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapListingSummaryRow(
  row: Record<string, unknown>,
): OrderListingSummary {
  let username: string | null = null;
  if (typeof row.username === "string" && row.username.trim().length > 0) {
    username = row.username.trim();
  }

  let ownerId: string | null = null;
  if (typeof row.owner_id === "string" && row.owner_id.trim().length > 0) {
    ownerId = row.owner_id.trim();
  }

  let lineId: string | null = null;
  if (typeof row.line_id === "string" && row.line_id.trim().length > 0) {
    lineId = row.line_id.trim();
  }

  let avatarUrl: string | null = null;
  if (typeof row.avatar_url === "string" && row.avatar_url.trim().length > 0) {
    avatarUrl = row.avatar_url.trim();
  }

  let priceLabel: string | null = null;
  if (
    typeof row.price_label === "string" &&
    row.price_label.trim().length > 0
  ) {
    priceLabel = row.price_label.trim();
  }

  return {
    id: String(row.id),
    username,
    owner_id: ownerId,
    mode: normalizeOrderType(String(row.mode ?? "service")),
    name: String(row.name ?? "ร้านค้าใกล้บ้าน"),
    category: String(row.category ?? "บริการชุมชน"),
    phone: String(row.phone ?? ""),
    line_id: lineId,
    avatar_url: avatarUrl,
    price_label: priceLabel,
  };
}

export interface CreateTrackedOrderInput {
  listingId: string;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  itemsSummary: string;
  note?: string;
  scheduledAt?: string;
  serviceAddress: string;
  subDistrict: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
}

export async function createOrderAction(
  input: CreateTrackedOrderInput,
): Promise<OrderActionResult<{ id: string; orderCode: string }>> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: false,
      message: "ยังไม่ได้เชื่อมต่อระบบฐานข้อมูล กรุณาลองใหม่อีกครั้ง",
    };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return {
      ok: false,
      message: "กรุณาเข้าสู่ระบบก่อนสร้างคำสั่งซื้อ",
    };
  }

  if (!isUuid(input.listingId)) {
    return {
      ok: false,
      message:
        "ร้านค้าตัวอย่างยังไม่รองรับการสั่งซื้อออนไลน์ กรุณาติดต่อโทรหรือ LINE โดยตรง",
    };
  }

  const cleanItems = input.itemsSummary.trim();
  const cleanName = input.customerName.trim();
  const cleanAddress = input.serviceAddress.trim();
  const cleanSubDistrict = input.subDistrict.trim();
  const phoneCheck = validateThaiPhone(input.customerPhone);

  if (cleanItems.length === 0) {
    return { ok: false, message: "กรุณาระบุรายละเอียดงานหรือสินค้าที่ต้องการ" };
  }

  if (cleanName.length === 0) {
    return { ok: false, message: "กรุณากรอกชื่อผู้ติดต่อ" };
  }

  if (!phoneCheck.isValid) {
    return { ok: false, message: phoneCheck.errorMessage };
  }

  if (cleanAddress.length === 0) {
    return { ok: false, message: "กรุณากรอกที่อยู่หรือจุดนัดหมาย" };
  }

  const { data: listingRow, error: listingError } = await supabase
    .from("listings")
    .select("id, owner_id, approval_status, mode")
    .eq("id", input.listingId)
    .maybeSingle();

  if (listingError || !listingRow) {
    return { ok: false, message: "ไม่พบข้อมูลร้านค้าหรือบริการนี้" };
  }

  if (String(listingRow.approval_status) !== "approved") {
    return {
      ok: false,
      message: "ร้านค้านี้ยังไม่เปิดรับคำสั่งซื้อออนไลน์ในขณะนี้",
    };
  }

  if (
    user.role !== "admin" &&
    typeof listingRow.owner_id === "string" &&
    listingRow.owner_id === user.id
  ) {
    return {
      ok: false,
      message: "ไม่สามารถสั่งซื้อหรือจองคิวร้านของตัวเองได้ครับ",
    };
  }

  const safeAmount = Math.max(0, Number(input.totalAmount) || 0);
  const orderCode = generateOrderCode();

  let noteValue: string | null = null;
  if (typeof input.note === "string" && input.note.trim().length > 0) {
    noteValue = input.note.trim();
  }

  let scheduledValue: string | null = null;
  if (
    typeof input.scheduledAt === "string" &&
    input.scheduledAt.trim().length > 0
  ) {
    scheduledValue = input.scheduledAt.trim();
  }

  const { data: inserted, error: insertError } = await supabase
    .from("orders")
    .insert({
      order_code: orderCode,
      listing_id: input.listingId,
      customer_id: user.id,
      order_type: normalizeOrderType(
        String(listingRow.mode ?? input.orderType),
      ),
      status: OrderStatus.Pending,
      payment_method: normalizePaymentMethod(input.paymentMethod),
      items_summary: cleanItems,
      note: noteValue,
      scheduled_at: scheduledValue,
      service_address: cleanAddress,
      sub_district: cleanSubDistrict || "ต.แว้ง",
      customer_name: cleanName,
      customer_phone: phoneCheck.digits,
      total_amount: safeAmount,
    })
    .select("id, order_code")
    .single();

  if (insertError || !inserted) {
    if (isMissingOrdersTableError(insertError)) {
      return {
        ok: false,
        tableMissing: true,
        message:
          "ตาราง orders ยังไม่ได้สร้างใน Supabase กรุณารันไฟล์ migration SQL ก่อนใช้งานครับ",
      };
    }

    return {
      ok: false,
      message: "ไม่สามารถสร้างคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  try {
    const resolvedTambon = cleanSubDistrict || "ต.แว้ง";
    const { data: profileRow, error: profileError } = await supabase
      .from("profiles")
      .select("phone, tambon")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileError && profileRow) {
      const profileUpdate: { phone?: string; tambon?: string } = {};
      const existingPhone = profileRow.phone;
      const existingTambon = profileRow.tambon;

      if (
        typeof existingPhone !== "string" ||
        existingPhone.trim().length === 0
      ) {
        profileUpdate.phone = phoneCheck.digits;
      }

      if (
        typeof existingTambon !== "string" ||
        existingTambon.trim().length === 0
      ) {
        profileUpdate.tambon = resolvedTambon;
      }

      if (profileUpdate.phone || profileUpdate.tambon) {
        await supabase.from("profiles").update(profileUpdate).eq("id", user.id);
      }
    }
  } catch {
    // Keep order creation resilient if profile columns migration has not been applied yet
  }

  revalidatePath("/profile");
  revalidatePath("/partner/dashboard/orders");
  revalidatePath(`/orders/${String(inserted.order_code)}`);

  return {
    ok: true,
    message: "สร้างคำสั่งซื้อเรียบร้อยแล้ว",
    data: {
      id: String(inserted.id),
      orderCode: String(inserted.order_code),
    },
  };
}

export async function updateOrderStatusByPartnerAction(input: {
  orderId: string;
  nextStatus: OrderStatus;
  cancelReason?: string;
}): Promise<OrderActionResult<OrderRecord>> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(input.orderId)) {
    return { ok: false, message: "ไม่พบข้อมูลคำสั่งซื้อ" };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return { ok: false, message: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", input.orderId)
    .maybeSingle();

  if (orderError) {
    return {
      ok: false,
      tableMissing: isMissingOrdersTableError(orderError),
      message: "ไม่สามารถตรวจสอบคำสั่งซื้อได้",
    };
  }
  if (!orderRow) {
    return { ok: false, message: "ไม่พบคำสั่งซื้อนี้" };
  }

  const { data: listingRow } = await supabase
    .from("listings")
    .select("id, owner_id")
    .eq("id", String(orderRow.listing_id))
    .maybeSingle();

  const isOwner =
    listingRow &&
    typeof listingRow.owner_id === "string" &&
    listingRow.owner_id === user.id;
  if (user.role !== "admin" && !isOwner) {
    return {
      ok: false,
      message: "คุณไม่มีสิทธิ์เปลี่ยนสถานะคำสั่งซื้อของร้านอื่น",
    };
  }

  const currentStatus = normalizeOrderStatus(String(orderRow.status));
  if (!canTransitionOrderStatus(currentStatus, input.nextStatus)) {
    return {
      ok: false,
      message: "ไม่สามารถเปลี่ยนสถานะข้ามขั้นตอนหรือเปลี่ยนย้อนกลับได้",
    };
  }

  const updatePayload: Record<string, unknown> = {
    status: input.nextStatus,
  };
  if (input.nextStatus === OrderStatus.Cancelled) {
    let reasonText = "ร้านค้าหรือช่างไม่สะดวกรับงานในขณะนี้";
    if (
      typeof input.cancelReason === "string" &&
      input.cancelReason.trim().length > 0
    ) {
      reasonText = input.cancelReason.trim();
    }
    updatePayload.cancel_reason = reasonText;
  }

  const { data: updated, error: updateError } = await supabase
    .from("orders")
    .update(updatePayload)
    .eq("id", input.orderId)
    .select("*")
    .single();

  if (updateError || !updated) {
    return { ok: false, message: "อัปเดตสถานะคำสั่งซื้อไม่สำเร็จ" };
  }

  const mapped = mapOrderRow(updated as Record<string, unknown>);
  revalidatePath("/partner/dashboard/orders");
  revalidatePath("/profile");
  revalidatePath(`/orders/${mapped.order_code}`);

  return {
    ok: true,
    message: "อัปเดตสถานะคำสั่งซื้อเรียบร้อยแล้ว",
    data: mapped,
  };
}

export async function cancelOrderByCustomerAction(input: {
  orderId: string;
  cancelReason?: string;
}): Promise<OrderActionResult<OrderRecord>> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(input.orderId)) {
    return { ok: false, message: "ไม่พบข้อมูลคำสั่งซื้อ" };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return { ok: false, message: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", input.orderId)
    .maybeSingle();

  if (orderError || !orderRow) {
    return { ok: false, message: "ไม่พบคำสั่งซื้อนี้" };
  }

  if (user.role !== "admin" && String(orderRow.customer_id) !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ยกเลิกคำสั่งซื้อนี้" };
  }

  const currentStatus = normalizeOrderStatus(String(orderRow.status));
  if (!canCustomerCancelOrder(currentStatus)) {
    return {
      ok: false,
      message: "ไม่สามารถยกเลิกได้เนื่องจากร้านค้าเริ่มดำเนินการหรือจัดส่งแล้ว",
    };
  }

  let reasonText = "ลูกค้าขอยกเลิกคำสั่งซื้อ";
  if (
    typeof input.cancelReason === "string" &&
    input.cancelReason.trim().length > 0
  ) {
    reasonText = input.cancelReason.trim();
  }

  const { data: updated, error: updateError } = await supabase
    .from("orders")
    .update({
      status: OrderStatus.Cancelled,
      cancel_reason: reasonText,
    })
    .eq("id", input.orderId)
    .select("*")
    .single();

  if (updateError || !updated) {
    return { ok: false, message: "ยกเลิกคำสั่งซื้อไม่สำเร็จ" };
  }

  const mapped = mapOrderRow(updated as Record<string, unknown>);
  revalidatePath("/profile");
  revalidatePath("/partner/dashboard/orders");
  revalidatePath(`/orders/${mapped.order_code}`);

  return {
    ok: true,
    message: "ยกเลิกคำสั่งซื้อเรียบร้อยแล้ว",
    data: mapped,
  };
}

export async function attachPaymentSlipAction(input: {
  orderId: string;
  slipPath: string;
}): Promise<OrderActionResult<{ slipPath: string; signedUrl: string | null }>> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(input.orderId)) {
    return { ok: false, message: "ไม่พบข้อมูลคำสั่งซื้อ" };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return { ok: false, message: "กรุณาเข้าสู่ระบบก่อนแนบสลิป" };
  }

  const cleanPath = input.slipPath.trim();
  const expectedPrefix = `${input.orderId}/`;
  if (!cleanPath.startsWith(expectedPrefix) || cleanPath.includes("..")) {
    return { ok: false, message: "เส้นทางไฟล์สลิปไม่ถูกต้อง" };
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("id, order_code, customer_id")
    .eq("id", input.orderId)
    .maybeSingle();

  if (orderError || !orderRow) {
    return { ok: false, message: "ไม่พบคำสั่งซื้อนี้" };
  }

  if (user.role !== "admin" && String(orderRow.customer_id) !== user.id) {
    return { ok: false, message: "คุณไม่มีสิทธิ์แนบสลิปสำหรับคำสั่งซื้อนี้" };
  }

  const { error: updateError } = await supabase
    .from("orders")
    .update({ payment_slip_path: cleanPath })
    .eq("id", input.orderId);

  if (updateError) {
    return { ok: false, message: "ไม่สามารถบันทึกสลิปโอนเงินได้" };
  }

  let signedUrl: string | null = null;
  const { data: signedData } = await supabase.storage
    .from("payment-slips")
    .createSignedUrl(cleanPath, 3600);
  if (signedData && typeof signedData.signedUrl === "string") {
    signedUrl = signedData.signedUrl;
  }

  revalidatePath(`/orders/${String(orderRow.order_code)}`);
  revalidatePath("/partner/dashboard/orders");

  return {
    ok: true,
    message: "แนบสลิปการโอนเงินเรียบร้อยแล้ว",
    data: { slipPath: cleanPath, signedUrl },
  };
}

export async function getOrderSignedSlipUrlAction(
  orderId: string,
): Promise<OrderActionResult<{ signedUrl: string }>> {
  const supabase = createAdminClient();
  if (!supabase || !isUuid(orderId)) {
    return { ok: false, message: "ไม่พบข้อมูลคำสั่งซื้อ" };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return { ok: false, message: "กรุณาเข้าสู่ระบบก่อนดูสลิป" };
  }

  const { data: orderRow } = await supabase
    .from("orders")
    .select("id, customer_id, listing_id, payment_slip_path")
    .eq("id", orderId)
    .maybeSingle();

  if (!orderRow || typeof orderRow.payment_slip_path !== "string") {
    return { ok: false, message: "ยังไม่มีสลิปแนบสำหรับคำสั่งซื้อนี้" };
  }

  const { data: listingRow } = await supabase
    .from("listings")
    .select("owner_id")
    .eq("id", String(orderRow.listing_id))
    .maybeSingle();

  const isCustomer = String(orderRow.customer_id) === user.id;
  const isOwner =
    listingRow &&
    typeof listingRow.owner_id === "string" &&
    listingRow.owner_id === user.id;

  if (user.role !== "admin" && !isCustomer && !isOwner) {
    return { ok: false, message: "คุณไม่มีสิทธิ์เข้าถึงสลิปนี้" };
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from("payment-slips")
    .createSignedUrl(orderRow.payment_slip_path, 3600);

  if (signedError || !signedData || typeof signedData.signedUrl !== "string") {
    return { ok: false, message: "ไม่สามารถเปิดดูสลิปได้ในขณะนี้" };
  }

  return {
    ok: true,
    message: "โหลดสลิปเรียบร้อย",
    data: { signedUrl: signedData.signedUrl },
  };
}

export async function getOrderDetailsByCode(
  rawOrderCode: string,
): Promise<OrderActionResult<OrderWithDetails>> {
  const supabase = createAdminClient();
  if (!supabase) {
    return { ok: false, message: "ยังไม่ได้เชื่อมต่อ Supabase" };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return { ok: false, message: "กรุณาเข้าสู่ระบบเพื่อดูคำสั่งซื้อ" };
  }

  const cleanCode = rawOrderCode.trim().toUpperCase();
  if (cleanCode.length === 0) {
    return { ok: false, message: "ไม่พบรหัสคำสั่งซื้อ" };
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (orderError) {
    if (isMissingOrdersTableError(orderError)) {
      return {
        ok: false,
        tableMissing: true,
        message:
          "ตาราง orders ยังไม่ได้สร้างใน Supabase กรุณารันไฟล์ migration SQL ก่อนใช้งานครับ",
      };
    }
    return { ok: false, message: "โหลดข้อมูลคำสั่งซื้อไม่สำเร็จ" };
  }

  if (!orderRow) {
    return { ok: false, message: "ไม่พบคำสั่งซื้อรหัสนี้" };
  }

  const order = mapOrderRow(orderRow as Record<string, unknown>);

  const { data: listingRow } = await supabase
    .from("listings")
    .select(
      "id, username, owner_id, mode, name, category, phone, line_id, avatar_url, price_label",
    )
    .eq("id", order.listing_id)
    .maybeSingle();

  let listing: OrderListingSummary | null = null;
  if (listingRow) {
    listing = mapListingSummaryRow(listingRow as Record<string, unknown>);
  }

  const isCustomer = order.customer_id === user.id;
  const isOwner = Boolean(listing && listing.owner_id === user.id);
  const isAdmin = user.role === "admin";

  if (!isCustomer && !isOwner && !isAdmin) {
    return { ok: false, message: "คุณไม่มีสิทธิ์ดูคำสั่งซื้อนี้" };
  }

  let viewerRole: "customer" | "partner" | "admin" = "customer";
  if (isAdmin && !isCustomer && !isOwner) {
    viewerRole = "admin";
  } else if (isOwner && !isCustomer) {
    viewerRole = "partner";
  }

  const { data: logRows } = await supabase
    .from("order_status_logs")
    .select("*")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  const logs: OrderStatusLogRecord[] = [];
  if (Array.isArray(logRows)) {
    for (const row of logRows) {
      logs.push(mapLogRow(row as Record<string, unknown>));
    }
  }

  let signedSlipUrl: string | null = null;
  if (order.payment_slip_path) {
    const { data: signedData } = await supabase.storage
      .from("payment-slips")
      .createSignedUrl(order.payment_slip_path, 3600);
    if (signedData && typeof signedData.signedUrl === "string") {
      signedSlipUrl = signedData.signedUrl;
    }
  }

  return {
    ok: true,
    message: "โหลดคำสั่งซื้อสำเร็จ",
    data: {
      order,
      listing,
      logs,
      signedSlipUrl,
      viewerRole,
    },
  };
}

export async function getCustomerOrdersAction(): Promise<
  OrderActionResult<
    Array<{ order: OrderRecord; listing: OrderListingSummary | null }>
  >
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return { ok: false, message: "ยังไม่ได้เชื่อมต่อ Supabase", data: [] };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return { ok: false, message: "กรุณาเข้าสู่ระบบ", data: [] };
  }

  const { data: rows, error } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      ok: false,
      tableMissing: isMissingOrdersTableError(error),
      message: "ยังไม่สามารถโหลดคำสั่งซื้อได้",
      data: [],
    };
  }

  const orders: OrderRecord[] = [];
  const listingIds: string[] = [];
  if (Array.isArray(rows)) {
    for (const row of rows) {
      const mapped = mapOrderRow(row as Record<string, unknown>);
      orders.push(mapped);
      if (!listingIds.includes(mapped.listing_id)) {
        listingIds.push(mapped.listing_id);
      }
    }
  }

  const listingMap = new Map<string, OrderListingSummary>();
  if (listingIds.length > 0) {
    const { data: listingRows } = await supabase
      .from("listings")
      .select(
        "id, username, owner_id, mode, name, category, phone, line_id, avatar_url, price_label",
      )
      .in("id", listingIds);
    if (Array.isArray(listingRows)) {
      for (const lRow of listingRows) {
        const mappedListing = mapListingSummaryRow(
          lRow as Record<string, unknown>,
        );
        listingMap.set(mappedListing.id, mappedListing);
      }
    }
  }

  const items = orders.map((order) => {
    return {
      order,
      listing: listingMap.get(order.listing_id) ?? null,
    };
  });

  return {
    ok: true,
    message: "โหลดประวัติคำสั่งซื้อเรียบร้อย",
    data: items,
  };
}

export async function getPartnerIncomingOrdersAction(): Promise<
  OrderActionResult<{
    orders: Array<{ order: OrderRecord; listing: OrderListingSummary | null }>;
    ownedListingIds: string[];
  }>
> {
  const supabase = createAdminClient();
  if (!supabase) {
    return {
      ok: false,
      message: "ยังไม่ได้เชื่อมต่อ Supabase",
      data: { orders: [], ownedListingIds: [] },
    };
  }

  const user = await getCurrentAuthUser();
  if (!user) {
    return {
      ok: false,
      message: "กรุณาเข้าสู่ระบบ",
      data: { orders: [], ownedListingIds: [] },
    };
  }

  let listingsQuery = supabase
    .from("listings")
    .select(
      "id, username, owner_id, mode, name, category, phone, line_id, avatar_url, price_label",
    );

  if (user.role !== "admin") {
    listingsQuery = listingsQuery.eq("owner_id", user.id);
  }

  const { data: listingRows } = await listingsQuery;
  const listingMap = new Map<string, OrderListingSummary>();
  const ownedListingIds: string[] = [];
  if (Array.isArray(listingRows)) {
    for (const lRow of listingRows) {
      const mappedListing = mapListingSummaryRow(
        lRow as Record<string, unknown>,
      );
      listingMap.set(mappedListing.id, mappedListing);
      ownedListingIds.push(mappedListing.id);
    }
  }

  if (ownedListingIds.length === 0) {
    return {
      ok: true,
      message: "ยังไม่มีร้านค้า",
      data: { orders: [], ownedListingIds: [] },
    };
  }

  const { data: orderRows, error } = await supabase
    .from("orders")
    .select("*")
    .in("listing_id", ownedListingIds)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      ok: false,
      tableMissing: isMissingOrdersTableError(error),
      message: "ยังไม่สามารถโหลดออเดอร์เข้าได้",
      data: { orders: [], ownedListingIds },
    };
  }

  const items: Array<{
    order: OrderRecord;
    listing: OrderListingSummary | null;
  }> = [];
  if (Array.isArray(orderRows)) {
    for (const row of orderRows) {
      const order = mapOrderRow(row as Record<string, unknown>);
      items.push({
        order,
        listing: listingMap.get(order.listing_id) ?? null,
      });
    }
  }

  return {
    ok: true,
    message: "โหลดออเดอร์เข้าเรียบร้อย",
    data: { orders: items, ownedListingIds },
  };
}
