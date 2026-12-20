"use client";

import { CheckCircle2, X } from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

export function Toast() {
  const { toastMessage, clearToast } = useKlaiBaan();

  if (!toastMessage) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 z-50 w-[92%] max-w-[400px] -translate-x-1/2 rounded-2xl border border-teal-200 bg-teal-900 px-4 py-3 text-white shadow-lg"
    >
      <div className="flex items-center gap-2.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
        <p className="flex-1 text-sm font-medium leading-snug">{toastMessage}</p>
        <button
          type="button"
          onClick={() => {
            clearToast();
          }}
          className="rounded-lg p-1 text-teal-100 transition hover:bg-teal-800"
          aria-label="ปิดการแจ้งเตือน"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
