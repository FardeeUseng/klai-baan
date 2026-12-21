"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { LogIn, PhoneCall, ShieldCheck, UserPlus, X } from "lucide-react";

import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import { HexLockGraphic } from "@/components/ui/WaengGraphicIcons";
import { WaengBackdropFlanks } from "@/components/ui/WaengBackdropFlanks";
import { WaengCulturalBanner } from "@/components/ui/WaengCulturalBanner";

interface AuthGateModalProps {
  isOpen: boolean;
  shopName: string;
  isMarket: boolean;
  returnPath: string;
  onClose: () => void;
}

const HEX_CLIP_STYLE = {
  clipPath: "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)",
};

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06110e]/75 p-4 backdrop-blur-md"
      onClick={() => {
        onClose();
      }}
    >
      <WaengBackdropFlanks accent="emerald" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-gate-title"
        onClick={(event) => {
          event.stopPropagation();
        }}
        className="relative z-10 w-full max-w-[400px] overflow-hidden rounded-[26px] border border-emerald-200/15 bg-[#101f1c] text-white shadow-[0_32px_90px_rgba(0,0,0,0.65),0_0_0_1px_rgba(52,211,153,0.08)]"
      >
        {/* Top Title Header */}
        <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-5">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold tracking-wider text-emerald-300/90">
              ใกล้บ้าน • อ.แว้ง ดินแดนนกเงือก
            </p>
            <h2
              id="auth-gate-title"
              className="mt-0.5 text-[20px] font-extrabold leading-snug tracking-tight text-white"
            >
              เข้าสู่ระบบก่อน{actionLabel}
            </h2>
            <p className="mt-0.5 truncate text-xs font-medium text-slate-300/85">
              {shopName}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
            }}
            aria-label="ปิดหน้าต่าง"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Full-Bleed Hala-Bala Hornbill Banner with Glowing Emerald Hex Lock */}
        <div className="relative h-[176px] w-full overflow-hidden bg-[#0c1a17]">
          <WaengCulturalBanner accent="emerald" />

          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <div className="drop-shadow-[0_0_22px_rgba(52,211,153,0.55)]">
              <div
                style={HEX_CLIP_STYLE}
                className="flex h-[84px] w-[84px] items-center justify-center bg-gradient-to-br from-emerald-300/80 via-emerald-500/45 to-teal-400/75"
              >
                <div
                  style={HEX_CLIP_STYLE}
                  className="flex h-[70px] w-[70px] items-center justify-center bg-[#0f241f]"
                >
                  <HexLockGraphic className="h-11 w-11" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 pb-6 pt-2">
          <p className="text-[13px] leading-relaxed text-slate-200">
            เข้าสู่ระบบเพื่อเปิดหน้าติดตามสถานะคำสั่งซื้อแบบเรียลไทม์
            และช่วยให้ชุมชน อ.แว้ง ปลอดภัยจากคำสั่งซื้อปลอมครับ
          </p>

          <div className="space-y-2">
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-950/60 px-3.5 py-2.5 text-[12px] font-medium leading-snug text-emerald-200">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-400/15 text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <span>
                หลังเข้าสู่ระบบจะพากลับหน้าร้านและเปิดฟอร์ม{actionLabel}
                ให้อัตโนมัติ
              </span>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-950/45 px-3.5 py-2.5 text-[12px] font-medium leading-snug text-amber-200">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-400/15 text-amber-300">
                <PhoneCall className="h-3.5 w-3.5" />
              </span>
              <span>
                ยังกด <strong className="text-amber-100">โทรติดต่อ</strong> หรือ{" "}
                <strong className="text-amber-100">ทัก LINE</strong>{" "}
                ได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <Link
              href={loginHref}
              onClick={() => {
                onClose();
              }}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(249,115,22,0.36)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </Link>

            <Link
              href={registerHref}
              onClick={() => {
                onClose();
              }}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-950/50 px-4 text-sm font-bold text-emerald-200 transition hover:border-emerald-300/60 hover:bg-emerald-900/50 hover:text-white active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>สมัครสมาชิกใหม่</span>
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
