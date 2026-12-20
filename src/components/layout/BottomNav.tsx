"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, Home, LogIn, Store, User, Wrench } from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { buildHomeUrl, parseFeedModeParam } from "@/lib/queryParams";
import type { FeedMode } from "@/types/klaibaan";

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authUser, setActiveMode, setSelectedCategory, unreadNotificationCount } =
    useKlaiBaan();

  if (
    pathname.startsWith("/listings/") ||
    pathname.startsWith("/service/") ||
    pathname.startsWith("/market/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/partner/")
  ) {
    return null;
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
      return "text-[#0d9488] font-bold";
    }
    return "text-slate-500 hover:text-[#0d9488]";
  }

  function getStrokeWidth(isActive: boolean): number {
    if (isActive) {
      return 2.4;
    }
    return 1.9;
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
    <nav
      aria-label="เมนูหลัก"
      className="sticky bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md"
    >
      <div className={gridColsClass}>
        <button
          type="button"
          onClick={() => {
            handleModeNavigate("all");
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${getTabClass(isAllActive)}`}
        >
          {isAllActive && (
            <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#0d9488]" />
          )}
          <Home className="h-5 w-5" strokeWidth={getStrokeWidth(isAllActive)} />
          <span>หน้าแรก</span>
        </button>

        <button
          type="button"
          onClick={() => {
            handleModeNavigate("market");
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${getTabClass(isMarketActive)}`}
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

        <button
          type="button"
          onClick={() => {
            handleModeNavigate("service");
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${getTabClass(isServiceActive)}`}
        >
          {isServiceActive && (
            <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#0d9488]" />
          )}
          <Wrench
            className="h-5 w-5"
            strokeWidth={getStrokeWidth(isServiceActive)}
          />
          <span>หาช่าง</span>
        </button>

        {!authUser && (
          <Link
            href="/login"
            className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold text-[#0d9488] transition hover:text-[#0f766e]"
          >
            <LogIn className="h-5 w-5" strokeWidth={2.1} />
            <span>เข้าสู่ระบบ</span>
          </Link>
        )}

        {authUser && (
          <>
            <Link
              href="/notifications"
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${getTabClass(isNotifActive)}`}
            >
              {isNotifActive && (
                <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#0d9488]" />
              )}
              <span className="relative inline-flex">
                <Bell
                  className="h-5 w-5"
                  strokeWidth={getStrokeWidth(isNotifActive)}
                />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadNotificationCount}
                  </span>
                )}
              </span>
              <span>แจ้งเตือน</span>
            </Link>

            <Link
              href="/profile"
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition ${getTabClass(isProfileActive)}`}
            >
              {isProfileActive && (
                <span className="absolute -top-1.5 h-0.5 w-8 rounded-full bg-[#0d9488]" />
              )}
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
