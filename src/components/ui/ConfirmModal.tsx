"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Loader2, LogOut, ShieldCheck, X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";

export type ConfirmModalVariant = "danger" | "warning" | "primary";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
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

  let iconWrapClass =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80";
  let confirmBtnClass =
    "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60";

  if (variant === "warning") {
    iconWrapClass =
      "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/80";
    confirmBtnClass =
      "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-60";
  } else if (variant === "primary") {
    iconWrapClass =
      "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#0d9488] ring-1 ring-teal-200/80";
    confirmBtnClass =
      "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0f766e] disabled:opacity-60";
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={() => {
        if (!isLoading) {
          onCancel();
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-desc"
        onClick={(event) => {
          event.stopPropagation();
        }}
        className="w-full max-w-sm overflow-hidden rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span className={iconWrapClass}>
              {variant === "danger" && (
                <>
                  {title.includes("ออก") && <LogOut className="h-5 w-5" />}
                  {!title.includes("ออก") && (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </>
              )}
              {variant === "warning" && <AlertTriangle className="h-5 w-5" />}
              {variant === "primary" && <ShieldCheck className="h-5 w-5" />}
            </span>

            <div className="min-w-0">
              <h2
                id="confirm-modal-title"
                className="text-[16px] font-extrabold leading-snug text-slate-900"
              >
                {title}
              </h2>
              <p
                id="confirm-modal-desc"
                className="mt-1.5 text-xs leading-relaxed text-slate-600"
              >
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              onCancel();
            }}
            aria-label="ปิดหน้าต่าง"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              onCancel();
            }}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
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
    </div>,
    document.body
  );
}
