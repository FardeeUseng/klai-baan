import { AREAS, CATEGORIES } from "@/data/mockData";
import type { CategoryId, FeedMode, SubDistrictId } from "@/types/klaibaan";

const VALID_MODES: ReadonlySet<string> = new Set(["all", "service", "market"]);
const VALID_AREAS: ReadonlySet<string> = new Set(
  AREAS.map((area) => {
    return area.id;
  })
);
const VALID_CATEGORIES: ReadonlySet<string> = new Set(
  CATEGORIES.map((category) => {
    return category.id;
  })
);

export function parseFeedModeParam(raw: string | null): FeedMode | null {
  if (!raw) {
    return null;
  }
  const value = raw.trim().toLowerCase();
  if (VALID_MODES.has(value)) {
    return value as FeedMode;
  }
  return null;
}

export function parseAreaParam(raw: string | null): SubDistrictId | null {
  if (!raw) {
    return null;
  }
  const value = raw.trim().toLowerCase();
  if (VALID_AREAS.has(value)) {
    return value as SubDistrictId;
  }
  return null;
}

export function parseCategoryParam(raw: string | null): CategoryId | null {
  if (!raw) {
    return null;
  }
  const value = raw.trim().toLowerCase();
  if (VALID_CATEGORIES.has(value)) {
    return value as CategoryId;
  }
  return null;
}

export function parseOnlyAvailableParam(raw: string | null): boolean | null {
  if (!raw) {
    return null;
  }
  const value = raw.trim().toLowerCase();
  if (value === "1" || value === "true") {
    return true;
  }
  if (value === "0" || value === "false") {
    return false;
  }
  return null;
}

export function getSingleQueryValue(
  value: string | string[] | undefined
): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && value.length > 0) {
    return value[0];
  }
  return null;
}

export interface HomeUrlFilterState {
  mode: FeedMode;
  area: SubDistrictId;
  category: CategoryId | null;
  onlyAvailable: boolean;
  query: string;
}

export function buildHomeUrl(state: HomeUrlFilterState): string {
  const params = new URLSearchParams();

  if (state.mode !== "all") {
    params.set("mode", state.mode);
  }
  if (state.area !== "all") {
    params.set("area", state.area);
  }
  if (state.category !== null) {
    params.set("cat", state.category);
  }
  if (state.onlyAvailable) {
    params.set("avail", "1");
  }

  const trimmedQuery = state.query.trim();
  if (trimmedQuery.length > 0) {
    params.set("q", trimmedQuery);
  }

  const queryString = params.toString();
  if (queryString.length === 0) {
    return "/";
  }
  return `/?${queryString}`;
}
