"use client";

import { useId } from "react";

interface WaengBackdropFlanksProps {
  accent?: "emerald" | "amber" | "rose";
}

/**
 * Full-viewport ambient flank artwork representing Waeng District, Narathiwat
 * (นกเงือก & ป่าฮาลา-บาลา) positioned outside centered dark modal cards.
 */
export function WaengBackdropFlanks({
  accent = "emerald",
}: WaengBackdropFlanksProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const hornBeakGradId = `wb-beak-${safeId}`;
  const hornBodyGradId = `wb-body-${safeId}`;
  const hornWingGradId = `wb-wing-${safeId}`;
  const forestGradId = `wb-forest-${safeId}`;
  const leafGlowGradId = `wb-leaf-glow-${safeId}`;
  const rightGlowGradId = `wb-right-glow-${safeId}`;

  let ambientRightColor = "rgba(52, 211, 153, 0.28)";
  let ambientLeftColor = "rgba(251, 146, 60, 0.24)";
  let batikStroke = "rgba(110, 231, 183, 0.28)";

  if (accent === "amber") {
    ambientRightColor = "rgba(251, 191, 36, 0.26)";
    ambientLeftColor = "rgba(249, 115, 22, 0.28)";
    batikStroke = "rgba(253, 186, 116, 0.30)";
  } else if (accent === "rose") {
    ambientRightColor = "rgba(251, 113, 133, 0.24)";
    ambientLeftColor = "rgba(251, 146, 60, 0.22)";
    batikStroke = "rgba(253, 164, 175, 0.26)";
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {/* Subtle Ambient Corner Halos */}
      <div
        className="absolute -bottom-24 -left-24 h-[420px] w-[420px] rounded-full blur-3xl"
        style={{ background: ambientLeftColor }}
      />
      <div
        className="absolute -bottom-20 -right-24 h-[420px] w-[420px] rounded-full blur-3xl"
        style={{ background: ambientRightColor }}
      />

      {/* LEFT FLANK: Majestic Great Hornbill perched on Hala-Bala branch */}
      <svg
        viewBox="0 0 360 520"
        fill="none"
        className="hidden h-[460px] w-[320px] select-none opacity-95 drop-shadow-[0_24px_48px_rgba(0,0,0,0.55)] md:fixed md:bottom-0 md:left-0 md:block lg:h-[540px] lg:w-[380px] xl:h-[600px] xl:w-[420px]"
      >
        <defs>
          <linearGradient id={hornBeakGradId} x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="48%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id={hornBodyGradId} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#1e3a34" />
            <stop offset="55%" stopColor="#0f2622" />
            <stop offset="100%" stopColor="#071210" />
          </linearGradient>
          <linearGradient id={hornWingGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#0d3b34" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#071310" />
          </linearGradient>
          <linearGradient id={leafGlowGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#064e3b" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Background rainforest fronds */}
        <path
          d="M-20 520 C12 430, 62 360, 146 320 C90 388, 60 444, 52 520 Z"
          fill={`url(#${leafGlowGradId})`}
        />
        <path
          d="M-10 380 C44 338, 92 292, 114 226 C70 250, 26 276, -10 326 Z"
          fill="#0d3a31"
          opacity="0.72"
        />
        <path
          d="M-16 248 C34 218, 72 174, 88 112 C48 134, 14 166, -16 206 Z"
          fill="#115e59"
          opacity="0.45"
        />

        {/* Delicate golden Kolae sun arc behind head */}
        <circle
          cx="118"
          cy="186"
          r="92"
          stroke="#fbbf24"
          strokeOpacity="0.22"
          strokeWidth="1.4"
          strokeDasharray="6 6"
        />
        <circle
          cx="118"
          cy="186"
          r="116"
          stroke="#34d399"
          strokeOpacity="0.14"
          strokeWidth="1"
        />

        {/* Rainforest crest plumes radiating from behind casque (warm gold) */}
        <path
          d="M90 132 C80 94, 84 62, 102 36 C108 66, 108 98, 102 132 Z"
          fill="#fbbf24"
          opacity="0.88"
        />
        <path
          d="M108 130 C112 88, 128 58, 152 38 C144 74, 134 104, 118 134 Z"
          fill="#f59e0b"
          opacity="0.78"
        />
        <path
          d="M72 144 C48 114, 34 86, 30 56 C54 80, 74 108, 88 142 Z"
          fill="#fde68a"
          opacity="0.72"
        />

        {/* Sweeping Hornbill tail feathers */}
        <path
          d="M78 360 C56 410, 42 464, 40 520 L118 520 C118 468, 120 416, 122 366 Z"
          fill="#0a1916"
        />
        <path
          d="M66 446 C86 444, 106 444, 120 448 L119 470 C102 466, 80 466, 56 470 Z"
          fill="#fef3c7"
          opacity="0.85"
        />

        {/* Hornbill Torso & Layered Wing */}
        <path
          d="M16 290 C22 214, 62 152, 122 146 C168 142, 198 186, 194 252 C190 318, 166 376, 138 418 C118 446, 56 446, 28 408 C14 388, 12 342, 16 290 Z"
          fill={`url(#${hornBodyGradId})`}
        />
        {/* Golden throat ruff */}
        <path
          d="M116 178 C154 190, 178 214, 172 246 C150 248, 128 242, 106 232 C100 212, 104 192, 116 178 Z"
          fill="#fef08a"
          opacity="0.85"
        />
        {/* Teal-emerald shimmering wing */}
        <path
          d="M28 258 C78 228, 138 244, 152 308 C162 356, 140 402, 92 414 C52 424, 18 390, 16 336 C15 304, 18 274, 28 258 Z"
          fill={`url(#${hornWingGradId})`}
          stroke="#2dd4bf"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />
        <path
          d="M36 286 C74 268, 114 278, 126 320"
          stroke="#fde68a"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M32 318 C72 302, 114 312, 128 352"
          stroke="#6ee7b7"
          strokeOpacity="0.32"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M34 352 C70 338, 104 348, 116 382"
          stroke="#fde68a"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Hornbill Head */}
        <ellipse cx="132" cy="176" rx="46" ry="38" fill="#132b26" />

        {/* Iconic Arched Casque (โหนกนกเงือก) */}
        <path
          d="M126 144 C138 118, 178 110, 212 126 C214 140, 200 156, 178 158 C158 160, 140 156, 126 144 Z"
          fill={`url(#${hornBeakGradId})`}
        />
        <path
          d="M144 132 C164 122, 188 122, 204 130"
          stroke="#fffbeb"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Signature Curved Beak */}
        <path
          d="M164 156 C210 152, 256 172, 294 214 C252 200, 206 196, 162 200 Z"
          fill={`url(#${hornBeakGradId})`}
        />
        <path
          d="M164 186 C206 184, 248 192, 290 214 C248 198, 204 198, 162 204 Z"
          fill="#7c2d12"
          opacity="0.55"
        />

        {/* Expressive Eye with bright golden iris */}
        <circle cx="144" cy="172" r="10" fill="#071210" />
        <circle cx="145" cy="171" r="6" fill="#fbbf24" />
        <circle cx="146" cy="170" r="2.8" fill="#071210" />
        <circle cx="148" cy="168" r="1.4" fill="#ffffff" />

        {/* Ancient Hala-Bala tree branch & glowing fern tips */}
        <path
          d="M-12 414 C56 392, 134 398, 224 432 C264 446, 304 466, 344 498 L334 516 C284 484, 238 462, 186 446 C114 424, 52 426, -12 444 Z"
          fill="#1f1712"
        />
        <path
          d="M196 422 C226 394, 260 380, 296 382 C266 400, 238 416, 214 432 Z"
          fill="#10b981"
          opacity="0.45"
        />
        <path
          d="M238 448 C272 430, 302 426, 336 436 C306 448, 278 456, 248 460 Z"
          fill="#0d9488"
          opacity="0.5"
        />

        {/* Golden floating fireflies */}
        <circle cx="226" cy="112" r="3" fill="#fde68a" opacity="0.85" />
        <circle cx="268" cy="168" r="2" fill="#6ee7b7" opacity="0.8" />
        <circle cx="212" cy="262" r="2.4" fill="#fbbf24" opacity="0.72" />
        <circle cx="284" cy="304" r="2" fill="#fde68a" opacity="0.6" />
        <circle cx="192" cy="346" r="1.8" fill="#6ee7b7" opacity="0.78" />
      </svg>

      {/* RIGHT FLANK: Misty Hala-Bala Rainforest Canopy, Soaring Hornbill & Kolae Motif */}
      <svg
        viewBox="0 0 360 520"
        fill="none"
        className="hidden h-[460px] w-[320px] select-none opacity-95 drop-shadow-[0_24px_48px_rgba(0,0,0,0.55)] md:fixed md:bottom-0 md:right-0 md:block lg:h-[540px] lg:w-[380px] xl:h-[600px] xl:w-[420px]"
      >
        <defs>
          <linearGradient id={forestGradId} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#0d3b34" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#061210" />
          </linearGradient>
          <radialGradient id={rightGlowGradId} cx="0.65" cy="0.48" r="0.55">
            <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0f2822" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft glowing rainforest halo */}
        <circle cx="235" cy="255" r="145" fill={`url(#${rightGlowGradId})`} />

        {/* Towering ancient Hala-Bala canopy layers */}
        <path
          d="M376 520 L376 116 C318 118, 282 148, 260 198 C222 184, 184 202, 166 244 C128 242, 92 268, 86 312 C56 324, 34 358, 38 400 L14 520 Z"
          fill={`url(#${forestGradId})`}
        />
        <path
          d="M376 520 L376 206 C330 212, 294 242, 276 286 C236 280, 198 302, 180 342 C142 350, 118 386, 114 434 L104 520 Z"
          fill="#0a1f1b"
          opacity="0.94"
        />

        {/* Delicate tropical fern fronds curving inward */}
        <path
          d="M360 390 C294 342, 232 320, 162 324 C208 286, 262 270, 326 280 C276 244, 218 228, 164 236 C214 196, 280 184, 360 206 Z"
          fill="#115e59"
          opacity="0.38"
        />
        <path
          d="M360 470 C286 430, 218 416, 146 426 C204 396, 270 390, 344 410 Z"
          fill="#34d399"
          opacity="0.22"
        />
        <path
          d="M360 144 C300 108, 240 94, 178 104 C228 72, 292 64, 360 88 Z"
          fill="#2dd4bf"
          opacity="0.24"
        />

        {/* Graceful Soaring Hornbill Silhouette in Upper-Right Canopy Mist */}
        <g transform="translate(88, 124) scale(1.65) rotate(-8)">
          <path
            fill="#a7f3d0"
            fillOpacity="0.85"
            d="M8 29C17 25 26 24 35 24C41 24 46 21 51 16C57 9 63 4 70 2C68 8 68 13 70 18C74 17 79 16 84 16C86 13 89 11 93 11C97 11 100 12 102 14C99 15 97 16 96 17C103 18 110 21 116 27C109 25 102 24 95 25C92 25 90 26 88 27C83 31 76 34 69 36C66 40 61 44 55 46C56 41 55 37 52 34C44 34 36 33 27 32C20 31 14 31 8 29Z"
          />
          <path
            fill="#fbbf24"
            fillOpacity="0.85"
            d="M93 11C97 11 100 12 102 14C99 15 97 16 96 17C103 18 110 21 116 27C109 25 102 24 95 25C91 22 90 16 93 11Z"
          />
        </g>

        {/* Subtle Traditional Narathiwat Kolae Wave & Batik Diamond Medallion */}
        <g
          stroke={batikStroke}
          strokeWidth="1.2"
          fill="none"
          opacity="0.72"
        >
          <path d="M168 452 Q212 426 256 452 T344 452" />
          <path d="M150 474 Q194 448 238 474 T326 474" />
          <path d="M236 368 L260 344 L284 368 L260 392 Z" />
          <path d="M248 368 L260 356 L272 368 L260 380 Z" />
          <path d="M294 316 L310 300 L326 316 L310 332 Z" />
        </g>

        {/* Glowing forest fireflies */}
        <circle cx="96" cy="206" r="2.5" fill="#6ee7b7" opacity="0.82" />
        <circle cx="152" cy="186" r="2" fill="#fde68a" opacity="0.85" />
        <circle cx="122" cy="288" r="2.8" fill="#6ee7b7" opacity="0.75" />
        <circle cx="182" cy="312" r="2.2" fill="#fde68a" opacity="0.7" />
        <circle cx="72" cy="364" r="2" fill="#a7f3d0" opacity="0.65" />
        <circle cx="196" cy="108" r="1.8" fill="#ffffff" opacity="0.65" />
      </svg>
    </div>
  );
}
