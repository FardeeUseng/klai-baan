"use client";

/**
 * Modular KlaiBaan application store entry point.
 *
 * Phase 1 uses React Context + localStorage persistence (`klaibaan_mvp_state_v4`)
 * behind `src/lib/repository.ts` and `src/lib/storage.ts`.
 * Phase 2 can swap the persistence layer inside the provider for Supabase queries
 * without modifying screen components.
 */
export {
  useKlaiBaan,
  KlaiBaanProvider,
} from "@/components/providers/KlaiBaanProvider";

export {
  STORAGE_KEY,
  CURRENT_SCHEMA_VERSION,
  loadPersistedState,
  savePersistedState,
  createDefaultPersistedState,
} from "@/lib/storage";

export {
  getAllReviews,
  getAllListings,
  getListingById,
  getAllQuestions,
  getSubDistricts,
  getAnnouncements,
  getRankedListings,
  getAllNotifications,
  getBatchDeliveryGroups,
} from "@/lib/repository";
