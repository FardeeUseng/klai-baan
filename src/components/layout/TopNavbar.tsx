"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ClipboardList,
  Home,
  LogIn,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { NotificationDropdown } from "@/components/layout/NotificationDropdown";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import {
  FlyingHornbillSilhouette,
  HornbillIcon,
} from "@/components/ui/HornbillIcon";
import { getRoleDisplayLabel } from "@/lib/auth";
import {
  buildHomeUrl,
  parseAreaListParam,
  parseCategoryListParam,
  parseFeedModeParam,
  parseOnlyAvailableParam,
} from "@/lib/queryParams";
import type { FeedMode, SubDistrictId } from "@/types/klaibaan";

type NavAccent = "teal" | "orange";

export function TopNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    state,
    areas,
    listings,
    pendingPartners,
    authUser,
    setSelectedArea,
    setActiveMode,
    setSelectedCategory,
  } = useKlaiBaan();

  const isHome = pathname === "/";
  const isDetailRoute =
    pathname.startsWith("/service/") ||
    pathname.startsWith("/market/") ||
    pathname.startsWith("/listings/");
  const urlMode = parseFeedModeParam(searchParams.get("mode"));
  const rawAreaParam = searchParams.get("area");
  const urlAreas = parseAreaListParam(rawAreaParam);
  const urlCategories = parseCategoryListParam(searchParams.get("cat"));
  const urlOnlyAvailable = parseOnlyAvailableParam(searchParams.get("avail"));
  const urlQuery = searchParams.get("q") ?? "";

  const activeMode: FeedMode = urlMode ?? "all";
  let selectedAreaValue: string = state.preferences.selectedArea;
  if (rawAreaParam !== null) {
    if (urlAreas.length === 0) {
      selectedAreaValue = "all";
    } else if (urlAreas.length === 1) {
      selectedAreaValue = urlAreas[0];
    } else {
      selectedAreaValue = "__multi__";
    }
  }
  const hasMultiAreas = urlAreas.length > 1;
  const onlyAvailable = urlOnlyAvailable ?? false;

  const [draftQuery, setDraftQuery] = useState(urlQuery);

  useEffect(() => {
    setDraftQuery(urlQuery);
  }, [urlQuery]);

  const isAllTab = isHome || isDetailRoute;
  const isRegister = pathname.startsWith("/partner/register");
  const isPartnerDashboard = pathname.startsWith("/partner/dashboard");
  const isAdmin = pathname.startsWith("/admin");

  let isRegisteredPartner = false;
  let isAdminUser = false;
  let isPartnerMode = false;
  let canManageShop = false;
  let roleBadgeClass =
    "rounded-full bg-[#0d9488] px-1.5 py-0.5 text-[9.5px] font-bold text-white xl:hidden";
  let roleTextClass = "block text-[9.5px] font-extrabold text-[#0f766e]";
  let topStripClass =
    "h-[3px] w-full bg-gradient-to-r from-[#0f766e] via-[#10b981] to-[#14b8a6]";
  let headerSurfaceClass =
    "relative border-b border-teal-100/90 bg-white/95 shadow-[0_8px_28px_rgba(15,118,110,0.07)] backdrop-blur-xl";
  let profilePillClass =
    "flex shrink-0 items-center gap-2 rounded-full border border-teal-200/80 bg-gradient-to-r from-emerald-50/90 to-white py-1 pl-1 pr-2.5 shadow-xs transition hover:border-[#0d9488]/60 hover:shadow-sm xl:pr-3";
  let modeChipLabel = "";
  let modeChipClass = "";

  if (authUser) {
    const hasApprovedListing = listings.some((item) => {
      return item.ownerId === authUser.id;
    });
    const hasPendingListing = pendingPartners.some((item) => {
      return item.ownerId === authUser.id;
    });
    isRegisteredPartner = hasApprovedListing || hasPendingListing;
    isAdminUser = authUser.role === "admin";
    isPartnerMode =
      !isAdminUser && (authUser.role === "partner" || isRegisteredPartner);
    canManageShop = isPartnerMode || isAdminUser;

    if (isAdminUser) {
      roleBadgeClass =
        "rounded-full bg-slate-900 px-1.5 py-0.5 text-[9.5px] font-bold text-white xl:hidden";
      roleTextClass = "block text-[9.5px] font-extrabold text-slate-800";
      topStripClass =
        "h-[4px] w-full bg-gradient-to-r from-slate-900 via-[#0f766e] to-[#10b981]";
      headerSurfaceClass =
        "relative border-b border-slate-300/90 bg-white/95 shadow-[0_8px_28px_rgba(15,23,42,0.09)] backdrop-blur-xl";
      profilePillClass =
        "flex shrink-0 items-center gap-2 rounded-full border border-slate-300 bg-slate-100/90 py-1 pl-1 pr-2.5 shadow-xs transition hover:border-slate-500 hover:shadow-sm xl:pr-3";
      modeChipLabel = "โหมดผู้ดูแล";
      modeChipClass =
        "hidden rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white lg:inline-flex";
    } else if (isPartnerMode) {
      roleBadgeClass =
        "rounded-full bg-[#f97316] px-1.5 py-0.5 text-[9.5px] font-bold text-white xl:hidden";
      roleTextClass = "block text-[9.5px] font-extrabold text-[#ea580c]";
      topStripClass =
        "h-[4px] w-full bg-gradient-to-r from-[#c2410c] via-[#f97316] to-[#fbbf24]";
      headerSurfaceClass =
        "relative border-b border-orange-200/90 bg-[#fffaf5]/95 shadow-[0_8px_28px_rgba(234,88,12,0.09)] backdrop-blur-xl";
      profilePillClass =
        "flex shrink-0 items-center gap-2 rounded-full border border-orange-200 bg-orange-50/90 py-1 pl-1 pr-2.5 shadow-xs transition hover:border-[#f97316]/70 hover:shadow-sm xl:pr-3";
      modeChipLabel = "โหมดร้านค้า";
      modeChipClass =
        "hidden rounded-full border border-orange-200 bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-[#c2410c] lg:inline-flex";
    }
  }

  let userDisplayLabel = "";
  if (authUser) {
    if (authUser.displayName && authUser.displayName.trim().length > 0) {
      userDisplayLabel = authUser.displayName.trim();
    } else {
      userDisplayLabel = authUser.email;
    }
  }

  function handleHomeClick() {
    setActiveMode("all");
    setSelectedCategory(null);
    setDraftQuery("");
    router.push("/", { scroll: false });
  }

  function handleAreaChange(nextValue: string) {
    if (nextValue === "__multi__") {
      return;
    }
    const nextArea = nextValue as SubDistrictId;
    setSelectedArea(nextArea);
    if (!isHome) {
      return;
    }
    let nextAreas: Exclude<SubDistrictId, "all">[] = [];
    if (nextArea !== "all") {
      nextAreas = [nextArea];
    }
    const nextUrl = buildHomeUrl({
      mode: activeMode,
      areas: nextAreas,
      categories: urlCategories,
      onlyAvailable,
      query: draftQuery,
    });
    router.push(nextUrl, { scroll: false });
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let targetMode: FeedMode = "all";
    let targetCategories = urlCategories;
    let targetOnlyAvailable = false;
    let targetAreas = urlAreas;
    if (isHome) {
      targetMode = activeMode;
      targetOnlyAvailable = onlyAvailable;
    } else {
      targetCategories = [];
      if (rawAreaParam === null && state.preferences.selectedArea !== "all") {
        targetAreas = [state.preferences.selectedArea];
      }
    }
    const nextUrl = buildHomeUrl({
      mode: targetMode,
      areas: targetAreas,
      categories: targetCategories,
      onlyAvailable: targetOnlyAvailable,
      query: draftQuery,
    });
    router.push(nextUrl, { scroll: false });
  }

  function getNavPillClass(isActive: boolean, accent: NavAccent): string {
    const base =
      "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[13px] transition-all lg:px-3";
    if (isActive) {
      if (accent === "orange") {
        return `${base} bg-gradient-to-r from-[#f97316] to-[#ea580c] font-bold text-white shadow-[0_4px_12px_rgba(249,115,22,0.28)]`;
      }
      return `${base} bg-white font-bold text-[#0f766e] shadow-[0_2px_10px_rgba(15,118,110,0.12)] ring-1 ring-teal-200/80`;
    }
    if (accent === "orange") {
      return `${base} font-semibold text-slate-600 hover:bg-orange-50 hover:text-[#ea580c]`;
    }
    return `${base} font-semibold text-slate-600 hover:bg-white/85 hover:text-[#0d9488]`;
  }

  function getNavIconClass(isActive: boolean, accent: NavAccent): string {
    const base = "hidden h-3.5 w-3.5 shrink-0 lg:block";
    if (isActive) {
      if (accent === "orange") {
        return `${base} text-white`;
      }
      return `${base} text-[#0d9488]`;
    }
    return `${base} opacity-75`;
  }

  const isPartnerOrders = pathname.startsWith("/partner/dashboard/orders");
  const isPartnerDashboardOnly = isPartnerDashboard && !isPartnerOrders;

  return (
    <header className="sticky top-0 z-40 hidden md:block">
      {/* Role-aware top signature strip */}
      <div className={topStripClass} />

      <div className={headerSurfaceClass}>
        {/* Ambient Hala-Bala Waeng tint & subtle flying hornbill silhouettes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_left,_rgba(16,185,129,0.10),_transparent_38%),radial-gradient(ellipse_at_right,_rgba(249,115,22,0.10),_transparent_40%)]"
        >
          <FlyingHornbillSilhouette className="absolute -top-0.5 right-3 h-8 w-[84px] -rotate-6 text-[#ea580c]/[0.09]" />
          <FlyingHornbillSilhouette className="absolute bottom-0 left-[215px] hidden h-7 w-[72px] rotate-3 text-[#0d9488]/[0.09] 2xl:block" />
        </div>

        <div className="relative mx-auto flex h-[70px] max-w-[1440px] items-center justify-between gap-2.5 px-4 lg:gap-3 lg:px-6">
          {/* Brand with Hornbill emblem + Area selector */}
          <div className="flex min-w-0 shrink-0 items-center gap-2.5 lg:gap-3">
            <Link
              href="/"
              onClick={(event) => {
                event.preventDefault();
                handleHomeClick();
              }}
              className="group flex shrink-0 items-center gap-2.5"
            >
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-[0_6px_16px_rgba(13,148,136,0.24)] ring-2 ring-teal-500/20 transition group-hover:scale-105 group-hover:ring-[#f97316]/40">
                <img
                  src="/images/hornbill-icon.png"
                  alt="โลโก้นกเงือก ใกล้บ้าน อ.แว้ง"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[16px] font-extrabold tracking-tight text-slate-900">
                    ใกล้บ้าน
                  </span>
                  {modeChipLabel.length > 0 && (
                    <span className={modeChipClass}>{modeChipLabel}</span>
                  )}
                  {modeChipLabel.length === 0 && (
                    <span className="hidden rounded-full bg-teal-50 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-[#0f766e] ring-1 ring-teal-200/70 2xl:inline-block">
                      KlaiBaan
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-[#ea580c]">
                  <HornbillIcon className="h-3.5 w-3.5 shrink-0 text-[#f97316]" />
                  <span>อ.แว้ง • ดินแดนนกเงือก</span>
                </p>
              </div>
            </Link>

            <label className="relative hidden max-w-[168px] items-center rounded-full border border-teal-200/80 bg-emerald-50/60 py-1.5 pl-2.5 pr-6 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-emerald-50 lg:inline-flex xl:max-w-[186px]">
              <span className="mr-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#0d9488] shadow-xs">
                <MapPin className="h-3 w-3" />
              </span>
              <span className="sr-only">เลือกตำบล/พื้นที่</span>
              <select
                value={selectedAreaValue}
                onChange={(event) => {
                  handleAreaChange(event.target.value);
                }}
                className="w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-1 text-[12px] font-bold text-slate-800 focus:outline-none"
              >
                {hasMultiAreas && (
                  <option value="__multi__">
                    เลือก {urlAreas.length} ตำบล
                  </option>
                )}
                {areas.map((area) => {
                  return (
                    <option key={area.id} value={area.id}>
                      {area.shortName}
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-teal-700" />
            </label>
          </div>

          {/* Center search bar (xl+) */}
          <form
            onSubmit={(event) => {
              handleSearchSubmit(event);
            }}
            className="hidden min-w-[190px] max-w-[330px] flex-1 items-center rounded-full border border-slate-200/90 bg-[#f8faf9] p-1 pl-3.5 shadow-inner transition focus-within:border-[#0d9488] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.12)] hover:border-teal-300/80 xl:flex"
          >
            <Search className="mr-2 h-4 w-4 shrink-0 text-[#0d9488]" />
            <input
              type="search"
              value={draftQuery}
              onChange={(event) => {
                const nextVal = event.target.value;
                setDraftQuery(nextVal);
                if (nextVal.length === 0 && isHome) {
                  const nextUrl = buildHomeUrl({
                    mode: activeMode,
                    areas: urlAreas,
                    categories: urlCategories,
                    onlyAvailable,
                    query: "",
                  });
                  router.replace(nextUrl, { scroll: false });
                }
              }}
              placeholder="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน..."
              aria-label="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน"
              className="w-full min-w-0 bg-transparent text-[13px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
            >
              ค้นหา
            </button>
          </form>

          {/* Navigation Pill Tray + User Actions */}
          <div className="flex shrink-0 items-center gap-2 lg:gap-2.5">
            <nav
              aria-label="เมนูหลักเดสก์ท็อป"
              className="flex items-center gap-0.5 rounded-2xl border border-slate-200/75 bg-slate-100/75 p-1 shadow-xs"
            >
              <button
                type="button"
                onClick={() => {
                  handleHomeClick();
                }}
                className={getNavPillClass(isAllTab, "teal")}
              >
                <Home className={getNavIconClass(isAllTab, "teal")} />
                <span>หน้าแรก</span>
              </button>

              {!isRegisteredPartner && (
                <Link
                  href="/partner/register"
                  className={getNavPillClass(isRegister, "orange")}
                >
                  <Sparkles className={getNavIconClass(isRegister, "orange")} />
                  <span>สมัครพาร์ทเนอร์</span>
                </Link>
              )}

              {canManageShop && (
                <>
                  <Link
                    href="/partner/dashboard"
                    className={getNavPillClass(isPartnerDashboardOnly, "orange")}
                  >
                    <Store
                      className={getNavIconClass(isPartnerDashboardOnly, "orange")}
                    />
                    <span>จัดการร้าน</span>
                  </Link>
                  <Link
                    href="/partner/dashboard/orders"
                    className={getNavPillClass(isPartnerOrders, "orange")}
                  >
                    <ClipboardList
                      className={getNavIconClass(isPartnerOrders, "orange")}
                    />
                    <span>ออเดอร์เข้า</span>
                  </Link>
                </>
              )}

              {isAdminUser && (
                <Link
                  href="/admin"
                  className={getNavPillClass(isAdmin, "teal")}
                >
                  <ShieldCheck className={getNavIconClass(isAdmin, "teal")} />
                  <span>แอดมิน</span>
                </Link>
              )}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 border-l border-slate-200/90 pl-2.5">
              {!authUser && (
                <>
                  <Link
                    href="/register"
                    className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-teal-200 bg-white px-3.5 text-[12.5px] font-bold text-[#0f766e] shadow-xs transition hover:border-[#0d9488] hover:bg-[#ecfdf5]"
                  >
                    สมัครสมาชิก
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-4 text-[12.5px] font-bold text-white shadow-[0_6px_16px_rgba(13,148,136,0.28)] transition hover:brightness-105"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>เข้าสู่ระบบ</span>
                  </Link>
                </>
              )}

              {authUser && (
                <>
                  <Link
                    href="/profile"
                    aria-label="โปรไฟล์สมาชิก"
                    className={profilePillClass}
                  >
                    <DefaultAvatar
                      src={authUser.avatarUrl}
                      alt="โปรไฟล์ผู้ใช้งาน"
                      className="h-7 w-7 border border-white shadow-xs"
                      iconClassName="h-4 w-4"
                    />
                    <span className="hidden min-w-0 leading-tight xl:block">
                      <span className="block max-w-[96px] truncate text-[11.5px] font-bold text-slate-900 2xl:max-w-[132px]">
                        {userDisplayLabel}
                      </span>
                      <span className={roleTextClass}>
                        {getRoleDisplayLabel(authUser.role)}
                      </span>
                    </span>
                    <span className={roleBadgeClass}>
                      {getRoleDisplayLabel(authUser.role)}
                    </span>
                  </Link>

                  <Link
                    href="/profile?tab=orders"
                    title="คำสั่งซื้อของฉัน"
                    aria-label="คำสั่งซื้อของฉัน"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-xs transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#ea580c]"
                  >
                    <Package className="h-4 w-4" />
                  </Link>

                  <NotificationDropdown variant="desktop" />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
