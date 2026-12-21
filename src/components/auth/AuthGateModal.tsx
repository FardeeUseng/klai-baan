"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Lock, LogIn, ShieldCheck, UserPlus, X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";

interface AuthGateModalProps {
  isOpen: boolean;
  shopName: string;
  isMarket: boolean;
  returnPath: string;
  onClose: () => void;
}

export function AuthGateModal({
  isOpen,
  shopName,
  isMarket,
  returnPath,
  onClose,
}: AuthGateModalProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !isMounted) {
    return null;
  }

  const encodedNext = encodeURIComponent(returnPath);
  const loginHref = `/login?next=${encodedNext}`;
  const registerHref = `/register?next=${encodedNext}`;

  let actionLabel = "จองคิวบริการ";
  if (isMarket) {
    actionLabel = "สั่งซื้อสินค้า";
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-gate-title"
        onClick={(event) => {
          event.stopPropagation();
        }}
        className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#0f766e] to-[#0d9488] px-5 py-4 text-white">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <Lock className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="auth-gate-title"
                className="text-[16px] font-extrabold leading-snug"
              >
                เข้าสู่ระบบก่อนสั่งซื้อ / จองคิว
              </h2>
              <p className="truncate text-xs text-white/90">{shopName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
            }}
            aria-label="ปิดหน้าต่าง"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="flex items-start gap-2.5 rounded-2xl border border-teal-200/80 bg-[#ecfdf5] px-3.5 py-3 text-xs leading-relaxed text-[#0f766e]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
            <p className="font-medium">
              กรุณาเข้าสู่ระบบก่อน{actionLabel}ในระบบ เพื่อให้คุณติดตามสถานะคำสั่งซื้อแบบเรียลไทม์ได้
              และช่วยปกป้องร้านค้าชุมชนใน อ.แว้ง จากคำสั่งซื้อปลอมครับ
            </p>
          </div>

          <div className="space-y-2.5">
            <Link
              href={loginHref}
              onClick={() => {
                onClose();
              }}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-sm font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </Link>

            <Link
              href={registerHref}
              onClick={() => {
                onClose();
              }}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0d9488] bg-white px-4 text-sm font-extrabold text-[#0f766e] transition hover:bg-[#ecfdf5] active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>สมัครสมาชิกใหม่</span>
            </Link>
          </div>

          <p className="text-center text-[11.5px] text-slate-500">
            หมายเหตุ: คุณยังสามารถกด{" "}
            <strong className="text-slate-700">โทรติดต่อ</strong> หรือ{" "}
            <strong className="text-slate-700">ทัก LINE</strong>{" "}
            ได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
