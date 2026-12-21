"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Home,
  LogIn,
  Store,
  MapPin,
  Search,
  Package,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ClipboardList,
} from "lucide-react";

import type { FeedMode, SubDistrictId } from "@/types/klaibaan";

import {
  HornbillIcon,
  FlyingHornbillSilhouette,
} from "@/components/ui/HornbillIcon";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { HornbillLogoGraphic } from "@/components/ui/WaengGraphicIcons";
import { NotificationDropdown } from "@/components/layout/NotificationDropdown";

import {
  buildHomeUrl,
  parseAreaListParam,
  parseFeedModeParam,
  parseCategoryListParam,
  parseOnlyAvailableParam,
} from "@/lib/queryParams";
import { cn } from "@/lib/utils";
import { getRoleDisplayLabel } from "@/lib/auth";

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

  let roleBadgeClass = cn(
    "rounded-full bg-[#0d9488] px-1.5 py-0.5 text-[9.5px] font-bold text-white",
    "xl:hidden",
  );
  let roleTextClass = cn(
    "inline-flex items-center gap-1 rounded-full bg-teal-50 px-1.5 py-[1px]",
    "text-[9.5px] font-extrabold text-[#0f766e] ring-1 ring-teal-200/70",
  );
  let topStripClass =
    "h-[3px] w-full bg-gradient-to-r from-[#0f766e] via-[#10b981] to-[#14b8a6]";
  let headerSurfaceClass = cn(
    "relative border-b border-teal-100/90 bg-white/95",
    "shadow-[0_8px_28px_rgba(15,118,110,0.07)] backdrop-blur-xl",
  );
  let profilePillClass = cn(
    "group flex h-11 shrink-0 items-center gap-2 rounded-full",
    "border border-slate-200/90 bg-white py-1 pl-1 pr-2 transition-all",
    "shadow-[0_2px_8px_rgba(15,23,42,0.05)] hover:-translate-y-px hover:border-teal-300",
    "hover:shadow-[0_8px_20px_-6px_rgba(13,148,136,0.35)]",
    "xl:pr-3",
  );
  let avatarRingClass =
    "bg-gradient-to-br from-[#10b981] via-[#14b8a6] to-[#0f766e]";
  let avatarTone: "teal" | "slate" | "orange" = "teal";
  let profileChevronClass =
    "h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-y-px group-hover:text-[#0d9488]";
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
      roleBadgeClass = cn(
        "rounded-full bg-slate-900 px-1.5 py-0.5 text-[9.5px] font-bold text-white",
        "xl:hidden",
      );
      roleTextClass = cn(
        "inline-flex items-center gap-1 rounded-full bg-slate-900 px-1.5",
        "py-[1px] text-[9.5px] font-extrabold text-white",
      );
      topStripClass =
        "h-[4px] w-full bg-gradient-to-r from-slate-900 via-[#0f766e] to-[#10b981]";
      headerSurfaceClass = cn(
        "relative border-b border-slate-300/90 bg-white/95",
        "shadow-[0_8px_28px_rgba(15,23,42,0.09)] backdrop-blur-xl",
      );
      profilePillClass = cn(
        "group flex h-11 shrink-0 items-center gap-2 rounded-full border",
        "border-slate-300/90 bg-white py-1 pl-1 pr-2 shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all",
        "hover:-translate-y-px hover:border-slate-500 hover:shadow-[0_8px_20px_-6px_rgba(15,23,42,0.35)]",
        "xl:pr-3",
      );
      avatarRingClass =
        "bg-gradient-to-br from-slate-700 via-slate-900 to-[#0f766e]";
      avatarTone = "slate";
      profileChevronClass = cn(
        "h-4 w-4 shrink-0 text-slate-400 transition",
        "group-hover:translate-y-px group-hover:text-slate-800",
      );
      modeChipLabel = "โหมดผู้ดูแล";
      modeChipClass = cn(
        "hidden rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white",
        "lg:inline-flex",
      );
    } else if (isPartnerMode) {
      roleBadgeClass = cn(
        "rounded-full bg-[#f97316] px-1.5 py-0.5 text-[9.5px] font-bold text-white",
        "xl:hidden",
      );
      roleTextClass = cn(
        "inline-flex items-center gap-1 rounded-full bg-orange-50 px-1.5 py-[1px]",
        "text-[9.5px] font-extrabold text-[#ea580c] ring-1 ring-orange-200/80",
      );
      topStripClass =
        "h-[4px] w-full bg-gradient-to-r from-[#c2410c] via-[#f97316] to-[#fbbf24]";
      headerSurfaceClass = cn(
        "relative border-b border-orange-200/90 bg-[#fffaf5]/95",
        "shadow-[0_8px_28px_rgba(234,88,12,0.09)] backdrop-blur-xl",
      );
      profilePillClass = cn(
        "group flex h-11 shrink-0 items-center gap-2",
        "rounded-full border border-orange-200/90 bg-white py-1 pl-1 pr-2",
        "hover:-translate-y-px hover:border-[#f97316]/70 transition-all",
        "shadow-[0_2px_8px_rgba(234,88,12,0.06)] hover:shadow-[0_8px_20px_-6px_rgba(234,88,12,0.4)]",
        "xl:pr-3",
      );
      avatarRingClass =
        "bg-gradient-to-br from-[#fbbf24] via-[#f97316] to-[#c2410c]";
      avatarTone = "orange";
      profileChevronClass = cn(
        "h-4 w-4 shrink-0 text-slate-400 transition",
        "group-hover:translate-y-px group-hover:text-[#ea580c]",
      );
      modeChipLabel = "โหมดร้านค้า";
      modeChipClass = cn(
        "hidden rounded-full border border-orange-200 bg-orange-100",
        "px-2 py-0.5 text-[10px] font-extrabold text-[#c2410c]",
        "lg:inline-flex",
      );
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
    const base = cn(
      "inline-flex h-9 shrink-0 items-center gap-1.5 px-2.5",
      "whitespace-nowrap rounded-xl text-[13px] transition-all",
      "lg:px-3",
    );

    if (isActive) {
      if (accent === "orange") {
        return cn(
          base,
          "bg-gradient-to-r from-[#f97316] to-[#ea580c] font-bold text-white",
          "shadow-[0_4px_12px_rgba(249,115,22,0.28)]",
        );
      }

      return cn(
        base,
        "bg-white font-bold text-[#0f766e]",
        "shadow-[0_2px_10px_rgba(15,118,110,0.12)] ring-1 ring-teal-200/80",
      );
    }

    if (accent === "orange") {
      return cn(
        base,
        "font-semibold text-slate-600 hover:bg-orange-50 hover:text-[#ea580c]",
      );
    }

    return cn(
      base,
      "font-semibold text-slate-600 hover:bg-white/85 hover:text-[#0d9488]",
    );
  }

  function getNavIconClass(isActive: boolean, accent: NavAccent): string {
    const base = "hidden h-3.5 w-3.5 shrink-0 lg:block";
    if (isActive) {
      if (accent === "orange") {
        return cn(base, "text-white");
      }

      return cn(base, "text-[#0d9488]");
    }
    return cn(base, "opacity-75");
  }

  const isPartnerOrders = pathname.startsWith("/partner/dashboard/orders");
  const isPartnerDashboardOnly = isPartnerDashboard && !isPartnerOrders;

  function renderAreaSelect() {
    return (
      <>
        <span className="sr-only">เลือกตำบล/พื้นที่</span>
        <select
          value={selectedAreaValue}
          onChange={(event) => {
            handleAreaChange(event.target.value);
          }}
          className={cn(
            "w-full min-w-0 cursor-pointer appearance-none truncate",
            "bg-transparent text-[13px] font-bold text-slate-800 focus:outline-none",
          )}
        >
          {hasMultiAreas && (
            <option value="__multi__">เลือก {urlAreas.length} ตำบล</option>
          )}
          {areas.map((area) => {
            return (
              <option key={area.id} value={area.id}>
                {area.shortName}
              </option>
            );
          })}
        </select>
      </>
    );
  }

  return (
    <header className="sticky top-0 z-40 hidden md:block">
      {/* Role-aware top signature strip */}
      <div className={topStripClass} />

      <div className={headerSurfaceClass}>
        {/* Ambient Hala-Bala Waeng tint & subtle flying hornbill silhouettes */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 overflow-hidden",
            "bg-[radial-gradient(ellipse_at_left,_rgba(16,185,129,0.10),_transparent_38%),radial-gradient(ellipse_at_right,_rgba(249,115,22,0.10),_transparent_40%)]",
          )}
        >
          <FlyingHornbillSilhouette className="absolute -top-0.5 right-3 h-8 w-[84px] -rotate-6 text-[#ea580c]/[0.09]" />
          <FlyingHornbillSilhouette
            className={cn(
              "absolute bottom-0 left-[215px] hidden h-7 w-[72px] rotate-3 text-[#0d9488]/[0.09]",
              "2xl:block",
            )}
          />
        </div>

        <div
          className={cn(
            "relative mx-auto flex h-[70px] max-w-[1440px] items-center justify-between gap-2.5 px-4",
            "lg:gap-3 lg:px-6",
          )}
        >
          {/* Brand with Hornbill emblem + Area selector */}
          <div
            className={cn(
              "flex min-w-0 shrink-0 items-center gap-2.5",
              "lg:gap-3",
            )}
          >
            <Link
              href="/"
              onClick={(event) => {
                event.preventDefault();
                handleHomeClick();
              }}
              className="group flex shrink-0 items-center gap-2.5"
            >
              <div
                className={cn(
                  "relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden",
                  "rounded-2xl bg-[#0d2420] shadow-[0_6px_16px_rgba(13,148,136,0.28)]",
                  "ring-2 ring-emerald-400/35 transition group-hover:scale-105 group-hover:ring-[#f97316]/60",
                )}
              >
                <HornbillLogoGraphic className="h-10 w-10" />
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
                    <span
                      className={cn(
                        "hidden rounded-full bg-teal-50 px-1.5 py-0.5 text-[9.5px] font-extrabold",
                        "uppercase tracking-wide text-[#0f766e] ring-1 ring-teal-200/70",
                        "2xl:inline-block",
                      )}
                    >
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

            <label
              className={cn(
                "group/area relative hidden h-11 max-w-[190px] items-center gap-2 rounded-full border",
                "border-teal-200/80 bg-white py-1 pl-1 pr-8 shadow-[0_2px_8px_rgba(15,118,110,0.06)]",
                "transition hover:border-teal-300 hover:shadow-[0_6px_16px_-6px_rgba(13,148,136,0.35)]",
                "focus-within:border-[#0d9488] focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.12)]",
                "lg:inline-flex",
                "xl:hidden",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  "bg-gradient-to-br from-emerald-50 to-teal-100 text-[#0d9488] ring-1 ring-teal-200/70",
                )}
              >
                <MapPin className="h-4 w-4" />
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="text-[9.5px] font-bold text-slate-400">
                  พื้นที่บริการ
                </span>
                {renderAreaSelect()}
              </span>
              <ChevronDown
                className={cn(
                  "pointer-events-none absolute right-3 h-4 w-4 text-teal-600",
                  "transition group-hover/area:translate-y-px",
                )}
              />
            </label>
          </div>

          {/* Center unified area + search bar (xl+) */}
          <form
            onSubmit={(event) => {
              handleSearchSubmit(event);
            }}
            className={cn(
              "mx-1 hidden h-12 min-w-0 flex-1 items-center rounded-full border p-1",
              "border-slate-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)] transition",
              "focus-within:border-[#0d9488] focus-within:shadow-[0_0_0_4px_rgba(13,148,136,0.12)]",
              "hover:border-teal-300/80",
              "xl:flex",
              "2xl:mx-4",
            )}
          >
            <label
              className={cn(
                "group/area relative flex h-full shrink-0 cursor-pointer items-center gap-2",
                "rounded-full py-1 pl-1 pr-8 transition hover:bg-emerald-50/80",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  "bg-gradient-to-br from-emerald-50 to-teal-100 text-[#0d9488] ring-1 ring-teal-200/70",
                )}
              >
                <MapPin className="h-4 w-4" />
              </span>
              <span className="flex w-[104px] min-w-0 flex-col leading-tight 2xl:w-[124px]">
                <span className="text-[9.5px] font-bold text-slate-400">
                  พื้นที่บริการ
                </span>
                {renderAreaSelect()}
              </span>
              <ChevronDown
                className={cn(
                  "pointer-events-none absolute right-2.5 h-4 w-4",
                  "text-teal-600 transition group-hover/area:translate-y-px",
                )}
              />
            </label>

            <span
              aria-hidden="true"
              className="mx-1 h-7 w-px shrink-0 bg-slate-200"
            />

            <Search className="ml-2 mr-2 h-[18px] w-[18px] shrink-0 text-[#0d9488]" />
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
              className={cn(
                "h-full w-full min-w-0 bg-transparent text-[13.5px] font-medium",
                "text-slate-900 placeholder:text-slate-400 focus:outline-none",
                "[&::-webkit-search-cancel-button]:cursor-pointer",
              )}
            />
            <button
              type="submit"
              className={cn(
                "ml-1 inline-flex h-full shrink-0 items-center gap-1.5 rounded-full",
                "bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-5 text-[13px] font-bold text-white",
                "shadow-[0_4px_12px_rgba(13,148,136,0.3)] transition hover:brightness-110 active:scale-[0.98]",
              )}
            >
              <Search className="h-3.5 w-3.5" />
              ค้นหา
            </button>
          </form>

          {/* Navigation Pill Tray + User Actions */}
          <div className="flex shrink-0 items-center gap-2 lg:gap-2.5">
            <nav
              aria-label="เมนูหลักเดสก์ท็อป"
              className={cn(
                "flex items-center gap-0.5 rounded-2xl border p-1",
                "border-slate-200/75 bg-slate-100/75 shadow-xs",
              )}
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
                    className={getNavPillClass(
                      isPartnerDashboardOnly,
                      "orange",
                    )}
                  >
                    <Store
                      className={getNavIconClass(
                        isPartnerDashboardOnly,
                        "orange",
                      )}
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
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap",
                      "rounded-full border border-teal-200 bg-white px-3.5 text-[12.5px] font-bold",
                      "text-[#0f766e] shadow-xs transition hover:border-[#0d9488] hover:bg-[#ecfdf5]",
                    )}
                  >
                    สมัครสมาชิก
                  </Link>
                  <Link
                    href="/login"
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full",
                      "bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-4 text-[12.5px] font-bold",
                      "text-white shadow-[0_6px_16px_rgba(13,148,136,0.28)] transition hover:brightness-105",
                    )}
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
                    <span
                      className={`relative shrink-0 rounded-full p-[2px] ${avatarRingClass}`}
                    >
                      <DefaultAvatar
                        src={authUser.avatarUrl}
                        alt="โปรไฟล์ผู้ใช้งาน"
                        tone={avatarTone}
                        className="h-8 w-8 border-2 border-white"
                        iconClassName="h-4 w-4"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute bottom-0 right-0 h-2.5 w-2.5",
                          "border-2 rounded-full border-white bg-emerald-500",
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        "hidden min-w-0 flex-col items-start gap-0.5 leading-tight",
                        "xl:flex",
                      )}
                    >
                      <span
                        className={cn(
                          "block max-w-[110px] truncate text-[12.5px] font-bold text-slate-900",
                          "2xl:max-w-[150px]",
                        )}
                      >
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
                    className={cn(
                      "inline-flex h-9 w-9 shrink-0 items-center justify-center",
                      "rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-xs",
                      "transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#ea580c]",
                    )}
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
