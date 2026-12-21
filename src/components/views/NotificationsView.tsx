"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  Bell,
  Home,
  Clock,
  Inbox,
  Store,
  Truck,
  Check,
  Package,
  Newspaper,
  ArrowLeft,
  CheckCheck,
  ShieldCheck,
  ShoppingBag,
  ChevronRight,
  AlertTriangle,
  MessageSquare,
} from "lucide-react";

import type { NotificationItem } from "@/types/klaibaan";

import {
  HornbillIcon,
  FlyingHornbillSilhouette,
} from "@/components/ui/HornbillIcon";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { getAreaById } from "@/lib/format";

type FilterTabId = "all" | "unread" | NotificationItem["kind"];

interface KindMeta {
  label: string;
  ctaLabel: string;
  iconBgClass: string;
  iconTextClass: string;
  iconRingClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  accentBarClass: string;
}

function getKindMeta(kind: NotificationItem["kind"]): KindMeta {
  switch (kind) {
    case "alert":
      return {
        label: "ฉุกเฉินพื้นที่",
        ctaLabel: "ดูประกาศหน้าแรก",
        iconBgClass: "bg-amber-100",
        iconTextClass: "text-amber-600",
        iconRingClass: "ring-amber-200/80",
        badgeBgClass: "bg-amber-50",
        badgeTextClass: "text-amber-700",
        accentBarClass: "bg-amber-500",
      };
    case "review":
      return {
        label: "คำตอบ & รีวิว",
        ctaLabel: "ดูหน้าร้าน / บริการ",
        iconBgClass: "bg-teal-100",
        iconTextClass: "text-teal-700",
        iconRingClass: "ring-teal-200/80",
        badgeBgClass: "bg-teal-50",
        badgeTextClass: "text-[#0f766e]",
        accentBarClass: "bg-[#0d9488]",
      };
    case "delivery":
      return {
        label: "รอบจัดส่งตลาด",
        ctaLabel: "ไปตลาดชุมชน",
        iconBgClass: "bg-emerald-100",
        iconTextClass: "text-emerald-700",
        iconRingClass: "ring-emerald-200/80",
        badgeBgClass: "bg-emerald-50",
        badgeTextClass: "text-emerald-700",
        accentBarClass: "bg-emerald-500",
      };
    case "approval":
      return {
        label: "ระบบร้านค้า",
        ctaLabel: "ตรวจสอบรายการ",
        iconBgClass: "bg-indigo-100",
        iconTextClass: "text-indigo-700",
        iconRingClass: "ring-indigo-200/80",
        badgeBgClass: "bg-indigo-50",
        badgeTextClass: "text-indigo-700",
        accentBarClass: "bg-indigo-500",
      };
  }
}

function NotificationKindGlyph({
  kind,
  className = "h-5 w-5",
}: {
  kind: NotificationItem["kind"];
  className?: string;
}) {
  switch (kind) {
    case "alert":
      return <AlertTriangle className={className} />;
    case "review":
      return <MessageSquare className={className} />;
    case "delivery":
      return <Package className={className} />;
    case "approval":
      return <ShieldCheck className={className} />;
  }
}

function getNewsTagClass(categoryTag: string): string {
  if (categoryTag.includes("ตลาด")) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70";
  }
  if (categoryTag.includes("ประกาศ")) {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70";
  }
  return "bg-teal-50 text-[#0f766e] ring-1 ring-teal-200/70";
}

function getDeliveryStatusMeta(groupId: string): {
  label: string;
  className: string;
} {
  if (groupId === "batch-1630-waeng") {
    return {
      label: "กำลังส่ง",
      className: "bg-amber-100 text-amber-700",
    };
  }
  if (groupId === "batch-1630-lojut") {
    return {
      label: "แพ็กแล้ว",
      className: "bg-emerald-100 text-emerald-700",
    };
  }
  return {
    label: "เปิดรับ",
    className: "bg-sky-100 text-sky-700",
  };
}

export function NotificationsView() {
  const {
    notifications,
    unreadNotificationCount,
    communityNews,
    deliveryGroups,
    state,
    markNotificationRead,
    markAllNotificationsRead,
  } = useKlaiBaan();

  const [activeTab, setActiveTab] = useState<FilterTabId>("all");

  const counts = useMemo(() => {
    let alertCount = 0;
    let reviewCount = 0;
    let deliveryCount = 0;
    let approvalCount = 0;
    for (const item of notifications) {
      if (item.kind === "alert") {
        alertCount += 1;
      } else if (item.kind === "review") {
        reviewCount += 1;
      } else if (item.kind === "delivery") {
        deliveryCount += 1;
      } else if (item.kind === "approval") {
        approvalCount += 1;
      }
    }
    return {
      all: notifications.length,
      unread: unreadNotificationCount,
      alert: alertCount,
      review: reviewCount,
      delivery: deliveryCount,
      approval: approvalCount,
    };
  }, [notifications, unreadNotificationCount]);

  const filteredNotifications = useMemo(() => {
    const result: NotificationItem[] = [];
    for (const item of notifications) {
      if (activeTab === "all") {
        result.push(item);
      } else if (activeTab === "unread") {
        if (!item.isRead) {
          result.push(item);
        }
      } else if (item.kind === activeTab) {
        result.push(item);
      }
    }
    return result;
  }, [notifications, activeTab]);

  const totalBatchOrders = useMemo(() => {
    let sum = 0;
    for (const group of deliveryGroups) {
      sum += group.orders.length;
    }
    return sum;
  }, [deliveryGroups]);

  const filterTabs: { id: FilterTabId; label: string; count: number }[] = [
    { id: "all", label: "ทั้งหมด", count: counts.all },
    { id: "unread", label: "ยังไม่อ่าน", count: counts.unread },
    { id: "alert", label: "ฉุกเฉิน", count: counts.alert },
    { id: "review", label: "ข้อความ & รีวิว", count: counts.review },
    { id: "delivery", label: "รอบจัดส่ง", count: counts.delivery },
    { id: "approval", label: "ระบบร้านค้า", count: counts.approval },
  ];

  let statusHeadline = "อ่านครบทุกรายการแล้ว";
  let statusBadgeClass =
    "bg-white/15 text-emerald-50 ring-1 ring-white/25 backdrop-blur-sm";
  if (unreadNotificationCount > 0) {
    statusHeadline = `ยังไม่ได้อ่าน ${unreadNotificationCount} รายการ`;
    statusBadgeClass = "bg-white text-[#0f766e] shadow-sm ring-1 ring-white/80";
  }

  let emergencyBannerClass =
    "border-amber-200/90 bg-gradient-to-r from-amber-50 via-amber-50/80 to-orange-50/70 text-amber-950";
  let emergencyIconWrapClass = "bg-amber-500 text-white";
  let emergencyLabelText = "ประกาศเฝ้าระวังพื้นที่";
  if (state.emergencyAlert.severity === "red") {
    emergencyBannerClass =
      "border-rose-200/90 bg-gradient-to-r from-rose-50 via-rose-50/80 to-orange-50/60 text-rose-950";
    emergencyIconWrapClass = "bg-rose-500 text-white";
    emergencyLabelText = "แจ้งเตือนฉุกเฉินระดับสูง";
  }

  let activeTabLabel = "ทั้งหมด";
  for (const tab of filterTabs) {
    if (tab.id === activeTab) {
      activeTabLabel = tab.label;
      break;
    }
  }

  return (
    <div className="min-h-full bg-[#faf9f6] pb-24 md:pb-12">
      <div className="mx-auto max-w-[1200px] px-4 pt-4 md:px-6 md:pt-6">
        {/* Hero Banner */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#047857] p-5 text-white shadow-[0_14px_38px_rgba(15,118,110,0.24)] md:p-7">
          {/* Ambient radial glow & hornbill silhouettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(249,115,22,0.28),_transparent_52%),radial-gradient(ellipse_at_bottom_left,_rgba(255,255,255,0.12),_transparent_45%)]"
          />
          <FlyingHornbillSilhouette className="pointer-events-none absolute -right-4 top-3 h-20 w-44 -rotate-6 text-white/10 md:right-4 md:top-5 md:h-24 md:w-56" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative">
            {/* Top breadcrumb & status pill */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>กลับหน้าแรก</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/15 px-3 py-1 text-[11px] font-semibold text-orange-100 backdrop-blur-sm">
                <HornbillIcon className="h-3.5 w-3.5 text-orange-300" />
                <span>อ.แว้ง • ดินแดนนกเงือก</span>
              </span>
            </div>

            {/* Title row + Mark-all action */}
            <div className="mt-4 flex flex-col gap-4 md:mt-5 md:flex-row md:items-end md:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner ring-1 ring-white/30 backdrop-blur-md md:h-14 md:w-14">
                  <Bell className="h-6 w-6 text-white md:h-7 md:w-7" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f97316] px-1 text-[10px] font-extrabold text-white shadow ring-2 ring-[#0f766e]">
                      {unreadNotificationCount}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[20px] font-extrabold leading-tight tracking-tight md:text-[24px]">
                      ข่าวสาร & แจ้งเตือนชุมชน
                    </h1>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass}`}
                    >
                      {unreadNotificationCount > 0 && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      )}
                      {unreadNotificationCount === 0 && (
                        <Check className="h-3 w-3 text-emerald-200" />
                      )}
                      <span>{statusHeadline}</span>
                    </span>
                  </div>
                  <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-emerald-50/90 md:text-[13.5px]">
                    ติดตามประกาศฉุกเฉิน คำตอบจากช่างและร้านค้า รอบส่งตลาดชุมชน
                    16:30 น. และสถานะคำขอทั้งหมดในที่เดียว
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 md:self-end">
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                    }}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#0f766e] shadow-md transition hover:-translate-y-0.5 hover:bg-emerald-50 active:translate-y-0 md:w-auto"
                  >
                    <CheckCheck className="h-4 w-4" />
                    <span>อ่านทั้งหมด</span>
                  </button>
                )}
                {unreadNotificationCount === 0 && (
                  <span className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur-sm md:w-auto">
                    <CheckCheck className="h-4 w-4 text-emerald-200" />
                    <span>อัปเดตล่าสุดแล้ว</span>
                  </span>
                )}
              </div>
            </div>

            {/* Compact stats strip */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:gap-3">
              <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
                <p className="text-[11px] font-medium text-emerald-100">
                  แจ้งเตือนทั้งหมด
                </p>
                <p className="mt-0.5 text-[20px] font-extrabold leading-tight">
                  {counts.all}
                </p>
              </div>
              <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
                <p className="text-[11px] font-medium text-emerald-100">
                  ยังไม่ได้อ่าน
                </p>
                <p className="mt-0.5 text-[20px] font-extrabold leading-tight text-orange-200">
                  {counts.unread}
                </p>
              </div>
              <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
                <p className="text-[11px] font-medium text-emerald-100">
                  ฉุกเฉินในพื้นที่
                </p>
                <p className="mt-0.5 text-[20px] font-extrabold leading-tight">
                  {counts.alert}
                </p>
              </div>
              <div className="rounded-2xl bg-white/12 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
                <p className="text-[11px] font-medium text-emerald-100">
                  รอบส่ง & ระบบร้าน
                </p>
                <p className="mt-0.5 text-[20px] font-extrabold leading-tight">
                  {counts.delivery + counts.approval}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Filter Tabs */}
        <nav
          aria-label="กรองประเภทการแจ้งเตือน"
          className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1 md:mt-5"
        >
          {filterTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            let tabClass =
              "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-xs transition hover:border-teal-200 hover:bg-emerald-50/60 hover:text-[#0f766e]";
            let countClass =
              "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10.5px] font-bold text-slate-500";
            if (isActive) {
              tabClass =
                "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0d9488] px-3.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(13,148,136,0.24)] transition";
              countClass =
                "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/25 px-1.5 text-[10.5px] font-bold text-white";
            } else if (tab.id === "unread" && tab.count > 0) {
              countClass =
                "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#f97316] px-1.5 text-[10.5px] font-bold text-white";
            }
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setActiveTab(tab.id);
                }}
                className={tabClass}
              >
                <span>{tab.label}</span>
                <span className={countClass}>{tab.count}</span>
              </button>
            );
          })}
        </nav>

        {/* Main 2-column content area */}
        <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Notification Feed Column */}
          <section
            aria-label="รายการการแจ้งเตือน"
            className="space-y-3 lg:col-span-8"
          >
            {/* Active Emergency Banner */}
            {state.emergencyAlert.isEnabled && (
              <div
                role="alert"
                className={`flex items-start gap-3 rounded-2xl border p-4 shadow-xs ${emergencyBannerClass}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ${emergencyIconWrapClass}`}
                >
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold uppercase tracking-wide">
                      {emergencyLabelText}
                    </p>
                    <span className="text-[11px] font-semibold opacity-75">
                      อัปเดต {state.emergencyAlert.updatedAtLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] font-semibold leading-relaxed">
                    {state.emergencyAlert.message}
                  </p>
                </div>
              </div>
            )}

            {/* Empty State */}
            {filteredNotifications.length === 0 && (
              <div className="kb-card rounded-3xl px-6 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#0d9488] ring-1 ring-teal-200/60">
                  <Inbox className="h-7 w-7" />
                </div>
                <h2 className="mt-3.5 text-[15px] font-extrabold text-slate-900">
                  ไม่มีรายการในหมวด “{activeTabLabel}”
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                  หากมีประกาศชุมชนใหม่ คำตอบจากช่าง หรือรอบส่งตลาดชุมชน
                  ระบบจะแจ้งเตือนที่นี่ทันทีครับ
                </p>
                {activeTab !== "all" && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("all");
                    }}
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#0f766e]"
                  >
                    <span>แสดงรายการทั้งหมด</span>
                  </button>
                )}
              </div>
            )}

            {/* Notification Cards */}
            {filteredNotifications.map((item) => {
              const meta = getKindMeta(item.kind);
              let cardClass =
                "group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition hover:border-teal-200 hover:shadow-[0_10px_28px_rgba(15,118,110,0.09)] md:p-5";
              let titleClass =
                "text-[14px] font-bold leading-snug text-slate-700 md:text-[15px]";
              if (!item.isRead) {
                cardClass =
                  "group relative overflow-hidden rounded-2xl border border-teal-200/90 bg-gradient-to-r from-emerald-50/50 via-white to-white p-4 shadow-[0_6px_22px_rgba(13,148,136,0.09)] transition hover:-translate-y-0.5 hover:border-[#0d9488]/60 hover:shadow-[0_12px_30px_rgba(13,148,136,0.13)] md:p-5";
                titleClass =
                  "text-[14px] font-extrabold leading-snug text-slate-900 md:text-[15px]";
              }

              return (
                <article key={item.id} className={cardClass}>
                  {!item.isRead && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-0 left-0 top-0 w-1 ${meta.accentBarClass}`}
                    />
                  )}

                  <div className="flex items-start gap-3.5">
                    <Link
                      href={item.targetHref}
                      onClick={() => {
                        markNotificationRead(item.id);
                      }}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 transition group-hover:scale-105 ${meta.iconBgClass} ${meta.iconTextClass} ${meta.iconRingClass}`}
                    >
                      <NotificationKindGlyph
                        kind={item.kind}
                        className="h-5 w-5"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={item.targetHref}
                        onClick={() => {
                          markNotificationRead(item.id);
                        }}
                        className="block"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-bold ${meta.badgeBgClass} ${meta.badgeTextClass}`}
                            >
                              {meta.label}
                            </span>
                            {!item.isRead && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                <span>ใหม่</span>
                              </span>
                            )}
                          </div>

                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-400">
                            <Clock className="h-3 w-3" />
                            <span>{item.createdAtLabel}</span>
                          </span>
                        </div>

                        <h2 className={`mt-2 ${titleClass}`}>{item.title}</h2>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600 md:text-[13px]">
                          {item.body}
                        </p>
                      </Link>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <Link
                          href={item.targetHref}
                          onClick={() => {
                            markNotificationRead(item.id);
                          }}
                          className="inline-flex items-center gap-0.5 text-xs font-bold text-[#0d9488] transition hover:text-[#0f766e]"
                        >
                          <span>{meta.ctaLabel}</span>
                          <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </Link>

                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={() => {
                              markNotificationRead(item.id);
                            }}
                            title="ทำเครื่องหมายว่าอ่านแล้ว"
                            aria-label={`ทำเครื่องหมายว่าอ่านแล้ว: ${item.title}`}
                            className="inline-flex items-center gap-1 rounded-full border border-teal-200/80 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f766e] shadow-xs transition hover:border-[#0d9488] hover:bg-[#0d9488] hover:text-white"
                          >
                            <Check className="h-3 w-3" />
                            <span>ทำเป็นอ่านแล้ว</span>
                          </button>
                        )}

                        {item.isRead && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                            <CheckCheck className="h-3.5 w-3.5" />
                            <span>อ่านแล้ว</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Right Context Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-[88px] lg:col-span-4">
            {/* Community News Card */}
            <div className="kb-card rounded-2xl p-4 md:p-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#0d9488]">
                    <Newspaper className="h-4 w-4" />
                  </span>
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    ข่าวสารชุมชนล่าสุด
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-500">
                  {communityNews.length} ข่าว
                </span>
              </div>

              {communityNews.length === 0 && (
                <p className="py-5 text-center text-xs text-slate-500">
                  ยังไม่มีข่าวสารชุมชนในขณะนี้
                </p>
              )}

              {communityNews.length > 0 && (
                <div className="divide-y divide-slate-100">
                  {communityNews.map((news) => {
                    const tagClass = getNewsTagClass(news.categoryTag);
                    return (
                      <div
                        key={news.id}
                        className="py-3.5 first:pt-3.5 last:pb-1"
                      >
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-bold ${tagClass}`}
                        >
                          {news.categoryTag}
                        </span>
                        <p className="mt-1.5 text-[13px] font-bold leading-snug text-slate-900">
                          {news.title}
                        </p>
                        <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                          {news.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Today's Delivery Slot Summary */}
            <div className="kb-card rounded-2xl p-4 md:p-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-[#f97316]">
                    <Truck className="h-4 w-4" />
                  </span>
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    รอบส่งวันนี้
                  </h2>
                </div>
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#ea580c] ring-1 ring-orange-200/70">
                  รอบ 16:30 น.
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {deliveryGroups.length === 0 && (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-[#faf9f6] px-3 py-4 text-center text-xs text-slate-500">
                    ยังไม่มีออเดอร์ในรอบจัดส่งวันนี้
                  </p>
                )}
                {deliveryGroups.map((group) => {
                  const area = getAreaById(group.areaId);
                  const statusMeta = getDeliveryStatusMeta(group.id);
                  return (
                    <div
                      key={group.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#faf9f6] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-bold text-slate-900">
                          {area.shortName} • {group.orders.length} ออเดอร์
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-500">
                          ผู้ส่ง: {group.riderName}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-center text-[11px] font-medium text-slate-500">
                จัดส่งโดยวินรถชุมชน • รวม {totalBatchOrders} ออเดอร์
              </p>

              <Link
                href="/?mode=market"
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-xs font-bold text-white shadow-[0_6px_16px_rgba(249,115,22,0.24)] transition hover:brightness-105"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>สั่งของรอบเย็น 16:30</span>
              </Link>
            </div>

            {/* Quick Links */}
            <div className="kb-card rounded-2xl p-4">
              <p className="mb-2.5 text-xs font-bold text-slate-500">
                ทางลัดที่เกี่ยวข้อง
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                <Link
                  href="/"
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#faf9f6] px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-teal-200 hover:bg-emerald-50/60 hover:text-[#0f766e]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Home className="h-4 w-4 text-[#0d9488]" />
                    <span>หน้าแรกใกล้บ้าน</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </Link>
                <Link
                  href="/partner/dashboard"
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#faf9f6] px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50/60 hover:text-[#ea580c]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Store className="h-4 w-4 text-[#f97316]" />
                    <span>จัดการร้านค้าพาร์ทเนอร์</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </Link>
                <Link
                  href="/admin"
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#faf9f6] px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-indigo-600" />
                    <span>ระบบจัดการแอดมิน</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
