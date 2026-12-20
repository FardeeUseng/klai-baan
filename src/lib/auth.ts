export type UserRole = "admin" | "partner";

export interface AuthUserInfo {
  id: string;
  email: string;
  role: UserRole;
  displayName?: string | null;
  nickname?: string | null;
  phone?: string | null;
  lineId?: string | null;
  avatarUrl?: string | null;
}

export function sanitizeNextPath(
  rawNext: string | null | undefined
): string | null {
  if (!rawNext) {
    return null;
  }
  const trimmed = rawNext.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!trimmed.startsWith("/")) {
    return null;
  }
  if (trimmed.startsWith("//")) {
    return null;
  }
  if (trimmed.includes("\\")) {
    return null;
  }
  return trimmed;
}

export function normalizeUserRole(rawRole: string | null | undefined): UserRole {
  if (rawRole === "admin") {
    return "admin";
  }
  return "partner";
}

export function mapSupabaseAuthErrorToThai(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
  }
  if (lower.includes("email not confirmed")) {
    return "กรุณายืนยันอีเมลจากกล่องข้อความก่อนเข้าสู่ระบบ";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered") ||
    lower.includes("already exists")
  ) {
    return "อีเมลนี้ถูกลงทะเบียนไว้แล้ว กรุณาเข้าสู่ระบบแทน";
  }
  if (
    lower.includes("password should be at least") ||
    lower.includes("weak password")
  ) {
    return "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร";
  }
  if (
    lower.includes("unable to validate email") ||
    lower.includes("invalid format") ||
    lower.includes("invalid email")
  ) {
    return "รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
  }
  if (
    lower.includes("too many requests") ||
    lower.includes("rate limit")
  ) {
    return "ทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง";
  }
  return "ไม่สามารถดำเนินการยืนยันตัวตนได้ กรุณาลองใหม่อีกครั้ง";
}

export function getRoleDisplayLabel(role: UserRole): string {
  if (role === "admin") {
    return "แอดมิน";
  }
  return "พาร์ทเนอร์";
}
