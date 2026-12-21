"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { NotificationItem } from "@/types/klaibaan";

import {
  Bell,
  Package,
  CheckCheck,
  ShieldCheck,
  ChevronRight,
  MessageSquare,
  AlertTriangle,
} from "lucide-react";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { cn } from "@/lib/utils";

interface NotificationDropdownProps {
  variant?: "desktop" | "mobile";
}

function NotificationKindIcon({ kind }: { kind: NotificationItem["kind"] }) {
  switch (kind) {
    case "alert":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <AlertTriangle className="h-4 w-4" />
        </span>
      );
    case "review":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
          <MessageSquare className="h-4 w-4" />
        </span>
      );
    case "delivery":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <Package className="h-4 w-4" />
        </span>
      );
    case "approval":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
          <ShieldCheck className="h-4 w-4" />
        </span>
      );
  }
}

export function NotificationDropdown({
  variant = "desktop",
}: NotificationDropdownProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useKlaiBaan();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleMouseDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (
        containerRef.current &&
        target &&
        !containerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  let badgeText = "";
  if (unreadNotificationCount > 9) {
    badgeText = "9+";
  } else if (unreadNotificationCount > 0) {
    badgeText = String(unreadNotificationCount);
  }

  let subtitleText = "อ่านครบทุกรายการแล้ว";
  if (unreadNotificationCount > 0) {
    subtitleText = `ยังไม่ได้อ่าน ${unreadNotificationCount} รายการ`;
  }

  let triggerClass =
    "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-xs transition hover:border-teal-200 hover:bg-[#ecfdf5] hover:text-[#0d9488]";
  let panelPositionClass =
    "absolute right-0 top-[calc(100%+10px)] z-50 w-[360px] max-w-[calc(100vw-24px)]";

  if (variant === "mobile") {
    triggerClass =
      "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-sm transition hover:text-[#0d9488]";
    panelPositionClass =
      "fixed left-3 right-3 top-[60px] z-50 mx-auto max-w-[420px]";
  }

  if (isOpen) {
    if (variant === "mobile") {
      triggerClass =
        "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#0d9488] bg-[#ecfdf5] text-[#0d9488] shadow-sm ring-2 ring-teal-500/20 transition";
    } else {
      triggerClass =
        "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0d9488] bg-[#ecfdf5] text-[#0d9488] shadow-xs ring-2 ring-teal-500/20 transition";
    }
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => {
            return !prev;
          });
        }}
        aria-label="การแจ้งเตือน"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={triggerClass}
      >
        <Bell className="h-4 w-4" />
        {unreadNotificationCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9.5px] font-extrabold text-white ring-2 ring-white">
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="รายการแจ้งเตือน"
          className={`${panelPositionClass} overflow-hidden rounded-2xl border border-teal-100/90 bg-white shadow-[0_18px_48px_rgba(15,23,42,0.16)]`}
        >
          {/* Dropdown Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-emerald-50/90 via-white to-orange-50/70 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0d9488] text-white shadow-xs">
                <Bell className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-extrabold text-slate-900">
                  การแจ้งเตือน
                </p>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {subtitleText}
                </p>
              </div>
            </div>

            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsRead();
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full bg-white",
                  "px-2.5 py-1 text-[11px] font-bold text-[#0f766e] shadow-xs ring-1",
                  "ring-teal-200/80 transition hover:bg-emerald-50",
                )}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>อ่านทั้งหมด</span>
              </button>
            )}
          </div>

          {/* Dropdown Body */}
          <div className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto overscroll-contain">
            {notifications.length === 0 && (
              <div className="px-4 py-10 text-center">
                <div
                  className={cn(
                    "mx-auto flex h-11 w-11 items-center justify-center",
                    "rounded-2xl bg-slate-100 text-slate-400",
                  )}
                >
                  <Bell className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-[13px] font-bold text-slate-700">
                  ยังไม่มีการแจ้งเตือน
                </p>
                <p className="mt-0.5 text-[11.5px] text-slate-400">
                  ข่าวสารชุมชนและสถานะร้านค้าจะแสดงที่นี่
                </p>
              </div>
            )}

            {notifications.map((item) => {
              let rowBgClass = "bg-white hover:bg-slate-50";
              if (!item.isRead) {
                rowBgClass = "bg-emerald-50/45 hover:bg-emerald-50/80";
              }

              return (
                <Link
                  key={item.id}
                  href={item.targetHref}
                  onClick={() => {
                    markNotificationRead(item.id);
                    setIsOpen(false);
                  }}
                  className={`flex items-start gap-3 px-4 py-3 transition ${rowBgClass}`}
                >
                  <NotificationKindIcon kind={item.kind} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12.5px] font-bold leading-snug text-slate-900">
                        {item.title}
                      </p>
                      {!item.isRead && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-slate-600">
                      {item.body}
                    </p>
                    <p className="mt-1 text-[10.5px] font-medium text-slate-400">
                      {item.createdAtLabel}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Dropdown Footer */}
          <div
            className={cn(
              "flex items-center justify-between gap-2",
              "border-t border-slate-100 bg-slate-50/80 px-4 py-2.5",
            )}
          >
            <Link
              href="/profile?tab=orders"
              onClick={() => {
                setIsOpen(false);
              }}
              className="text-[11.5px] font-bold text-[#ea580c] transition hover:underline"
            >
              คำสั่งซื้อของฉัน
            </Link>
            <Link
              href="/notifications"
              onClick={() => {
                setIsOpen(false);
              }}
              className={cn(
                "inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#0d9488]",
                "transition hover:text-[#0f766e] hover:underline",
              )}
            >
              <span>ดูทั้งหมด</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
