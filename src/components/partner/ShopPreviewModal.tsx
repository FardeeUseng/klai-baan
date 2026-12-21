"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import type { ListingMode } from "@/types/klaibaan";

import {
  X,
  Star,
  Phone,
  Clock,
  MapPin,
  Loader2,
  Banknote,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  MessageCircle,
  Image as ImageIcon,
} from "lucide-react";

import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { ShopCoverPlaceholder } from "@/components/ui/ShopCoverPlaceholder";

import { useBodyScrollLock } from "@/lib/useBodyScrollLock";

interface ShopPreviewModalProps {
  isOpen: boolean;
  mode: ListingMode;
  name: string;
  categoryLabel: string;
  subDistrictShortName: string;
  startingPrice: number;
  phone: string;
  lineId: string;
  otherContact: string;
  deliverySlot: string;
  description: string;
  avatarPhoto?: string | null;
  coverPhoto?: string | null;
  photos: string[];
  isFormComplete: boolean;
  isSubmitting: boolean;
  previewOnly?: boolean;
  onClose: () => void;
  onConfirmSubmit: () => void;
}

export function ShopPreviewModal({
  isOpen,
  mode,
  name,
  categoryLabel,
  subDistrictShortName,
  startingPrice,
  phone,
  lineId,
  otherContact,
  deliverySlot,
  description,
  avatarPhoto,
  coverPhoto,
  photos,
  isFormComplete,
  isSubmitting,
  previewOnly = false,
  onClose,
  onConfirmSubmit,
}: ShopPreviewModalProps) {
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
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !isMounted) {
    return null;
  }

  let callPrefix = "โทรหาช่าง";
  let statusBadgeText = "ว่าง • พร้อมรับงาน";
  let emptyNameText = "ชื่อช่างของคุณ";
  if (mode === "market") {
    callPrefix = "โทรหาร้าน";
    statusBadgeText = `เปิดรับออเดอร์ • ${deliverySlot}`;
    emptyNameText = "ชื่อร้านค้าของคุณ";
  }

  let resolvedCoverPhoto: string | null = null;
  if (coverPhoto && coverPhoto.trim().length > 0) {
    resolvedCoverPhoto = coverPhoto.trim();
  }

  let resolvedAvatarPhoto: string | null = null;
  if (photos.length > 0) {
    resolvedAvatarPhoto = photos[0];
  }
  if (coverPhoto && coverPhoto.trim().length > 0) {
    resolvedAvatarPhoto = coverPhoto.trim();
  }
  if (avatarPhoto && avatarPhoto.trim().length > 0) {
    resolvedAvatarPhoto = avatarPhoto.trim();
  }

  let displayShopName = emptyNameText;
  if (name.trim().length > 0) {
    displayShopName = name.trim();
  }

  let subDistrictNameOnly = subDistrictShortName.trim();
  if (subDistrictNameOnly.startsWith("ต.")) {
    subDistrictNameOnly = subDistrictNameOnly.slice(2).trim();
  }
  if (subDistrictNameOnly.length === 0) {
    subDistrictNameOnly = "แว้ง";
  }

  let displayPriceText = "ยังไม่ระบุราคาเริ่มต้น";
  if (startingPrice > 0) {
    displayPriceText = `${startingPrice.toLocaleString("th-TH")} บาท`;
  }

  let displayPhoneText = "08x-xxx-xxxx";
  if (phone.trim().length > 0) {
    displayPhoneText = phone.trim();
  }

  let displayLineText = "ยังไม่ได้ระบุ";
  if (lineId.trim().length > 0) {
    displayLineText = lineId.trim();
  }

  let hasDescription = false;
  if (description.trim().length > 0) {
    hasDescription = true;
  }

  let confirmButtonClass =
    "inline-flex h-11 flex-[1.25] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FF6B35] px-3 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98] sm:px-4 sm:text-sm";
  if (!isFormComplete && !isSubmitting) {
    confirmButtonClass =
      "inline-flex h-11 flex-[1.25] cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-200 px-3 text-[13px] font-extrabold text-slate-400 transition sm:px-4 sm:text-sm";
  }
  if (isSubmitting) {
    confirmButtonClass =
      "inline-flex h-11 flex-[1.25] cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FF6B35] px-3 text-[13px] font-extrabold text-white opacity-75 shadow-sm transition sm:px-4 sm:text-sm";
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden overscroll-contain bg-slate-900/55 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-preview-title"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#faf8f5] shadow-2xl md:max-h-[88vh] md:max-w-[720px] md:rounded-3xl"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        {/* Sticky Modal Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3.5 sm:px-5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              onClose();
            }}
            aria-label="ปิดหน้าต่างตัวอย่างหน้าร้าน"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 flex-col items-center text-center">
            <h2
              id="shop-preview-title"
              className="truncate text-[16px] font-extrabold text-slate-900 sm:text-[17px]"
            >
              ตัวอย่างหน้าร้านของคุณ
            </h2>
            <span className="mt-0.5 inline-flex rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#ea580c]">
              Preview (มุมมองลูกค้า)
            </span>
          </div>

          <span className="h-9 w-9 shrink-0" aria-hidden="true" />
        </header>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 [-webkit-overflow-scrolling:touch] sm:px-6 sm:py-5">
          {/* Customer Notice Bar */}
          <div className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-200/90 bg-amber-50/90 px-3.5 py-2.5 text-center text-xs font-semibold text-amber-800">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>นี่คือหน้าโปรไฟล์ที่ลูกค้าในชุมชนจะมองเห็นบนแอปใกล้บ้าน</span>
          </div>

          {/* Customer Profile Preview Card */}
          <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
            {/* Cover Photo + Overlay Profile Info */}
            <div className="relative h-[220px] w-full overflow-hidden bg-slate-200 sm:h-[250px]">
              {resolvedCoverPhoto && (
                <img
                  src={resolvedCoverPhoto}
                  alt={displayShopName}
                  className="h-full w-full object-cover object-center"
                />
              )}
              {!resolvedCoverPhoto && (
                <ShopCoverPlaceholder
                  isMarket={mode === "market"}
                  compact={true}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/35 to-slate-900/10" />

              {/* Top-left Avatar */}
              <div className="absolute left-4 top-4">
                <DefaultAvatar
                  src={resolvedAvatarPhoto}
                  alt={`รูปโปรไฟล์ ${displayShopName}`}
                  className="h-16 w-16 border-[3px] border-white shadow-md sm:h-[70px] sm:w-[70px]"
                  iconClassName="h-7 w-7 sm:h-8 sm:w-8"
                  tone="teal"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#0d9488] text-white shadow-sm"
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Bottom Overlay Title & Status Pills */}
              <div className="absolute inset-x-4 bottom-4 space-y-1.5 text-white">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-[21px] font-extrabold leading-tight drop-shadow-sm sm:text-[24px]">
                    {displayShopName}
                  </h3>
                  <BadgeCheck className="h-5 w-5 shrink-0 fill-white text-[#0d9488]" />
                </div>
                <p className="text-[13px] font-medium text-white/95 drop-shadow-sm">
                  {categoryLabel} • {subDistrictShortName} (อ.แว้ง)
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5]/95 px-2.5 py-0.5 text-[11.5px] font-bold text-[#047857] shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>{statusBadgeText}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/95 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-800 shadow-sm">
                    <Sparkles className="h-3 w-3 text-amber-600" />
                    <span>พาร์ทเนอร์ใหม่ (อำเภอแว้ง)</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Details & Direct CTA Preview */}
            <div className="space-y-3 p-4 sm:p-5">
              <ul className="space-y-2 text-[13.5px] text-slate-700">
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>
                    พื้นที่ให้บริการ:{" "}
                    <strong className="font-semibold text-slate-900">
                      ตำบล{subDistrictNameOnly} และพื้นที่ใกล้เคียง
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>
                    ค่าบริการเริ่มต้น:{" "}
                    <strong className="font-semibold text-slate-900">
                      {displayPriceText}
                    </strong>
                  </span>
                </li>
                {mode === "market" && (
                  <li className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#f97316]" />
                    <span>
                      รอบจัดส่ง:{" "}
                      <strong className="font-semibold text-slate-900">
                        {deliverySlot}
                      </strong>
                    </span>
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                  <span className="font-medium text-slate-800">
                    ใหม่ (ยังไม่มีรีวิว) • ยืนยันตัวตนแล้ว
                  </span>
                </li>
              </ul>

              {/* Action Buttons (Customer Preview) */}
              <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                <div className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-bold text-slate-800 shadow-sm">
                  <Phone className="h-4 w-4 shrink-0 text-slate-700" />
                  <span className="truncate">
                    {callPrefix} ({displayPhoneText})
                  </span>
                </div>
                <div className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#06C755] px-3 text-[13px] font-bold text-white shadow-sm">
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span className="truncate">แชท LINE ({displayLineText})</span>
                </div>
              </div>

              {otherContact.trim().length > 0 && (
                <p className="text-xs text-slate-500">
                  ช่องทางติดต่ออื่น:{" "}
                  <span className="font-medium text-slate-700">
                    {otherContact.trim()}
                  </span>
                </p>
              )}
            </div>
          </article>

          {/* Description Section */}
          <section className="space-y-2">
            <h3 className="text-[15px] font-extrabold text-slate-900">
              รายละเอียดและบริการ
            </h3>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-[13.5px] leading-relaxed text-slate-700">
              {hasDescription && (
                <p className="whitespace-pre-line">{description.trim()}</p>
              )}
              {!hasDescription && (
                <p className="text-slate-400">
                  ยังไม่ได้กรอกรายละเอียดงานหรือบริการ —
                  สามารถกลับไปเพิ่มข้อมูลได้ครับ
                </p>
              )}
            </div>
          </section>

          {/* Gallery Section */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-extrabold text-slate-900">
                รูปผลงานและหน้าร้าน
              </h3>
              {photos.length > 0 && (
                <span className="text-xs font-semibold text-slate-500">
                  {photos.length} รูป
                </span>
              )}
            </div>

            {photos.length > 0 && (
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible">
                {photos.map((photoUrl, index) => {
                  return (
                    <div
                      key={`${photoUrl.slice(0, 28)}-${index}`}
                      className="aspect-[4/3] w-[168px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:w-auto"
                    >
                      <img
                        src={photoUrl}
                        alt={`รูปผลงานที่ ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {photos.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
                <ImageIcon className="h-6 w-6 text-slate-400" />
                <p className="text-xs font-semibold text-slate-600">
                  ยังไม่ได้อัปโหลดรูปภาพผลงาน
                </p>
                <p className="text-[11px] text-slate-400">
                  ระบบจะแสดงรูปตัวอย่างตามหมวดหมู่ชั่วคราว
                  สามารถกลับไปเพิ่มรูปได้สูงสุด 5 รูป
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Modal Footer */}
        <footer className="shrink-0 space-y-2 border-t border-slate-200/80 bg-white px-4 py-3.5 sm:px-6">
          {previewOnly && (
            <button
              type="button"
              onClick={() => {
                onClose();
              }}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              ปิดตัวอย่างหน้าร้าน
            </button>
          )}
          {!previewOnly && (
            <>
              {!isFormComplete && (
                <p className="text-center text-[11.5px] font-medium text-amber-700">
                  กรุณากลับไปกรอกข้อมูลที่จำเป็น (*)
                  ให้ครบถ้วนก่อนยืนยันส่งใบสมัคร
                </p>
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    onClose();
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 text-[13px] font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 sm:gap-1.5 sm:px-4 sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>กลับไปแก้ไข</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || !isFormComplete}
                  onClick={() => {
                    onConfirmSubmit();
                  }}
                  className={confirmButtonClass}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting && <span>กำลังส่งใบสมัคร...</span>}
                  {!isSubmitting && (
                    <>
                      <span>ยืนยัน &amp; ส่งใบสมัคร</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>,
    document.body,
  );
}
