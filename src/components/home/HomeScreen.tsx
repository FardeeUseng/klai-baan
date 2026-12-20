"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronRight,
  Home,
  LayoutGrid,
  List,
  LogIn,
  LogOut,
  MapPin,
  Newspaper,
  Search,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  Truck,
  Wrench,
  X,
} from "lucide-react";
import {
  BASE_ONLINE_PROVIDERS_OFFSET,
  CATEGORIES,
} from "@/data/mockData";
import { BannerSlider } from "@/components/home/BannerSlider";
import { CategoryIcon } from "@/components/home/CategoryIcon";
import { ListingCard } from "@/components/home/ListingCard";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { getAreaById, getCategoryById } from "@/lib/format";
import {
  buildHomeUrl,
  parseAreaParam,
  parseCategoryParam,
  parseFeedModeParam,
  parseOnlyAvailableParam,
} from "@/lib/queryParams";
import { matchListingSearch, rankListings } from "@/lib/ranking";
import type {
  CategoryId,
  FeedMode,
  SubDistrictId,
} from "@/types/klaibaan";

const QUICK_SEARCH_SUGGESTIONS = [
  "แอร์ไม่เย็น",
  "ไฟดับ",
  "ท่อแตก",
  "ผักปลอดสาร",
  "แกงถุง",
];

function getNewsTagClass(categoryTag: string): string {
  if (categoryTag.includes("ตลาด")) {
    return "bg-emerald-50 text-emerald-700";
  }
  if (categoryTag.includes("ประกาศ")) {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-teal-50 text-teal-700";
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
      className: "bg-[#ecfdf5] text-[#059669]",
    };
  }
  return {
    label: "เปิดรับ",
    className: "bg-sky-100 text-sky-700",
  };
}

interface HomeScreenProps {
  initialMode?: FeedMode | null;
  initialArea?: SubDistrictId | null;
  initialCategory?: CategoryId | null;
  initialOnlyAvailable?: boolean | null;
  initialQuery?: string;
}

export function HomeScreen({
  initialMode = null,
  initialArea = null,
  initialCategory = null,
  initialOnlyAvailable = null,
  initialQuery = "",
}: HomeScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isHydrated,
    dataSource,
    authUser,
    signOut,
    areas,
    communityNews,
    state,
    listings,
    reviews,
    deliveryGroups,
    unreadNotificationCount,
    setSelectedArea,
    setActiveMode,
    setSelectedCategory,
    setOnlyAvailable,
    recordCategoryClick,
  } = useKlaiBaan();

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [desktopViewMode, setDesktopViewMode] = useState<"grid" | "list">("grid");
  const [referenceNowMs, setReferenceNowMs] = useState(() => {
    return Date.parse("2026-12-20T09:55:00.000Z");
  });

  useEffect(() => {
    setReferenceNowMs(Date.now());
  }, []);

  // Derive active filter state directly from URL query params (SSR-seeded on first render)
  const rawMode = searchParams.get("mode");
  const rawArea = searchParams.get("area");
  const rawCategory = searchParams.get("cat");
  const rawOnlyAvailable = searchParams.get("avail");
  const rawQuery = searchParams.get("q");

  const activeMode: FeedMode =
    parseFeedModeParam(rawMode) ?? initialMode ?? "all";

  let selectedCategory: CategoryId | null = null;
  if (rawCategory !== null) {
    selectedCategory = parseCategoryParam(rawCategory);
  } else {
    selectedCategory = initialCategory;
  }

  let onlyAvailable = false;
  if (rawOnlyAvailable !== null) {
    onlyAvailable = parseOnlyAvailableParam(rawOnlyAvailable) ?? false;
  } else if (initialOnlyAvailable !== null) {
    onlyAvailable = initialOnlyAvailable;
  }

  const urlQuery: string = rawQuery ?? initialQuery;

  const urlArea = parseAreaParam(rawArea);
  let selectedArea: SubDistrictId = initialArea ?? "all";
  if (urlArea !== null) {
    selectedArea = urlArea;
  } else if (isHydrated && rawArea === null) {
    selectedArea = state.preferences.selectedArea;
  }

  const [searchQuery, setSearchQuery] = useState(urlQuery);

  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);

  const currentArea = getAreaById(selectedArea);

  function pushHomeFilters(
    overrides: Partial<{
      mode: FeedMode;
      area: SubDistrictId;
      category: CategoryId | null;
      onlyAvailable: boolean;
      query: string;
    }>,
    replaceHistory: boolean = false
  ) {
    let nextMode = activeMode;
    if (overrides.mode !== undefined) {
      nextMode = overrides.mode;
    }
    let nextArea = selectedArea;
    if (overrides.area !== undefined) {
      nextArea = overrides.area;
    }
    let nextCategory = selectedCategory;
    if (overrides.category !== undefined) {
      nextCategory = overrides.category;
    }
    let nextOnlyAvailable = onlyAvailable;
    if (overrides.onlyAvailable !== undefined) {
      nextOnlyAvailable = overrides.onlyAvailable;
    }
    let nextQuery = searchQuery;
    if (overrides.query !== undefined) {
      nextQuery = overrides.query;
    }

    const nextState = {
      mode: nextMode,
      area: nextArea,
      category: nextCategory,
      onlyAvailable: nextOnlyAvailable,
      query: nextQuery,
    };

    const nextUrl = buildHomeUrl(nextState);
    if (replaceHistory) {
      router.replace(nextUrl, { scroll: false });
      return;
    }
    router.push(nextUrl, { scroll: false });
  }

  function handleSearchChange(nextQuery: string) {
    setSearchQuery(nextQuery);
    pushHomeFilters({ query: nextQuery }, true);
  }

  function handleAreaSelect(nextArea: SubDistrictId) {
    setSelectedArea(nextArea);
    pushHomeFilters({ area: nextArea });
  }

  function handleAvailabilityToggle(nextEnabled: boolean) {
    setOnlyAvailable(nextEnabled);
    pushHomeFilters({ onlyAvailable: nextEnabled });
  }

  function clearFeedFilters() {
    setSearchQuery("");
    setSelectedArea("all");
    setActiveMode("all");
    setSelectedCategory(null);
    setOnlyAvailable(false);
    router.push("/", { scroll: false });
  }

  const onlineProvidersCount = useMemo(() => {
    const availableCount = listings.filter((item) => {
      return item.mode === "service" && item.isAvailable;
    }).length;
    if (dataSource === "supabase") {
      return availableCount;
    }
    return BASE_ONLINE_PROVIDERS_OFFSET + availableCount;
  }, [dataSource, listings]);

  const totalBatchOrders = useMemo(() => {
    let total = 0;
    for (const group of deliveryGroups) {
      total += group.orders.length;
    }
    return total;
  }, [deliveryGroups]);

  const categoryCounts = useMemo(() => {
    const map: Partial<Record<CategoryId, number>> = {};
    for (const item of listings) {
      map[item.categoryId] = (map[item.categoryId] ?? 0) + 1;
    }
    return map;
  }, [listings]);

  const modeListings = useMemo(() => {
    return listings.filter((listing) => {
      if (activeMode === "all") {
        return true;
      }
      if (searchQuery.trim().length > 0 && selectedCategory === null) {
        return true;
      }
      return listing.mode === activeMode;
    });
  }, [listings, activeMode, searchQuery, selectedCategory]);

  const areaCounts = useMemo(() => {
    const map: Partial<Record<SubDistrictId, number>> = {};
    let totalMatching = 0;

    for (const item of modeListings) {
      if (selectedCategory !== null && item.categoryId !== selectedCategory) {
        continue;
      }
      if (onlyAvailable && !item.isAvailable) {
        continue;
      }
      if (searchQuery.trim().length > 0) {
        const searchResult = matchListingSearch(item, searchQuery);
        if (!searchResult.matched) {
          continue;
        }
      }
      totalMatching += 1;
      map[item.areaId] = (map[item.areaId] ?? 0) + 1;
    }

    map.all = totalMatching;
    return map;
  }, [modeListings, selectedCategory, onlyAvailable, searchQuery]);

  const rankedListings = useMemo(() => {
    let reviewList = reviews;
    if (dataSource === "supabase") {
      reviewList = [];
    }
    return rankListings({
      listings: modeListings,
      reviews: reviewList,
      selectedArea,
      categoryClicks: state.preferences.categoryClicks,
      searchQuery,
      selectedCategory,
      onlyAvailable,
      nowMs: referenceNowMs,
    });
  }, [
    dataSource,
    modeListings,
    reviews,
    selectedArea,
    state.preferences.categoryClicks,
    searchQuery,
    selectedCategory,
    onlyAvailable,
    referenceNowMs,
  ]);

  function handleCategoryTileClick(categoryId: CategoryId) {
    const category = getCategoryById(categoryId);
    recordCategoryClick(categoryId);

    if (selectedCategory === categoryId) {
      setSelectedCategory(null);
      pushHomeFilters({ category: null });
      return;
    }

    setActiveMode(category.mode);
    setSelectedCategory(categoryId);
    pushHomeFilters({ mode: category.mode, category: categoryId });
  }

  function handleModePillClick(targetMode: FeedMode) {
    if (targetMode === "all") {
      setActiveMode("all");
      setSelectedCategory(null);
      pushHomeFilters({ mode: "all", category: null });
      return;
    }

    let nextCategory = selectedCategory;
    if (selectedCategory !== null) {
      const currentCategory = getCategoryById(selectedCategory);
      if (currentCategory.mode !== targetMode) {
        nextCategory = null;
      }
    }

    setActiveMode(targetMode);
    setSelectedCategory(nextCategory);
    pushHomeFilters({ mode: targetMode, category: nextCategory });
  }

  function getAllPillClass(): string {
    const isActive = activeMode === "all";
    if (isActive) {
      return "inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1e293b] px-3 text-[13px] font-bold text-white shadow-sm transition active:scale-[0.98] sm:flex-none sm:px-5 md:h-[46px] md:text-[14px]";
    }
    return "inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] sm:flex-none sm:px-5 md:h-[46px] md:text-[14px]";
  }

  function getServicePillClass(): string {
    const isActive = activeMode === "service";
    if (isActive) {
      return "inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-3 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98] md:h-[46px] md:gap-2 md:text-[14px]";
    }
    return "inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] md:h-[46px] md:gap-2 md:text-[14px]";
  }

  function getMarketPillClass(): string {
    const isActive = activeMode === "market";
    if (isActive) {
      return "inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-3 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98] md:h-[46px] md:gap-2 md:text-[14px]";
    }
    return "inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] md:h-[46px] md:gap-2 md:text-[14px]";
  }

  const visibleCategories = useMemo(() => {
    if (activeMode === "all") {
      return CATEGORIES;
    }
    return CATEGORIES.filter((category) => {
      return category.mode === activeMode;
    });
  }, [activeMode]);

  let categoryGridClass = "grid grid-cols-4 gap-2 md:grid-cols-8 md:gap-2.5";
  if (visibleCategories.length === 5) {
    categoryGridClass = "grid grid-cols-5 gap-1.5 md:gap-2.5";
  }
  if (visibleCategories.length === 3) {
    categoryGridClass = "grid grid-cols-3 gap-2 md:max-w-[520px] md:gap-3";
  }

  let emergencyBannerClass =
    "border-amber-300 bg-amber-100/95 text-amber-950";
  let emergencyIconClass = "text-amber-600";
  if (state.emergencyAlert.severity === "red") {
    emergencyBannerClass = "border-rose-300 bg-rose-100 text-rose-950";
    emergencyIconClass = "text-rose-600";
  }

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    selectedCategory !== null ||
    onlyAvailable ||
    selectedArea !== "all" ||
    activeMode !== "all";

  let sectionHeadingText = "บริการและตลาดชุมชนแนะนำในพื้นที่";
  let headingIconWrapClass = "bg-slate-200/80 text-slate-800";
  if (activeMode === "service") {
    sectionHeadingText = "ช่างและแรงงานแนะนำในพื้นที่ (ว่างพร้อมรับงาน)";
    headingIconWrapClass = "bg-[#ecfdf5] text-[#0d9488]";
  }
  if (activeMode === "market") {
    sectionHeadingText = "ตลาดชุมชนแนะนำในพื้นที่ (รอบส่งเย็น 16:30)";
    headingIconWrapClass = "bg-orange-100 text-[#f97316]";
  }
  if (selectedCategory !== null) {
    sectionHeadingText = `หมวดหมู่: ${getCategoryById(selectedCategory).label}`;
  }
  if (selectedArea !== "all") {
    sectionHeadingText = `${sectionHeadingText} • ${currentArea.shortName}`;
  }

  let mobileFilterBtnClass =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0d9488] shadow-sm transition hover:border-teal-300";
  if (showMobileFilters || onlyAvailable) {
    mobileFilterBtnClass =
      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#0d9488] bg-[#0d9488] text-white shadow-sm transition";
  }

  let mobileAvailBtnClass =
    "rounded-full border border-slate-200 bg-[#faf9f6] px-3 py-1.5 text-xs font-medium text-slate-700";
  let mobileAvailLabel = "กรองเฉพาะที่ว่าง / เปิดร้าน";
  if (onlyAvailable) {
    mobileAvailBtnClass =
      "rounded-full bg-[#0d9488] px-3 py-1.5 text-xs font-semibold text-white";
    mobileAvailLabel = "เฉพาะที่ว่าง / เปิดร้าน ✓";
  }

  let availSwitchTrackClass =
    "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-slate-300 p-0.5 transition";
  let availSwitchKnobClass =
    "inline-block h-5 w-5 translate-x-0 rounded-full bg-white shadow transition";
  if (onlyAvailable) {
    availSwitchTrackClass =
      "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-[#0d9488] p-0.5 transition";
    availSwitchKnobClass =
      "inline-block h-5 w-5 translate-x-4 rounded-full bg-white shadow transition";
  }

  let serviceCountBadgeClass =
    "rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600";
  if (activeMode === "service") {
    serviceCountBadgeClass =
      "rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white";
  }

  let mobileSectionHeading = `แนะนำใกล้ ${currentArea.shortName}`;
  if (selectedCategory !== null) {
    mobileSectionHeading = `หมวด: ${getCategoryById(selectedCategory).label}`;
  }

  let emptyStateTitle = "ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา";
  let emptyStateSubtitle =
    "ลองเปลี่ยนคำค้น เช่น “แอร์ไม่เย็น”, “ไฟดับ”, หรือ “แกงถุง”";
  if (selectedArea !== "all" && searchQuery.trim().length === 0) {
    emptyStateTitle = `ยังไม่มีรายการใน${currentArea.shortName}`;
    emptyStateSubtitle =
      "ลองเลือกดูทุกตำบล หรือล้างตัวกรองเพื่อดูช่างและร้านค้าใกล้เคียง";
  }

  let gridToggleClass = "rounded-md p-1.5 text-slate-500 hover:text-slate-900";
  let listToggleClass = "rounded-md p-1.5 text-slate-500 hover:text-slate-900";
  let desktopListingsWrapClass = "hidden md:grid md:grid-cols-1 md:gap-3";
  let desktopCardLayout: "vertical" | "horizontal" = "horizontal";
  if (desktopViewMode === "grid") {
    gridToggleClass = "rounded-md bg-[#0d9488] p-1.5 text-white";
    desktopListingsWrapClass =
      "hidden md:grid md:grid-cols-2 md:gap-4 lg:grid-cols-3 lg:gap-5";
    desktopCardLayout = "vertical";
  } else {
    listToggleClass = "rounded-md bg-[#0d9488] p-1.5 text-white";
  }

  return (
    <div className="bg-[#faf9f6] pb-8">
      {/* Mobile-only Header */}
      <header className="sticky top-0 z-20 bg-[#faf9f6]/95 px-4 pb-2.5 pt-3.5 backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-sm ring-1 ring-teal-500/20">
              <img
                src="/images/hornbill-icon.png"
                alt="โลโก้นกเงือก ใกล้บ้าน อ.แว้ง"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-extrabold leading-tight text-slate-900">
                อ.แว้ง • ใกล้บ้าน
              </p>
              <label className="relative inline-flex cursor-pointer items-center gap-0.5 text-xs font-medium text-[#0d9488]">
                <span className="sr-only">เลือกตำบล/พื้นที่</span>
                <select
                  value={selectedArea}
                  onChange={(event) => {
                    handleAreaSelect(event.target.value as SubDistrictId);
                  }}
                  className="appearance-none bg-transparent pr-4 text-[11.5px] font-semibold text-[#0d9488] focus:outline-none"
                >
                  {areas.map((area) => {
                    return (
                      <option key={area.id} value={area.id}>
                        {area.shortName}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-[#0d9488]" />
              </label>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!authUser && (
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#0d9488] px-2.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>เข้าสู่ระบบ</span>
              </Link>
            )}
            {authUser && (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await signOut();
                    if (ok) {
                      router.push("/");
                      router.refresh();
                    }
                  }}
                  aria-label="ออกจากระบบ"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-teal-200 bg-white px-2.5 text-[11px] font-bold text-[#0f766e] shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>ออก</span>
                </button>
                <Link
                  href="/profile"
                  className="shrink-0 rounded-full"
                  aria-label="โปรไฟล์ชุมชน"
                >
                  <DefaultAvatar
                    src={authUser.avatarUrl}
                    alt="โปรไฟล์ผู้ใช้งาน"
                    className="h-8 w-8 border-2 border-white shadow-sm"
                    iconClassName="h-4 w-4"
                  />
                </Link>
                <Link
                  href="/notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm transition hover:text-[#0d9488]"
                  aria-label="การแจ้งเตือน"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="mt-2.5 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                handleSearchChange(event.target.value);
              }}
              placeholder="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน..."
              aria-label="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-[13.5px] text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleSearchChange("");
                }}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setShowMobileFilters((prev) => {
                return !prev;
              });
            }}
            aria-label="ตัวกรองเพิ่มเติม"
            className={mobileFilterBtnClass}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        {showMobileFilters && (
          <div className="mt-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  handleAvailabilityToggle(!onlyAvailable);
                }}
                className={mobileAvailBtnClass}
              >
                {mobileAvailLabel}
              </button>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    clearFeedFilters();
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  ล้างค่า
                </button>
              )}
            </div>

            <div className="mt-2.5">
              <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                คำค้นแนะนำ:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SEARCH_SUGGESTIONS.map((term) => {
                  return (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        handleSearchChange(term);
                      }}
                      className="rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[11px] font-semibold text-[#0d9488] transition hover:bg-emerald-100"
                    >
                      {term}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Responsive Workspace Wrapper */}
      <div className="mx-auto max-w-[1440px] px-4 pt-1 md:px-5 md:pt-5 lg:px-6">
        {/* Tablet Search Bar (md..xl when TopNavbar hides center search box) */}
        <div className="mb-4 hidden items-center gap-3 md:flex xl:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                handleSearchChange(event.target.value);
              }}
              placeholder="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน..."
              aria-label="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน"
              className="h-11 w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-sm focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
            />
          </div>
          <select
            value={selectedArea}
            onChange={(event) => {
              handleAreaSelect(event.target.value as SubDistrictId);
            }}
            aria-label="เลือกตำบล/พื้นที่"
            className="h-11 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm focus:border-[#0d9488] focus:outline-none"
          >
            {areas.map((area) => {
              return (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-start gap-5">
          {/* Desktop Left Filter Sidebar (Redesigned to match mockup) */}
          <aside
            aria-label="ตัวกรองพื้นที่และหมวดหมู่"
            className="no-scrollbar sticky top-[84px] hidden max-h-[calc(100vh-100px)] w-[238px] shrink-0 overflow-y-auto pb-2 lg:block"
          >
            <div className="kb-card rounded-2xl p-4">
              {/* Header: ตัวกรอง | ล้างค่า */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-slate-600" />
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    ตัวกรอง
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedFilters();
                  }}
                  className="text-xs font-bold text-[#0d9488] transition hover:text-[#0f766e] hover:underline"
                >
                  ล้างค่า
                </button>
              </div>

              {/* ตำบล pill buttons */}
              <div className="mt-3.5">
                <p className="mb-2 text-xs font-bold text-slate-700">ตำบล</p>
                <div className="space-y-1.5">
                  {areas.map((area) => {
                    const isSelected = selectedArea === area.id;
                    const count = areaCounts[area.id] ?? 0;
                    let areaBtnClass =
                      "flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-[#ecfdf5]/40";
                    let areaBadgeClass =
                      "inline-flex h-5 min-w-[24px] items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10.5px] font-semibold text-slate-500";
                    if (isSelected) {
                      areaBtnClass =
                        "flex w-full items-center justify-between rounded-xl bg-[#0d9488] px-3 py-2 text-xs font-bold text-white shadow-sm transition";
                      areaBadgeClass =
                        "inline-flex h-5 min-w-[24px] items-center justify-center rounded-full bg-white/25 px-1.5 text-[10.5px] font-bold text-white";
                    }

                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => {
                          if (isSelected && area.id !== "all") {
                            handleAreaSelect("all");
                            return;
                          }
                          handleAreaSelect(area.id);
                        }}
                        className={areaBtnClass}
                      >
                        <span className="truncate">{area.shortName}</span>
                        <span className={areaBadgeClass}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* หมวดหมู่ rows with colored icons & pill counts */}
              <div className="mt-4 border-t border-slate-100 pt-3.5">
                <p className="mb-2 text-xs font-bold text-slate-700">หมวดหมู่</p>
                <div className="space-y-1">
                  {CATEGORIES.map((category) => {
                    const isSelected = selectedCategory === category.id;
                    const count = categoryCounts[category.id] ?? 0;
                    let catBtnClass =
                      "flex w-full items-center justify-between gap-2 rounded-xl border border-transparent px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50";
                    let catBadgeClass =
                      "inline-flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10.5px] font-semibold text-slate-500";
                    if (isSelected) {
                      catBtnClass =
                        "flex w-full items-center justify-between gap-2 rounded-xl border border-[#0d9488]/40 bg-[#ecfdf5] px-2.5 py-2 text-xs font-bold text-[#0d9488] transition";
                      catBadgeClass =
                        "inline-flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-full bg-[#0d9488] px-1.5 text-[10.5px] font-bold text-white";
                    }

                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => {
                          handleCategoryTileClick(category.id);
                        }}
                        className={catBtnClass}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${category.bgClass} ${category.textClass}`}
                          >
                            <CategoryIcon
                              iconKey={category.iconKey}
                              className="h-3.5 w-3.5"
                            />
                          </span>
                          <span className="truncate">{category.label}</span>
                        </span>
                        <span className={catBadgeClass}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Availability Toggle */}
              <div className="mt-4 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={onlyAvailable}
                  onClick={() => {
                    handleAvailabilityToggle(!onlyAvailable);
                  }}
                  className="flex w-full items-center justify-between gap-2 text-left"
                >
                  <span className="text-[12px] font-bold text-slate-800">
                    เฉพาะที่ว่าง / เปิดร้าน
                  </span>
                  <span className={availSwitchTrackClass}>
                    <span className={availSwitchKnobClass} />
                  </span>
                </button>
              </div>
            </div>
          </aside>

          {/* Center Main Content Column */}
          <div className="min-w-0 flex-1 space-y-3.5 md:space-y-4">
            {/* Conditional Emergency Alert Banner */}
            {state.emergencyAlert.isEnabled && (
              <div
                role="alert"
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-sm ${emergencyBannerClass}`}
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${emergencyIconClass}`}
                />
                <p className="text-[12px] font-semibold leading-snug md:text-[13px]">
                  {state.emergencyAlert.message}
                </p>
              </div>
            )}

            {/* Featured Banner Carousel */}
            <BannerSlider
              banners={state.banners}
              onBannerCategorySelect={(categoryId) => {
                handleCategoryTileClick(categoryId);
              }}
            />

            {/* Mode Switcher: 3-Tab Single Row */}
            <section
              role="tablist"
              aria-label="สลับโหมดการแสดงผล"
              className="flex items-center gap-2 md:gap-2.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "all"}
                onClick={() => {
                  handleModePillClick("all");
                }}
                className={getAllPillClass()}
              >
                <Home className="h-4 w-4 shrink-0" />
                <span>ทั้งหมด</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "service"}
                onClick={() => {
                  handleModePillClick("service");
                }}
                className={getServicePillClass()}
              >
                <Wrench className="h-4 w-4 shrink-0" />
                <span className="truncate sm:hidden">หาช่าง</span>
                <span className="hidden items-center gap-2 truncate sm:inline-flex">
                  <span>หาช่าง & แรงงาน</span>
                  <span className={serviceCountBadgeClass}>
                    ว่าง {onlineProvidersCount} คน
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "market"}
                onClick={() => {
                  handleModePillClick("market");
                }}
                className={getMarketPillClass()}
              >
                <ShoppingCart className="h-4 w-4 shrink-0" />
                <span className="truncate sm:hidden">ตลาด</span>
                <span className="hidden truncate sm:inline">
                  ตลาดชุมชน • รอบส่งเย็น 16:30
                </span>
              </button>
            </section>

            {/* Category Quick Grid (Synced with active mode) */}
            <section aria-label="หมวดหมู่บริการและตลาด">
              <div className={categoryGridClass}>
                {visibleCategories.map((category) => {
                  const isSelected = selectedCategory === category.id;
                  let tileWrapClass =
                    "md:border-slate-200/80 md:hover:border-teal-300";
                  let tileIconRingClass = "group-hover:scale-105";
                  let tileLabelClass =
                    "text-[11px] font-semibold leading-tight text-slate-700";
                  if (isSelected) {
                    tileWrapClass = "md:border-[#0d9488] md:bg-[#ecfdf5]";
                    tileIconRingClass =
                      "ring-2 ring-[#0d9488] ring-offset-2 md:ring-0";
                    tileLabelClass =
                      "text-[11px] font-bold leading-tight text-[#0d9488]";
                  }
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        handleCategoryTileClick(category.id);
                      }}
                      className={`group flex flex-col items-center gap-1 rounded-2xl p-1.5 text-center transition active:scale-95 md:border md:bg-white md:px-1.5 md:py-2.5 md:shadow-sm ${tileWrapClass}`}
                    >
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-full shadow-sm transition md:h-10 md:w-10 md:rounded-xl md:shadow-none ${category.bgClass} ${category.textClass} ${tileIconRingClass}`}
                      >
                        <CategoryIcon
                          iconKey={category.iconKey}
                          className="h-5 w-5"
                        />
                      </span>
                      <span className={tileLabelClass}>
                        {category.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section Heading & View Toggle (Synced with active mode) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-0.5">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${headingIconWrapClass}`}
                >
                  {activeMode === "market" && <Store className="h-4 w-4" />}
                  {activeMode === "service" && <Wrench className="h-4 w-4" />}
                  {activeMode === "all" && <Home className="h-4 w-4" />}
                </span>
                <h2 className="truncate text-[13.5px] font-extrabold text-slate-900 md:text-[16px]">
                  <span className="md:hidden">{mobileSectionHeading}</span>
                  <span className="hidden md:inline">{sectionHeadingText}</span>
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    ({rankedListings.length})
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedFilters();
                    }}
                    className="text-xs font-bold text-[#0d9488] hover:underline"
                  >
                    ล้างตัวกรอง
                  </button>
                )}

                <div className="hidden items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm md:inline-flex">
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopViewMode("grid");
                    }}
                    aria-label="มุมมองตาราง 3 คอลัมน์"
                    className={gridToggleClass}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopViewMode("list");
                    }}
                    aria-label="มุมมองรายการ"
                    className={listToggleClass}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Listings: 1-col on mobile, 2-col on tablet, strict 3-col on desktop */}
            <section aria-label="รายการช่างและร้านค้า">
              {rankedListings.length === 0 && (
                <div className="kb-card rounded-2xl px-4 py-10 text-center">
                  <p className="text-sm font-bold text-slate-800">
                    {emptyStateTitle}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {emptyStateSubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedFilters();
                    }}
                    className="mt-3 inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white"
                  >
                    ล้างตัวกรองทั้งหมด
                  </button>
                </div>
              )}
              {rankedListings.length > 0 && (
                <>
                  {/* Mobile 1-column cards */}
                  <div className="space-y-3 md:hidden">
                    {rankedListings.map((ranked) => {
                      return (
                        <ListingCard
                          key={ranked.listing.id}
                          ranked={ranked}
                          layout="horizontal"
                          onCardClick={() => {
                            recordCategoryClick(ranked.listing.categoryId);
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Tablet (2-col) & Desktop (3-col) grid or list */}
                  <div className={desktopListingsWrapClass}>
                    {rankedListings.map((ranked) => {
                      return (
                        <ListingCard
                          key={ranked.listing.id}
                          ranked={ranked}
                          layout={desktopCardLayout}
                          onCardClick={() => {
                            recordCategoryClick(ranked.listing.categoryId);
                          }}
                        />
                      );
                    })}
                  </div>
                </>
              )}
            </section>

            {/* Mobile shortcut to Admin Dashboard */}
            <div className="pt-1 md:hidden">
              <Link
                href="/admin"
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-300 bg-[#ecfdf5] px-4 text-xs font-bold text-[#0d9488] transition hover:bg-emerald-100"
              >
                <Settings className="h-4 w-4" />
                <span>เข้าสู่ระบบจัดการแอดมิน (Admin Dashboard)</span>
              </Link>
            </div>
          </div>

          {/* Desktop Right Sidebar (Redesigned to match mockup) */}
          <aside
            aria-label="ข่าวสารและรอบจัดส่งชุมชน"
            className="no-scrollbar sticky top-[84px] hidden max-h-[calc(100vh-100px)] w-[264px] shrink-0 flex-col gap-4 overflow-y-auto pb-2 xl:flex"
          >
            {/* Card 1: ข่าวสารชุมชน */}
            <div className="kb-card rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Newspaper className="h-4 w-4 text-slate-600" />
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    ข่าวสารชุมชน
                  </h2>
                </div>
                {authUser && (
                  <Link
                    href="/notifications"
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0d9488] hover:underline"
                  >
                    <span>ทั้งหมด</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {communityNews.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-500">
                    ยังไม่มีข่าวสารชุมชนในขณะนี้
                  </p>
                )}
                {communityNews.map((item) => {
                  const tagClass = getNewsTagClass(item.categoryTag);
                  if (!authUser) {
                    return (
                      <div key={item.id} className="block py-3 first:pt-3 last:pb-1">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-bold ${tagClass}`}
                        >
                          {item.categoryTag}
                        </span>
                        <p className="mt-1.5 text-[13px] font-bold leading-snug text-slate-900">
                          {item.title}
                        </p>
                        <p className="mt-1 line-clamp-1 text-[11px] font-medium text-slate-400">
                          {item.content}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={item.id}
                      href="/notifications"
                      className="block py-3 first:pt-3 last:pb-1 transition hover:opacity-80"
                    >
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-bold ${tagClass}`}
                      >
                        {item.categoryTag}
                      </span>
                      <p className="mt-1.5 text-[13px] font-bold leading-snug text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-1 line-clamp-1 text-[11px] font-medium text-slate-400">
                        {item.content}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Card 2: รอบส่งวันนี้ */}
            <div className="kb-card rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#f97316]" />
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    รอบส่งวันนี้
                  </h2>
                </div>
                <span className="inline-flex rounded-full bg-orange-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#f97316]">
                  รอบ 16:30 น.
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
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
                        <p className="flex items-center gap-1.5 truncate text-[12.5px] font-bold text-slate-900">
                          <Truck className="h-3.5 w-3.5 shrink-0 text-[#f97316]" />
                          <span className="truncate">
                            {area.shortName} • {group.orders.length} ออเดอร์
                          </span>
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

              <p className="mt-3 border-t border-slate-100 pt-2.5 text-center text-[11px] font-medium text-slate-500">
                จัดส่งโดยวินรถชุมชน • รวม {totalBatchOrders} ออเดอร์
              </p>

              <Link
                href="/admin"
                className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center rounded-xl bg-[#ecfdf5] text-xs font-bold text-[#0d9488] transition hover:bg-emerald-100"
              >
                จัดการในระบบแอดมิน →
              </Link>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <Link
                  href="/partner/register"
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-orange-200 bg-orange-50 px-2 text-[11px] font-bold text-[#ea580c] transition hover:bg-orange-100"
                >
                  + สมัครช่าง/ร้าน
                </Link>
                <Link
                  href="/partner/dashboard"
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 transition hover:border-teal-300 hover:text-[#0d9488]"
                >
                  จัดการหน้าร้าน
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
