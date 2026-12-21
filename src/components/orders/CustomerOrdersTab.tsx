"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import {
  Radio,
  Clock,
  Loader2,
  Package,
  Receipt,
  AlertCircle,
  ChevronRight,
} from "lucide-react";

import type { OrderListingSummary, OrderRecord } from "@/types/order";

import { getCustomerOrdersAction } from "@/app/actions/orders";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import {
  getOrderStatusMeta,
  getOrderTypeLabel,
  formatThaiOrderTimestamp,
} from "@/lib/orders";
import { createClient } from "@/lib/supabase/client";

interface CustomerOrderItem {
  order: OrderRecord;
  listing: OrderListingSummary | null;
}

export function CustomerOrdersTab() {
  const { authUser } = useKlaiBaan();
  const [items, setItems] = useState<CustomerOrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [tableMissing, setTableMissing] = useState(false);
  const [isLive, setIsLive] = useState(false);

  const loadOrders = useCallback(async () => {
    setErrorMessage("");
    const result = await getCustomerOrdersAction();
    if (!result.ok) {
      setErrorMessage(result.message);
      setTableMissing(Boolean(result.tableMissing));
      setIsLoading(false);
      return;
    }
    setItems(result.data ?? []);
    setTableMissing(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!authUser) {
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel(`customer-orders-${authUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `customer_id=eq.${authUser.id}`,
        },
        () => {
          void loadOrders();
        },
      )
      .subscribe((status) => {
        setIsLive(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [authUser, loadOrders]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            คำสั่งซื้อและการจองคิวของฉัน
          </h2>
          <p className="text-xs text-slate-500">
            ติดตามสถานะแบบเรียลไทม์และแนบสลิปโอนเงินได้จากหน้านี้
          </p>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#0f766e]">
          <Radio
            className={(() => {
              if (isLive) {
                return "h-3 w-3 text-emerald-500";
              }
              return "h-3 w-3 text-amber-500";
            })()}
          />
          {isLive && <span>เรียลไทม์</span>}
          {!isLive && <span>ซิงค์อัตโนมัติ</span>}
        </span>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-10 text-xs font-semibold text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0d9488]" />
          <span>กำลังโหลดรายการคำสั่งซื้อ...</span>
        </div>
      )}

      {!isLoading && errorMessage.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p>{errorMessage}</p>
              {tableMissing && (
                <p className="mt-1 font-normal text-amber-800">
                  รันไฟล์{" "}
                  <code>supabase/migrations/20261221_orders_realtime.sql</code>{" "}
                  ใน Supabase SQL Editor เพื่อเปิดใช้งานระบบติดตามคำสั่งซื้อครับ
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {!isLoading && errorMessage.length === 0 && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
          <Package className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-800">
            ยังไม่มีคำสั่งซื้อหรือการจองคิว
          </p>
          <p className="mt-1 text-xs text-slate-500">
            เลือกช่างหรือร้านค้าใกล้บ้าน
            แล้วกดจองคิวออนไลน์เพื่อติดตามสถานะได้ทันที
          </p>
          <Link
            href="/"
            className="mt-3 inline-flex h-9 items-center rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white hover:bg-[#0f766e]"
          >
            สำรวจร้านค้าและบริการ
          </Link>
        </div>
      )}

      {!isLoading && items.length > 0 && (
        <div className="space-y-3">
          {items.map(({ order, listing }) => {
            const statusMeta = getOrderStatusMeta(
              order.status,
              order.order_type,
            );
            let shopName = "ร้านค้าใกล้บ้าน";
            if (listing) {
              shopName = listing.name;
            }
            return (
              <Link
                key={order.id}
                href={`/orders/${order.order_code}`}
                className="group block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-teal-300 hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800">
                        <Receipt className="h-3 w-3 text-[#0d9488]" />
                        <span>{order.order_code}</span>
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {getOrderTypeLabel(order.order_type)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-extrabold text-slate-900 group-hover:text-[#0d9488]">
                      {shopName}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                      {order.items_summary}
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusMeta.badgeClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                    />
                    <span>{statusMeta.label}</span>
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    <span>{formatThaiOrderTimestamp(order.created_at)}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#ea580c]">
                      ฿{order.total_amount.toLocaleString("th-TH")}
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#0d9488]">
                      <span>ติดตาม</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
