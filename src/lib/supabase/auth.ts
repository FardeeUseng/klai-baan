import { normalizeUserRole } from "@/lib/auth";
import type { AuthUserInfo, UserRole } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function getUserRoleById(userId: string): Promise<UserRole> {
  const adminClient = createAdminClient();
  if (adminClient) {
    const { data, error } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (!error && data && typeof data.role === "string") {
      return normalizeUserRole(data.role);
    }
  }

  const supabase = await createClient();
  if (!supabase) {
    return "partner";
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (!error && data && typeof data.role === "string") {
    return normalizeUserRole(data.role);
  }

  return "partner";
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
  const role = await getUserRoleById(user.id);
  let email = "";
  if (typeof user.email === "string") {
    email = user.email;
  }

  const rawMeta = user.user_metadata;
  return {
    id: user.id,
    email,
    role,
    displayName: readOptionalMetaString(rawMeta, "display_name"),
    nickname: readOptionalMetaString(rawMeta, "nickname"),
    phone: readOptionalMetaString(rawMeta, "phone"),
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
