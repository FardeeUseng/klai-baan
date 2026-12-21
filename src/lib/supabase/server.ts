import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";

import type { SupabaseClient } from "@supabase/supabase-js";

function normalizeSupabaseUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return rawUrl.trim();
  }
}

export function isSupabaseServerConfigured(): boolean {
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

export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || url.trim().length === 0) {
    return false;
  }
  if (!serviceRoleKey || serviceRoleKey.trim().length === 0) {
    return false;
  }
  return true;
}

export async function createClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const url = normalizeSupabaseUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  );
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string).trim();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const item of cookiesToSet) {
            cookieStore.set(item.name, item.value, item.options);
          }
        } catch {
          // Ignore cookie writes triggered from Server Components
        }
      },
    },
  });
}

export function createAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  const url = normalizeSupabaseUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  );
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY as string
  ).trim();

  return createSupabaseJsClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
