import type {
  BannerItem,
  CategoryId,
  ReviewItem,
  ListingItem,
  RankedListing,
  SubDistrictId,
} from "@/types/klaibaan";

import { CATEGORIES } from "@/data/mockData";

const BAYESIAN_CONFIDENCE_M = 5;
const DEFAULT_GLOBAL_MEAN = 4.5;

const CATEGORY_KEYWORD_MAP: Map<CategoryId, string[]> =
  buildCategoryKeywordMap();

function buildCategoryKeywordMap(): Map<CategoryId, string[]> {
  const map = new Map<CategoryId, string[]>();
  for (const category of CATEGORIES) {
    map.set(category.id, category.searchKeywords);
  }
  return map;
}

export function calculateBayesianAverage(
  rating: number,
  reviewCount: number,
  globalMean: number = DEFAULT_GLOBAL_MEAN,
  confidenceWeight: number = BAYESIAN_CONFIDENCE_M,
): number {
  const safeCount = Math.max(0, reviewCount);
  const numerator = confidenceWeight * globalMean + safeCount * rating;
  const denominator = confidenceWeight + safeCount;
  if (denominator <= 0) {
    return globalMean;
  }
  return Number((numerator / denominator).toFixed(2));
}

export function calculateGlobalMeanRating(
  listings: ListingItem[],
  reviews: ReviewItem[],
): number {
  if (listings.length === 0) {
    return DEFAULT_GLOBAL_MEAN;
  }

  let totalScore = 0;
  let totalWeight = 0;

  for (const listing of listings) {
    const metrics = getListingRatingMetrics(listing, reviews);
    totalScore += metrics.rating * metrics.count;
    totalWeight += metrics.count;
  }

  if (totalWeight === 0) {
    return DEFAULT_GLOBAL_MEAN;
  }

  return Number((totalScore / totalWeight).toFixed(2));
}

export function getListingRatingMetrics(
  listing: ListingItem,
  allReviews: ReviewItem[],
): { rating: number; count: number } {
  const activeUserReviews = allReviews.filter((review) => {
    return review.listingId === listing.id && !review.isHidden;
  });

  if (activeUserReviews.length === 0) {
    return {
      rating: listing.baseRating,
      count: listing.baseReviewCount,
    };
  }

  const baseSum = listing.baseRating * listing.baseReviewCount;
  let userSum = 0;
  for (const review of activeUserReviews) {
    userSum += review.rating;
  }

  const totalCount = listing.baseReviewCount + activeUserReviews.length;
  const weightedAverage = (baseSum + userSum) / totalCount;

  return {
    rating: Number(weightedAverage.toFixed(1)),
    count: totalCount,
  };
}

function isUpdatedWithin24Hours(updatedAtIso: string, nowMs: number): boolean {
  const updatedMs = Date.parse(updatedAtIso);
  if (Number.isNaN(updatedMs)) {
    return false;
  }
  const diffHours = Math.max(0, (nowMs - updatedMs) / (1000 * 60 * 60));
  if (diffHours <= 24) {
    return true;
  }
  return false;
}

function normalizeThaiQuery(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, " ");
}

function hasBigramOverlap(query: string, target: string): boolean {
  if (query.length < 3 || target.length < 3) {
    return false;
  }

  const cleanQuery = query.replace(/\s+/g, "");
  const cleanTarget = target.replace(/\s+/g, "");

  let matchCount = 0;
  let totalBigrams = 0;

  for (let i = 0; i < cleanQuery.length - 1; i += 1) {
    const bigram = cleanQuery.slice(i, i + 2);
    totalBigrams += 1;
    if (cleanTarget.includes(bigram)) {
      matchCount += 1;
    }
  }

  if (totalBigrams === 0) {
    return false;
  }

  return matchCount / totalBigrams >= 0.6;
}

export function matchListingSearch(
  listing: ListingItem,
  rawQuery: string,
): { matched: boolean; reason: string | null } {
  const query = normalizeThaiQuery(rawQuery);
  if (query.length === 0) {
    return { matched: true, reason: null };
  }

  const categoryKeywords = CATEGORY_KEYWORD_MAP.get(listing.categoryId) ?? [];
  const category = CATEGORIES.find((item) => {
    return item.id === listing.categoryId;
  });
  let categoryLabel = "";
  if (category) {
    categoryLabel = category.label;
  }

  const directText = [
    listing.name,
    listing.shortTitle,
    listing.tagline,
    listing.description,
    listing.serviceAreasLabel,
    categoryLabel,
    ...listing.keywords,
  ]
    .join(" ")
    .toLowerCase();

  if (directText.includes(query)) {
    return { matched: true, reason: null };
  }

  const queryTerms = query.split(" ").filter((term) => {
    return term.length > 0;
  });

  if (queryTerms.length > 1) {
    const allTermsMatch = queryTerms.every((term) => {
      return directText.includes(term);
    });
    if (allTermsMatch) {
      return { matched: true, reason: null };
    }
  }

  for (const keyword of categoryKeywords) {
    const normalizedKeyword = keyword.toLowerCase();
    if (
      normalizedKeyword.includes(query) ||
      query.includes(normalizedKeyword) ||
      hasBigramOverlap(query, normalizedKeyword)
    ) {
      return {
        matched: true,
        reason: `ใกล้เคียงกับ "${keyword}"`,
      };
    }
  }

  if (hasBigramOverlap(query, listing.name.toLowerCase())) {
    return { matched: true, reason: "คำค้นหาใกล้เคียง" };
  }

  return { matched: false, reason: null };
}

export function rankListings(params: {
  listings: ListingItem[];
  reviews: ReviewItem[];
  selectedArea: SubDistrictId;
  selectedAreas?: Exclude<SubDistrictId, "all">[];
  categoryClicks: Partial<Record<CategoryId, number>>;
  searchQuery: string;
  selectedCategory: CategoryId | null;
  selectedCategories?: CategoryId[];
  onlyAvailable: boolean;
  nowMs: number;
}): RankedListing[] {
  const {
    listings,
    reviews,
    selectedArea,
    selectedAreas,
    categoryClicks,
    searchQuery,
    selectedCategory,
    selectedCategories,
    onlyAvailable,
    nowMs,
  } = params;

  let activeAreas: Exclude<SubDistrictId, "all">[] = [];
  if (selectedAreas !== undefined) {
    activeAreas = selectedAreas;
  } else if (selectedArea !== "all") {
    activeAreas = [selectedArea];
  }

  let activeCategories: CategoryId[] = [];
  if (selectedCategories !== undefined) {
    activeCategories = selectedCategories;
  } else if (selectedCategory !== null) {
    activeCategories = [selectedCategory];
  }

  const globalMean = calculateGlobalMeanRating(listings, reviews);
  const ranked: RankedListing[] = [];

  for (const listing of listings) {
    if (activeAreas.length > 0 && !activeAreas.includes(listing.areaId)) {
      continue;
    }

    if (
      activeCategories.length > 0 &&
      !activeCategories.includes(listing.categoryId)
    ) {
      continue;
    }

    if (onlyAvailable && !listing.isAvailable) {
      continue;
    }

    const searchResult = matchListingSearch(listing, searchQuery);
    if (!searchResult.matched) {
      continue;
    }

    const metrics = getListingRatingMetrics(listing, reviews);
    const bayesianScore = calculateBayesianAverage(
      metrics.rating,
      metrics.count,
      globalMean,
      BAYESIAN_CONFIDENCE_M,
    );

    let availabilityBonus = 0;
    if (listing.isAvailable) {
      availabilityBonus = 2.0;
    }

    let recencyBonus = 0;
    if (isUpdatedWithin24Hours(listing.updatedAt, nowMs)) {
      recencyBonus = 0.5;
    }

    const matchedArea =
      activeAreas.length > 0 && activeAreas.includes(listing.areaId);
    let areaBonus = 0;
    if (matchedArea) {
      areaBonus = 0.35;
    }

    const clickCount = categoryClicks[listing.categoryId] ?? 0;
    const personalizedBoost = Math.min(
      0.3,
      Number((clickCount * 0.08).toFixed(2)),
    );

    const totalScore = Number(
      (
        bayesianScore +
        availabilityBonus +
        recencyBonus +
        areaBonus +
        personalizedBoost
      ).toFixed(2),
    );

    ranked.push({
      listing,
      displayRating: metrics.rating,
      displayReviewCount: metrics.count,
      bayesianScore,
      rankingScore: totalScore,
      matchedArea,
      personalizedBoost,
      matchReason: searchResult.reason,
    });
  }

  return ranked.toSorted((a, b) => {
    if (b.rankingScore !== a.rankingScore) {
      return b.rankingScore - a.rankingScore;
    }
    return b.displayReviewCount - a.displayReviewCount;
  });
}

export function weightedRandomRotateBanners(
  banners: BannerItem[],
  randomFn: () => number = Math.random,
): BannerItem[] {
  const pool = banners.filter((banner) => {
    return banner.isActive && banner.weight > 0;
  });

  if (pool.length <= 1) {
    return pool;
  }

  const remaining = [...pool];
  const ordered: BannerItem[] = [];

  while (remaining.length > 0) {
    let totalWeight = 0;
    for (const item of remaining) {
      totalWeight += Math.max(1, item.weight);
    }

    let threshold = randomFn() * totalWeight;
    let pickedIndex = remaining.length - 1;

    for (let i = 0; i < remaining.length; i += 1) {
      threshold -= Math.max(1, remaining[i].weight);
      if (threshold <= 0) {
        pickedIndex = i;
        break;
      }
    }

    const pickedItems = remaining.splice(pickedIndex, 1);
    if (pickedItems.length > 0) {
      ordered.push(pickedItems[0]);
    }
  }

  return ordered;
}
