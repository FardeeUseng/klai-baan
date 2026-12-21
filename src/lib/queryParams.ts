import type { CategoryId, FeedMode, SubDistrictId } from "@/types/klaibaan";

import { AREAS, CATEGORIES } from "@/data/mockData";

type SpecificAreaId = Exclude<SubDistrictId, "all">;

const VALID_MODES: ReadonlySet<string> = new Set(["all", "service", "market"]);
const VALID_AREAS: ReadonlySet<string> = new Set(
  AREAS.map((area) => {
    return area.id;
  }),
);
const VALID_CATEGORIES: ReadonlySet<string> = new Set(
  CATEGORIES.map((category) => {
    return category.id;
  }),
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

export function parseAreaListParam(raw: string | null): SpecificAreaId[] {
  if (!raw) {
    return [];
  }
  const seen = new Set<SpecificAreaId>();
  const result: SpecificAreaId[] = [];
  const parts = raw.split(",");
  for (const part of parts) {
    const value = part.trim().toLowerCase();
    if (value === "all" || value.length === 0) {
      continue;
    }
    if (VALID_AREAS.has(value)) {
      const areaId = value as SpecificAreaId;
      if (!seen.has(areaId)) {
        seen.add(areaId);
        result.push(areaId);
      }
    }
  }
  return result;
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

export function parseCategoryListParam(raw: string | null): CategoryId[] {
  if (!raw) {
    return [];
  }
  const seen = new Set<CategoryId>();
  const result: CategoryId[] = [];
  const parts = raw.split(",");
  for (const part of parts) {
    const value = part.trim().toLowerCase();
    if (value.length === 0) {
      continue;
    }
    if (VALID_CATEGORIES.has(value)) {
      const categoryId = value as CategoryId;
      if (!seen.has(categoryId)) {
        seen.add(categoryId);
        result.push(categoryId);
      }
    }
  }
  return result;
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
  value: string | string[] | undefined,
): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && value.length > 0) {
    return value[0];
  }
  return null;
}

export function getJoinedQueryValue(
  value: string | string[] | undefined,
): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && value.length > 0) {
    return value.join(",");
  }
  return null;
}

export interface HomeUrlFilterState {
  mode: FeedMode;
  area?: SubDistrictId;
  areas?: SpecificAreaId[];
  category?: CategoryId | null;
  categories?: CategoryId[];
  onlyAvailable: boolean;
  query: string;
}

export function buildHomeUrl(state: HomeUrlFilterState): string {
  const params = new URLSearchParams();

  if (state.mode !== "all") {
    params.set("mode", state.mode);
  }

  let areaList: SpecificAreaId[] = [];
  if (state.areas !== undefined) {
    areaList = state.areas;
  } else if (state.area !== undefined && state.area !== "all") {
    areaList = [state.area];
  }
  if (areaList.length > 0) {
    params.set("area", areaList.join(","));
  }

  let categoryList: CategoryId[] = [];
  if (state.categories !== undefined) {
    categoryList = state.categories;
  } else if (state.category !== undefined && state.category !== null) {
    categoryList = [state.category];
  }
  if (categoryList.length > 0) {
    params.set("cat", categoryList.join(","));
  }

  if (state.onlyAvailable) {
    params.set("avail", "1");
  }

  const trimmedQuery = state.query.trim();
  if (trimmedQuery.length > 0) {
    params.set("q", trimmedQuery);
  }

  const queryString = params.toString().replaceAll("%2C", ",");
  if (queryString.length === 0) {
    return "/";
  }
  return `/?${queryString}`;
}
