import {
  INITIAL_BANNERS,
  INITIAL_CART_ITEMS,
  DEFAULT_EMERGENCY_ALERT,
  INITIAL_PENDING_PARTNERS,
} from "@/data/mockData";
import type { PersistedAppState } from "@/types/klaibaan";

export const STORAGE_KEY = "klaibaan_mvp_state_v5";
export const CURRENT_SCHEMA_VERSION = 5;

export function createDefaultPersistedState(): PersistedAppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: {
      selectedArea: "all",
      activeMode: "all",
      selectedCategory: null,
      onlyAvailable: false,
      categoryClicks: {},
    },
    emergencyAlert: { ...DEFAULT_EMERGENCY_ALERT },
    banners: INITIAL_BANNERS.map((banner) => {
      return { ...banner };
    }),
    customListings: [],
    listingOverrides: {},
    ownerReplies: {},
    reviews: [],
    questions: [],
    pendingPartners: INITIAL_PENDING_PARTNERS.map((partner) => {
      return { ...partner };
    }),
    approvedPartnerIds: [],
    rejectedPartnerIds: [],
    hiddenReviewIds: [],
    deletedReviewIds: [],
    hiddenQuestionIds: [],
    deletedQuestionIds: [],
    readNotificationIds: [],
    ownerJobCountOffset: 0,
    cartItems: INITIAL_CART_ITEMS.map((item) => {
      return { ...item };
    }),
    marketOrders: [],
    callCounts: {},
    bookmarkedListingIds: [],
  };
}

export function loadPersistedState(): PersistedAppState {
  const fallback = createDefaultPersistedState();
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!parsed || parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      return fallback;
    }

    let selectedCategory = fallback.preferences.selectedCategory;
    if (
      parsed.preferences &&
      parsed.preferences.selectedCategory !== undefined
    ) {
      selectedCategory = parsed.preferences.selectedCategory;
    }

    let onlyAvailable = fallback.preferences.onlyAvailable;
    if (
      parsed.preferences &&
      typeof parsed.preferences.onlyAvailable === "boolean"
    ) {
      onlyAvailable = parsed.preferences.onlyAvailable;
    }

    let banners = fallback.banners;
    if (Array.isArray(parsed.banners) && parsed.banners.length > 0) {
      banners = parsed.banners;
    }

    let customListings = fallback.customListings;
    if (Array.isArray(parsed.customListings)) {
      customListings = parsed.customListings;
    }

    let listingOverrides = fallback.listingOverrides;
    if (
      parsed.listingOverrides &&
      typeof parsed.listingOverrides === "object"
    ) {
      listingOverrides = parsed.listingOverrides;
    }

    let ownerReplies = fallback.ownerReplies;
    if (parsed.ownerReplies && typeof parsed.ownerReplies === "object") {
      ownerReplies = parsed.ownerReplies;
    }

    let reviews = fallback.reviews;
    if (Array.isArray(parsed.reviews)) {
      reviews = parsed.reviews;
    }

    let questions = fallback.questions;
    if (Array.isArray(parsed.questions)) {
      questions = parsed.questions;
    }

    let pendingPartners = fallback.pendingPartners;
    if (Array.isArray(parsed.pendingPartners)) {
      pendingPartners = parsed.pendingPartners;
    }

    let approvedPartnerIds = fallback.approvedPartnerIds;
    if (Array.isArray(parsed.approvedPartnerIds)) {
      approvedPartnerIds = parsed.approvedPartnerIds;
    }

    let rejectedPartnerIds = fallback.rejectedPartnerIds;
    if (Array.isArray(parsed.rejectedPartnerIds)) {
      rejectedPartnerIds = parsed.rejectedPartnerIds;
    }

    let hiddenReviewIds = fallback.hiddenReviewIds;
    if (Array.isArray(parsed.hiddenReviewIds)) {
      hiddenReviewIds = parsed.hiddenReviewIds;
    }

    let deletedReviewIds = fallback.deletedReviewIds;
    if (Array.isArray(parsed.deletedReviewIds)) {
      deletedReviewIds = parsed.deletedReviewIds;
    }

    let hiddenQuestionIds = fallback.hiddenQuestionIds;
    if (Array.isArray(parsed.hiddenQuestionIds)) {
      hiddenQuestionIds = parsed.hiddenQuestionIds;
    }

    let deletedQuestionIds = fallback.deletedQuestionIds;
    if (Array.isArray(parsed.deletedQuestionIds)) {
      deletedQuestionIds = parsed.deletedQuestionIds;
    }

    let readNotificationIds = fallback.readNotificationIds;
    if (Array.isArray(parsed.readNotificationIds)) {
      readNotificationIds = parsed.readNotificationIds;
    }

    let ownerJobCountOffset = 0;
    if (typeof parsed.ownerJobCountOffset === "number") {
      ownerJobCountOffset = parsed.ownerJobCountOffset;
    }

    let cartItems = fallback.cartItems;
    if (Array.isArray(parsed.cartItems)) {
      cartItems = parsed.cartItems;
    }

    let marketOrders = fallback.marketOrders;
    if (Array.isArray(parsed.marketOrders)) {
      marketOrders = parsed.marketOrders;
    }

    let callCounts = fallback.callCounts;
    if (parsed.callCounts && typeof parsed.callCounts === "object") {
      callCounts = parsed.callCounts;
    }

    let bookmarkedListingIds = fallback.bookmarkedListingIds;
    if (Array.isArray(parsed.bookmarkedListingIds)) {
      bookmarkedListingIds = parsed.bookmarkedListingIds;
    }

    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      preferences: {
        selectedArea:
          parsed.preferences?.selectedArea ?? fallback.preferences.selectedArea,
        activeMode:
          parsed.preferences?.activeMode ?? fallback.preferences.activeMode,
        selectedCategory,
        onlyAvailable,
        categoryClicks:
          parsed.preferences?.categoryClicks ??
          fallback.preferences.categoryClicks,
      },
      emergencyAlert: parsed.emergencyAlert ?? fallback.emergencyAlert,
      banners,
      customListings,
      listingOverrides,
      ownerReplies,
      reviews,
      questions,
      pendingPartners,
      approvedPartnerIds,
      rejectedPartnerIds,
      hiddenReviewIds,
      deletedReviewIds,
      hiddenQuestionIds,
      deletedQuestionIds,
      readNotificationIds,
      ownerJobCountOffset,
      cartItems,
      marketOrders,
      callCounts,
      bookmarkedListingIds,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedAppState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures in MVP demo
  }
}
