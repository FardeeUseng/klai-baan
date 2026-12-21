"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  Check,
  Clock,
  Phone,
  Radio,
  MapPin,
  XCircle,
  Receipt,
  Loader2,
  Banknote,
  ImagePlus,
  ArrowLeft,
  Smartphone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  CalendarClock,
} from "lucide-react";

import type {
  OrderRecord,
  OrderListingSummary,
  OrderStatusLogRecord,
} from "@/types/order";
import { OrderStatus, PaymentMethod } from "@/types/order";

import {
  attachPaymentSlipAction,
  cancelOrderByCustomerAction,
  getOrderSignedSlipUrlAction,
  updateOrderStatusByPartnerAction,
} from "@/app/actions/orders";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import {
  getOrderTypeLabel,
  getOrderStatusMeta,
  getNextPartnerStatus,
  normalizeOrderStatus,
  getPaymentMethodLabel,
  ORDER_STATUS_SEQUENCE,
  canCustomerCancelOrder,
  formatThaiOrderTimestamp,
  validatePaymentSlipFile,
} from "@/lib/orders";
import { getShopPath } from "@/lib/username";
import { createClient } from "@/lib/supabase/client";

interface OrderTrackingScreenProps {
  initialOrder: OrderRecord;
  initialListing: OrderListingSummary | null;
  initialLogs: OrderStatusLogRecord[];
  initialSignedSlipUrl: string | null;
  viewerRole: "customer" | "partner" | "admin";
}

export function OrderTrackingScreen({
  initialOrder,
  initialListing,
  initialLogs,
  initialSignedSlipUrl,
  viewerRole,
}: OrderTrackingScreenProps) {
  const { showToast } = useKlaiBaan();
  const slipInputRef = useRef<HTMLInputElement | null>(null);

  const [order, setOrder] = useState<OrderRecord>(initialOrder);
  const [logs, setLogs] = useState<OrderStatusLogRecord[]>(initialLogs);
  const [signedSlipUrl, setSignedSlipUrl] = useState<string | null>(
    initialSignedSlipUrl,
  );
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const [isUploadingSlip, setIsUploadingSlip] = useState(false);
  const [isMutatingStatus, setIsMutatingStatus] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelBox, setShowCancelBox] = useState(false);

  // Realtime subscription to order updates and status audit logs
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel(`order-tracking-${order.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${order.id}`,
        },
        (payload) => {
          const nextRow = payload.new as Partial<OrderRecord>;
          if (nextRow && typeof nextRow.id === "string") {
            setOrder((prev) => {
              return {
                ...prev,
                status: normalizeOrderStatus(
                  String(nextRow.status ?? prev.status),
                ),
                payment_slip_path:
                  nextRow.payment_slip_path ?? prev.payment_slip_path,
                cancel_reason: nextRow.cancel_reason ?? prev.cancel_reason,
                updated_at: String(nextRow.updated_at ?? prev.updated_at),
              };
            });
            if (
              typeof nextRow.payment_slip_path === "string" &&
              nextRow.payment_slip_path.length > 0
            ) {
              void getOrderSignedSlipUrlAction(order.id).then((res) => {
                if (res.ok && res.data) {
                  setSignedSlipUrl(res.data.signedUrl);
                }
              });
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "order_status_logs",
          filter: `order_id=eq.${order.id}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (row && typeof row.id === "string") {
            let fromStatus: OrderStatus | null = null;
            if (
              typeof row.from_status === "string" &&
              row.from_status.length > 0
            ) {
              fromStatus = normalizeOrderStatus(row.from_status);
            }
            let noteText: string | null = null;
            if (typeof row.note === "string" && row.note.trim().length > 0) {
              noteText = row.note.trim();
            }
            let changedBy: string | null = null;
            if (
              typeof row.changed_by === "string" &&
              row.changed_by.length > 0
            ) {
              changedBy = row.changed_by;
            }
            const insertedLog: OrderStatusLogRecord = {
              id: String(row.id),
              order_id: String(row.order_id),
              from_status: fromStatus,
              to_status: normalizeOrderStatus(String(row.to_status)),
              changed_by: changedBy,
              note: noteText,
              created_at: String(row.created_at ?? new Date().toISOString()),
            };
            setLogs((prev) => {
              const exists = prev.some((item) => {
                return item.id === insertedLog.id;
              });
              if (exists) {
                return prev;
              }
              return [...prev, insertedLog];
            });
          }
        },
      )
      .subscribe((status) => {
        setIsRealtimeConnected(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [order.id]);

  const statusMeta = getOrderStatusMeta(order.status, order.order_type);
  const currentStepIndex = ORDER_STATUS_SEQUENCE.indexOf(order.status);
  const isCancelled = order.status === OrderStatus.Cancelled;
  const canCustomerCancel =
    (viewerRole === "customer" || viewerRole === "admin") &&
    canCustomerCancelOrder(order.status);
  const canUploadSlip =
    (viewerRole === "customer" || viewerRole === "admin") &&
    order.status !== OrderStatus.Cancelled;
  const nextPartnerStatus = getNextPartnerStatus(order.status);
  const canPartnerAdvance =
    (viewerRole === "partner" || viewerRole === "admin") &&
    nextPartnerStatus !== null;

  async function handleSlipFileSelected(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    const validation = validatePaymentSlipFile(file);
    if (!validation.isValid) {
      showToast(validation.errorMessage, "warning");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      showToast("ยังไม่ได้เชื่อมต่อระบบจัดเก็บไฟล์", "error");
      return;
    }

    setIsUploadingSlip(true);
    try {
      let ext = "jpg";
      if (file.type === "image/png") {
        ext = "png";
      } else if (file.type === "image/webp") {
        ext = "webp";
      }
      const storagePath = `${order.id}/slip-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("payment-slips")
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadError) {
        showToast("อัปโหลดสลิปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", "error");
        return;
      }

      const attachResult = await attachPaymentSlipAction({
        orderId: order.id,
        slipPath: storagePath,
      });

      if (!attachResult.ok || !attachResult.data) {
        showToast(attachResult.message, "error");
        return;
      }

      setOrder((prev) => {
        return {
          ...prev,
          payment_slip_path:
            attachResult.data?.slipPath ?? prev.payment_slip_path,
        };
      });
      if (attachResult.data.signedUrl) {
        setSignedSlipUrl(attachResult.data.signedUrl);
      }
      showToast("อัปโหลดและแนบสลิปเรียบร้อยแล้ว", "success");
    } catch {
      showToast("เกิดข้อผิดพลาดในการอัปโหลดสลิป", "error");
    } finally {
      setIsUploadingSlip(false);
    }
  }

  async function handlePartnerAdvance() {
    if (!nextPartnerStatus) {
      return;
    }
    setIsMutatingStatus(true);
    try {
      const result = await updateOrderStatusByPartnerAction({
        orderId: order.id,
        nextStatus: nextPartnerStatus,
      });
      if (!result.ok || !result.data) {
        showToast(result.message, "error");
        return;
      }
      setOrder(result.data);
      showToast(result.message, "success");
    } finally {
      setIsMutatingStatus(false);
    }
  }

  async function handleCancelOrder() {
    setIsMutatingStatus(true);
    try {
      let result;
      if (viewerRole === "partner") {
        result = await updateOrderStatusByPartnerAction({
          orderId: order.id,
          nextStatus: OrderStatus.Cancelled,
          cancelReason,
        });
      } else {
        result = await cancelOrderByCustomerAction({
          orderId: order.id,
          cancelReason,
        });
      }
      if (!result.ok || !result.data) {
        showToast(result.message, "error");
        return;
      }
      setOrder(result.data);
      setShowCancelBox(false);
      setCancelReason("");
      showToast(result.message, "success");
    } finally {
      setIsMutatingStatus(false);
    }
  }

  let backHref = "/profile";
  let backLabel = "กลับหน้าประวัติคำสั่งซื้อ";
  if (viewerRole === "partner") {
    backHref = "/partner/dashboard/orders";
    backLabel = "กลับหน้าออเดอร์ร้านค้า";
  }

  let lineHref = "";
  if (initialListing && initialListing.line_id) {
    let linePath = initialListing.line_id.trim();
    if (linePath.startsWith("@")) {
      linePath = linePath.slice(1);
    }
    lineHref = `https://line.me/R/ti/p/${linePath}`;
  }

  return (
    <div className="min-h-full bg-[#faf9f6] pb-24 md:pb-12">
      <div className="mx-auto max-w-4xl space-y-5 px-4 pt-4 md:px-6 md:pt-6">
        {/* Top Hero Header */}
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#047857] p-5 text-white shadow-[0_14px_34px_rgba(15,118,110,0.22)] md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-[11px] font-bold text-emerald-100">
              <Radio
                className={(() => {
                  if (isRealtimeConnected) {
                    return "h-3.5 w-3.5 text-emerald-300";
                  }
                  return "h-3.5 w-3.5 text-amber-300";
                })()}
              />
              {isRealtimeConnected && <span>อัปเดตเรียลไทม์</span>}
              {!isRealtimeConnected && <span>กำลังเชื่อมต่อ...</span>}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-100">
                {getOrderTypeLabel(order.order_type)}
              </p>
              <h1 className="mt-0.5 text-[22px] font-extrabold tracking-tight md:text-[26px]">
                รหัสคำสั่งซื้อ {order.order_code}
              </h1>
              <p className="mt-1 text-xs text-emerald-50/90">
                สร้างเมื่อ {formatThaiOrderTimestamp(order.created_at)}
              </p>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3.5 py-1.5 text-xs font-extrabold shadow-xs sm:self-auto ${statusMeta.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
              <span>{statusMeta.label}</span>
            </span>
          </div>
        </header>

        {/* Status Timeline */}
        <section className="kb-card rounded-3xl p-5">
          <h2 className="text-[15px] font-extrabold text-slate-900">
            สถานะคำสั่งซื้อ
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {statusMeta.description}
          </p>

          {isCancelled && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
              <div>
                <p className="text-sm font-extrabold">
                  คำสั่งซื้อถูกยกเลิกแล้ว
                </p>
                {order.cancel_reason && (
                  <p className="mt-0.5 text-xs">
                    เหตุผล: {order.cancel_reason}
                  </p>
                )}
              </div>
            </div>
          )}

          {!isCancelled && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {ORDER_STATUS_SEQUENCE.map((stepStatus, index) => {
                const stepMeta = getOrderStatusMeta(
                  stepStatus,
                  order.order_type,
                );
                const isDone = currentStepIndex > index;
                const isCurrent = currentStepIndex === index;

                let circleClass =
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-slate-400";
                let labelClass = "mt-2 text-xs font-semibold text-slate-400";
                if (isDone) {
                  circleClass =
                    "flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm";
                  labelClass = "mt-2 text-xs font-bold text-emerald-700";
                } else if (isCurrent) {
                  circleClass =
                    "flex h-9 w-9 items-center justify-center rounded-full bg-[#f97316] text-white shadow-md ring-4 ring-orange-100";
                  labelClass = "mt-2 text-xs font-extrabold text-[#ea580c]";
                }

                return (
                  <div
                    key={stepStatus}
                    className="flex flex-col items-center rounded-2xl border border-slate-100 bg-[#faf9f6] px-2 py-3 text-center"
                  >
                    <span className={circleClass}>
                      {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                      {!isDone && (
                        <span className="text-xs font-extrabold">
                          {index + 1}
                        </span>
                      )}
                    </span>
                    <p className={labelClass}>{stepMeta.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Partner / Customer Controls */}
          {(canPartnerAdvance || canCustomerCancel) && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
              {canPartnerAdvance && (
                <button
                  type="button"
                  disabled={isMutatingStatus}
                  onClick={() => {
                    void handlePartnerAdvance();
                  }}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60"
                >
                  {isMutatingStatus && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{statusMeta.partnerActionLabel}</span>
                </button>
              )}

              {(canCustomerCancel || canPartnerAdvance) && !showCancelBox && (
                <button
                  type="button"
                  disabled={isMutatingStatus}
                  onClick={() => {
                    setShowCancelBox(true);
                  }}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                >
                  <XCircle className="h-4 w-4" />
                  <span>ยกเลิกคำสั่งซื้อ</span>
                </button>
              )}
            </div>
          )}

          {showCancelBox && (
            <div className="mt-4 space-y-2.5 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <p className="text-xs font-extrabold text-rose-900">
                ยืนยันการยกเลิกคำสั่งซื้อ {order.order_code}
              </p>
              <input
                type="text"
                value={cancelReason}
                onChange={(event) => {
                  setCancelReason(event.target.value);
                }}
                placeholder="ระบุเหตุผล (ถ้ามี) เช่น เปลี่ยนเวลา หรือไม่สะดวก"
                className="h-10 w-full rounded-xl border border-rose-200 bg-white px-3 text-sm text-slate-900 focus:border-rose-400 focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isMutatingStatus}
                  onClick={() => {
                    void handleCancelOrder();
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {isMutatingStatus && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>ยืนยันยกเลิก</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelBox(false);
                  }}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  ปิด
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Details Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Order Details */}
          <section className="kb-card space-y-4 rounded-3xl p-5 md:col-span-7">
            <h2 className="text-[15px] font-extrabold text-slate-900">
              รายละเอียดคำสั่งซื้อ
            </h2>

            <div className="rounded-2xl border border-slate-100 bg-[#faf9f6] p-3.5">
              <p className="text-[11px] font-bold text-slate-500">
                รายการงาน / สินค้า
              </p>
              <p className="mt-1 whitespace-pre-line text-sm font-bold text-slate-900">
                {order.items_summary}
              </p>
              {order.note && (
                <p className="mt-2 border-t border-slate-200/70 pt-2 text-xs text-slate-600">
                  หมายเหตุ: {order.note}
                </p>
              )}
            </div>

            <div className="space-y-2.5 text-xs text-slate-700">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                <span>
                  <strong className="text-slate-900">
                    ที่อยู่ / จุดนัดหมาย:
                  </strong>{" "}
                  {order.service_address} ({order.sub_district})
                </span>
              </p>
              {order.scheduled_at && (
                <p className="flex items-start gap-2">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#f97316]" />
                  <span>
                    <strong className="text-slate-900">วัน/เวลา:</strong>{" "}
                    {order.scheduled_at}
                  </span>
                </p>
              )}
              <p className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>
                  <strong className="text-slate-900">ผู้ติดต่อ:</strong>{" "}
                  {order.customer_name} ({order.customer_phone})
                </span>
              </p>
              <p className="flex items-center gap-2">
                {order.payment_method === PaymentMethod.PromptPay && (
                  <Smartphone className="h-4 w-4 shrink-0 text-indigo-600" />
                )}
                {order.payment_method !== PaymentMethod.PromptPay && (
                  <Banknote className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <span>
                  <strong className="text-slate-900">การชำระเงิน:</strong>{" "}
                  {getPaymentMethodLabel(order.payment_method)}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs font-bold text-slate-500">
                ยอดประมาณการ
              </span>
              <span className="text-[20px] font-extrabold text-[#ea580c]">
                ฿{order.total_amount.toLocaleString("th-TH")}
              </span>
            </div>

            {/* Shop Info */}
            {initialListing && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-[#ecfdf5]/60 p-3.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#0f766e]">
                    ร้านค้า / ผู้ให้บริการ
                  </p>
                  <Link
                    href={getShopPath(initialListing)}
                    className="inline-flex items-center gap-1 truncate text-sm font-extrabold text-slate-900 hover:text-[#0d9488]"
                  >
                    <span className="truncate">{initialListing.name}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${initialListing.phone}`}
                    className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#0d9488] px-3 text-xs font-bold text-white hover:bg-[#0f766e]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>โทร</span>
                  </a>
                  {lineHref.length > 0 && (
                    <a
                      href={lineHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#06c755] px-3 text-xs font-bold text-white hover:bg-[#05b04c]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>LINE</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Private Payment Slip Card */}
          <section className="kb-card space-y-3 rounded-3xl p-5 md:col-span-5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Receipt className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[15px] font-extrabold text-slate-900">
                  สลิปการโอนเงิน
                </h2>
                <p className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  <span>จัดเก็บแบบส่วนตัว (ดูได้เฉพาะผู้เกี่ยวข้อง)</span>
                </p>
              </div>
            </div>

            {signedSlipUrl && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                <img
                  src={signedSlipUrl}
                  alt={`สลิปโอนเงินคำสั่งซื้อ ${order.order_code}`}
                  className="max-h-[320px] w-full object-contain"
                />
              </div>
            )}

            {!signedSlipUrl && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#faf9f6] px-4 py-8 text-center">
                <ImagePlus className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-xs font-bold text-slate-700">
                  ยังไม่มีสลิปแนบสำหรับคำสั่งซื้อนี้
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  รองรับ JPG, PNG, WebP ขนาดไม่เกิน 5 MB
                </p>
              </div>
            )}

            {canUploadSlip && (
              <>
                <input
                  ref={slipInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    void handleSlipFileSelected(event);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingSlip}
                  onClick={() => {
                    slipInputRef.current?.click();
                  }}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-[#ecfdf5] px-4 text-xs font-extrabold text-[#0f766e] transition hover:bg-emerald-100 disabled:opacity-60"
                >
                  {isUploadingSlip && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <ImagePlus className="h-4 w-4" />
                  {signedSlipUrl && <span>อัปโหลดสลิปใหม่</span>}
                  {!signedSlipUrl && <span>แนบสลิปโอนเงิน</span>}
                </button>
              </>
            )}

            {!signedSlipUrl && !canUploadSlip && (
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>เฉพาะลูกค้าเท่านั้นที่แนบสลิปโอนเงินได้</span>
              </p>
            )}
          </section>
        </div>

        {/* Status Audit Log */}
        <section className="kb-card rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#0d9488]" />
            <h2 className="text-[15px] font-extrabold text-slate-900">
              ประวัติการเปลี่ยนสถานะ
            </h2>
          </div>

          {logs.length === 0 && (
            <p className="mt-3 text-xs text-slate-500">
              ยังไม่มีประวัติการเปลี่ยนสถานะเพิ่มเติม
            </p>
          )}

          {logs.length > 0 && (
            <div className="mt-4 space-y-3 border-l-2 border-teal-100 pl-4">
              {logs.map((log) => {
                const toMeta = getOrderStatusMeta(
                  log.to_status,
                  order.order_type,
                );
                return (
                  <div key={log.id} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${toMeta.dotClass}`}
                    />
                    <p className="text-xs font-extrabold text-slate-900">
                      {toMeta.label}
                    </p>
                    {log.note && (
                      <p className="mt-0.5 text-xs text-slate-600">
                        {log.note}
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {formatThaiOrderTimestamp(log.created_at)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
