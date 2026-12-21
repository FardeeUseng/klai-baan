"use client";

import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  X,
  Plus,
  Camera,
  Loader2,
  ImagePlus,
  ChevronDown,
  AlertCircle,
} from "lucide-react";

import type {
  CategoryId,
  SubDistrictId,
  PartnerListingRecord,
} from "@/types/klaibaan";

import { updatePartnerListingAction } from "@/app/actions/klaibaan";

import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { CATEGORIES } from "@/data/mockData";

import {
  validateShopUsername,
  normalizeShopUsername,
  normalizeShopUsernameInput,
} from "@/lib/username";
import { validateThaiPhone } from "@/lib/format";

import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import { isValidImageFile, uploadPartnerImageFile } from "@/lib/uploadMedia";

const MAX_GALLERY = 5;

interface EditListingModalProps {
  isOpen: boolean;
  listing: PartnerListingRecord;
  resubmitMode: boolean;
  onClose: () => void;
  onSaved: (updated: PartnerListingRecord) => void;
}

export function EditListingModal({
  isOpen,
  listing,
  resubmitMode,
  onClose,
  onSaved,
}: EditListingModalProps) {
  const { areas, showToast } = useKlaiBaan();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(listing.name);
  const [username, setUsername] = useState(listing.username ?? "");
  const [categoryId, setCategoryId] = useState<CategoryId>(listing.categoryId);
  const [areaId, setAreaId] = useState<Exclude<SubDistrictId, "all">>(
    listing.areaId,
  );
  const [startingPrice, setStartingPrice] = useState(
    String(listing.startingPrice),
  );
  const [phone, setPhone] = useState(listing.phone);
  const [lineId, setLineId] = useState(listing.lineId);
  const [deliverySlot, setDeliverySlot] = useState(
    listing.deliverySlot ?? "รอบส่ง 16:30 น.",
  );
  const [description, setDescription] = useState(listing.description);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    listing.rawAvatarUrl,
  );
  const [coverUrl, setCoverUrl] = useState<string | null>(listing.rawCoverUrl);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(listing.galleryUrls);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const listingRef = useRef(listing);
  listingRef.current = listing;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const current = listingRef.current;
    setName(current.name);
    setUsername(current.username ?? "");
    setCategoryId(current.categoryId);
    setAreaId(current.areaId);
    setStartingPrice(String(current.startingPrice));
    setPhone(current.phone);
    setLineId(current.lineId);
    setDeliverySlot(current.deliverySlot ?? "รอบส่ง 16:30 น.");
    setDescription(current.description);
    setAvatarUrl(current.rawAvatarUrl);
    setCoverUrl(current.rawCoverUrl);
    setGalleryUrls(current.galleryUrls);
    setErrorMessage("");
  }, [isOpen, listing.id]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving && !isUploading) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSaving, isUploading, onClose]);

  const filteredCategories = useMemo(() => {
    return CATEGORIES.filter((category) => {
      return category.mode === listing.mode;
    });
  }, [listing.mode]);

  const serviceAreas = useMemo(() => {
    return areas.filter((area) => {
      return area.id !== "all";
    });
  }, [areas]);

  if (!isOpen || !isMounted) {
    return null;
  }

  async function handleSingleUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    slot: "avatar" | "cover",
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setErrorMessage("");
    if (!isValidImageFile(file)) {
      const msg = "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 12 MB ต่อรูป";
      setErrorMessage(msg);
      showToast(msg, "warning");
      return;
    }
    setIsUploading(true);
    try {
      const result = await uploadPartnerImageFile(file, slot);
      if (!result.ok || !result.url) {
        setErrorMessage(result.message);
        showToast(result.message, "error");
        return;
      }
      if (slot === "avatar") {
        setAvatarUrl(result.url);
      } else {
        setCoverUrl(result.url);
      }
      showToast("อัปโหลดรูปภาพเรียบร้อยแล้ว", "success");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleGalleryUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const files = event.target.files;
    event.target.value = "";
    if (!files || files.length === 0) {
      return;
    }
    setErrorMessage("");
    const remaining = MAX_GALLERY - galleryUrls.length;
    if (remaining <= 0) {
      const msg = `อัปโหลดรูปผลงานได้สูงสุด ${MAX_GALLERY} รูปครับ`;
      setErrorMessage(msg);
      showToast(msg, "warning");
      return;
    }

    const incoming = Array.from(files).slice(0, remaining);
    setIsUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of incoming) {
        if (!isValidImageFile(file)) {
          const msg =
            "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 12 MB ต่อรูป";
          setErrorMessage(msg);
          showToast(msg, "warning");
          continue;
        }
        const result = await uploadPartnerImageFile(file, "gallery");
        if (!result.ok || !result.url) {
          setErrorMessage(result.message);
          showToast(result.message, "error");
          continue;
        }
        uploaded.push(result.url);
      }
      if (uploaded.length > 0) {
        setGalleryUrls((prev) => {
          return [...prev, ...uploaded].slice(0, MAX_GALLERY);
        });
        showToast("เพิ่มรูปผลงานเรียบร้อยแล้ว", "success");
      }
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const cleanName = name.trim();
    const cleanedUsername = normalizeShopUsername(username);
    const usernameCheck = validateShopUsername(cleanedUsername);
    const cleanPrice = Number(startingPrice.replace(/\D/g, ""));
    const phoneCheck = validateThaiPhone(phone);
    const cleanDesc = description.trim();

    if (cleanName.length === 0) {
      setErrorMessage("กรุณากรอกชื่อร้านหรือชื่อช่าง");
      return;
    }
    if (!usernameCheck.isValid) {
      setUsername(cleanedUsername);
      setErrorMessage(usernameCheck.errorMessage);
      return;
    }
    if (cleanPrice <= 0) {
      setErrorMessage("กรุณากรอกราคาเริ่มต้นให้มากกว่า 0 บาท");
      return;
    }
    if (!phoneCheck.isValid) {
      setErrorMessage(phoneCheck.errorMessage);
      return;
    }
    if (cleanDesc.length === 0) {
      setErrorMessage("กรุณากรอกรายละเอียดงานหรือบริการ");
      return;
    }

    let finalDeliverySlot: string | null = null;
    if (listing.mode === "market") {
      finalDeliverySlot = deliverySlot;
    }

    setIsSaving(true);
    try {
      const result = await updatePartnerListingAction({
        listingId: listing.id,
        username: usernameCheck.normalized,
        name: cleanName,
        mode: listing.mode,
        categoryId,
        subDistrictId: areaId,
        phone: phoneCheck.digits,
        lineId: lineId.trim(),
        startingPrice: cleanPrice,
        priceUnitLabel: listing.priceUnitLabel,
        deliverySlot: finalDeliverySlot,
        description: cleanDesc,
        avatarUrl,
        coverUrl,
        galleryUrls,
        resubmit: resubmitMode,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        showToast(result.message, "error");
        return;
      }

      const matchedArea = serviceAreas.find((area) => {
        return area.id === areaId;
      });
      let shortAreaName = listing.subDistrictShortName;
      if (matchedArea) {
        shortAreaName = matchedArea.shortName;
      }

      let nextStatus = listing.approvalStatus;
      let nextRejectionReason = listing.rejectionReason;
      if (resubmitMode) {
        nextStatus = "pending";
        nextRejectionReason = null;
      }

      showToast(result.message, "success");
      onSaved({
        ...listing,
        username: usernameCheck.normalized,
        name: cleanName,
        categoryId,
        areaId,
        subDistrictShortName: shortAreaName,
        phone: phoneCheck.digits,
        lineId: lineId.trim(),
        startingPrice: cleanPrice,
        deliverySlot: finalDeliverySlot,
        description: cleanDesc,
        rawAvatarUrl: avatarUrl,
        rawCoverUrl: coverUrl,
        avatarUrl: avatarUrl ?? listing.avatarUrl,
        coverUrl: coverUrl ?? "",
        galleryUrls,
        approvalStatus: nextStatus,
        rejectionReason: nextRejectionReason,
        lastActiveAt: new Date().toISOString(),
      });
    } catch {
      const errText = "เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง";
      setErrorMessage(errText);
      showToast(errText, "error");
    } finally {
      setIsSaving(false);
    }
  }

  let modalTitle = "แก้ไขข้อมูลร้านค้า / บริการ";
  let submitLabel = "บันทึกการแก้ไข";
  if (resubmitMode) {
    modalTitle = "แก้ไขข้อมูลและส่งตรวจสอบใหม่";
    submitLabel = "บันทึกและส่งตรวจสอบใหม่";
  }

  const remainingGallerySlots = Math.max(0, MAX_GALLERY - galleryUrls.length);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden overscroll-contain bg-slate-900/55 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-listing-title"
      onClick={() => {
        if (!isSaving && !isUploading) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:max-h-[88vh] md:max-w-[680px] md:rounded-3xl"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        {/* Hidden File Inputs kept outside scrollable form */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            void handleSingleUpload(event, "avatar");
          }}
          className="hidden"
        />
        <input
          ref={coverInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            void handleSingleUpload(event, "cover");
          }}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(event) => {
            void handleGalleryUpload(event);
          }}
          className="hidden"
        />

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0">
            <h2
              id="edit-listing-title"
              className="truncate text-[16.5px] font-extrabold text-slate-900"
            >
              {modalTitle}
            </h2>
            {isUploading && (
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-[#0d9488]">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>กำลังอัปโหลดรูปภาพ...</span>
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={isSaving || isUploading}
            onClick={() => {
              onClose();
            }}
            aria-label="ปิดหน้าต่างแก้ไข"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <form
          id="edit-listing-form"
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 [-webkit-overflow-scrolling:touch]"
          noValidate
        >
          {errorMessage.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Separate Avatar & Cover */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#faf9f6] p-3">
              <DefaultAvatar
                src={avatarUrl}
                alt="รูปโปรไฟล์ร้าน"
                className="h-14 w-14 border-2 border-white shadow-sm"
                iconClassName="h-6 w-6"
                tone="slate"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-bold text-slate-800">รูปโปรไฟล์</p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => {
                      avatarInputRef.current?.click();
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-orange-200 bg-white px-2.5 text-[11px] font-bold text-[#ea580c] hover:bg-orange-50"
                  >
                    <Camera className="h-3 w-3" />
                    <span>เปลี่ยนรูป</span>
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setAvatarUrl(null);
                      }}
                      className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-500 hover:text-rose-600"
                    >
                      ลบ
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#faf9f6] p-3">
              <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white">
                {coverUrl && (
                  <img
                    src={coverUrl}
                    alt="รูปปกหน้าร้าน"
                    className="h-full w-full object-cover"
                  />
                )}
                {!coverUrl && (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-bold text-slate-800">
                  รูปปกหน้าร้าน
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => {
                      coverInputRef.current?.click();
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-teal-200 bg-white px-2.5 text-[11px] font-bold text-[#0f766e] hover:bg-[#ecfdf5]"
                  >
                    <ImagePlus className="h-3 w-3" />
                    <span>เปลี่ยนปก</span>
                  </button>
                  {coverUrl && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setCoverUrl(null);
                      }}
                      className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-500 hover:text-rose-600"
                    >
                      ลบ
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-800">
                ชื่อร้าน หรือ ชื่อช่าง *
              </label>
              <input
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                }}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-[#f97316] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="edit-listing-username"
                className="mb-1 block text-xs font-bold text-slate-800"
              >
                ลิงก์หน้าร้านของคุณ *
              </label>
              <div className="flex h-10 w-full items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#f97316]">
                <span className="flex h-full shrink-0 items-center border-r border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-500">
                  klaibaan.com/{listing.mode}/
                </span>
                <input
                  id="edit-listing-username"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={username}
                  onChange={(event) => {
                    setUsername(normalizeShopUsernameInput(event.target.value));
                  }}
                  onBlur={() => {
                    setUsername(normalizeShopUsername(username));
                  }}
                  placeholder="chang-decha"
                  className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[10.5px] text-slate-500">
                ใช้ a-z, 0-9 และขีดกลาง (-) ความยาว 3–40 ตัวอักษร
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                หมวดหมู่ *
              </label>
              <div className="relative">
                <select
                  value={categoryId}
                  onChange={(event) => {
                    setCategoryId(event.target.value as CategoryId);
                  }}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm focus:border-[#f97316] focus:outline-none"
                >
                  {filteredCategories.map((category) => {
                    return (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                ตำบลที่ให้บริการ *
              </label>
              <div className="relative">
                <select
                  value={areaId}
                  onChange={(event) => {
                    setAreaId(
                      event.target.value as Exclude<SubDistrictId, "all">,
                    );
                  }}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm focus:border-[#f97316] focus:outline-none"
                >
                  {serviceAreas.map((area) => {
                    return (
                      <option key={area.id} value={area.id}>
                        {area.shortName}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                ราคาเริ่มต้น (บาท) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={startingPrice}
                onChange={(event) => {
                  setStartingPrice(event.target.value.replace(/[^\d]/g, ""));
                }}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-[#f97316] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                เบอร์โทรศัพท์ *
              </label>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                }}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-[#f97316] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800">
                LINE ID
              </label>
              <input
                type="text"
                value={lineId}
                onChange={(event) => {
                  setLineId(event.target.value);
                }}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm focus:border-[#f97316] focus:outline-none"
              />
            </div>

            {listing.mode === "market" && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-800">
                  รอบจัดส่ง
                </label>
                <div className="relative">
                  <select
                    value={deliverySlot}
                    onChange={(event) => {
                      setDeliverySlot(event.target.value);
                    }}
                    className="h-10 w-full appearance-none rounded-xl border border-orange-200 bg-orange-50/40 pl-3 pr-8 text-sm focus:border-[#f97316] focus:outline-none"
                  >
                    <option value="รอบส่ง 16:30 น.">รอบส่ง 16:30 น.</option>
                    <option value="รอบส่ง 18:00 น.">รอบส่ง 18:00 น.</option>
                    <option value="ทั้งรอบ 16:30 น. และ 18:00 น.">
                      ทั้งรอบ 16:30 น. และ 18:00 น.
                    </option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f97316]" />
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-800">
                รายละเอียดงาน / บริการ *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                }}
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#f97316] focus:outline-none"
              />
            </div>
          </div>

          {/* Gallery */}
          <div className="space-y-2.5 pb-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                รูปผลงานและหน้าร้าน ({galleryUrls.length}/{MAX_GALLERY} รูป)
              </p>
              {remainingGallerySlots > 0 && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => {
                    galleryInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#ecfdf5] px-2.5 py-1 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>เพิ่มรูปผลงาน</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {galleryUrls.map((url, index) => {
                return (
                  <div
                    key={`${url.slice(0, 24)}-${index}`}
                    className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={url}
                      alt={`รูปผลงานที่ ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setGalleryUrls((prev) => {
                          return prev.filter((_item, idx) => {
                            return idx !== index;
                          });
                        });
                      }}
                      aria-label="ลบรูปผลงาน"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-rose-600 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}

              {Array.from({ length: remainingGallerySlots }).map(
                (_unused, slotIndex) => {
                  return (
                    <button
                      key={`gallery-add-slot-${slotIndex}`}
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        galleryInputRef.current?.click();
                      }}
                      aria-label="เพิ่มรูปผลงาน"
                      className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-200 bg-[#faf9f6] text-slate-400 transition hover:border-[#0d9488] hover:bg-[#ecfdf5]/50 hover:text-[#0d9488] disabled:opacity-60"
                    >
                      {isUploading && slotIndex === 0 && (
                        <Loader2 className="h-5 w-5 animate-spin text-[#0d9488]" />
                      )}
                      {!(isUploading && slotIndex === 0) && (
                        <Plus className="h-5 w-5" />
                      )}
                      <span className="text-[10px] font-bold">เพิ่มรูป</span>
                    </button>
                  );
                },
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              รองรับ JPG, PNG หรือ WebP สูงสุด {MAX_GALLERY} รูป
              (เลือกได้หลายรูปพร้อมกัน)
            </p>
          </div>
        </form>

        {/* Sticky Footer Buttons outside scroll area */}
        <footer className="flex shrink-0 items-center gap-2.5 border-t border-slate-200 bg-white px-5 py-3.5">
          <button
            type="button"
            disabled={isSaving || isUploading}
            onClick={() => {
              onClose();
            }}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            form="edit-listing-form"
            disabled={isSaving || isUploading}
            className="inline-flex h-11 flex-[1.3] items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-70"
          >
            {(isSaving || isUploading) && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            <span>
              {(() => {
                if (isUploading) {
                  return "กำลังอัปโหลดรูป...";
                }
                if (isSaving) {
                  return "กำลังบันทึก...";
                }
                return submitLabel;
              })()}
            </span>
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
