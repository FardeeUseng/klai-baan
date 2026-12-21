"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Loader2,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";
import { WaengBackdropFlanks } from "@/components/ui/WaengBackdropFlanks";
import { WaengCulturalBanner } from "@/components/ui/WaengCulturalBanner";
import type { WaengBannerAccent } from "@/components/ui/WaengCulturalBanner";
import {
  HexLogoutGraphic,
  HexShieldGraphic,
  HexWarningGraphic,
} from "@/components/ui/WaengGraphicIcons";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";

export type ConfirmModalVariant = "danger" | "warning" | "primary";

export interface ConfirmModalHint {
  text: string;
  tone: "emerald" | "amber" | "rose";
}

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  hints?: ConfirmModalHint[];
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const HEX_CLIP_STYLE = {
  clipPath: "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)",
};

export function ConfirmModal({
  isOpen,
  title,
  description,
  hints = [],
  confirmLabel = "ยืนยัน",
  cancelLabel = "ยกเลิก",
  variant = "danger",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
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
      if (event.key === "Escape" && !isLoading) {
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen || !isMounted) {
    return null;
  }

  let hexGlowWrapClass = "drop-shadow-[0_0_20px_rgba(244,63,94,0.48)]";
  let hexOuterClass =
    "flex h-20 w-20 items-center justify-center bg-gradient-to-br from-rose-300/75 via-rose-500/45 to-rose-400/70";
  let hexInnerClass =
    "flex h-[68px] w-[68px] items-center justify-center bg-[#181f1e] text-rose-400";
  let confirmBtnClass =
    "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 px-4 text-sm font-extrabold text-white shadow-[0_8px_22px_rgba(244,63,94,0.32)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60";
  let eyebrowText = "ยืนยันการดำเนินการ";
  let eyebrowClass = "text-[10.5px] font-bold tracking-wider text-rose-300/90";
  let bannerAccent: WaengBannerAccent = "rose";

  if (variant === "warning") {
    hexGlowWrapClass = "drop-shadow-[0_0_20px_rgba(251,146,60,0.48)]";
    hexOuterClass =
      "flex h-20 w-20 items-center justify-center bg-gradient-to-br from-amber-300/80 via-orange-500/45 to-amber-400/70";
    hexInnerClass =
      "flex h-[68px] w-[68px] items-center justify-center bg-[#181f1e] text-amber-300";
    confirmBtnClass =
      "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-sm font-extrabold text-white shadow-[0_8px_22px_rgba(249,115,22,0.34)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60";
    eyebrowText = "โปรดตรวจสอบก่อนยืนยัน";
    eyebrowClass = "text-[10.5px] font-bold tracking-wider text-amber-300/90";
    bannerAccent = "amber";
  } else if (variant === "primary") {
    hexGlowWrapClass = "drop-shadow-[0_0_20px_rgba(52,211,153,0.52)]";
    hexOuterClass =
      "flex h-20 w-20 items-center justify-center bg-gradient-to-br from-emerald-300/80 via-emerald-500/45 to-teal-400/75";
    hexInnerClass =
      "flex h-[68px] w-[68px] items-center justify-center bg-[#122420] text-emerald-300";
    confirmBtnClass =
      "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 text-sm font-extrabold text-white shadow-[0_8px_22px_rgba(16,185,129,0.34)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60";
    eyebrowText = "ใกล้บ้าน • อ.แว้ง";
    eyebrowClass = "text-[10.5px] font-bold tracking-wider text-emerald-300/90";
    bannerAccent = "emerald";
  }

  const visibleHints: ConfirmModalHint[] = hints;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#06110e]/75 p-4 backdrop-blur-md"
      onClick={() => {
        if (!isLoading) {
          onCancel();
        }
      }}
    >
      <WaengBackdropFlanks accent={bannerAccent} />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-desc"
        onClick={(event) => {
          event.stopPropagation();
        }}
        className="relative z-10 w-full max-w-[390px] overflow-hidden rounded-[26px] border border-emerald-200/15 bg-[#101f1c] text-white shadow-[0_32px_90px_rgba(0,0,0,0.65),0_0_0_1px_rgba(52,211,153,0.08)]"
      >
        {/* Top Title Header */}
        <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-5">
          <div className="min-w-0">
            <p className={eyebrowClass}>{eyebrowText}</p>
            <h2
              id="confirm-modal-title"
              className="mt-0.5 text-[20px] font-extrabold leading-snug tracking-tight text-white"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              onCancel();
            }}
            aria-label="ปิดหน้าต่าง"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Full-Bleed Hala-Bala Hornbill Banner with Glowing Hex Medallion */}
        <div className="relative h-[168px] w-full overflow-hidden bg-[#0c1a17]">
          <WaengCulturalBanner accent={bannerAccent} />

          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <div className={hexGlowWrapClass}>
              <div style={HEX_CLIP_STYLE} className={hexOuterClass}>
                <div style={HEX_CLIP_STYLE} className={hexInnerClass}>
                  {variant === "danger" && title.includes("ออก") && (
                    <HexLogoutGraphic className="h-11 w-11" />
                  )}
                  {variant === "danger" && !title.includes("ออก") && (
                    <HexWarningGraphic className="h-10 w-10" tone="rose" />
                  )}
                  {variant === "warning" && (
                    <HexWarningGraphic className="h-10 w-10" tone="amber" />
                  )}
                  {variant === "primary" && (
                    <HexShieldGraphic className="h-11 w-11" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="space-y-4 px-6 pb-6 pt-2">
          <p
            id="confirm-modal-desc"
            className="text-center text-[14px] leading-relaxed text-slate-200"
          >
            {description}
          </p>

          {visibleHints.length > 0 && (
            <div className="space-y-2">
              {visibleHints.map((hint, idx) => {
                let boxClass =
                  "flex items-start gap-2.5 rounded-2xl border border-emerald-400/20 bg-emerald-950/55 px-3.5 py-2.5 text-[12px] font-medium leading-snug text-emerald-200";
                let iconWrap =
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-400/15 text-emerald-300";

                if (hint.tone === "amber") {
                  boxClass =
                    "flex items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-950/40 px-3.5 py-2.5 text-[12px] font-medium leading-snug text-amber-200";
                  iconWrap =
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-400/15 text-amber-300";
                } else if (hint.tone === "rose") {
                  boxClass =
                    "flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-950/45 px-3.5 py-2.5 text-[12px] font-medium leading-snug text-rose-200";
                  iconWrap =
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-rose-400/15 text-rose-300";
                }

                return (
                  <div key={`hint-${idx}`} className={boxClass}>
                    <span className={iconWrap}>
                      {hint.tone === "emerald" && (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      {hint.tone === "amber" && (
                        <LogOut className="h-3.5 w-3.5" />
                      )}
                      {hint.tone === "rose" && (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span>{hint.text}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                onCancel();
              }}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-bold text-slate-200 transition hover:bg-white/12 disabled:opacity-50"
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                onConfirm();
              }}
              className={confirmBtnClass}
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
