"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCheck,
  MessageSquare,
  Package,
  ShieldCheck,
} from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import type { NotificationItem } from "@/types/klaibaan";

function NotificationIcon({ kind }: { kind: NotificationItem["kind"] }) {
  switch (kind) {
    case "alert":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <AlertTriangle className="h-4 w-4" />
        </span>
      );
    case "review":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
          <MessageSquare className="h-4 w-4" />
        </span>
      );
    case "delivery":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Package className="h-4 w-4" />
        </span>
      );
    case "approval":
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
          <ShieldCheck className="h-4 w-4" />
        </span>
      );
  }
}

export function NotificationsView() {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useKlaiBaan();

  let subtitleText = "อ่านครบทุกรายการแล้ว";
  if (unreadNotificationCount > 0) {
    subtitleText = `ยังไม่ได้อ่าน ${unreadNotificationCount} รายการ`;
  }

  return (
    <div className="min-h-full bg-[#faf9f6] pb-10">
      <div className="mx-auto max-w-4xl px-4 pt-4 md:px-6 md:pt-6">
        <header className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm">
          <div>
            <h1 className="text-[17px] font-extrabold text-slate-900">
              ข่าวสาร & แจ้งเตือนชุมชน
            </h1>
            <p className="text-xs text-slate-500">{subtitleText}</p>
          </div>

          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={() => {
                markAllNotificationsRead();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>อ่านทั้งหมด</span>
            </button>
          )}
        </header>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {notifications.map((item) => {
            let cardToneClass = "border-teal-200 bg-teal-50/20";
            if (item.isRead) {
              cardToneClass = "opacity-80";
            }
            return (
              <Link
                key={item.id}
                href={item.targetHref}
                onClick={() => {
                  markNotificationRead(item.id);
                }}
                className={`kb-card flex items-start gap-3 rounded-2xl p-4 transition hover:border-teal-200 ${cardToneClass}`}
              >
                <NotificationIcon kind={item.kind} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13.5px] font-bold text-slate-900">
                      {item.title}
                    </p>
                    {!item.isRead && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                    {item.createdAtLabel}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
