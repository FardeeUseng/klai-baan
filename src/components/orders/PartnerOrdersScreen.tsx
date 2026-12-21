"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  X,
  Phone,
  Radio,
  Inbox,
  MapPin,
  Loader2,
  Receipt,
  XCircle,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  CalendarClock,
} from "lucide-react";

import { OrderStatus } from "@/types/order";
import type { OrderListingSummary, OrderRecord } from "@/types/order";

import {
  getOrderSignedSlipUrlAction,
  getPartnerIncomingOrdersAction,
  updateOrderStatusByPartnerAction,
} from "@/app/actions/orders";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import {
  getOrderTypeLabel,
  getOrderStatusMeta,
  getNextPartnerStatus,
  getPaymentMethodLabel,
  formatThaiOrderTimestamp,
} from "@/lib/orders";
import { createClient } from "@/lib/supabase/client";

interface IncomingOrderEntry {
  order: OrderRecord;
  listing: OrderListingSummary | null;
}

type OrderFilterId = "all" | OrderStatus;

interface PartnerOrdersScreenProps {
  initialOrders: IncomingOrderEntry[];
  initialOwnedListingIds: string[];
  initialError?: string;
  initialTableMissing?: boolean;
}

export function PartnerOrdersScreen({
  initialOrders,
  initialOwnedListingIds,
  initialError = "",
  initialTableMissing = false,
}: PartnerOrdersScreenProps) {
  const { showToast } = useKlaiBaan();

  const [entries, setEntries] = useState<IncomingOrderEntry[]>(initialOrders);
  const [ownedListingIds, setOwnedListingIds] = useState<string[]>(
    initialOwnedListingIds,
  );
  const [activeFilter, setActiveFilter] = useState<OrderFilterId>("all");
  const [errorMessage, setErrorMessage] = useState(initialError);
  const [tableMissing, setTableMissing] = useState(initialTableMissing);
  const [isLive, setIsLive] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [slipModalUrl, setSlipModalUrl] = useState<string | null>(null);
  const [slipModalCode, setSlipModalCode] = useState("");
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const refreshOrders = useCallback(async () => {
    const result = await getPartnerIncomingOrdersAction();
    if (!result.ok || !result.data) {
      setErrorMessage(result.message);
      setTableMissing(Boolean(result.tableMissing));
      return;
    }
    setEntries(result.data.orders);
    setOwnedListingIds(result.data.ownedListingIds);
    setErrorMessage("");
    setTableMissing(false);
  }, []);

  // Realtime subscription to incoming orders for owned listings
  useEffect(() => {
    if (ownedListingIds.length === 0) {
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      return;
    }

    const ownedIdSet = new Set(ownedListingIds);
    const channel = supabase
      .channel("partner-incoming-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          const nextRow = payload.new as Partial<OrderRecord>;
          const prevRow = payload.old as Partial<OrderRecord>;
          const changedListingId =
            nextRow.listing_id ?? prevRow.listing_id ?? "";
          if (
            changedListingId.length === 0 ||
            ownedIdSet.has(changedListingId)
          ) {
            void refreshOrders();
          }
        },
      )
      .subscribe((status) => {
        setIsLive(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [ownedListingIds, refreshOrders]);

  const counts = useMemo(() => {
    const map: Record<OrderFilterId, number> = {
      all: entries.length,
      [OrderStatus.Pending]: 0,
      [OrderStatus.Accepted]: 0,
      [OrderStatus.InProgress]: 0,
      [OrderStatus.Completed]: 0,
      [OrderStatus.Cancelled]: 0,
    };
    for (const entry of entries) {
      map[entry.order.status] += 1;
    }
    return map;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (activeFilter === "all") {
      return entries;
    }
    return entries.filter((entry) => {
      return entry.order.status === activeFilter;
    });
  }, [entries, activeFilter]);

  async function handleAdvanceStatus(order: OrderRecord) {
    const nextStatus = getNextPartnerStatus(order.status);
    if (!nextStatus) {
      return;
    }
    setBusyOrderId(order.id);
    try {
      const result = await updateOrderStatusByPartnerAction({
        orderId: order.id,
        nextStatus,
      });
      if (!result.ok || !result.data) {
        showToast(result.message, "error");
        return;
      }
      const updatedOrder = result.data;
      setEntries((prev) => {
        return prev.map((entry) => {
          if (entry.order.id !== updatedOrder.id) {
            return entry;
          }
          return { ...entry, order: updatedOrder };
        });
      });
      showToast(result.message, "success");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleConfirmCancel(orderId: string) {
    setBusyOrderId(orderId);
    try {
      const result = await updateOrderStatusByPartnerAction({
        orderId,
        nextStatus: OrderStatus.Cancelled,
        cancelReason,
      });
      if (!result.ok || !result.data) {
        showToast(result.message, "error");
        return;
      }
      const updatedOrder = result.data;
      setEntries((prev) => {
        return prev.map((entry) => {
          if (entry.order.id !== updatedOrder.id) {
            return entry;
          }
          return { ...entry, order: updatedOrder };
        });
      });
      setCancelOrderId(null);
      setCancelReason("");
      showToast(result.message, "success");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handlePreviewSlip(order: OrderRecord) {
    const result = await getOrderSignedSlipUrlAction(order.id);
    if (!result.ok || !result.data) {
      showToast(result.message, "error");
      return;
    }
    setSlipModalCode(order.order_code);
    setSlipModalUrl(result.data.signedUrl);
  }

  const filterTabs: Array<{ id: OrderFilterId; label: string }> = [
    { id: "all", label: "ทั้งหมด" },
    { id: OrderStatus.Pending, label: "รอรับงาน" },
    { id: OrderStatus.Accepted, label: "รับงานแล้ว" },
    { id: OrderStatus.InProgress, label: "กำลังทำ/ส่ง" },
    { id: OrderStatus.Completed, label: "เสร็จสิ้น" },
    { id: OrderStatus.Cancelled, label: "ยกเลิก" },
  ];

  return (
    <div className="min-h-full bg-[#faf9f6] pb-20 md:pb-12">
      <div className="mx-auto max-w-5xl space-y-5 px-4 pt-4 md:px-6 md:pt-6">
        {/* Header */}
        <header className="rounded-3xl bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#047857] p-5 text-white shadow-[0_12px_32px_rgba(15,118,110,0.22)] md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/partner/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>กลับแดชบอร์ดร้านค้า</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-[11px] font-bold text-emerald-100">
              <Radio
                className={(() => {
                  if (isLive) {
                    return "h-3.5 w-3.5 text-emerald-300";
                  }
                  return "h-3.5 w-3.5 text-amber-300";
                })()}
              />
              {isLive && <span>รับออเดอร์เรียลไทม์</span>}
              {!isLive && <span>ซิงค์ข้อมูล</span>}
            </span>
          </div>

          <h1 className="mt-4 text-[22px] font-extrabold md:text-[26px]">
            ออเดอร์และการจองคิวเข้า
          </h1>
          <p className="mt-1 text-xs text-emerald-50/90 md:text-[13px]">
            กดอัปเดตสถานะทีละขั้นตอน ลูกค้าจะเห็นความคืบหน้าทันทีแบบเรียลไทม์
          </p>
        </header>

        {/* Filter Pills */}
        <nav
          aria-label="กรองสถานะออเดอร์"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
        >
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            let btnClass =
              "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-teal-300";
            let countClass =
              "rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600";
            if (isActive) {
              btnClass =
                "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0d9488] px-3.5 text-xs font-bold text-white shadow-sm";
              countClass =
                "rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-bold text-white";
            }
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setActiveFilter(tab.id);
                }}
                className={btnClass}
              >
                <span>{tab.label}</span>
                <span className={countClass}>{counts[tab.id]}</span>
              </button>
            );
          })}
        </nav>

        {/* Missing Table / Error Notice */}
        {errorMessage.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p>{errorMessage}</p>
                {tableMissing && (
                  <p className="mt-1 font-normal">
                    กรุณารันไฟล์{" "}
                    <code>
                      supabase/migrations/20261221_orders_realtime.sql
                    </code>{" "}
                    ใน Supabase SQL Editor ก่อนใช้งานครับ
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {errorMessage.length === 0 && filteredEntries.length === 0 && (
          <div className="kb-card rounded-3xl px-6 py-12 text-center">
            <Inbox className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-sm font-extrabold text-slate-800">
              ยังไม่มีคำสั่งซื้อในหมวดนี้
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              เมื่อลูกค้ากดจองคิวหรือสั่งซื้อ
              รายการจะเด้งเข้ามาแสดงที่นี่ทันทีแบบเรียลไทม์
            </p>
          </div>
        )}

        {/* Incoming Orders List */}
        <div className="space-y-4">
          {filteredEntries.map(({ order, listing }) => {
            const statusMeta = getOrderStatusMeta(
              order.status,
              order.order_type,
            );
            const nextStatus = getNextPartnerStatus(order.status);
            const isBusy = busyOrderId === order.id;

            return (
              <article
                key={order.id}
                className="kb-card space-y-3.5 rounded-3xl p-4 md:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-slate-900">
                        <Receipt className="h-3.5 w-3.5 text-[#0d9488]" />
                        <span>{order.order_code}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {getOrderTypeLabel(order.order_type)}
                      </span>
                      {listing && (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#0f766e]">
                          {listing.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatThaiOrderTimestamp(order.created_at)}
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`}
                    />
                    <span>{statusMeta.label}</span>
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-[#faf9f6] p-3.5">
                  <p className="text-sm font-bold text-slate-900">
                    {order.items_summary}
                  </p>
                  {order.note && (
                    <p className="mt-1 text-xs text-slate-600">
                      หมายเหตุลูกค้า: {order.note}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                  <p className="flex items-start gap-1.5">
                    <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    <span>
                      <strong>{order.customer_name}</strong> (
                      {order.customer_phone})
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f97316]" />
                    <span>
                      {order.service_address} ({order.sub_district})
                    </span>
                  </p>
                  {order.scheduled_at && (
                    <p className="flex items-start gap-1.5">
                      <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>นัดหมาย: {order.scheduled_at}</span>
                    </p>
                  )}
                  <p className="font-bold text-slate-800">
                    {getPaymentMethodLabel(order.payment_method)} •{" "}
                    <span className="text-[#ea580c]">
                      ฿{order.total_amount.toLocaleString("th-TH")}
                    </span>
                  </p>
                </div>

                {order.cancel_reason &&
                  order.status === OrderStatus.Cancelled && (
                    <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                      เหตุผลที่ยกเลิก: {order.cancel_reason}
                    </p>
                  )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/orders/${order.order_code}`}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-[#0f766e]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>ดูหน้าติดตาม</span>
                    </Link>

                    {order.payment_slip_path && (
                      <button
                        type="button"
                        onClick={() => {
                          void handlePreviewSlip(order);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-800 hover:bg-amber-100"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        <span>ดูสลิปโอนเงิน</span>
                      </button>
                    )}
                  </div>

                  {nextStatus && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          void handleAdvanceStatus(order);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-xs font-extrabold text-white shadow-xs transition hover:brightness-105 disabled:opacity-60"
                      >
                        {isBusy && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{statusMeta.partnerActionLabel}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setCancelOrderId(order.id);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>ยกเลิก</span>
                      </button>
                    </div>
                  )}
                </div>

                {cancelOrderId === order.id && (
                  <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(event) => {
                        setCancelReason(event.target.value);
                      }}
                      placeholder="ระบุเหตุผลที่ยกเลิก (ถ้ามี)"
                      className="h-9 w-full rounded-xl border border-rose-200 bg-white px-3 text-xs text-slate-900 focus:border-rose-400 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          void handleConfirmCancel(order.id);
                        }}
                        className="inline-flex h-8 items-center rounded-xl bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        ยืนยันยกเลิก
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCancelOrderId(null);
                          setCancelReason("");
                        }}
                        className="inline-flex h-8 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                      >
                        ปิด
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Private Slip Preview Modal */}
      {slipModalUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => {
            setSlipModalUrl(null);
          }}
        >
          <div
            onClick={(event) => {
              event.stopPropagation();
            }}
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-sm font-extrabold text-slate-900">
                สลิปโอนเงิน {slipModalCode}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSlipModalUrl(null);
                }}
                aria-label="ปิดหน้าต่างสลิป"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-50 p-4">
              <img
                src={slipModalUrl}
                alt={`สลิปโอนเงิน ${slipModalCode}`}
                className="max-h-[70vh] w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
