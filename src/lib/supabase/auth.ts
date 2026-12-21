import { normalizeUserRole } from "@/lib/auth";
import type { AuthUserInfo, UserRole } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export interface ProfileSnapshot {
  role: UserRole;
  fullName: string | null;
  phone: string | null;
  tambon: string | null;
}

function readOptionalProfileString(
  row: Record<string, unknown>,
  key: string
): string | null {
  const value = row[key];
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

function isMissingProfileColumnError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) {
    return false;
  }
  if (error.code === "42703" || error.code === "PGRST204") {
    return true;
  }
  if (typeof error.message === "string") {
    const lower = error.message.toLowerCase();
    if (
      lower.includes("full_name") ||
      lower.includes("phone") ||
      lower.includes("tambon")
    ) {
      return true;
    }
  }
  return false;
}

export async function getProfileSnapshotById(
  userId: string
): Promise<ProfileSnapshot> {
  const emptySnapshot: ProfileSnapshot = {
    role: "user",
    fullName: null,
    phone: null,
    tambon: null,
  };

  const adminClient = createAdminClient();
  const serverClient = await createClient();
  const dbClient = adminClient ?? serverClient;
  if (!dbClient) {
    return emptySnapshot;
  }

  const fullQuery = await dbClient
    .from("profiles")
    .select("role, full_name, phone, tambon")
    .eq("id", userId)
    .maybeSingle();

  if (!fullQuery.error && fullQuery.data) {
    const row = fullQuery.data as Record<string, unknown>;
    let role: UserRole = "user";
    if (typeof row.role === "string") {
      role = normalizeUserRole(row.role);
    }
    return {
      role,
      fullName: readOptionalProfileString(row, "full_name"),
      phone: readOptionalProfileString(row, "phone"),
      tambon: readOptionalProfileString(row, "tambon"),
    };
  }

  if (isMissingProfileColumnError(fullQuery.error)) {
    const fallbackQuery = await dbClient
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (
      !fallbackQuery.error &&
      fallbackQuery.data &&
      typeof fallbackQuery.data.role === "string"
    ) {
      return {
        role: normalizeUserRole(fallbackQuery.data.role),
        fullName: null,
        phone: null,
        tambon: null,
      };
    }
  }

  return emptySnapshot;
}

export async function getUserRoleById(userId: string): Promise<UserRole> {
  const snapshot = await getProfileSnapshotById(userId);
  return snapshot.role;
}

function readOptionalMetaString(
  rawMeta: unknown,
  key: string
): string | null {
  if (!rawMeta || typeof rawMeta !== "object") {
    return null;
  }
  const value = (rawMeta as Record<string, unknown>)[key];
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  return null;
}

export async function getCurrentAuthUser(): Promise<AuthUserInfo | null> {
  const supabase = await createClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  const user = data.user;
  const profile = await getProfileSnapshotById(user.id);
  let email = "";
  if (typeof user.email === "string") {
    email = user.email;
  }

  const rawMeta = user.user_metadata;
  const metaFullName = readOptionalMetaString(rawMeta, "full_name");
  const metaDisplayName = readOptionalMetaString(rawMeta, "display_name");
  const metaPhone = readOptionalMetaString(rawMeta, "phone");

  let displayName: string | null = profile.fullName;
  if (!displayName) {
    displayName = metaFullName;
  }
  if (!displayName) {
    displayName = metaDisplayName;
  }

  let phone: string | null = profile.phone;
  if (!phone) {
    phone = metaPhone;
  }

  return {
    id: user.id,
    email,
    role: profile.role,
    displayName,
    nickname: readOptionalMetaString(rawMeta, "nickname"),
    phone,
    tambon: profile.tambon,
    lineId: readOptionalMetaString(rawMeta, "line_id"),
    avatarUrl: readOptionalMetaString(rawMeta, "avatar_url"),
  };
}

export async function requireAdminUser(): Promise<{
  user: AuthUserInfo | null;
  errorMessage: string | null;
}> {
  const user = await getCurrentAuthUser();
  if (!user) {
    return {
      user: null,
      errorMessage: "กรุณาเข้าสู่ระบบผู้ดูแลก่อนดำเนินการ",
    };
  }
  if (user.role !== "admin") {
    return {
      user: null,
      errorMessage: "สิทธิ์ไม่เพียงพอ (เฉพาะผู้ดูแลระบบเท่านั้น)",
    };
  }
  return { user, errorMessage: null };
}

export async function requireListingOwnerOrAdmin(listingId: string): Promise<{
  user: AuthUserInfo | null;
  errorMessage: string | null;
}> {
  const user = await getCurrentAuthUser();
  if (!user) {
    return {
      user: null,
      errorMessage: "กรุณาเข้าสู่ระบบก่อนจัดการข้อมูลร้านค้า",
    };
  }
  if (user.role === "admin") {
    return { user, errorMessage: null };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return {
      user: null,
      errorMessage: "ยังไม่ได้ตั้งค่าระบบฐานข้อมูล",
    };
  }

  const { data, error } = await adminClient
    .from("listings")
    .select("owner_id")
    .eq("id", listingId)
    .maybeSingle();

  if (error || !data) {
    return {
      user: null,
      errorMessage: "ไม่พบข้อมูลร้านค้าหรือบริการที่ต้องการแก้ไข",
    };
  }

  if (data.owner_id !== user.id) {
    return {
      user: null,
      errorMessage: "คุณไม่มีสิทธิ์แก้ไขรายการของพาร์ทเนอร์อื่น",
    };
  }

  return { user, errorMessage: null };
}
