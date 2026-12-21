"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

import { HornbillLogoGraphic } from "@/components/ui/WaengGraphicIcons";
import { WaengBackdropFlanks } from "@/components/ui/WaengBackdropFlanks";
import { WaengCulturalBanner } from "@/components/ui/WaengCulturalBanner";

interface LoadingOverlayProps {
  isOpen: boolean;
  message?: string;
  subMessage?: string;
}

const HEX_CLIP_STYLE = {
  clipPath: "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)",
};

export function LoadingOverlay({
  isOpen,
  message = "กำลังดำเนินการ...",
  subMessage = "กรุณารอสักครู่",
}: LoadingOverlayProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !isMounted) {
    return null;
  }

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#06110e]/75 p-4 backdrop-blur-md"
    >
      <WaengBackdropFlanks accent="emerald" />

      <div className="relative z-10 w-full max-w-[390px] overflow-hidden rounded-[26px] border border-emerald-200/15 bg-[#101f1c] text-white shadow-[0_32px_90px_rgba(0,0,0,0.65),0_0_0_1px_rgba(52,211,153,0.08)]">
        {/* Top Header */}
        <div className="px-6 pb-3 pt-5 text-center">
          <p className="text-[10.5px] font-bold tracking-wider text-emerald-300/90">
            ใกล้บ้าน • อ.แว้ง ดินแดนนกเงือก
          </p>
          <h2 className="mt-0.5 text-[20px] font-extrabold leading-snug tracking-tight text-white">
            {message}
          </h2>
        </div>

        {/* Full-Bleed Hala-Bala Hornbill Banner with Glowing Animated Hex Emblem */}
        <div className="relative h-[168px] w-full overflow-hidden bg-[#0c1a17]">
          <WaengCulturalBanner accent="emerald" />

          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <div className="relative flex h-[108px] w-[108px] items-center justify-center">
              <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-emerald-900/60 border-r-[#f97316] border-t-emerald-300 shadow-[0_0_28px_rgba(52,211,153,0.38)]" />
              <div className="relative z-10 drop-shadow-[0_0_18px_rgba(52,211,153,0.52)]">
                <div
                  style={HEX_CLIP_STYLE}
                  className="flex h-[76px] w-[76px] items-center justify-center bg-gradient-to-br from-emerald-300/80 via-emerald-500/45 to-teal-400/75"
                >
                  <div
                    style={HEX_CLIP_STYLE}
                    className="flex h-[66px] w-[66px] items-center justify-center bg-[#0f241f]"
                  >
                    <HornbillLogoGraphic className="h-12 w-12 animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Subtitle + Progress Shimmer */}
        <div className="space-y-4 px-6 pb-6 pt-2 text-center">
          <p className="text-[13.5px] leading-relaxed text-slate-200">
            {subMessage}
          </p>

          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-emerald-950/90 ring-1 ring-emerald-400/20">
            <div className="absolute inset-y-0 left-0 w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#0d9488] via-emerald-300 to-[#f97316]" />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
