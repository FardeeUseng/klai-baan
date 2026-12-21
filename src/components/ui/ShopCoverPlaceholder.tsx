"use client";

import { ImageIcon, Leaf } from "lucide-react";

import { FlyingHornbillSilhouette } from "@/components/ui/HornbillIcon";

interface ShopCoverPlaceholderProps {
  isMarket?: boolean;
  compact?: boolean;
}

export function ShopCoverPlaceholder({
  isMarket = false,
  compact = false,
}: ShopCoverPlaceholderProps) {
  let gradientClass =
    "relative h-full w-full overflow-hidden bg-gradient-to-br from-emerald-900 via-[#0d9488] to-teal-400";
  let glowRightClass =
    "pointer-events-none absolute -bottom-10 -right-8 h-48 w-48 rounded-full bg-amber-200/25 blur-2xl";
  let glowLeftClass =
    "pointer-events-none absolute -left-10 -top-10 h-44 w-44 rounded-full bg-emerald-200/20 blur-2xl";

  if (isMarket) {
    gradientClass =
      "relative h-full w-full overflow-hidden bg-gradient-to-br from-[#c2410c] via-[#f97316] to-amber-300";
    glowRightClass =
      "pointer-events-none absolute -bottom-10 -right-8 h-48 w-48 rounded-full bg-yellow-100/30 blur-2xl";
    glowLeftClass =
      "pointer-events-none absolute -left-10 -top-10 h-44 w-44 rounded-full bg-orange-200/25 blur-2xl";
  }

  return (
    <div className={gradientClass} aria-label="ยังไม่ได้อัปโหลดรูปภาพปก">
      <div aria-hidden="true" className={glowLeftClass} />
      <div aria-hidden="true" className={glowRightClass} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(255,255,255,0.18),transparent_50%),radial-gradient(circle_at_80%_75%,rgba(255,255,255,0.12),transparent_45%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(255,255,255,0.65)_1px,transparent_1px)] [background-size:20px_20px]"
      />
      <Leaf
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 -left-4 h-28 w-28 -rotate-12 text-white/15"
      />
      <Leaf
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 right-10 h-20 w-20 rotate-45 text-white/15"
      />
      <FlyingHornbillSilhouette className="pointer-events-none absolute right-6 top-1/2 h-16 w-40 -translate-y-1/2 -rotate-6 text-white/15" />

      {!compact && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-slate-950/20 px-4 py-1.5 text-xs font-bold text-white/90 backdrop-blur-xs">
            <ImageIcon className="h-3.5 w-3.5" />
            <span>ยังไม่มีรูปภาพปกหน้าร้าน</span>
          </div>
        </div>
      )}
    </div>
  );
}
