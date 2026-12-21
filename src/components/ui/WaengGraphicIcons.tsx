"use client";

import { useId } from "react";

interface GraphicIconProps {
  className?: string;
}

/**
 * Primary graphic Hornbill emblem for KlaiBaan Waeng (นกเงือก อ.แว้ง).
 * Pure vector duotone art with golden-orange casque, curved beak, and emerald crest.
 */
export function HornbillLogoGraphic({
  className = "h-12 w-12",
}: GraphicIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const beakGradId = `hg-beak-${safeId}`;
  const crestGradId = `hg-crest-${safeId}`;
  const bgGradId = `hg-bg-${safeId}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f3d33" />
          <stop offset="100%" stopColor="#091f1b" />
        </linearGradient>
        <linearGradient id={beakGradId} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id={crestGradId} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>

      {/* Subtle inner crest halo */}
      <circle cx="32" cy="32" r="28" fill={`url(#${bgGradId})`} />
      <circle
        cx="32"
        cy="32"
        r="25"
        stroke="#34d399"
        strokeOpacity="0.28"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* Emerald wing / leaf backdrop */}
      <path
        d="M12 44 C14 31, 22 22, 34 22 C28 30, 26 38, 28 50 C20 50, 14 48, 12 44 Z"
        fill={`url(#${crestGradId})`}
        opacity="0.72"
      />

      {/* Hornbill neck & torso */}
      <path
        d="M18 52 C18 39, 22 29, 30 25 C35 23, 39 27, 38 35 C37 42, 34 48, 32 52 Z"
        fill="#0b1c19"
        stroke="#6ee7b7"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* Warm cream throat ruff */}
      <path
        d="M28 29 C34 31, 38 34, 37 40 C33 40, 29 38, 27 35 Z"
        fill="#fef3c7"
        opacity="0.9"
      />

      {/* Head */}
      <circle cx="31" cy="24" r="8.5" fill="#132d27" />

      {/* Iconic Golden Arched Casque (โหนกนกเงือก) */}
      <path
        d="M28 17 C31 11, 39 10, 46 14 C46 17, 43 20, 38 20 C34 20, 30 19, 28 17 Z"
        fill={`url(#${beakGradId})`}
      />

      {/* Signature Curved Beak */}
      <path
        d="M35 20 C44 20, 52 24, 57 32 C50 29, 43 28, 35 28 Z"
        fill={`url(#${beakGradId})`}
      />
      <path
        d="M35 25 C43 25, 50 27, 56 32 C49 29, 42 29, 35 30 Z"
        fill="#7c2d12"
        opacity="0.55"
      />

      {/* Bright Golden Eye */}
      <circle cx="32.5" cy="23.5" r="2.6" fill="#071310" />
      <circle cx="32.7" cy="23.3" r="1.5" fill="#fbbf24" />
      <circle cx="33.1" cy="22.8" r="0.6" fill="#ffffff" />

      {/* Tiny Kolae Sparkle */}
      <path
        d="M46 42 L48 38 L50 42 L54 44 L50 46 L48 50 L46 46 L42 44 Z"
        fill="#fde68a"
        opacity="0.85"
      />
    </svg>
  );
}

/**
 * Custom duotone glowing emerald padlock graphic for AuthGateModal.
 */
export function HexLockGraphic({
  className = "h-10 w-10",
}: GraphicIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const bodyGradId = `hl-body-${safeId}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="55%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      {/* Shackle */}
      <path
        d="M16 22 V16 C16 11.2 19.6 7.5 24 7.5 C28.4 7.5 32 11.2 32 16 V22"
        stroke="#a7f3d0"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      {/* Lock body */}
      <rect
        x="11"
        y="21"
        width="26"
        height="20"
        rx="5.5"
        fill={`url(#${bodyGradId})`}
      />
      {/* Inner beveled sheen */}
      <rect
        x="13.5"
        y="23"
        width="21"
        height="7"
        rx="3"
        fill="#ffffff"
        fillOpacity="0.22"
      />
      {/* Keyhole with subtle diamond top */}
      <circle cx="24" cy="30" r="2.7" fill="#06221b" />
      <path d="M22.8 31.5 L25.2 31.5 L26 36.2 L22 36.2 Z" fill="#06221b" />
      {/* Tiny amber wing sparkle */}
      <path
        d="M39 10 L40 7.5 L41 10 L43.5 11 L41 12 L40 14.5 L39 12 L36.5 11 Z"
        fill="#fde68a"
      />
    </svg>
  );
}

/**
 * Custom duotone logout graphic emblem (open doorway + glowing coral arrow).
 */
export function HexLogoutGraphic({
  className = "h-10 w-10",
}: GraphicIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const doorGradId = `hlo-door-${safeId}`;
  const arrowGradId = `hlo-arrow-${safeId}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={doorGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient id={arrowGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      {/* Door frame */}
      <path
        d="M21 9 H14 C11.2 9 9 11.2 9 14 V34 C9 36.8 11.2 39 14 39 H21"
        stroke={`url(#${doorGradId})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Soft glowing inner arch */}
      <rect
        x="13"
        y="13"
        width="10"
        height="22"
        rx="3"
        fill="#fb7185"
        fillOpacity="0.18"
      />
      {/* Departing Arrow */}
      <path
        d="M20 24 H38"
        stroke={`url(#${arrowGradId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M31 16.5 L39 24 L31 31.5"
        stroke={`url(#${arrowGradId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Custom duotone caution diamond graphic for delete/warning confirmations.
 */
export function HexWarningGraphic({
  className = "h-10 w-10",
  tone = "rose",
}: GraphicIconProps & { tone?: "rose" | "amber" }) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `hw-grad-${safeId}`;

  let startColor = "#fda4af";
  let endColor = "#e11d48";
  if (tone === "amber") {
    startColor = "#fef08a";
    endColor = "#ea580c";
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={startColor} />
          <stop offset="100%" stopColor={endColor} />
        </linearGradient>
      </defs>
      <path
        d="M21.4 9.5 C22.5 7.5 25.5 7.5 26.6 9.5 L40.6 34.4 C41.7 36.4 40.3 39 38 39 H10 C7.7 39 6.3 36.4 7.4 34.4 Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M24 18 V27.5"
        stroke="#181214"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="24" cy="33.5" r="2.2" fill="#181214" />
    </svg>
  );
}

/**
 * Custom duotone shield crest graphic for primary confirmations.
 */
export function HexShieldGraphic({
  className = "h-10 w-10",
}: GraphicIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `hs-grad-${safeId}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <path
        d="M24 6 L39 12.2 V24.5 C39 33.4 32.6 40 24 42.5 C15.4 40 9 33.4 9 24.5 V12.2 Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M24 9.5 L35.5 14.3 V24.2 C35.5 31 30.6 36.2 24 38.4 C17.4 36.2 12.5 31 12.5 24.2 V14.3 Z"
        fill="#06221b"
        fillOpacity="0.3"
      />
      <path
        d="M17.5 24.5 L22.2 29.2 L31.2 19.6"
        stroke="#fef3c7"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
