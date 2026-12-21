import type { ListingMode } from "@/types/klaibaan";

export const RESERVED_SHOP_USERNAMES: readonly string[] = [
  "new",
  "edit",
  "admin",
  "search",
  "register",
  "api",
  "dashboard",
  "checkout",
];

const RESERVED_SHOP_USERNAME_SET: ReadonlySet<string> = new Set(
  RESERVED_SHOP_USERNAMES
);

const SHOP_USERNAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export interface ShopUsernameValidationResult {
  isValid: boolean;
  normalized: string;
  errorMessage: string;
}

/**
 * Normalize live typing input for shop usernames:
 * lowercase, convert spaces/underscores to hyphens, strip disallowed characters,
 * and collapse consecutive hyphens while keeping a single trailing hyphen while typing.
 */
export function normalizeShopUsernameInput(rawValue: string): string {
  return rawValue
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
    .slice(0, 40);
}

/**
 * Final canonical normalization for shop usernames (trims leading/trailing hyphens).
 */
export function normalizeShopUsername(rawValue: string): string {
  return normalizeShopUsernameInput(rawValue).replace(/-+$/g, "");
}

export function validateShopUsername(
  rawValue: string
): ShopUsernameValidationResult {
  const normalized = rawValue.trim().toLowerCase();

  if (normalized.length === 0) {
    return {
      isValid: false,
      normalized,
      errorMessage: "กรุณากรอกลิงก์หน้าร้านของคุณ (ภาษาอังกฤษตัวเล็กหรือตัวเลข)",
    };
  }

  if (normalized.length < 3) {
    return {
      isValid: false,
      normalized,
      errorMessage: "ลิงก์หน้าร้านต้องมีความยาวอย่างน้อย 3 ตัวอักษร",
    };
  }

  if (normalized.length > 40) {
    return {
      isValid: false,
      normalized,
      errorMessage: "ลิงก์หน้าร้านต้องมีความยาวไม่เกิน 40 ตัวอักษร",
    };
  }

  if (!SHOP_USERNAME_PATTERN.test(normalized)) {
    return {
      isValid: false,
      normalized,
      errorMessage:
        "ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษพิมพ์เล็ก (a-z) ตัวเลข (0-9) และขีดกลาง (-) ตัวเดียวคั่นระหว่างคำเท่านั้น",
    };
  }

  if (RESERVED_SHOP_USERNAME_SET.has(normalized)) {
    return {
      isValid: false,
      normalized,
      errorMessage: "ชื่อลิงก์นี้เป็นคำสงวนของระบบ กรุณาเปลี่ยนเป็นชื่ออื่น",
    };
  }

  return {
    isValid: true,
    normalized,
    errorMessage: "",
  };
}

export function getServiceShopPath(listing: {
  id: string;
  username?: string | null;
}): string {
  if (
    typeof listing.username === "string" &&
    listing.username.trim().length > 0
  ) {
    return `/service/${listing.username.trim()}`;
  }
  return `/service/${listing.id}`;
}

export function getShopPath(listing: {
  id: string;
  username?: string | null;
  mode: ListingMode;
}): string {
  let slug = listing.id;
  if (
    typeof listing.username === "string" &&
    listing.username.trim().length > 0
  ) {
    slug = listing.username.trim();
  }
  if (listing.mode === "market") {
    return `/market/${slug}`;
  }
  return `/service/${slug}`;
}
