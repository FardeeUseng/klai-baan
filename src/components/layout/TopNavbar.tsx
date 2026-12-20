"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, ChevronDown, LogIn, LogOut, MapPin, Search } from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { getRoleDisplayLabel } from "@/lib/auth";
import {
  buildHomeUrl,
  parseAreaParam,
  parseCategoryParam,
  parseFeedModeParam,
  parseOnlyAvailableParam,
} from "@/lib/queryParams";
import type { FeedMode, SubDistrictId } from "@/types/klaibaan";

export function TopNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    state,
    areas,
    authUser,
    signOut,
    unreadNotificationCount,
    setSelectedArea,
    setActiveMode,
    setSelectedCategory,
  } = useKlaiBaan();

  const isHome = pathname === "/";
  const urlMode = parseFeedModeParam(searchParams.get("mode"));
  const urlArea = parseAreaParam(searchParams.get("area"));
  const urlCategory = parseCategoryParam(searchParams.get("cat"));
  const urlOnlyAvailable = parseOnlyAvailableParam(searchParams.get("avail"));
  const urlQuery = searchParams.get("q") ?? "";

  const activeMode: FeedMode = urlMode ?? "all";
  const selectedArea: SubDistrictId = urlArea ?? state.preferences.selectedArea;
  const onlyAvailable = urlOnlyAvailable ?? false;

  const [draftQuery, setDraftQuery] = useState(urlQuery);

  useEffect(() => {
    setDraftQuery(urlQuery);
  }, [urlQuery]);

  const isAllTab = isHome;
  const isRegister = pathname.startsWith("/partner/register");
  const isPartnerDashboard = pathname.startsWith("/partner/dashboard");
  const isAdmin = pathname.startsWith("/admin");

  function handleHomeClick() {
    setActiveMode("all");
    setSelectedCategory(null);
    setDraftQuery("");
    router.push("/", { scroll: false });
  }

  function handleAreaChange(nextArea: SubDistrictId) {
    setSelectedArea(nextArea);
    if (!isHome) {
      return;
    }
    const nextUrl = buildHomeUrl({
      mode: activeMode,
      area: nextArea,
      category: urlCategory,
      onlyAvailable,
      query: draftQuery,
    });
    router.push(nextUrl, { scroll: false });
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let targetMode: FeedMode = "all";
    let targetCategory = null;
    let targetOnlyAvailable = false;
    if (isHome) {
      targetMode = activeMode;
      targetCategory = urlCategory;
      targetOnlyAvailable = onlyAvailable;
    }
    const nextUrl = buildHomeUrl({
      mode: targetMode,
      area: selectedArea,
      category: targetCategory,
      onlyAvailable: targetOnlyAvailable,
      query: draftQuery,
    });
    router.push(nextUrl, { scroll: false });
  }

  function getNavLinkClass(isActive: boolean): string {
    if (isActive) {
      return "relative inline-flex h-[64px] shrink-0 items-center px-1 text-[13.5px] font-bold text-[#0d9488] after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-[#0d9488]";
    }
    return "inline-flex h-[64px] shrink-0 items-center px-1 text-[13.5px] font-medium text-slate-600 transition hover:text-[#0d9488]";
  }

  return (
    <header className="sticky top-0 z-40 hidden border-b border-slate-200/80 bg-white/95 backdrop-blur-md md:block">
      <div className="mx-auto flex h-[64px] max-w-[1440px] items-center justify-between gap-3 px-4 lg:gap-4 lg:px-6">
        {/* Brand + Area selector */}
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <Link
            href="/"
            onClick={(event) => {
              event.preventDefault();
              handleHomeClick();
            }}
            className="flex shrink-0 items-center gap-2"
          >
            <img
              src="/images/klaibaan-logo.png"
              alt="โลโก้ใกล้บ้าน อ.แว้ง"
              className="h-10 w-10 shrink-0 object-contain drop-shadow-sm"
            />
            <div className="leading-tight">
              <p className="text-[15px] font-extrabold tracking-tight text-slate-900">
                KlaiBaan
              </p>
              <p className="text-[11px] font-semibold text-[#0d9488]">
                ใกล้บ้าน
              </p>
            </div>
          </Link>

          <label className="relative hidden items-center rounded-full border border-slate-200 bg-[#faf9f6] px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300 lg:inline-flex">
            <MapPin className="mr-1 h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
            <span className="sr-only">เลือกตำบล/พื้นที่</span>
            <select
              value={selectedArea}
              onChange={(event) => {
                handleAreaChange(event.target.value as SubDistrictId);
              }}
              className="cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold text-slate-800 focus:outline-none"
            >
              {areas.map((area) => {
                return (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500" />
          </label>
        </div>

        {/* Center search bar (desktop) */}
        <form
          onSubmit={(event) => {
            handleSearchSubmit(event);
          }}
          className="hidden max-w-[380px] flex-1 items-center rounded-full border border-slate-200 bg-[#faf9f6] p-1 pl-3.5 transition focus-within:border-[#0d9488] focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-500/15 xl:flex"
        >
          <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={draftQuery}
            onChange={(event) => {
              const nextVal = event.target.value;
              setDraftQuery(nextVal);
              if (nextVal.length === 0 && isHome) {
                const nextUrl = buildHomeUrl({
                  mode: activeMode,
                  area: selectedArea,
                  category: urlCategory,
                  onlyAvailable,
                  query: "",
                });
                router.replace(nextUrl, { scroll: false });
              }
            }}
            placeholder="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน..."
            aria-label="ค้นหาช่าง ร้านค้า หรือสินค้าชุมชน"
            className="w-full bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-[#0d9488] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#0f766e]"
          >
            ค้นหา
          </button>
        </form>

        {/* Navigation Links + Profile/Notifications */}
        <nav
          aria-label="เมนูหลักเดสก์ท็อป"
          className="flex items-center gap-4 lg:gap-5"
        >
          <button
            type="button"
            onClick={() => {
              handleHomeClick();
            }}
            className={getNavLinkClass(isAllTab)}
          >
            หน้าแรก
          </button>

          <Link
            href="/partner/register"
            className={getNavLinkClass(isRegister)}
          >
            สมัครเป็นพาร์ทเนอร์
          </Link>

          <Link
            href="/partner/dashboard"
            className={getNavLinkClass(isPartnerDashboard)}
          >
            จัดการร้าน
          </Link>

          <Link href="/admin" className={getNavLinkClass(isAdmin)}>
            แอดมิน
          </Link>

          <div className="flex shrink-0 items-center gap-2 border-l border-slate-200 pl-3">
            {!authUser && (
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[#0d9488] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>เข้าสู่ระบบ</span>
              </Link>
            )}

            {authUser && (
              <>
                <div className="flex shrink-0 items-center gap-2 rounded-full border border-teal-200 bg-[#ecfdf5]/70 py-1 pl-2.5 pr-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="max-w-[130px] truncate text-[11.5px] font-semibold text-slate-800">
                      {(() => {
                        if (
                          authUser.displayName &&
                          authUser.displayName.trim().length > 0
                        ) {
                          return authUser.displayName.trim();
                        }
                        return authUser.email;
                      })()}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {getRoleDisplayLabel(authUser.role)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await signOut();
                      if (ok) {
                        router.push("/");
                        router.refresh();
                      }
                    }}
                    aria-label="ออกจากระบบ"
                    className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-white px-2 text-[11px] font-bold text-slate-700 shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <LogOut className="h-3 w-3" />
                    <span className="hidden xl:inline">ออกจากระบบ</span>
                  </button>
                </div>

                <Link
                  href="/profile"
                  className="shrink-0 rounded-full transition hover:ring-2 hover:ring-[#0d9488]/30"
                  aria-label="โปรไฟล์สมาชิก"
                >
                  <DefaultAvatar
                    src={authUser.avatarUrl}
                    alt="โปรไฟล์ผู้ใช้งาน"
                    className="h-8 w-8 border-2 border-[#ecfdf5] shadow-sm"
                    iconClassName="h-4 w-4"
                  />
                </Link>
                <Link
                  href="/notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-[#ecfdf5] hover:text-[#0d9488]"
                  aria-label="การแจ้งเตือน"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  )}
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
