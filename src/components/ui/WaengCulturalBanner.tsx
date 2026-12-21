"use client";

import { useId } from "react";

import {
  HornbillIcon,
  FlyingHornbillSilhouette,
} from "@/components/ui/HornbillIcon";

export type WaengBannerAccent = "emerald" | "amber" | "rose";

interface WaengCulturalBannerProps {
  accent?: WaengBannerAccent;
}

export function WaengCulturalBanner({
  accent = "emerald",
}: WaengCulturalBannerProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const farHillId = `waeng-hill-far-${safeId}`;
  const nearHillId = `waeng-hill-near-${safeId}`;
  let centerGlowClass =
    "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgba(52,211,153,0.30),rgba(13,148,136,0.12)_42%,transparent_72%)]";
  let beamClass =
    "pointer-events-none absolute inset-y-0 left-1/2 w-[180px] -translate-x-1/2 bg-gradient-to-b from-emerald-300/20 via-emerald-400/10 to-transparent blur-xl";
  let leftBirdClass =
    "pointer-events-none absolute left-3 top-10 h-16 w-16 text-amber-300/80 drop-shadow-[0_0_16px_rgba(251,191,36,0.35)] sm:left-5 sm:h-[72px] sm:w-[72px]";
  let rightBirdClass =
    "pointer-events-none absolute right-2 top-8 h-12 w-28 -scale-x-100 -rotate-6 text-emerald-200/75 drop-shadow-[0_0_16px_rgba(52,211,153,0.32)] sm:right-4";
  let patternStroke = "rgba(110, 231, 183, 0.22)";

  if (accent === "amber") {
    centerGlowClass =
      "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgba(251,191,36,0.28),rgba(249,115,22,0.14)_42%,transparent_72%)]";
    beamClass =
      "pointer-events-none absolute inset-y-0 left-1/2 w-[180px] -translate-x-1/2 bg-gradient-to-b from-amber-300/20 via-orange-400/10 to-transparent blur-xl";
    leftBirdClass =
      "pointer-events-none absolute left-3 top-10 h-16 w-16 text-amber-300/85 drop-shadow-[0_0_16px_rgba(251,191,36,0.4)] sm:left-5 sm:h-[72px] sm:w-[72px]";
    rightBirdClass =
      "pointer-events-none absolute right-2 top-8 h-12 w-28 -scale-x-100 -rotate-6 text-orange-200/75 drop-shadow-[0_0_16px_rgba(251,146,60,0.32)] sm:right-4";
    patternStroke = "rgba(253, 186, 116, 0.24)";
  } else if (accent === "rose") {
    centerGlowClass =
      "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgba(251,113,133,0.28),rgba(225,29,72,0.12)_42%,transparent_72%)]";
    beamClass =
      "pointer-events-none absolute inset-y-0 left-1/2 w-[180px] -translate-x-1/2 bg-gradient-to-b from-rose-300/20 via-rose-400/10 to-transparent blur-xl";
    leftBirdClass =
      "pointer-events-none absolute left-3 top-10 h-16 w-16 text-amber-200/75 drop-shadow-[0_0_16px_rgba(251,191,36,0.3)] sm:left-5 sm:h-[72px] sm:w-[72px]";
    rightBirdClass =
      "pointer-events-none absolute right-2 top-8 h-12 w-28 -scale-x-100 -rotate-6 text-rose-200/70 drop-shadow-[0_0_16px_rgba(251,113,133,0.3)] sm:right-4";
    patternStroke = "rgba(253, 164, 175, 0.22)";
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#0b1916] via-[#12332c] to-[#0a1815]"
    >
      {/* Distant Misty Hala-Bala Rainforest Sunbeams */}
      <div className={beamClass} />
      <div className={centerGlowClass} />

      {/* Layered Hala-Bala Mountains & Canopy Silhouettes */}
      <svg
        viewBox="0 0 420 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id={farHillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d5649" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#0f2822" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={nearHillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d2b24" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#091815" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Subtle Batik / Kolae Sun Halo behind center */}
        <circle
          cx="210"
          cy="90"
          r="56"
          fill="none"
          stroke={patternStroke}
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <circle
          cx="210"
          cy="90"
          r="72"
          fill="none"
          stroke={patternStroke}
          strokeWidth="0.7"
          opacity="0.6"
        />

        {/* Distant Hala-Bala Ridge */}
        <path
          d="M0 116 C52 94, 96 72, 150 96 C202 118, 250 68, 312 88 C356 102, 390 78, 420 92 L420 180 L0 180 Z"
          fill={`url(#${farHillId})`}
        />

        {/* Foreground Rainforest Ridge */}
        <path
          d="M0 132 C48 118, 92 142, 156 124 C205 110, 260 144, 318 122 C362 106, 396 126, 420 120 L420 180 L0 180 Z"
          fill={`url(#${nearHillId})`}
        />

        {/* Tropical Fern & Canopy framing left */}
        <path
          d="M0 0 C22 20, 34 42, 18 70 C36 60, 56 44, 58 24 C66 42, 62 72, 36 92 C58 84, 72 78, 80 62 L88 0 Z"
          fill="#0a1613"
          opacity="0.9"
        />
        <path
          d="M-6 146 Q24 114 68 122 Q34 134 22 162 Z"
          fill="#0f3d33"
          opacity="0.75"
        />

        {/* Tropical Fern & Canopy framing right */}
        <path
          d="M420 0 C392 18, 376 38, 392 66 C370 54, 356 38, 350 20 C344 40, 354 68, 382 86 C358 80, 346 74, 336 58 L328 0 Z"
          fill="#0a1613"
          opacity="0.9"
        />
        <path
          d="M426 148 Q390 112 346 124 Q382 136 394 166 Z"
          fill="#0f3d33"
          opacity="0.75"
        />

        {/* Traditional Narathiwat Kolae Geometric Diamond Motif along base */}
        <g stroke={patternStroke} strokeWidth="1" fill="none" opacity="0.65">
          <path d="M10 156 L22 146 L34 156 L22 166 Z" />
          <path d="M46 156 L58 146 L70 156 L58 166 Z" />
          <path d="M82 156 L94 146 L106 156 L94 166 Z" />
          <path d="M314 156 L326 146 L338 156 L326 166 Z" />
          <path d="M350 156 L362 146 L374 156 L362 166 Z" />
          <path d="M386 156 L398 146 L410 156 L398 166 Z" />
        </g>

        {/* Soft Glowing Forest Fireflies */}
        <circle cx="96" cy="54" r="2" fill="#fde68a" opacity="0.85" />
        <circle cx="128" cy="116" r="1.6" fill="#6ee7b7" opacity="0.75" />
        <circle cx="164" cy="40" r="1.4" fill="#fde68a" opacity="0.65" />
        <circle cx="268" cy="48" r="1.8" fill="#6ee7b7" opacity="0.8" />
        <circle cx="308" cy="112" r="1.7" fill="#fde68a" opacity="0.75" />
        <circle cx="290" cy="64" r="1.2" fill="#ffffff" opacity="0.65" />
        <circle cx="116" cy="78" r="1.3" fill="#6ee7b7" opacity="0.6" />
      </svg>

      {/* Left Icon: Great Hornbill perch profile (signature of Waeng District) */}
      <HornbillIcon className={leftBirdClass} />

      {/* Right Icon: Soaring Hornbill silhouette across misty canopy */}
      <FlyingHornbillSilhouette className={rightBirdClass} />

      {/* Organic Torn Canopy Fade Top & Bottom matching card surface #101f1c */}
      <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#101f1c] via-[#101f1c]/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#101f1c] via-[#101f1c]/75 to-transparent" />
    </div>
  );
}
