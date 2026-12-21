"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  X,
  Wrench,
  MapPin,
  Loader2,
  Banknote,
  Smartphone,
  ChevronDown,
  ShoppingBag,
  AlertCircle,
  CheckCircle2,
  CalendarClock,
} from "lucide-react";

import type { ListingItem } from "@/types/klaibaan";
import { OrderType, PaymentMethod } from "@/types/order";

import { createOrderAction } from "@/app/actions/orders";

import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { getShopPath } from "@/lib/username";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import { getAreaById, validateThaiPhone } from "@/lib/format";
import { loadOrderDraft, saveOrderDraft, clearOrderDraft } from "@/lib/orders";

interface OrderBookingModalProps {
  isOpen: boolean;
  listing: ListingItem;
  onClose: () => void;
}

export function OrderBookingModal({
  isOpen,
  listing,
  onClose,
}: OrderBookingModalProps) {
  const router = useRouter();
  const { authUser, setAuthUser, areas, showToast } = useKlaiBaan();

  let orderType: OrderType = OrderType.Service;
  if (listing.mode === "market") {
    orderType = OrderType.Market;
  }

  const serviceAreas = areas.filter((area) => {
    return area.id !== "all";
  });

  const defaultAreaShort = getAreaById(listing.areaId).shortName;

  const [isMounted, setIsMounted] = useState(false);
  const [itemsSummary, setItemsSummary] = useState("");
  const [scheduledAt, setScheduledAt] = useState(
    "วันนี้ (นัดหมายเวลาอีกครั้ง)",
  );
  const [serviceAddress, setServiceAddress] = useState("");
  const [subDistrict, setSubDistrict] = useState(defaultAreaShort);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [totalAmount, setTotalAmount] = useState(String(listing.startingPrice));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.Cash,
  );
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [restoredDraftNotice, setRestoredDraftNotice] = useState(false);
  const [prefilledFromProfile, setPrefilledFromProfile] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const savedDraft = loadOrderDraft(listing.id);
    if (savedDraft) {
      setItemsSummary(savedDraft.itemsSummary);
      setScheduledAt(savedDraft.scheduledAt);
      setServiceAddress(savedDraft.serviceAddress);
      setSubDistrict(savedDraft.subDistrict);
      setCustomerName(savedDraft.customerName);
      setCustomerPhone(savedDraft.customerPhone);
      setTotalAmount(savedDraft.totalAmount);
      setPaymentMethod(savedDraft.paymentMethod);
      setNote(savedDraft.note);
      setRestoredDraftNotice(true);
      setErrorMessage("");
      return;
    }

    setRestoredDraftNotice(false);
    setErrorMessage("");
    let initialSubDistrict = defaultAreaShort;
    if (authUser && authUser.tambon && authUser.tambon.trim().length > 0) {
      const normalizedTambon = authUser.tambon.trim();
      const matchedArea = areas.find((area) => {
        return area.id !== "all" && area.shortName === normalizedTambon;
      });
      if (matchedArea) {
        initialSubDistrict = matchedArea.shortName;
      }
    }
    setSubDistrict(initialSubDistrict);
    setTotalAmount(String(listing.startingPrice));
    let didPrefill = false;
    if (authUser) {
      if (authUser.displayName && authUser.displayName.trim().length > 0) {
        setCustomerName(authUser.displayName.trim());
        didPrefill = true;
      }
      if (authUser.phone && authUser.phone.trim().length > 0) {
        setCustomerPhone(authUser.phone.trim());
        didPrefill = true;
      }
      if (authUser.tambon && authUser.tambon.trim().length > 0) {
        didPrefill = true;
      }
    }
    setPrefilledFromProfile(didPrefill);
    if (orderType === OrderType.Market) {
      setScheduledAt("รอบส่งเย็น 16:30 น.");
    } else {
      setScheduledAt("วันนี้ (นัดหมายเวลาอีกครั้ง)");
    }
  }, [
    isOpen,
    listing.id,
    listing.startingPrice,
    defaultAreaShort,
    authUser,
    orderType,
    areas,
  ]);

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

  let modalTitle = "จองคิวบริการออนไลน์";
  let itemsLabel = "รายละเอียดงานที่ต้องการให้ช่างช่วย *";
  let itemsPlaceholder =
    "เช่น แอร์ห้องนอนไม่เย็น มีน้ำหยด ต้องการล้างแอร์ 1 เครื่อง";
  let submitLabel = "ยืนยันจองคิวและติดตามสถานะ";
  let accentBgClass = "from-[#0f766e] to-[#0d9488]";
  let isMarket = false;

  if (orderType === OrderType.Market) {
    isMarket = true;
    modalTitle = "สั่งซื้อสินค้าออนไลน์";
    itemsLabel = "รายการสินค้า / จำนวนที่ต้องการสั่ง *";
    itemsPlaceholder = "เช่น แกงเหลืองปลากะพง 2 ถุง, ข้าวยำ 1 ชุด";
    submitLabel = "ยืนยันสั่งซื้อและติดตามสถานะ";
    accentBgClass = "from-[#ea580c] to-[#f97316]";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const cleanItems = itemsSummary.trim();
    const cleanName = customerName.trim();
    const cleanAddress = serviceAddress.trim();
    const phoneCheck = validateThaiPhone(customerPhone);

    if (cleanItems.length === 0) {
      setErrorMessage("กรุณากรอกรายละเอียดงานหรือรายการสินค้าที่ต้องการ");
      return;
    }
    if (cleanName.length === 0) {
      setErrorMessage("กรุณากรอกชื่อผู้ติดต่อ");
      return;
    }
    if (!phoneCheck.isValid) {
      setErrorMessage(phoneCheck.errorMessage);
      return;
    }
    if (cleanAddress.length === 0) {
      setErrorMessage("กรุณากรอกที่อยู่หรือจุดนัดหมายให้ชัดเจน");
      return;
    }

    const parsedAmount = Number(totalAmount.replace(/[^\d.]/g, ""));
    let safeAmount = 0;
    if (!Number.isNaN(parsedAmount) && parsedAmount >= 0) {
      safeAmount = parsedAmount;
    }

    if (!authUser) {
      saveOrderDraft({
        listingId: listing.id,
        orderType,
        itemsSummary: cleanItems,
        note: note.trim(),
        scheduledAt: scheduledAt.trim(),
        serviceAddress: cleanAddress,
        subDistrict,
        customerName: cleanName,
        customerPhone: phoneCheck.digits,
        totalAmount: String(safeAmount),
        paymentMethod,
      });
      const returnPath = `${getShopPath(listing)}?openOrder=1`;
      showToast(
        "กรุณาเข้าสู่ระบบเพื่อยืนยันคำสั่งซื้อ (เก็บข้อมูลที่กรอกไว้ให้แล้วครับ)",
        "warning",
      );
      onClose();
      router.push(`/login?next=${encodeURIComponent(returnPath)}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createOrderAction({
        listingId: listing.id,
        orderType,
        paymentMethod,
        itemsSummary: cleanItems,
        note: note.trim(),
        scheduledAt: scheduledAt.trim(),
        serviceAddress: cleanAddress,
        subDistrict,
        customerName: cleanName,
        customerPhone: phoneCheck.digits,
        totalAmount: safeAmount,
      });

      if (!result.ok || !result.data) {
        setErrorMessage(result.message);
        showToast(result.message, "error");
        return;
      }

      if (authUser) {
        let nextPhone = authUser.phone ?? null;
        let nextTambon = authUser.tambon ?? null;
        let shouldUpdateClientProfile = false;
        if (!nextPhone || nextPhone.trim().length === 0) {
          nextPhone = phoneCheck.digits;
          shouldUpdateClientProfile = true;
        }
        if (!nextTambon || nextTambon.trim().length === 0) {
          nextTambon = subDistrict || "ต.แว้ง";
          shouldUpdateClientProfile = true;
        }
        if (shouldUpdateClientProfile) {
          setAuthUser({
            ...authUser,
            phone: nextPhone,
            tambon: nextTambon,
          });
        }
      }

      clearOrderDraft(listing.id);
      showToast(
        `สร้างคำสั่งซื้อ ${result.data.orderCode} เรียบร้อยแล้ว`,
        "success",
      );
      onClose();
      router.push(`/orders/${result.data.orderCode}`);
    } catch {
      const errMsg = "เกิดข้อผิดพลาดในการส่งคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง";
      setErrorMessage(errMsg);
      showToast(errMsg, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  let cashBtnClass =
    "flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:border-teal-300";
  let promptPayBtnClass =
    "flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:border-teal-300";
  if (paymentMethod === PaymentMethod.Cash) {
    cashBtnClass =
      "flex items-center gap-2 rounded-xl border-2 border-[#0d9488] bg-[#ecfdf5] px-3 py-2.5 text-left text-xs font-extrabold text-[#0f766e]";
  } else {
    promptPayBtnClass =
      "flex items-center gap-2 rounded-xl border-2 border-[#0d9488] bg-[#ecfdf5] px-3 py-2.5 text-left text-xs font-extrabold text-[#0f766e]";
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={modalTitle}
        onClick={(event) => {
          event.stopPropagation();
        }}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-3 bg-gradient-to-r px-5 py-4 text-white ${accentBgClass}`}
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              {isMarket && <ShoppingBag className="h-5 w-5" />}
              {!isMarket && <Wrench className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold leading-snug">
                {modalTitle}
              </h2>
              <p className="truncate text-xs text-white/90">{listing.name}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              onClose();
            }}
            aria-label="ปิดหน้าต่าง"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="space-y-3.5 overflow-y-auto px-5 py-4"
        >
          {restoredDraftNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#ecfdf5] px-3 py-2 text-xs font-semibold text-[#0f766e]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                กู้คืนข้อมูลคำสั่งซื้อที่คุณกรอกไว้ก่อนเข้าสู่ระบบแล้วครับ
              </span>
            </div>
          )}

          {!restoredDraftNotice && prefilledFromProfile && authUser && (
            <div className="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-[#ecfdf5] px-3 py-2 text-[11.5px] font-medium text-[#0f766e]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0d9488]" />
              <span>
                ดึงข้อมูลติดต่อจากโปรไฟล์ของคุณให้อัตโนมัติแล้ว
                (แก้ไขเฉพาะออเดอร์นี้ได้)
              </span>
            </div>
          )}

          {!authUser && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] font-medium text-amber-900">
              กรุณาเข้าสู่ระบบก่อนยืนยันคำสั่งซื้อ
              เพื่อติดตามสถานะแบบเรียลไทม์ครับ
            </div>
          )}

          {errorMessage.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="order-items-summary"
              className="mb-1 block text-xs font-bold text-slate-800"
            >
              {itemsLabel}
            </label>
            <textarea
              id="order-items-summary"
              rows={3}
              required
              value={itemsSummary}
              onChange={(event) => {
                setItemsSummary(event.target.value);
              }}
              placeholder={itemsPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="order-customer-name"
                className="mb-1 block text-xs font-bold text-slate-800"
              >
                ชื่อผู้ติดต่อ *
              </label>
              <input
                id="order-customer-name"
                type="text"
                required
                value={customerName}
                onChange={(event) => {
                  setCustomerName(event.target.value);
                }}
                placeholder="เช่น บังรี / คุณนูร"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#f97316] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="order-customer-phone"
                className="mb-1 block text-xs font-bold text-slate-800"
              >
                เบอร์โทรศัพท์ติดต่อ *
              </label>
              <input
                id="order-customer-phone"
                type="tel"
                inputMode="tel"
                required
                value={customerPhone}
                onChange={(event) => {
                  setCustomerPhone(event.target.value);
                }}
                placeholder="08X-XXX-XXXX"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#f97316] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="order-subdistrict"
                className="mb-1 block text-xs font-bold text-slate-800"
              >
                ตำบล *
              </label>
              <div className="relative">
                <select
                  id="order-subdistrict"
                  value={subDistrict}
                  onChange={(event) => {
                    setSubDistrict(event.target.value);
                  }}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-900 focus:border-[#f97316] focus:outline-none"
                >
                  {serviceAreas.map((area) => {
                    return (
                      <option key={area.id} value={area.shortName}>
                        {area.shortName}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label
                htmlFor="order-total-amount"
                className="mb-1 block text-xs font-bold text-slate-800"
              >
                ยอดประมาณการ (บาท)
              </label>
              <input
                id="order-total-amount"
                type="text"
                inputMode="numeric"
                value={totalAmount}
                onChange={(event) => {
                  setTotalAmount(event.target.value.replace(/[^\d.]/g, ""));
                }}
                placeholder={String(listing.startingPrice)}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#f97316] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="order-service-address"
              className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-slate-800"
            >
              <MapPin className="h-3.5 w-3.5 text-[#0d9488]" />
              <span>ที่อยู่ / จุดสังเกตในพื้นที่ *</span>
            </label>
            <input
              id="order-service-address"
              type="text"
              required
              value={serviceAddress}
              onChange={(event) => {
                setServiceAddress(event.target.value);
              }}
              placeholder="เช่น บ้านเลขที่ 45 หมู่ 2 ซอยใกล้โรงเรียนบ้านแว้ง"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#f97316] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="order-scheduled-at"
              className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-slate-800"
            >
              <CalendarClock className="h-3.5 w-3.5 text-[#f97316]" />
              <span>วัน/เวลาที่สะดวก</span>
            </label>
            <input
              id="order-scheduled-at"
              type="text"
              value={scheduledAt}
              onChange={(event) => {
                setScheduledAt(event.target.value);
              }}
              placeholder="เช่น วันนี้ 16:30 น. หรือ พรุ่งนี้ช่วงเช้า"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#f97316] focus:outline-none"
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-800">
              วิธีชำระเงิน
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod(PaymentMethod.Cash);
                }}
                className={cashBtnClass}
              >
                <Banknote className="h-4 w-4 shrink-0" />
                <span>เงินสด / ปลายทาง</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod(PaymentMethod.PromptPay);
                }}
                className={promptPayBtnClass}
              >
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>โอนเงิน / พร้อมเพย์</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="order-note"
              className="mb-1 block text-xs font-bold text-slate-800"
            >
              หมายเหตุเพิ่มเติม (ถ้ามี)
            </label>
            <input
              id="order-note"
              type="text"
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
              }}
              placeholder="เช่น โทรก่อนเข้ามาถึงหน้าบ้าน"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:border-[#f97316] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitLabel}</span>
          </button>
        </form>
      </div>
      <LoadingOverlay
        isOpen={isSubmitting}
        message="กำลังสร้างคำสั่งซื้อ..."
        subMessage="ระบบกำลังบันทึกข้อมูลและเปิดหน้าติดตามสถานะ"
      />
    </div>,
    document.body,
  );
}
