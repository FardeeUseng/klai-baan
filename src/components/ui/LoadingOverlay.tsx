"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface LoadingOverlayProps {
  isOpen: boolean;
  message?: string;
  subMessage?: string;
}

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
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/35 px-4 backdrop-blur-[3px]"
    >
      <div className="flex w-full max-w-[280px] flex-col items-center rounded-3xl border border-white/80 bg-[#fffdf9]/95 px-6 py-7 text-center shadow-[0_24px_60px_rgba(15,23,42,0.22)]">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-teal-100 border-t-[#0d9488] border-r-[#f97316]" />
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-2 ring-teal-50">
            <img
              src="/images/hornbill-icon.png"
              alt="ใกล้บ้าน"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <p className="mt-4 text-[15px] font-extrabold text-slate-900">
          {message}
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500">{subMessage}</p>
      </div>
    </div>,
    document.body
  );
}
