import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

function normalizeSupabaseUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return rawUrl.trim();
  }
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || url.trim().length === 0) {
    return false;
  }
  if (!anonKey || anonKey.trim().length === 0) {
    return false;
  }
  return true;
}

export function createClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const url = normalizeSupabaseUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string
  );
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string).trim();
  return createBrowserClient(url, anonKey);
}
