import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

import type { NextRequest } from "next/server";

import { isUuid } from "@/lib/supabase/types";

function normalizeSupabaseUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return rawUrl.trim();
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!rawUrl || rawUrl.trim().length === 0) {
    return response;
  }
  if (!anonKey || anonKey.trim().length === 0) {
    return response;
  }

  const supabaseUrl = normalizeSupabaseUrl(rawUrl);
  const supabase = createServerClient(supabaseUrl, anonKey.trim(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const item of cookiesToSet) {
          request.cookies.set(item.name, item.value);
        }
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        for (const item of cookiesToSet) {
          response.cookies.set(item.name, item.value, item.options);
        }
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/service/") || pathname.startsWith("/market/")) {
    let routePrefix = "service";
    if (pathname.startsWith("/market/")) {
      routePrefix = "market";
    }
    const prefixWithSlash = `/${routePrefix}/`;
    const segment = pathname.slice(prefixWithSlash.length).split("/")[0] ?? "";
    if (isUuid(segment)) {
      const { data: legacyListing, error: legacyError } = await supabase
        .from("listings")
        .select("username")
        .eq("id", segment)
        .eq("approval_status", "approved")
        .maybeSingle();

      if (
        !legacyError &&
        legacyListing &&
        typeof legacyListing.username === "string" &&
        legacyListing.username.trim().length > 0
      ) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = `${prefixWithSlash}${legacyListing.username.trim()}`;
        return NextResponse.redirect(redirectUrl, 308);
      }
    }
  }

  const isAdminRoute = pathname.startsWith("/admin");
  const isPartnerRegisterRoute = pathname.startsWith("/partner/register");
  const isPartnerDashboardRoute = pathname.startsWith("/partner/dashboard");
  const isProfileRoute = pathname.startsWith("/profile");
  const isNotificationsRoute = pathname.startsWith("/notifications");
  const isOrdersRoute = pathname.startsWith("/orders/");

  if (
    !isAdminRoute &&
    !isPartnerRegisterRoute &&
    !isPartnerDashboardRoute &&
    !isProfileRoute &&
    !isNotificationsRoute &&
    !isOrdersRoute
  ) {
    return response;
  }

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    const redirectResponse = NextResponse.redirect(loginUrl);
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  }

  if (isAdminRoute) {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    let role = "user";
    if (!error && profile && typeof profile.role === "string") {
      role = profile.role;
    }

    if (role !== "admin") {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = "/";
      homeUrl.search = "";
      const redirectResponse = NextResponse.redirect(homeUrl);
      for (const cookie of response.cookies.getAll()) {
        redirectResponse.cookies.set(cookie);
      }
      return redirectResponse;
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|opengraph-image|icon|apple-icon|manifest.webmanifest|robots.txt|sitemap.xml|images/).*)",
  ],
};
