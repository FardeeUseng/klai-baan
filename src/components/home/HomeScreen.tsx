"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Home,
  LayoutGrid,
  List,
  LogIn,
  Newspaper,
  Search,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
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
import { NotificationDropdown } from "@/components/layout/NotificationDropdown";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { HornbillIcon } from "@/components/ui/HornbillIcon";
import { getAreaById, getCategoryById } from "@/lib/format";
import {
  buildHomeUrl,
  parseAreaListParam,
  parseCategoryListParam,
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

type SpecificAreaId = Exclude<SubDistrictId, "all">;

function parseHomeFiltersFromSearch(search: string): {
  mode: FeedMode;
  areas: SpecificAreaId[];
  categories: CategoryId[];
  onlyAvailable: boolean;
  query: string;
} {
  const params = new URLSearchParams(search);
  return {
    mode: parseFeedModeParam(params.get("mode")) ?? "all",
    areas: parseAreaListParam(params.get("area")),
    categories: parseCategoryListParam(params.get("cat")),
    onlyAvailable: parseOnlyAvailableParam(params.get("avail")) ?? false,
    query: params.get("q") ?? "",
  };
}

interface HomeScreenProps {
  initialMode?: FeedMode | null;
  initialAreas?: SpecificAreaId[];
  initialCategories?: CategoryId[];
  initialOnlyAvailable?: boolean | null;
  initialQuery?: string;
}

export function HomeScreen({
  initialMode = null,
  initialAreas = [],
  initialCategories = [],
  initialOnlyAvailable = null,
  initialQuery = "",
}: HomeScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isHydrated,
    dataSource,
    authUser,
    areas,
    communityNews,
    state,
    listings,
    pendingPartners,
    reviews,
    deliveryGroups,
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

  // URL query snapshot (SSR-seeded on first render)
  const rawMode = searchParams.get("mode");
  const rawArea = searchParams.get("area");
  const rawCategory = searchParams.get("cat");
  const rawOnlyAvailable = searchParams.get("avail");
  const rawQuery = searchParams.get("q");
  const searchParamsKey = searchParams.toString();

  const [activeMode, setActiveModeState] = useState<FeedMode>(() => {
    return parseFeedModeParam(rawMode) ?? initialMode ?? "all";
  });

  const [selectedCategories, setSelectedCategoriesState] = useState<
    CategoryId[]
  >(() => {
    if (rawCategory !== null) {
      return parseCategoryListParam(rawCategory);
    }
    return initialCategories;
  });

  const [onlyAvailable, setOnlyAvailableState] = useState<boolean>(() => {
    if (rawOnlyAvailable !== null) {
      return parseOnlyAvailableParam(rawOnlyAvailable) ?? false;
    }
    if (initialOnlyAvailable !== null) {
      return initialOnlyAvailable;
    }
    return false;
  });

  const [selectedAreas, setSelectedAreasState] = useState<SpecificAreaId[]>(
    () => {
      if (rawArea !== null) {
        return parseAreaListParam(rawArea);
      }
      return initialAreas;
    }
  );

  const [searchQuery, setSearchQuery] = useState<string>(
    rawQuery ?? initialQuery
  );

  const filterRef = useRef({
    mode: activeMode,
    areas: selectedAreas,
    categories: selectedCategories,
    onlyAvailable,
    query: searchQuery,
  });
  const lastPushedUrlRef = useRef<string>(
    buildHomeUrl({
      mode: activeMode,
      areas: selectedAreas,
      categories: selectedCategories,
      onlyAvailable,
      query: searchQuery,
    })
  );
  const didHydrateAreaRef = useRef(false);

  // Sync URL -> state only when the live browser URL differs from our latest commit
  // (avoids stale queued useSearchParams updates clobbering rapid multi-select clicks)
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    function syncFromWindowLocation() {
      if (window.location.pathname !== "/") {
        return;
      }
      const next = parseHomeFiltersFromSearch(window.location.search);
      const actualUrl = buildHomeUrl(next);
      if (actualUrl === lastPushedUrlRef.current) {
        return;
      }
      filterRef.current = next;
      setActiveModeState(next.mode);
      setSelectedAreasState(next.areas);
      setSelectedCategoriesState(next.categories);
      setOnlyAvailableState(next.onlyAvailable);
      setSearchQuery(next.query);
      lastPushedUrlRef.current = actualUrl;
    }

    syncFromWindowLocation();
    window.addEventListener("popstate", syncFromWindowLocation);
    return () => {
      window.removeEventListener("popstate", syncFromWindowLocation);
    };
  }, [searchParamsKey]);

  // Apply persisted single-area preference once after hydration when URL has no area param
  useEffect(() => {
    if (!isHydrated || didHydrateAreaRef.current) {
      return;
    }
    didHydrateAreaRef.current = true;
    const liveHasAreaParam =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("area");
    if (
      !liveHasAreaParam &&
      rawArea === null &&
      initialAreas.length === 0 &&
      filterRef.current.areas.length === 0 &&
      state.preferences.selectedArea !== "all"
    ) {
      const nextAreas: SpecificAreaId[] = [state.preferences.selectedArea];
      filterRef.current = {
        ...filterRef.current,
        areas: nextAreas,
      };
      setSelectedAreasState(nextAreas);
    }
  }, [isHydrated, rawArea, initialAreas.length, state.preferences.selectedArea]);

  let areaSelectValue = "all";
  if (selectedAreas.length === 1) {
    areaSelectValue = selectedAreas[0];
  } else if (selectedAreas.length > 1) {
    areaSelectValue = "__multi__";
  }
  const hasMultiAreas = selectedAreas.length > 1;

  let areasSummaryLabel = "ทุกตำบล";
  if (selectedAreas.length === 1) {
    areasSummaryLabel = getAreaById(selectedAreas[0]).shortName;
  } else if (selectedAreas.length > 1) {
    areasSummaryLabel = selectedAreas
      .map((areaId) => {
        return getAreaById(areaId).shortName;
      })
      .join(", ");
  }

  function commitHomeFilters(
    overrides: Partial<{
      mode: FeedMode;
      areas: SpecificAreaId[];
      categories: CategoryId[];
      onlyAvailable: boolean;
      query: string;
    }>,
    replaceHistory: boolean = false
  ) {
    const prev = filterRef.current;
    let nextMode = prev.mode;
    if (overrides.mode !== undefined) {
      nextMode = overrides.mode;
    }
    let nextAreas = prev.areas;
    if (overrides.areas !== undefined) {
      nextAreas = overrides.areas;
    }
    let nextCategories = prev.categories;
    if (overrides.categories !== undefined) {
      nextCategories = overrides.categories;
    }
    let nextOnlyAvailable = prev.onlyAvailable;
    if (overrides.onlyAvailable !== undefined) {
      nextOnlyAvailable = overrides.onlyAvailable;
    }
    let nextQuery = prev.query;
    if (overrides.query !== undefined) {
      nextQuery = overrides.query;
    }

    filterRef.current = {
      mode: nextMode,
      areas: nextAreas,
      categories: nextCategories,
      onlyAvailable: nextOnlyAvailable,
      query: nextQuery,
    };

    setActiveModeState(nextMode);
    setSelectedAreasState(nextAreas);
    setSelectedCategoriesState(nextCategories);
    setOnlyAvailableState(nextOnlyAvailable);
    setSearchQuery(nextQuery);

    const nextUrl = buildHomeUrl({
      mode: nextMode,
      areas: nextAreas,
      categories: nextCategories,
      onlyAvailable: nextOnlyAvailable,
      query: nextQuery,
    });
    lastPushedUrlRef.current = nextUrl;

    if (typeof window !== "undefined") {
      if (replaceHistory) {
        window.history.replaceState(null, "", nextUrl);
      } else {
        window.history.pushState(null, "", nextUrl);
      }
    }
  }

  function handleSearchChange(nextQuery: string) {
    commitHomeFilters({ query: nextQuery }, true);
  }

  function handleAreaSelect(nextValue: string) {
    if (nextValue === "__multi__") {
      return;
    }
    const nextArea = nextValue as SubDistrictId;
    setSelectedArea(nextArea);
    let nextAreas: SpecificAreaId[] = [];
    if (nextArea !== "all") {
      nextAreas = [nextArea];
    }
    commitHomeFilters({ areas: nextAreas });
  }

  function handleAreaToggle(areaId: SubDistrictId) {
    if (areaId === "all") {
      setSelectedArea("all");
      commitHomeFilters({ areas: [] });
      return;
    }

    const currentAreas = filterRef.current.areas;
    let nextAreas: SpecificAreaId[] = [];
    if (currentAreas.includes(areaId)) {
      nextAreas = currentAreas.filter((item) => {
        return item !== areaId;
      });
    } else {
      nextAreas = [...currentAreas, areaId];
    }

    if (nextAreas.length === 1) {
      setSelectedArea(nextAreas[0]);
    } else {
      setSelectedArea("all");
    }
    commitHomeFilters({ areas: nextAreas });
  }

  function handleAvailabilityToggle(nextEnabled: boolean) {
    setOnlyAvailable(nextEnabled);
    commitHomeFilters({ onlyAvailable: nextEnabled });
  }

  function clearFeedFilters() {
    setSelectedArea("all");
    setActiveMode("all");
    setSelectedCategory(null);
    setOnlyAvailable(false);
    commitHomeFilters(
      {
        mode: "all",
        areas: [],
        categories: [],
        onlyAvailable: false,
        query: "",
      },
      false
    );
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
      if (selectedAreas.length > 0 && !selectedAreas.includes(item.areaId)) {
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
      map[item.categoryId] = (map[item.categoryId] ?? 0) + 1;
    }
    return map;
  }, [listings, selectedAreas, onlyAvailable, searchQuery]);

  const modeListings = useMemo(() => {
    return listings.filter((listing) => {
      if (activeMode === "all") {
        return true;
      }
      if (searchQuery.trim().length > 0 && selectedCategories.length === 0) {
        return true;
      }
      return listing.mode === activeMode;
    });
  }, [listings, activeMode, searchQuery, selectedCategories]);

  const areaCounts = useMemo(() => {
    const map: Partial<Record<SubDistrictId, number>> = {};
    let totalMatching = 0;

    for (const item of modeListings) {
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(item.categoryId)
      ) {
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
  }, [modeListings, selectedCategories, onlyAvailable, searchQuery]);

  const rankedListings = useMemo(() => {
    let reviewList = reviews;
    if (dataSource === "supabase") {
      reviewList = [];
    }
    return rankListings({
      listings: modeListings,
      reviews: reviewList,
      selectedArea: "all",
      selectedAreas,
      categoryClicks: state.preferences.categoryClicks,
      searchQuery,
      selectedCategory: null,
      selectedCategories,
      onlyAvailable,
      nowMs: referenceNowMs,
    });
  }, [
    dataSource,
    modeListings,
    reviews,
    selectedAreas,
    state.preferences.categoryClicks,
    searchQuery,
    selectedCategories,
    onlyAvailable,
    referenceNowMs,
  ]);

  function handleCategoryToggle(categoryId: CategoryId) {
    recordCategoryClick(categoryId);

    const currentCategories = filterRef.current.categories;
    let nextCategories: CategoryId[] = [];
    if (currentCategories.includes(categoryId)) {
      nextCategories = currentCategories.filter((item) => {
        return item !== categoryId;
      });
    } else {
      nextCategories = [...currentCategories, categoryId];
    }

    let nextMode: FeedMode = filterRef.current.mode;
    if (nextCategories.length > 0 && nextMode !== "all") {
      let hasIncompatible = false;
      for (const catId of nextCategories) {
        const cat = getCategoryById(catId);
        if (cat.mode !== nextMode) {
          hasIncompatible = true;
          break;
        }
      }
      if (hasIncompatible) {
        nextMode = "all";
      }
    }

    setActiveMode(nextMode);
    if (nextCategories.length === 1) {
      setSelectedCategory(nextCategories[0]);
    } else {
      setSelectedCategory(null);
    }
    commitHomeFilters({ mode: nextMode, categories: nextCategories });
  }

  function handleBannerCategorySelect(categoryId: CategoryId) {
    const category = getCategoryById(categoryId);
    recordCategoryClick(categoryId);
    setActiveMode(category.mode);
    setSelectedCategory(categoryId);
    commitHomeFilters({ mode: category.mode, categories: [categoryId] });
  }

  function handleModePillClick(targetMode: FeedMode) {
    if (targetMode === "all") {
      setActiveMode("all");
      setSelectedCategory(null);
      commitHomeFilters({ mode: "all", categories: [] });
      return;
    }

    const nextCategories = filterRef.current.categories.filter((catId) => {
      return getCategoryById(catId).mode === targetMode;
    });

    setActiveMode(targetMode);
    if (nextCategories.length === 1) {
      setSelectedCategory(nextCategories[0]);
    } else {
      setSelectedCategory(null);
    }
    commitHomeFilters({ mode: targetMode, categories: nextCategories });
  }

  function getAllPillClass(): string {
    const isActive = activeMode === "all";
    if (isActive) {
      return "inline-flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1e293b] to-[#0f172a] px-3 text-[13px] font-bold text-white shadow-[0_6px_16px_rgba(15,23,42,0.20)] transition active:scale-[0.98] sm:flex-none sm:px-5 md:h-[44px] md:text-[13.5px]";
    }
    return "inline-flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98] sm:flex-none sm:px-5 md:h-[44px] md:text-[13.5px]";
  }

  function getServicePillClass(): string {
    const isActive = activeMode === "service";
    if (isActive) {
      return "inline-flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-3 text-[13px] font-bold text-white shadow-[0_6px_16px_rgba(13,148,136,0.26)] transition hover:brightness-105 active:scale-[0.98] md:h-[44px] md:gap-2 md:text-[13.5px]";
    }
    return "inline-flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-600 transition hover:bg-emerald-50/70 hover:text-[#0f766e] active:scale-[0.98] md:h-[44px] md:gap-2 md:text-[13.5px]";
  }

  function getMarketPillClass(): string {
    const isActive = activeMode === "market";
    if (isActive) {
      return "inline-flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3 text-[13px] font-bold text-white shadow-[0_6px_16px_rgba(249,115,22,0.26)] transition hover:brightness-105 active:scale-[0.98] md:h-[44px] md:gap-2 md:text-[13.5px]";
    }
    return "inline-flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-600 transition hover:bg-orange-50/70 hover:text-[#ea580c] active:scale-[0.98] md:h-[44px] md:gap-2 md:text-[13.5px]";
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
    selectedCategories.length > 0 ||
    onlyAvailable ||
    selectedAreas.length > 0 ||
    activeMode !== "all";

  const activeFilterCount =
    selectedAreas.length +
    selectedCategories.length +
    (function countAvail() {
      if (onlyAvailable) {
        return 1;
      }
      return 0;
    })();

  let isRegisteredPartner = false;
  let isAdminUser = false;
  let isPartnerMode = false;
  let mobileAvatarRingClass = "h-8 w-8 border-2 border-teal-400 shadow-sm";
  let mobileRoleChipLabel = "";
  let mobileRoleChipClass = "";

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

    if (isAdminUser) {
      mobileAvatarRingClass = "h-8 w-8 border-2 border-slate-900 shadow-sm";
      mobileRoleChipLabel = "แอดมิน";
      mobileRoleChipClass =
        "rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white";
    } else if (isPartnerMode) {
      mobileAvatarRingClass = "h-8 w-8 border-2 border-[#f97316] shadow-sm";
      mobileRoleChipLabel = "ร้านค้า";
      mobileRoleChipClass =
        "rounded-full bg-[#f97316] px-2 py-0.5 text-[10px] font-extrabold text-white";
    }
  }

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
  if (selectedCategories.length === 1) {
    sectionHeadingText = `หมวดหมู่: ${getCategoryById(selectedCategories[0]).label}`;
  } else if (selectedCategories.length > 1) {
    const joinedCats = selectedCategories
      .map((catId) => {
        return getCategoryById(catId).shortLabel;
      })
      .join(", ");
    sectionHeadingText = `หมวดหมู่ (${selectedCategories.length}): ${joinedCats}`;
  }
  if (selectedAreas.length > 0) {
    sectionHeadingText = `${sectionHeadingText} • ${areasSummaryLabel}`;
  }

  let mobileFilterBtnClass =
    "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0d9488] shadow-sm transition hover:border-teal-300";
  if (showMobileFilters || activeFilterCount > 0) {
    mobileFilterBtnClass =
      "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#0d9488] bg-[#0d9488] text-white shadow-sm transition";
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

  let mobileSectionHeading = `แนะนำใกล้ ${areasSummaryLabel}`;
  if (selectedCategories.length === 1) {
    mobileSectionHeading = `หมวด: ${getCategoryById(selectedCategories[0]).label}`;
  } else if (selectedCategories.length > 1) {
    mobileSectionHeading = `เลือก ${selectedCategories.length} หมวดหมู่`;
  }

  let emptyStateTitle = "ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา";
  let emptyStateSubtitle =
    "ลองเปลี่ยนคำค้น เช่น “แอร์ไม่เย็น”, “ไฟดับ”, หรือ “แกงถุง”";
  if (selectedAreas.length > 0 && searchQuery.trim().length === 0) {
    emptyStateTitle = `ยังไม่มีรายการใน${areasSummaryLabel}`;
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
    <div className="bg-[#faf9f6] pb-24 md:pb-10">
      {/* Mobile-only Header */}
      <header className="sticky top-0 z-20 border-b border-teal-100/70 bg-[#faf9f6]/92 backdrop-blur-xl md:hidden">
        <div className="h-[2.5px] w-full bg-gradient-to-r from-[#0f766e] via-[#10b981] via-55% to-[#f97316]" />
        <div className="px-4 pb-2.5 pt-3">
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
                  value={areaSelectValue}
                  onChange={(event) => {
                    handleAreaSelect(event.target.value);
                  }}
                  className="appearance-none bg-transparent pr-4 text-[11.5px] font-semibold text-[#0d9488] focus:outline-none"
                >
                  {hasMultiAreas && (
                    <option value="__multi__">
                      เลือก {selectedAreas.length} ตำบล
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
                {mobileRoleChipLabel.length > 0 && (
                  <span className={mobileRoleChipClass}>
                    {mobileRoleChipLabel}
                  </span>
                )}
                <Link
                  href="/profile"
                  className="shrink-0 rounded-full"
                  aria-label="โปรไฟล์ชุมชน"
                >
                  <DefaultAvatar
                    src={authUser.avatarUrl}
                    alt="โปรไฟล์ผู้ใช้งาน"
                    className={mobileAvatarRingClass}
                    iconClassName="h-4 w-4"
                  />
                </Link>
                <NotificationDropdown variant="mobile" />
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
            {activeFilterCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f97316] px-1 text-[9.5px] font-extrabold text-white ring-2 ring-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {showMobileFilters && (
          <div className="mt-2.5 max-h-[65vh] space-y-3 overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-3.5 shadow-md">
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
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  ล้างทั้งหมด
                </button>
              )}
            </div>

            {/* Mobile Multi-select Areas */}
            <div className="border-t border-slate-100 pt-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11.5px] font-bold text-slate-800">
                  ตำบล (เลือกได้หลายอัน)
                </p>
                {selectedAreas.length > 0 && (
                  <span className="rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-bold text-[#0f766e]">
                    เลือก {selectedAreas.length}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {areas.map((area) => {
                  let isAreaActive = false;
                  if (area.id === "all") {
                    isAreaActive = selectedAreas.length === 0;
                  } else {
                    isAreaActive = selectedAreas.includes(area.id);
                  }
                  let chipClass =
                    "inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700";
                  if (isAreaActive) {
                    chipClass =
                      "inline-flex items-center gap-1 rounded-full bg-[#0d9488] px-2.5 py-1 text-[11px] font-bold text-white";
                  }
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => {
                        handleAreaToggle(area.id);
                      }}
                      className={chipClass}
                    >
                      {isAreaActive && area.id !== "all" && (
                        <Check className="h-3 w-3" />
                      )}
                      <span>{area.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Multi-select Categories */}
            <div className="border-t border-slate-100 pt-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11.5px] font-bold text-slate-800">
                  หมวดหมู่ (เลือกได้หลายอัน)
                </p>
                {selectedCategories.length > 0 && (
                  <span className="rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-bold text-[#0f766e]">
                    เลือก {selectedCategories.length}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((category) => {
                  const isCatActive = selectedCategories.includes(category.id);
                  let chipClass =
                    "inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700";
                  if (isCatActive) {
                    chipClass =
                      "inline-flex items-center gap-1 rounded-full border border-[#0d9488] bg-[#ecfdf5] px-2.5 py-1 text-[11px] font-bold text-[#0f766e]";
                  }
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        handleCategoryToggle(category.id);
                      }}
                      className={chipClass}
                    >
                      {isCatActive && <Check className="h-3 w-3" />}
                      <span>{category.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-2.5">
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
        </div>
      </header>

      {/* Responsive Workspace Wrapper */}
      <div className="mx-auto max-w-[1440px] px-4 pt-3 md:px-5 md:pt-5 lg:px-6">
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
            value={areaSelectValue}
            onChange={(event) => {
              handleAreaSelect(event.target.value);
            }}
            aria-label="เลือกตำบล/พื้นที่"
            className="h-11 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm focus:border-[#0d9488] focus:outline-none"
          >
            {hasMultiAreas && (
              <option value="__multi__">
                เลือก {selectedAreas.length} ตำบล
              </option>
            )}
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
            className="no-scrollbar sticky top-[86px] hidden max-h-[calc(100vh-102px)] w-[248px] shrink-0 overflow-y-auto pb-2 lg:block"
          >
            <div className="kb-card rounded-3xl border border-slate-200/80 p-4 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
              {/* Header: ตัวกรอง | ล้างค่า */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#0d9488]">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    ตัวกรอง
                  </h2>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0d9488] px-1.5 text-[10px] font-extrabold text-white">
                      {activeFilterCount}
                    </span>
                  )}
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

              {/* ตำบล multi-select buttons */}
              <div className="mt-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-700">ตำบล</p>
                  <span className="text-[10.5px] font-medium text-slate-400">
                    เลือกได้หลายอัน
                  </span>
                </div>
                <div className="space-y-1.5">
                  {areas.map((area) => {
                    let isSelected = false;
                    if (area.id === "all") {
                      isSelected = selectedAreas.length === 0;
                    } else {
                      isSelected = selectedAreas.includes(area.id);
                    }
                    const count = areaCounts[area.id] ?? 0;
                    let areaBtnClass =
                      "flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-[#ecfdf5]/40";
                    let areaBadgeClass =
                      "inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10.5px] font-semibold text-slate-500";
                    let areaCheckClass =
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-300 bg-white text-transparent transition";
                    if (isSelected) {
                      areaBtnClass =
                        "flex w-full items-center justify-between gap-2 rounded-xl bg-[#0d9488] px-3 py-2 text-xs font-bold text-white shadow-sm transition";
                      areaBadgeClass =
                        "inline-flex h-5 min-w-[24px] shrink-0 items-center justify-center rounded-full bg-white/25 px-1.5 text-[10.5px] font-bold text-white";
                      areaCheckClass =
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border border-white/60 bg-white/20 text-white transition";
                    }

                    return (
                      <button
                        key={area.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          handleAreaToggle(area.id);
                        }}
                        className={areaBtnClass}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {area.id !== "all" && (
                            <span className={areaCheckClass}>
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </span>
                          )}
                          <span className="truncate">{area.shortName}</span>
                        </span>
                        <span className={areaBadgeClass}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* หมวดหมู่ multi-select rows with colored icons & pill counts */}
              <div className="mt-4 border-t border-slate-100 pt-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-700">หมวดหมู่</p>
                  <span className="text-[10.5px] font-medium text-slate-400">
                    เลือกได้หลายอัน
                  </span>
                </div>
                <div className="space-y-1">
                  {CATEGORIES.map((category) => {
                    const isSelected = selectedCategories.includes(category.id);
                    const count = categoryCounts[category.id] ?? 0;
                    let catBtnClass =
                      "flex w-full items-center justify-between gap-2 rounded-xl border border-transparent px-2 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50";
                    let catBadgeClass =
                      "inline-flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10.5px] font-semibold text-slate-500";
                    let catCheckClass =
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border border-slate-300 bg-white text-transparent transition";
                    if (isSelected) {
                      catBtnClass =
                        "flex w-full items-center justify-between gap-2 rounded-xl border border-[#0d9488]/40 bg-[#ecfdf5] px-2 py-2 text-xs font-bold text-[#0f766e] transition";
                      catBadgeClass =
                        "inline-flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-full bg-[#0d9488] px-1.5 text-[10.5px] font-bold text-white";
                      catCheckClass =
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#0d9488] bg-[#0d9488] text-white transition";
                    }

                    return (
                      <button
                        key={category.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          handleCategoryToggle(category.id);
                        }}
                        className={catBtnClass}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={catCheckClass}>
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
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
                handleBannerCategorySelect(categoryId);
              }}
            />

            {/* Mode Switcher: Elevated Segmented Tray */}
            <section
              role="tablist"
              aria-label="สลับโหมดการแสดงผล"
              className="flex items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_4px_16px_rgba(15,23,42,0.04)] md:gap-2"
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

            {/* Quick Search Suggestions Strip (md+) */}
            <div className="hidden flex-wrap items-center gap-1.5 px-0.5 md:flex">
              <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-[#f97316]" />
                <span>ค้นหายอดนิยม:</span>
              </span>
              {QUICK_SEARCH_SUGGESTIONS.map((term) => {
                const isTermActive = searchQuery.trim() === term;
                let pillClass =
                  "rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-slate-600 shadow-xs transition hover:border-teal-300 hover:bg-[#ecfdf5] hover:text-[#0f766e]";
                if (isTermActive) {
                  pillClass =
                    "rounded-full border border-[#0d9488] bg-[#0d9488] px-2.5 py-0.5 text-[11.5px] font-bold text-white shadow-xs transition";
                }
                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      if (isTermActive) {
                        handleSearchChange("");
                      } else {
                        handleSearchChange(term);
                      }
                    }}
                    className={pillClass}
                  >
                    {term}
                  </button>
                );
              })}
            </div>

            {/* Category Quick Grid (Mobile & Tablet only — Desktop uses left sidebar to avoid duplicate category filters) */}
            <section
              aria-label="หมวดหมู่บริการและตลาด"
              className="lg:hidden"
            >
              <div className={categoryGridClass}>
                {visibleCategories.map((category) => {
                  const isSelected = selectedCategories.includes(category.id);
                  let tileWrapClass =
                    "md:border-slate-200/80 md:hover:-translate-y-0.5 md:hover:border-teal-300 md:hover:shadow-md";
                  let tileIconRingClass = "group-hover:scale-105";
                  let tileLabelClass =
                    "text-[11px] font-semibold leading-tight text-slate-700";
                  if (isSelected) {
                    tileWrapClass =
                      "md:border-[#0d9488] md:bg-[#ecfdf5] md:shadow-sm md:ring-1 md:ring-[#0d9488]/30";
                    tileIconRingClass =
                      "ring-2 ring-[#0d9488] ring-offset-2 md:ring-0";
                    tileLabelClass =
                      "text-[11px] font-bold leading-tight text-[#0f766e]";
                  }
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        handleCategoryToggle(category.id);
                      }}
                      className={`group relative flex flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center transition active:scale-95 md:border md:bg-white md:px-1.5 md:py-2.5 md:shadow-[0_2px_8px_rgba(15,23,42,0.03)] ${tileWrapClass}`}
                    >
                      {isSelected && (
                        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#0d9488] text-white shadow-xs">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition md:h-10 md:w-10 md:rounded-xl md:shadow-none ${category.bgClass} ${category.textClass} ${tileIconRingClass}`}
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
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-1">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${headingIconWrapClass}`}
                >
                  {activeMode === "market" && <Store className="h-4 w-4" />}
                  {activeMode === "service" && <Wrench className="h-4 w-4" />}
                  {activeMode === "all" && <Home className="h-4 w-4" />}
                </span>
                <h2 className="flex min-w-0 items-center gap-2 truncate text-[14px] font-extrabold text-slate-900 md:text-[16.5px]">
                  <span className="truncate md:hidden">{mobileSectionHeading}</span>
                  <span className="hidden truncate md:inline">
                    {sectionHeadingText}
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    {rankedListings.length}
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

            {/* Active Multi-Filter Chips */}
            {activeFilterCount > 0 && (
              <div
                aria-label="ตัวกรองที่เลือกอยู่"
                className="flex flex-wrap items-center gap-1.5 px-0.5"
              >
                {selectedAreas.map((areaId) => {
                  const area = getAreaById(areaId);
                  return (
                    <button
                      key={`chip-area-${areaId}`}
                      type="button"
                      onClick={() => {
                        handleAreaToggle(areaId);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-[#ecfdf5] px-2.5 py-1 text-[11.5px] font-bold text-[#0f766e] transition hover:bg-emerald-100"
                    >
                      <span>{area.shortName}</span>
                      <X className="h-3 w-3" />
                    </button>
                  );
                })}

                {selectedCategories.map((catId) => {
                  const category = getCategoryById(catId);
                  return (
                    <button
                      key={`chip-cat-${catId}`}
                      type="button"
                      onClick={() => {
                        handleCategoryToggle(catId);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11.5px] font-bold text-[#ea580c] transition hover:bg-orange-100"
                    >
                      <span>{category.shortLabel}</span>
                      <X className="h-3 w-3" />
                    </button>
                  );
                })}

                {onlyAvailable && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAvailabilityToggle(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <span>เฉพาะที่ว่าง / เปิดร้าน</span>
                    <X className="h-3 w-3" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    clearFeedFilters();
                  }}
                  className="px-1.5 text-[11.5px] font-bold text-rose-600 hover:underline"
                >
                  ล้างทั้งหมด
                </button>
              </div>
            )}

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

          {/* Desktop Right Sidebar */}
          <aside
            aria-label="ข่าวสารและรอบจัดส่งชุมชน"
            className="no-scrollbar sticky top-[86px] hidden max-h-[calc(100vh-102px)] w-[274px] shrink-0 flex-col gap-4 overflow-y-auto pb-2 xl:flex"
          >
            {/* Card 1: ข่าวสารชุมชน */}
            <div className="kb-card rounded-3xl border border-slate-200/80 p-4 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#0d9488]">
                    <Newspaper className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    ข่าวสารชุมชน
                  </h2>
                </div>
                {authUser && (
                  <Link
                    href="/notifications"
                    className="inline-flex items-center gap-0.5 text-xs font-bold text-[#0d9488] hover:underline"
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
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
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
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                        {item.content}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Card 2: รอบส่งวันนี้ */}
            <div className="kb-card rounded-3xl border border-slate-200/80 p-4 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-orange-50 text-[#f97316]">
                    <Truck className="h-3.5 w-3.5" />
                  </span>
                  <h2 className="text-[14.5px] font-extrabold text-slate-900">
                    รอบส่งวันนี้
                  </h2>
                </div>
                <span className="inline-flex rounded-full bg-orange-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#ea580c] ring-1 ring-orange-200/70">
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

              <button
                type="button"
                onClick={() => {
                  handleModePillClick("market");
                }}
                className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3 text-xs font-bold text-white shadow-[0_6px_16px_rgba(249,115,22,0.24)] transition hover:brightness-105"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>สั่งของรอบเย็น 16:30</span>
              </button>

              <div className="mt-2 flex flex-col gap-1.5">
                {authUser && !isPartnerMode && !isAdminUser && (
                  <Link
                    href="/profile?tab=orders"
                    className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-teal-200 bg-[#ecfdf5] px-2 text-[11.5px] font-bold text-[#0f766e] transition hover:bg-emerald-100"
                  >
                    คำสั่งซื้อของฉัน
                  </Link>
                )}

                {!isRegisteredPartner && !isPartnerMode && !isAdminUser && (
                  <Link
                    href="/partner/register"
                    className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-orange-200 bg-orange-50 px-2 text-[11.5px] font-bold text-[#ea580c] transition hover:bg-orange-100"
                  >
                    + สมัครช่าง / เปิดร้านค้า
                  </Link>
                )}

                {isPartnerMode && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      href="/partner/dashboard"
                      className="inline-flex min-h-[36px] items-center justify-center rounded-xl bg-orange-50 px-2 text-[11px] font-extrabold text-[#c2410c] ring-1 ring-orange-200 transition hover:bg-orange-100"
                    >
                      จัดการหน้าร้าน
                    </Link>
                    <Link
                      href="/partner/dashboard/orders"
                      className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-orange-200 bg-white px-2 text-[11px] font-bold text-[#ea580c] transition hover:bg-orange-50"
                    >
                      ออเดอร์เข้า
                    </Link>
                  </div>
                )}

                {isAdminUser && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      href="/partner/dashboard"
                      className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 transition hover:border-teal-300 hover:text-[#0d9488]"
                    >
                      จัดการหน้าร้าน
                    </Link>
                    <Link
                      href="/admin"
                      className="inline-flex min-h-[34px] items-center justify-center rounded-xl bg-slate-900 px-2 text-[11px] font-bold text-white transition hover:bg-slate-800"
                    >
                      ระบบแอดมิน
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Community Footer */}
        <footer className="mt-8 hidden items-center justify-between gap-4 border-t border-slate-200/70 pt-5 text-xs text-slate-500 md:flex">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ecfdf5] text-[#0d9488]">
              <HornbillIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="font-bold text-slate-700">
                ใกล้บ้าน (KlaiBaan) • อ.แว้ง จ.นราธิวาส
              </p>
              <p className="text-[11px] text-slate-400">
                ศูนย์รวมช่างฝีมือและตลาดของกินชุมชนในดินแดนนกเงือก
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 font-semibold text-slate-600">
            <Link href="/partner/dashboard" className="hover:text-[#0d9488]">
              จัดการร้านค้า
            </Link>
            <Link href="/notifications" className="hover:text-[#0d9488]">
              ข่าวสารชุมชน
            </Link>
            <Link href="/admin" className="hover:text-[#0d9488]">
              แอดมิน
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
