"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { FeedMode } from "@/types/klaibaan";

import {
  Bell,
  Home,
  User,
  LogIn,
  Store,
  Wrench,
  ShieldCheck,
} from "lucide-react";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { cn } from "@/lib/utils";
import { buildHomeUrl, parseFeedModeParam } from "@/lib/queryParams";

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    authUser,
    listings,
    pendingPartners,
    setActiveMode,
    setSelectedCategory,
    unreadNotificationCount,
  } = useKlaiBaan();

  if (
    pathname.startsWith("/listings/") ||
    pathname.startsWith("/service/") ||
    pathname.startsWith("/market/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/partner/")
  ) {
    return null;
  }

  let isAdminUser = false;
  let isPartnerMode = false;
  if (authUser) {
    const hasApprovedListing = listings.some((item) => {
      return item.ownerId === authUser.id;
    });
    const hasPendingListing = pendingPartners.some((item) => {
      return item.ownerId === authUser.id;
    });
    isAdminUser = authUser.role === "admin";
    isPartnerMode =
      !isAdminUser &&
      (authUser.role === "partner" || hasApprovedListing || hasPendingListing);
  }

  const isHomeRoute = pathname === "/";
  const activeMode: FeedMode =
    parseFeedModeParam(searchParams.get("mode")) ?? "all";

  const isAllActive = isHomeRoute && activeMode === "all";
  const isMarketActive = isHomeRoute && activeMode === "market";
  const isServiceActive = isHomeRoute && activeMode === "service";
  const isNotifActive = pathname.startsWith("/notifications");
  const isProfileActive = pathname.startsWith("/profile");

  function handleModeNavigate(mode: FeedMode) {
    setActiveMode(mode);
    setSelectedCategory(null);
    const nextUrl = buildHomeUrl({
      mode,
      area: "all",
      category: null,
      onlyAvailable: false,
      query: "",
    });
    router.push(nextUrl, { scroll: false });
  }

  function getTabClass(isActive: boolean): string {
    if (isActive) {
      if (isAdminUser) {
        return "text-slate-900 font-bold";
      }

      if (isPartnerMode) {
        return "text-[#ea580c] font-bold";
      }

      return "text-[#0d9488] font-bold";
    }

    if (isPartnerMode) {
      return "text-slate-500 hover:text-[#ea580c]";
    }

    return "text-slate-500 hover:text-[#0d9488]";
  }

  function getStrokeWidth(isActive: boolean): number {
    if (isActive) {
      return 2.4;
    }

    return 1.9;
  }

  let activeBarClass = "absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#0d9488]";
  let navSurfaceClass =
    "sticky bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md";

  if (isAdminUser) {
    activeBarClass = "absolute -top-1.5 h-0.5 w-8 rounded-full bg-slate-900";
    navSurfaceClass =
      "sticky bottom-0 z-30 border-t border-slate-300/90 bg-white/95 backdrop-blur-md";
  } else if (isPartnerMode) {
    activeBarClass = "absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#f97316]";
    navSurfaceClass =
      "sticky bottom-0 z-30 border-t border-orange-200/90 bg-[#fffaf5]/95 backdrop-blur-md";
  }

  let marketIconClass = "h-5 w-5";
  let marketLabelClass = "";
  if (isMarketActive) {
    marketIconClass = "h-5 w-5 text-[#f97316]";
    marketLabelClass = "text-[#f97316]";
  }

  let gridColsClass = "grid grid-cols-4 px-1 pb-2 pt-1.5";
  if (authUser) {
    gridColsClass = "grid grid-cols-5 px-1 pb-2 pt-1.5";
  }

  return (
    <nav aria-label="เมนูหลัก" className={navSurfaceClass}>
      <div className={gridColsClass}>
        <button
          type="button"
          onClick={() => {
            handleModeNavigate("all");
          }}
          className={cn(
            "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition",
            getTabClass(isAllActive),
          )}
        >
          {isAllActive && <span className={activeBarClass} />}
          <Home className="h-5 w-5" strokeWidth={getStrokeWidth(isAllActive)} />
          <span>หน้าแรก</span>
        </button>

        {!isAdminUser && (
          <button
            type="button"
            onClick={() => {
              handleModeNavigate("market");
            }}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition",
              getTabClass(isMarketActive),
            )}
          >
            {isMarketActive && (
              <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#f97316]" />
            )}
            <Store
              className={marketIconClass}
              strokeWidth={getStrokeWidth(isMarketActive)}
            />
            <span className={marketLabelClass}>ตลาด</span>
          </button>
        )}

        {isAdminUser && (
          <Link
            href="/partner/dashboard"
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px]",
              "rounded-xl font-semibold text-[#ea580c] transition hover:bg-orange-50",
            )}
          >
            <Store className="h-5 w-5" strokeWidth={2} />
            <span>ร้านค้า</span>
          </Link>
        )}

        {!isPartnerMode && !isAdminUser && (
          <button
            type="button"
            onClick={() => {
              handleModeNavigate("service");
            }}
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition",
              getTabClass(isServiceActive),
            )}
          >
            {isServiceActive && <span className={activeBarClass} />}
            <Wrench
              className="h-5 w-5"
              strokeWidth={getStrokeWidth(isServiceActive)}
            />
            <span>หาช่าง</span>
          </button>
        )}

        {isPartnerMode && (
          <Link
            href="/partner/dashboard"
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1",
              "text-[11px] font-bold text-[#c2410c] transition hover:bg-orange-50",
            )}
          >
            <span className="flex h-6 w-10 items-center justify-center rounded-full bg-orange-100 text-[#ea580c]">
              <Store className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span>ร้านค้า</span>
          </Link>
        )}

        {isAdminUser && (
          <Link
            href="/admin"
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1",
              "text-[11px] font-bold text-slate-900 transition hover:bg-slate-100",
            )}
          >
            <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
            <span>แอดมิน</span>
          </Link>
        )}

        {!authUser && (
          <Link
            href="/login"
            className={cn(
              "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1",
              "text-[11px] font-semibold text-[#0d9488] transition hover:text-[#0f766e]",
            )}
          >
            <LogIn className="h-5 w-5" strokeWidth={2.1} />
            <span>เข้าสู่ระบบ</span>
          </Link>
        )}

        {authUser && (
          <>
            <Link
              href="/notifications"
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition",
                getTabClass(isNotifActive),
              )}
            >
              {isNotifActive && <span className={activeBarClass} />}
              <span className="relative inline-flex">
                <Bell
                  className="h-5 w-5"
                  strokeWidth={getStrokeWidth(isNotifActive)}
                />
                {unreadNotificationCount > 0 && (
                  <span
                    className={cn(
                      "absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center",
                      "rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white",
                    )}
                  >
                    {unreadNotificationCount}
                  </span>
                )}
              </span>
              <span>แจ้งเตือน</span>
            </Link>

            <Link
              href="/profile"
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition",
                getTabClass(isProfileActive),
              )}
            >
              {isProfileActive && <span className={activeBarClass} />}
              <User
                className="h-5 w-5"
                strokeWidth={getStrokeWidth(isProfileActive)}
              />
              <span>โปรไฟล์</span>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
