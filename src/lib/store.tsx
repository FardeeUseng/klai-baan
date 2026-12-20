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
  KlaiBaanProvider,
  useKlaiBaan,
} from "@/components/providers/KlaiBaanProvider";
export {
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEY,
  createDefaultPersistedState,
  loadPersistedState,
  savePersistedState,
} from "@/lib/storage";
export {
  getAllListings,
  getAllNotifications,
  getAllQuestions,
  getAllReviews,
  getAnnouncements,
  getBatchDeliveryGroups,
  getListingById,
  getRankedListings,
  getSubDistricts,
} from "@/lib/repository";
