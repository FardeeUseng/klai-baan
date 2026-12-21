"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import type {
  AlertSeverity,
  BatchDeliveryGroup,
  PendingPartner,
} from "@/types/klaibaan";

import {
  X,
  Eye,
  Star,
  Check,
  Users,
  Wrench,
  EyeOff,
  Trash2,
  Package,
  BellRing,
  ArrowLeft,
  Megaphone,
  RotateCcw,
  UserCheck,
  ShieldCheck,
  ShoppingCart,
  AlertTriangle,
  ClipboardCopy,
  LayoutDashboard,
  MessageSquareWarning,
} from "lucide-react";

import { Sparkline } from "@/components/ui/Sparkline";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { HornbillLogoGraphic } from "@/components/ui/WaengGraphicIcons";

import { BASE_ONLINE_PROVIDERS_OFFSET } from "@/data/mockData";

import {
  getAreaById,
  getCategoryById,
  formatThaiTimeLabel,
  buildBatchDeliveryCopyText,
} from "@/lib/format";
import { getRoleDisplayLabel } from "@/lib/auth";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import { cn } from "@/lib/utils";

type AdminSectionId =
  | "overview"
  | "alert"
  | "approvals"
  | "delivery"
  | "banners"
  | "moderation";

const ALERT_PRESETS = [
  "แจ้งเตือน: น้ำท่วมถนนสายแว้ง-โละจูด ริมแม่น้ำสุไหงโก-ลก รถเล็กเลี่ยงเส้นทาง (อัปเดต 14:20)",
  "แจ้งเตือน: การไฟฟ้าดับไฟซ่อมบำรุง ต.แว้ง เวลา 09:00-12:00 น.",
  "แจ้งเตือน: พายุฝนลมแรง โปรดเก็บป้ายโฆษณาและระวังต้นไม้หักโค่น",
];

export function AdminDashboard() {
  const {
    state,
    reviews,
    listings,
    authUser,
    questions,
    dataSource,
    deliveryGroups,
    pendingPartners,
    showToast,
    deleteReview,
    rejectPartner,
    approvePartner,
    deleteQuestion,
    resetAllDemoData,
    toggleBannerActive,
    updateBannerWeight,
    toggleReviewHidden,
    toggleEmergencyAlert,
    updateEmergencyAlert,

    toggleQuestionHidden,
  } = useKlaiBaan();

  const [activeSection, setActiveSection] =
    useState<AdminSectionId>("overview");
  const [alertDraft, setAlertDraft] = useState(state.emergencyAlert.message);
  const [severityDraft, setSeverityDraft] = useState<AlertSeverity>(
    state.emergencyAlert.severity,
  );
  const [inspectPartner, setInspectPartner] = useState<PendingPartner | null>(
    null,
  );
  const [activeBatchModal, setActiveBatchModal] =
    useState<BatchDeliveryGroup | null>(null);
  const [moderationTab, setModerationTab] = useState<"reviews" | "qa">(
    "reviews",
  );
  const [pendingDelete, setPendingDelete] = useState<{
    kind: "review" | "question";
    id: string;
  } | null>(null);

  useBodyScrollLock(Boolean(inspectPartner || activeBatchModal));

  useEffect(() => {
    setAlertDraft(state.emergencyAlert.message);
    setSeverityDraft(state.emergencyAlert.severity);
  }, [state.emergencyAlert.message, state.emergencyAlert.severity]);

  const onlineProvidersCount = useMemo(() => {
    const availableCount = listings.filter((item) => {
      return item.mode === "service" && item.isAvailable;
    }).length;

    if (dataSource === "supabase") {
      return availableCount;
    }

    return BASE_ONLINE_PROVIDERS_OFFSET + availableCount;
  }, [dataSource, listings]);

  const totalMarketOrders = useMemo(() => {
    let total = 0;
    for (const group of deliveryGroups) {
      total += group.orders.length;
    }

    return total;
  }, [deliveryGroups]);

  let jobsTodayCount = 14 + state.ownerJobCountOffset;
  if (dataSource === "supabase") {
    jobsTodayCount = listings.filter((item) => {
      return item.mode === "service";
    }).length;
  }

  let dataSourceLabel = "Mock Local";
  let dataSourceClass = cn(
    "inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs",
    "font-bold text-amber-800 ring-1 ring-amber-200",
  );
  let dataSourceDotClass = "h-2 w-2 rounded-full bg-amber-500";
  let syncSubtitle =
    "การเปลี่ยนแปลงทั้งหมดซิงก์กับหน้าชุมชนทันทีผ่านสถานะกลางและ localStorage";
  if (dataSource === "supabase") {
    dataSourceLabel = "Supabase Live";
    dataSourceClass = cn(
      "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5",
      "text-xs font-bold text-emerald-700 ring-1 ring-emerald-200",
    );
    dataSourceDotClass = "h-2 w-2 rounded-full bg-emerald-500";
    syncSubtitle =
      "เชื่อมต่อฐานข้อมูล Supabase PostgreSQL จริง • ทุกการเปลี่ยนแปลงบันทึกลง DB ทันที";
  }

  const navItems: Array<{
    id: AdminSectionId;
    label: string;
    badge: number | null;
  }> = [
    { id: "overview", label: "ภาพรวมทั้งหมด", badge: null },
    { id: "alert", label: "แจ้งเตือนฉุกเฉิน", badge: null },
    {
      id: "approvals",
      label: "คิวอนุมัติช่าง/ร้าน",
      badge: pendingPartners.length,
    },
    { id: "delivery", label: "สรุปรอบจัดส่ง", badge: totalMarketOrders },
    { id: "banners", label: "จัดการแบนเนอร์", badge: null },
    {
      id: "moderation",
      label: "ดูแลรีวิว & Q&A",
      badge: reviews.length + questions.length,
    },
  ];

  function renderNavIcon(id: AdminSectionId) {
    switch (id) {
      case "overview":
        return <LayoutDashboard className="h-4 w-4 shrink-0" />;
      case "alert":
        return <AlertTriangle className="h-4 w-4 shrink-0" />;
      case "approvals":
        return <UserCheck className="h-4 w-4 shrink-0" />;
      case "delivery":
        return <Package className="h-4 w-4 shrink-0" />;
      case "banners":
        return <Megaphone className="h-4 w-4 shrink-0" />;
      case "moderation":
        return <MessageSquareWarning className="h-4 w-4 shrink-0" />;
    }
  }

  function getSectionTitle(id: AdminSectionId): string {
    switch (id) {
      case "overview":
        return "แดชบอร์ดแอดมิน — ใกล้บ้าน (KlaiBaan)";
      case "alert":
        return "ควบคุมแถบแจ้งเตือนฉุกเฉิน";
      case "approvals":
        return "คิวอนุมัติช่างและร้านค้าใหม่";
      case "delivery":
        return "สรุปรอบจัดส่งตลาดชุมชน (Batch Delivery)";
      case "banners":
        return "จัดการแบนเนอร์โฆษณา (Weighted Random)";
      case "moderation":
        return "ตรวจสอบและดูแลรีวิว / คำถาม Q&A";
    }
  }

  function handleSaveAlert(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    updateEmergencyAlert(alertDraft, severityDraft);
  }

  async function handleCopyManifest(group: BatchDeliveryGroup) {
    const formatted = buildBatchDeliveryCopyText(group);

    try {
      await navigator.clipboard.writeText(formatted);

      showToast("คัดลอกใบส่งของสำหรับส่งเข้ากลุ่ม LINE แล้ว");
    } catch {
      showToast("ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกข้อความด้วยตนเอง");
    }
  }

  function getListingName(listingId: string): string {
    const found = listings.find((item) => {
      return item.id === listingId;
    });

    if (found) {
      return found.name;
    }

    return "รายการชุมชน";
  }

  const showAlert = activeSection === "overview" || activeSection === "alert";
  const showApprovals =
    activeSection === "overview" || activeSection === "approvals";
  const showDelivery =
    activeSection === "overview" || activeSection === "delivery";
  const showBanners =
    activeSection === "overview" || activeSection === "banners";
  const showModeration =
    activeSection === "overview" || activeSection === "moderation";

  let alertHeaderPillClass = cn(
    "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5",
    "text-xs font-bold text-emerald-700 ring-1 ring-emerald-200",
  );
  let alertHeaderDotClass = "h-2 w-2 rounded-full bg-emerald-500";
  let alertStatusLabel = "ปิดอยู่";
  let alertKpiIconWrapClass =
    "flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600";
  let alertKpiDotClass =
    "h-3 w-3 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]";
  let alertToggleTextWrapClass =
    "inline-flex items-center gap-1 text-xs font-semibold text-slate-500";
  let alertToggleDotClass = "h-2 w-2 rounded-full bg-slate-300";
  let alertToggleWord = "ปิด";
  let alertSwitchTrackClass =
    "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-slate-300 p-0.5 transition";
  let alertSwitchKnobClass =
    "inline-block h-6 w-6 translate-x-0 rounded-full bg-white shadow transition";

  if (state.emergencyAlert.isEnabled) {
    alertHeaderPillClass = cn(
      "inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs",
      "font-bold text-rose-700 ring-1 ring-rose-200",
    );
    alertHeaderDotClass = "h-2 w-2 rounded-full bg-rose-500";
    alertStatusLabel = "เปิดอยู่";
    alertKpiIconWrapClass =
      "flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-500";
    alertKpiDotClass =
      "h-3 w-3 rounded-full bg-rose-500 shadow-[0_0_0_3px_rgba(244,63,94,0.2)]";
    alertToggleTextWrapClass =
      "inline-flex items-center gap-1 text-xs font-bold text-emerald-700";
    alertToggleDotClass = "h-2 w-2 rounded-full bg-emerald-500";
    alertToggleWord = "เปิด";
    alertSwitchTrackClass =
      "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-teal-700 p-0.5 transition";
    alertSwitchKnobClass =
      "inline-block h-6 w-6 translate-x-5 rounded-full bg-white shadow transition";
  }

  let amberSeverityClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600";
  let redSeverityClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600";
  if (severityDraft === "amber") {
    amberSeverityClass =
      "rounded-lg border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900";
  } else {
    redSeverityClass =
      "rounded-lg border border-rose-400 bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-900";
  }

  let overviewRowGridClass = "grid grid-cols-1 gap-4";
  if (activeSection === "overview") {
    overviewRowGridClass = "grid grid-cols-1 gap-4 xl:grid-cols-2";
  }

  let reviewTabBtnClass = "rounded-full px-3 py-1 text-slate-500";
  let qaTabBtnClass = "rounded-full px-3 py-1 text-slate-500";
  if (moderationTab === "reviews") {
    reviewTabBtnClass =
      "rounded-full bg-white px-3 py-1 text-teal-800 shadow-sm";
  } else {
    qaTabBtnClass = "rounded-full bg-white px-3 py-1 text-teal-800 shadow-sm";
  }

  return (
    <div
      className={cn(
        "flex min-h-screen w-full flex-col bg-[#faf9f6]",
        "lg:flex-row",
      )}
    >
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="เมนูระบบแอดมิน"
        className={cn(
          "hidden w-[256px] shrink-0 flex-col border-r border-teal-900/20 bg-teal-800 text-white",
          "lg:sticky lg:top-0 lg:flex lg:h-screen",
        )}
      >
        <div className="flex items-center gap-3 border-b border-teal-700/80 px-5 py-5">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden",
              "rounded-xl bg-[#0d2420] shadow-sm ring-2 ring-emerald-300/35",
            )}
          >
            <HornbillLogoGraphic className="h-9 w-9" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold leading-tight">
              ระบบจัดการแอดมิน
            </p>
            <p className="truncate text-[11px] font-medium text-teal-200">
              ใกล้บ้าน (KlaiBaan) • อ.แว้ง
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;

            let desktopBtnClass = cn(
              "flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5",
              "text-left text-[13px] font-medium text-teal-50 transition hover:bg-teal-700/80",
            );
            let desktopBadgeClass =
              "rounded-full bg-teal-900/60 px-2 py-0.5 text-[10.5px] font-bold text-emerald-200";

            if (isActive) {
              desktopBtnClass = cn(
                "flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5",
                "text-left text-[13px] font-bold text-teal-900 shadow-sm transition",
              );
              desktopBadgeClass =
                "rounded-full bg-teal-100 px-2 py-0.5 text-[10.5px] font-bold text-teal-800";
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                }}
                className={desktopBtnClass}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {renderNavIcon(item.id)}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== null && (
                  <span className={desktopBadgeClass}>{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-teal-700/80 p-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-teal-900/40 p-2.5">
            <DefaultAvatar
              src={authUser?.avatarUrl}
              alt="แอดมินชุมชน"
              className="h-9 w-9 border-2 border-emerald-300/60"
              iconClassName="h-4 w-4"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {(() => {
                  if (
                    authUser &&
                    authUser.displayName &&
                    authUser.displayName.trim().length > 0
                  ) {
                    return authUser.displayName.trim();
                  }

                  if (authUser && authUser.email.length > 0) {
                    return authUser.email;
                  }

                  return "แอดมินชุมชน";
                })()}
              </p>
              <p className="truncate text-[10.5px] text-emerald-200">
                •{" "}
                {(() => {
                  if (authUser) {
                    return getRoleDisplayLabel(authUser.role);
                  }

                  return "ผู้ดูแลระบบ";
                })()}{" "}
                ประจำ อ.แว้ง
              </p>
            </div>
          </div>

          <Link
            href="/"
            className={cn(
              "flex min-h-[38px] w-full items-center justify-center gap-1.5 px-3 text-xs",
              "rounded-xl bg-white/10 font-bold text-white transition hover:bg-white/20",
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>กลับหน้าชุมชน</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              resetAllDemoData();
            }}
            className={cn(
              "flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-xl px-3",
              "text-[11.5px] font-medium text-teal-200 transition hover:bg-teal-700 hover:text-white",
            )}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>รีเซ็ตข้อมูลเดโม</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile & Tablet Solid Teal Header (matching Tablet mockup) */}
        <header
          className={cn(
            "sticky top-0 z-20 bg-teal-700 text-white shadow-sm",
            "lg:hidden",
          )}
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href="/"
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center",
                  "rounded-full bg-white/15 text-white transition hover:bg-white/25",
                )}
                aria-label="กลับหน้าชุมชน"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate text-[15px] font-extrabold leading-tight">
                  ระบบจัดการแอดมิน — ใกล้บ้าน
                </h1>
                <p className="text-[10.5px] text-teal-100">
                  อ.แว้ง จ.นราธิวาส (Admin Dashboard)
                </p>
              </div>
            </div>

            <DefaultAvatar
              src={authUser?.avatarUrl}
              alt="แอดมินชุมชน"
              className="h-8 w-8 border-2 border-white/80"
              iconClassName="h-4 w-4"
            />
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2.5">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;

              let mobileBtnClass = cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-teal-800/70",
                "px-3 py-1 text-[11.5px] font-medium text-teal-50",
              );
              let mobileBadgeClass =
                "rounded-full bg-teal-900/70 px-1.5 text-[10px] font-bold text-emerald-200";
              if (isActive) {
                mobileBtnClass = cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1",
                  "text-[11.5px] font-bold text-teal-800 shadow-sm",
                );
                mobileBadgeClass =
                  "rounded-full bg-teal-100 px-1.5 text-[10px] font-bold text-teal-800";
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                  }}
                  className={mobileBtnClass}
                >
                  <span>{item.label}</span>
                  {item.badge !== null && (
                    <span className={mobileBadgeClass}>{item.badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        {/* Desktop Top Content Header Bar */}
        <div className="hidden items-center justify-between gap-4 border-b border-slate-200/90 bg-white px-6 py-4 lg:flex">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              {getSectionTitle(activeSection)}
            </h1>
            <p className="text-xs text-slate-500">{syncSubtitle}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className={dataSourceClass}>
              <span className={dataSourceDotClass} />
              <span>{dataSourceLabel}</span>
            </span>
            <span className={alertHeaderPillClass}>
              <span className={alertHeaderDotClass} />
              <span>แจ้งเตือนฉุกเฉิน: {alertStatusLabel}</span>
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>ดูหน้าชุมชนจริง</span>
            </Link>
          </div>
        </div>

        {/* Workspace Content */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-4 p-4 md:p-5 lg:p-6">
          {/* 4-column KPI Grid */}
          <section
            aria-label="ภาพรวมวันนี้"
            className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4"
          >
            <div className="kb-card rounded-2xl p-3.5 md:p-4">
              <div className="flex items-start justify-between gap-1">
                <p className="text-xs font-bold text-slate-700 md:text-[13px]">
                  งานช่างวันนี้
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <Wrench className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1.5 text-[22px] font-extrabold leading-tight text-slate-900 md:text-2xl">
                {jobsTodayCount} งาน
              </p>
              <div className="mt-2 flex items-end justify-between gap-1">
                <span className="text-[11px] font-semibold text-emerald-700">
                  +12% จากเมื่อวาน
                </span>
                <Sparkline points={[6, 9, 8, 12, 11, 14]} />
              </div>
            </div>

            <div className="kb-card rounded-2xl p-3.5 md:p-4">
              <div className="flex items-start justify-between gap-1">
                <p className="text-xs font-bold text-slate-700 md:text-[13px]">
                  ช่างพร้อมรับ
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1.5 text-[22px] font-extrabold leading-tight text-slate-900 md:text-2xl">
                {onlineProvidersCount} คน
              </p>
              <div className="mt-2 flex items-end justify-between gap-1">
                <span className="text-[11px] font-semibold text-slate-500">
                  ออนไลน์พร้อมรับงาน
                </span>
                <Sparkline points={[3, 4, 3, 5, 4, 5]} />
              </div>
            </div>

            <div className="kb-card rounded-2xl p-3.5 md:p-4">
              <div className="flex items-start justify-between gap-1">
                <p className="text-xs font-bold text-slate-700 md:text-[13px]">
                  ออเดอร์ตลาด
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <ShoppingCart className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1.5 text-[22px] font-extrabold leading-tight text-slate-900 md:text-2xl">
                {totalMarketOrders} รายการ
              </p>
              <div className="mt-2 flex items-end justify-between gap-1">
                <span className="text-[11px] font-semibold text-slate-500">
                  รอบส่งเย็นนี้
                </span>
                <Sparkline points={[10, 14, 12, 18, 20, 24]} />
              </div>
            </div>

            <div className="kb-card rounded-2xl p-3.5 md:p-4">
              <div className="flex items-start justify-between gap-1">
                <p className="text-xs font-bold text-slate-700 md:text-[13px]">
                  แจ้งเหตุฉุกเฉิน
                </p>
                <span className={alertKpiIconWrapClass}>
                  <BellRing className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <p className="text-[20px] font-extrabold leading-tight text-slate-900 md:text-2xl">
                  {alertStatusLabel}
                </p>
                <span className={alertKpiDotClass} />
              </div>
              <p className="mt-2.5 text-[11px] font-medium text-slate-500">
                อัปเดตล่าสุด {state.emergencyAlert.updatedAtLabel}
              </p>
            </div>
          </section>

          {/* Emergency Alert Control */}
          {showAlert && (
            <section className="kb-card rounded-2xl p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14.5px] font-extrabold text-slate-900">
                  สวิตช์แจ้งเตือนด่วน (Emergency Alert)
                </h2>
                <div className="flex items-center gap-2">
                  <span className={alertToggleTextWrapClass}>
                    <span className={alertToggleDotClass} />
                    <span>{alertToggleWord}</span>
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.emergencyAlert.isEnabled}
                    aria-label="เปิดหรือปิดแถบแจ้งเตือนด่วนหน้าแรก"
                    onClick={() => {
                      toggleEmergencyAlert(!state.emergencyAlert.isEnabled);
                    }}
                    className={alertSwitchTrackClass}
                  >
                    <span className={alertSwitchKnobClass} />
                  </button>
                </div>
              </div>

              <form
                onSubmit={(event) => {
                  handleSaveAlert(event);
                }}
                className="mt-3 space-y-2.5"
              >
                <div className="relative flex items-center">
                  <AlertTriangle className="pointer-events-none absolute left-3 h-4 w-4 text-amber-500" />
                  <input
                    type="text"
                    value={alertDraft}
                    onChange={(event) => {
                      setAlertDraft(event.target.value);
                    }}
                    placeholder="พิมพ์ข้อความแจ้งเตือน เช่น น้ำท่วม / ไฟดับ..."
                    className="h-11 w-full rounded-xl border border-amber-200 bg-amber-50/70 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none md:text-[13px]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSeverityDraft("amber");
                      }}
                      className={amberSeverityClass}
                    >
                      สีเหลือง (เตือน)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSeverityDraft("red");
                      }}
                      className={redSeverityClass}
                    >
                      สีแดง (ฉุกเฉิน)
                    </button>

                    {ALERT_PRESETS.map((preset, index) => {
                      const labelNames = [
                        "ตัวอย่าง: น้ำท่วม",
                        "ตัวอย่าง: ไฟดับ",
                        "ตัวอย่าง: พายุฝน",
                      ];
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setAlertDraft(preset);
                            updateEmergencyAlert(preset, severityDraft);
                          }}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-800"
                        >
                          {labelNames[index]}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800"
                  >
                    บันทึกข้อความ
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Two-column middle row on Overview */}
          <div className={overviewRowGridClass}>
            {/* Approval Queue */}
            {showApprovals && (
              <section className="kb-card rounded-2xl p-4 md:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    อนุมัติร้านค้า/ช่างใหม่{" "}
                    <span className="font-semibold text-teal-700">
                      (รอตรวจ {pendingPartners.length} ราย)
                    </span>
                  </h2>
                </div>

                {pendingPartners.length === 0 && (
                  <div className="rounded-xl bg-emerald-50/70 p-6 text-center">
                    <ShieldCheck className="mx-auto h-7 w-7 text-emerald-600" />
                    <p className="mt-1.5 text-sm font-bold text-emerald-900">
                      อนุมัติครบทุกรายการแล้ว
                    </p>
                  </div>
                )}
                {pendingPartners.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {pendingPartners.map((partner) => {
                      const area = getAreaById(partner.areaId);
                      let verifyLabel = "รอเอกสารเพิ่มเติม";
                      if (partner.idCardVerified) {
                        verifyLabel = "ยืนยันบัตรแล้ว";
                      }
                      return (
                        <div
                          key={partner.id}
                          className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={partner.avatarUrl}
                              alt={partner.name}
                              className="h-10 w-10 shrink-0 rounded-full object-cover object-top ring-1 ring-slate-200"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-bold text-slate-900">
                                {partner.name} ({area.shortName})
                              </p>
                              <p className="text-[11.5px] text-slate-500">
                                {getCategoryById(partner.categoryId).label} •{" "}
                                {verifyLabel}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                approvePartner(partner.id);
                              }}
                              className="min-h-[34px] rounded-lg bg-teal-700 px-3.5 text-xs font-bold text-white transition hover:bg-teal-800"
                            >
                              อนุมัติ
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectPartner(partner);
                              }}
                              className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              ตรวจสอบ
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Batch Delivery Summary */}
            {showDelivery && (
              <section className="kb-card rounded-2xl p-4 md:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    สรุปรอบจัดส่งตลาดชุมชน (Batch Delivery)
                  </h2>
                  <Link
                    href="/partner/dashboard/orders"
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
                  >
                    <Package className="h-3.5 w-3.5" />
                    <span>จัดการออเดอร์ทั้งหมดแบบเรียลไทม์ →</span>
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {deliveryGroups.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                      <Package className="mx-auto h-7 w-7 text-slate-400" />
                      <p className="mt-1.5 text-sm font-bold text-slate-700">
                        ยังไม่มีออเดอร์ตลาดชุมชนวันนี้
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        เมื่อลูกค้ายืนยันคำสั่งซื้อจาก /market/checkout
                        ยอดจะรวมแสดงที่นี่ทันที
                      </p>
                    </div>
                  )}
                  {deliveryGroups.map((group) => {
                    const area = getAreaById(group.areaId);
                    return (
                      <div
                        key={group.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Package className="h-4 w-4 shrink-0 text-amber-700" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-bold text-slate-900">
                              {group.slotLabel} ({area.shortName}) •{" "}
                              {group.orders.length} ออเดอร์
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {group.riderName}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveBatchModal(group);
                          }}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700"
                        >
                          ดูใบส่งของ
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Two-column bottom row on Overview */}
          <div className={overviewRowGridClass}>
            {/* Banner Management */}
            {showBanners && (
              <section className="kb-card rounded-2xl p-4 md:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Megaphone className="h-4 w-4 text-teal-700" />
                    <h2 className="text-[14.5px] font-extrabold text-slate-900">
                      จัดการแบนเนอร์โฆษณา
                    </h2>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    ค่าน้ำหนักสูง = โอกาสแสดงก่อนสูงขึ้น
                  </span>
                </div>

                <div className="space-y-2.5">
                  {state.banners.map((banner) => {
                    let bannerToggleClass =
                      "shrink-0 rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600";
                    let bannerToggleLabel = "ปิดไว้";
                    if (banner.isActive) {
                      bannerToggleClass =
                        "shrink-0 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800";
                      bannerToggleLabel = "แสดงอยู่";
                    }
                    return (
                      <div
                        key={banner.id}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                      >
                        <img
                          src={banner.imageUrl}
                          alt={banner.title}
                          className="h-14 w-20 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-slate-900">
                            {banner.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {banner.sponsorName}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-slate-600">
                              น้ำหนัก:
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                updateBannerWeight(
                                  banner.id,
                                  banner.weight - 1,
                                );
                              }}
                              className="h-6 w-6 rounded border border-slate-200 bg-white text-xs font-bold leading-none text-slate-700"
                            >
                              -
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-bold text-teal-800">
                              {banner.weight}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                updateBannerWeight(
                                  banner.id,
                                  banner.weight + 1,
                                );
                              }}
                              className="h-6 w-6 rounded border border-slate-200 bg-white text-xs font-bold leading-none text-slate-700"
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            toggleBannerActive(banner.id);
                          }}
                          className={bannerToggleClass}
                        >
                          {bannerToggleLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Review & Q&A Moderation */}
            {showModeration && (
              <section className="kb-card rounded-2xl p-4 md:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    จัดการรีวิว & คำถามล่าสุด
                  </h2>
                  <div className="flex rounded-full bg-slate-100 p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setModerationTab("reviews");
                      }}
                      className={reviewTabBtnClass}
                    >
                      รีวิว ({reviews.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModerationTab("qa");
                      }}
                      className={qaTabBtnClass}
                    >
                      ถาม-ตอบ ({questions.length})
                    </button>
                  </div>
                </div>

                {moderationTab === "reviews" && (
                  <div className="divide-y divide-slate-100">
                    {reviews.map((review) => {
                      let rowClass =
                        "flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0";
                      let hiddenPrefix = "";
                      let toggleLabel = "ซ่อน";
                      if (review.isHidden) {
                        rowClass =
                          "flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0 opacity-55";
                        hiddenPrefix = "[ซ่อนจากหน้าแอป] ";
                        toggleLabel = "แสดง";
                      }
                      return (
                        <div key={review.id} className={rowClass}>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {getListingName(review.listingId)} ←{" "}
                              {review.authorName}{" "}
                              <span className="inline-flex items-center gap-0.5 text-amber-600">
                                (
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {review.rating.toFixed(1)})
                              </span>
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[11.5px] text-slate-600">
                              {hiddenPrefix}
                              {review.comment}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                toggleReviewHidden(review.id);
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {review.isHidden && (
                                <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                              {!review.isHidden && (
                                <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                              )}
                              <span>{toggleLabel}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPendingDelete({
                                  kind: "review",
                                  id: review.id,
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                              aria-label="ลบรีวิว"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {moderationTab === "qa" && (
                  <div className="divide-y divide-slate-100">
                    {questions.map((question) => {
                      let rowClass =
                        "flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0";
                      let hiddenPrefix = "";
                      let toggleLabel = "ซ่อน";
                      if (question.isHidden) {
                        rowClass =
                          "flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0 opacity-55";
                        hiddenPrefix = "[ซ่อนจากหน้าแอป] ";
                        toggleLabel = "แสดง";
                      }
                      return (
                        <div key={question.id} className={rowClass}>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {getListingName(question.listingId)} •{" "}
                              {question.authorName}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[11.5px] text-slate-600">
                              {hiddenPrefix}
                              {question.message}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                toggleQuestionHidden(question.id);
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {question.isHidden && (
                                <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                              {!question.isHidden && (
                                <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                              )}
                              <span>{toggleLabel}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPendingDelete({
                                  kind: "question",
                                  id: question.id,
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                              aria-label="ลบคำถาม"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Mobile/Tablet reset footer */}
          <div className="flex items-center justify-between gap-2 pt-2 lg:hidden">
            <Link
              href="/"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              ← กลับไปดูผลลัพธ์หน้าแรก
            </Link>
            <button
              type="button"
              onClick={() => {
                resetAllDemoData();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ตข้อมูลเดโม</span>
            </button>
          </div>
        </main>
      </div>

      {/* Inspect Pending Partner Modal */}
      {inspectPartner && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-black/60 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตรวจสอบข้อมูลผู้สมัครใหม่
              </h3>
              <button
                type="button"
                onClick={() => {
                  setInspectPartner(null);
                }}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-xs [-webkit-overflow-scrolling:touch]">
              <div className="flex items-center gap-3">
                <img
                  src={inspectPartner.avatarUrl}
                  alt={inspectPartner.name}
                  className="h-14 w-14 rounded-xl object-cover object-top ring-1 ring-slate-200"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {inspectPartner.name}
                  </p>
                  <p className="text-slate-600">
                    {getCategoryById(inspectPartner.categoryId).label} •{" "}
                    {getAreaById(inspectPartner.areaId).shortName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    ส่งคำขอ: {formatThaiTimeLabel(inspectPartner.submittedAt)}
                  </p>
                </div>
              </div>

              <div className="space-y-1 rounded-xl bg-slate-50 p-3">
                <p>
                  <strong>เบอร์โทร:</strong> {inspectPartner.phone}
                </p>
                <p>
                  <strong>LINE ID:</strong> {inspectPartner.lineId}
                </p>
                <p>
                  <strong>ราคาเริ่มต้น:</strong> {inspectPartner.priceUnitLabel}{" "}
                  {inspectPartner.startingPrice}.-
                </p>
                {inspectPartner.deliverySlot && (
                  <p>
                    <strong>รอบจัดส่ง:</strong> {inspectPartner.deliverySlot}
                  </p>
                )}
                <p>
                  <strong>เอกสารบัตรประชาชน:</strong>{" "}
                  {inspectPartner.idCardVerified && (
                    <span className="font-bold text-emerald-700">
                      ตรวจสอบผ่านแล้ว ✓
                    </span>
                  )}
                  {!inspectPartner.idCardVerified && (
                    <span className="font-bold text-amber-700">
                      รอส่งเอกสารเพิ่มเติม
                    </span>
                  )}
                </p>
                <p className="pt-1 text-slate-600">
                  <strong>หมายเหตุ:</strong> {inspectPartner.note}
                </p>
                {Array.isArray(inspectPartner.samplePhotos) &&
                  inspectPartner.samplePhotos.length > 0 && (
                    <div className="pt-2">
                      <p className="mb-1.5 font-bold text-slate-700">
                        รูปโปรไฟล์ / ผลงานที่แนบมา:
                      </p>
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {inspectPartner.samplePhotos.map((photoUrl, index) => {
                          return (
                            <img
                              key={`${inspectPartner.id}-photo-${index}`}
                              src={photoUrl}
                              alt={`รูปแนบที่ ${index + 1}`}
                              className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    rejectPartner(inspectPartner.id);
                    setInspectPartner(null);
                  }}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 font-bold text-slate-700 hover:bg-slate-50"
                >
                  ขอเอกสารเพิ่ม
                </button>
                <button
                  type="button"
                  onClick={() => {
                    approvePartner(inspectPartner.id);
                    setInspectPartner(null);
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-teal-700 px-3 font-bold text-white hover:bg-teal-800"
                >
                  <Check className="h-4 w-4" />
                  <span>อนุมัติทันที</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch Delivery Manifest Modal */}
      {activeBatchModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-black/60 p-4"
        >
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  ใบส่งของ {activeBatchModal.slotLabel} (
                  {getAreaById(activeBatchModal.areaId).shortName})
                </h3>
                <p className="text-[11px] text-slate-500">
                  ผู้ส่ง: {activeBatchModal.riderName} •{" "}
                  {activeBatchModal.orders.length} ออเดอร์
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveBatchModal(null);
                }}
                aria-label="ปิดใบส่งของ"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto overscroll-contain p-4 [-webkit-overflow-scrolling:touch] sm:grid-cols-2">
              {activeBatchModal.orders.map((order, index) => {
                let paymentBadgeClass =
                  "shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800";
                let paymentBadgeLabel = "โอนแล้ว";
                if (order.isCod) {
                  paymentBadgeClass =
                    "shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800";
                  paymentBadgeLabel = `COD ${order.totalPrice}.-`;
                }
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-slate-900">
                        {index + 1}. {order.customerName}
                      </span>
                      <span className={paymentBadgeClass}>
                        {paymentBadgeLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {order.houseAddress} • โทร {order.phone}
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-medium text-teal-800">
                      {order.shopName}: {order.itemsSummary}
                    </p>
                    {order.note && (
                      <p className="mt-0.5 text-[10.5px] text-amber-700">
                        หมายเหตุ: {order.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-100 bg-white p-3">
              <button
                type="button"
                onClick={() => {
                  void handleCopyManifest(activeBatchModal);
                }}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-bold text-white transition hover:bg-teal-800"
              >
                <ClipboardCopy className="h-4 w-4" />
                <span>คัดลอกใบส่งของสำหรับส่งเข้า LINE กลุ่ม</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={pendingDelete !== null}
        title="ยืนยันการลบรายการ"
        description="เมื่อลบแล้วจะไม่สามารถกู้คืนข้อมูลนี้ได้ คุณต้องการลบรายการนี้ใช่หรือไม่?"
        confirmLabel="ยืนยันลบ"
        cancelLabel="ยกเลิก"
        variant="danger"
        onCancel={() => {
          setPendingDelete(null);
        }}
        onConfirm={() => {
          if (!pendingDelete) {
            return;
          }

          if (pendingDelete.kind === "review") {
            deleteReview(pendingDelete.id);
          } else {
            deleteQuestion(pendingDelete.id);
          }

          setPendingDelete(null);
        }}
      />
    </div>
  );
}
