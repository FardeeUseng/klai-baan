"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, X } from "lucide-react";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

export function Toast() {
  const { toastMessage, toastVariant, clearToast } = useKlaiBaan();

  if (!toastMessage) {
    return null;
  }

  let containerClass =
    "fixed top-4 left-1/2 z-[100] w-[92%] max-w-[400px] -translate-x-1/2 rounded-2xl border border-teal-200 bg-teal-900 px-4 py-3 text-white shadow-lg";
  let closeButtonClass =
    "rounded-lg p-1 text-teal-100 transition hover:bg-teal-800";
  let roleValue: "status" | "alert" = "status";

  if (toastVariant === "warning") {
    containerClass =
      "fixed top-4 left-1/2 z-[100] w-[92%] max-w-[400px] -translate-x-1/2 rounded-2xl border border-amber-300 bg-amber-100 px-4 py-3 text-amber-950 shadow-lg";
    closeButtonClass =
      "rounded-lg p-1 text-amber-800 transition hover:bg-amber-200/80";
    roleValue = "alert";
  }

  if (toastVariant === "error") {
    containerClass =
      "fixed top-4 left-1/2 z-[100] w-[92%] max-w-[400px] -translate-x-1/2 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-rose-900 shadow-lg";
    closeButtonClass =
      "rounded-lg p-1 text-rose-700 transition hover:bg-rose-100";
    roleValue = "alert";
  }

  return (
    <div role={roleValue} aria-live="polite" className={containerClass}>
      <div className="flex items-center gap-2.5">
        {toastVariant === "success" && (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
        )}
        {toastVariant === "warning" && (
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
        )}
        {toastVariant === "error" && (
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
        )}
        <p className="flex-1 text-sm font-medium leading-snug">
          {toastMessage}
        </p>
        <button
          type="button"
          onClick={() => {
            clearToast();
          }}
          className={closeButtonClass}
          aria-label="ปิดการแจ้งเตือน"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
