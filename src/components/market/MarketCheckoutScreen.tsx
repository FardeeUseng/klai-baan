"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  X,
  Plus,
  Minus,
  Store,
  Check,
  MapPin,
  Package,
  Loader2,
  Banknote,
  ChevronUp,
  Smartphone,
  ChevronDown,
  CheckCircle2,
  ShoppingCart,
} from "lucide-react";

import type {
  DeliverySlotId,
  PaymentMethod,
  SubDistrictId,
  SubmittedMarketOrder,
} from "@/types/klaibaan";
import {
  OrderType,
  PaymentMethod as TrackedPaymentMethod,
} from "@/types/order";

import { createOrderAction as createTrackedOrderAction } from "@/app/actions/orders";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { DELIVERY_SLOT_OPTIONS } from "@/data/mockData";

import { isUuid } from "@/lib/supabase/types";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import { getAreaById, validateThaiPhone } from "@/lib/format";

function summarizeShortItemNames(names: string[]): string {
  const shortNames = names.map((fullName) => {
    const parenIdx = fullName.indexOf(" (");
    if (parenIdx > 0) {
      return fullName.slice(0, parenIdx);
    }

    const kgIdx = fullName.indexOf(" 1 กก.");
    if (kgIdx > 0) {
      return fullName.slice(0, kgIdx);
    }

    return fullName;
  });

  return shortNames.join(", ");
}

interface MarketCheckoutScreenProps {
  variant?: "page" | "dialog";
  onClose?: () => void;
}

export function MarketCheckoutScreen({
  variant = "page",
  onClose,
}: MarketCheckoutScreenProps) {
  const router = useRouter();
  const {
    authUser,
    areas,
    state,
    refreshFromSupabase,
    updateCartItemQty,
    restoreDefaultCart,
    submitMarketOrder,
    showToast,
  } = useKlaiBaan();

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
      return;
    }
    router.push("/?mode=market");
  }, [onClose, router]);

  useBodyScrollLock(true);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClose]);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const addressInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedSlotId, setSelectedSlotId] =
    useState<Extract<DeliverySlotId, "slot_1630" | "slot_0800">>("slot_1630");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [areaId, setAreaId] = useState<Exclude<SubDistrictId, "all">>("waeng");
  const [houseAddress, setHouseAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [nameError, setNameError] = useState("");
  const [addressError, setAddressError] = useState("");
  const [isMobileItemsOpen, setIsMobileItemsOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] =
    useState<SubmittedMarketOrder | null>(null);

  const cartItems = state.cartItems;

  const checkoutAreas = useMemo(() => {
    return areas.filter((area) => {
      return area.id !== "all";
    });
  }, [areas]);

  const totalQuantity = useMemo(() => {
    let total = 0;
    for (const item of cartItems) {
      total += item.quantity;
    }
    return total;
  }, [cartItems]);

  const subtotal = useMemo(() => {
    let sum = 0;
    for (const item of cartItems) {
      sum += item.unitPrice * item.quantity;
    }
    return sum;
  }, [cartItems]);

  const primaryShop = useMemo(() => {
    if (cartItems.length === 0) {
      return {
        listingId: "market-pa-somanuk",
        name: "กะซะห์ แกงถุงปักษ์ใต้ & ขนมไทย",
        areaShortName: "ต.แว้ง",
      };
    }
    const first = cartItems[0];
    const area = getAreaById(first.shopAreaId);
    const uniqueShops = Array.from(
      new Set(
        cartItems.map((item) => {
          return item.shopName;
        }),
      ),
    );
    let shopLabel = first.shopName;
    if (uniqueShops.length > 1) {
      shopLabel = `${first.shopName} +${uniqueShops.length - 1} ร้าน`;
    }
    return {
      listingId: first.listingId,
      name: shopLabel,
      areaShortName: area.shortName,
    };
  }, [cartItems]);

  const mobileShortSummary = useMemo(() => {
    const names = cartItems.map((item) => {
      return item.name;
    });
    return `${summarizeShortItemNames(names)} (${totalQuantity} รายการ)`;
  }, [cartItems, totalQuantity]);

  const selectedSlot = useMemo(() => {
    const found = DELIVERY_SLOT_OPTIONS.find((option) => {
      return option.id === selectedSlotId;
    });
    if (found) {
      return found;
    }
    return DELIVERY_SLOT_OPTIONS[0];
  }, [selectedSlotId]);

  function handleNameChange(nextValue: string) {
    setCustomerName(nextValue);
    if (nameError.length > 0 && nextValue.trim().length > 0) {
      setNameError("");
    }
  }

  function handleAddressChange(nextValue: string) {
    setHouseAddress(nextValue);
    if (addressError.length > 0 && nextValue.trim().length > 0) {
      setAddressError("");
    }
  }

  function handlePhoneChange(nextValue: string) {
    setPhone(nextValue);
    if (!phoneTouched && phoneError.length === 0) {
      return;
    }
    const check = validateThaiPhone(nextValue);
    if (check.isValid) {
      setPhoneError("");
      return;
    }
    setPhoneError(check.errorMessage);
  }

  function handlePhoneBlur() {
    if (phone.trim().length === 0) {
      return;
    }
    setPhoneTouched(true);
    const check = validateThaiPhone(phone);
    if (check.isValid) {
      setPhoneError("");
      return;
    }
    setPhoneError(check.errorMessage);
  }

  async function handleSubmitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (cartItems.length === 0) {
      showToast("กรุณาเลือกสินค้าอย่างน้อย 1 รายการ");
      return;
    }

    const cleanName = customerName.trim();
    const cleanAddress = houseAddress.trim();
    const phoneCheck = validateThaiPhone(phone);

    let hasError = false;
    if (cleanName.length === 0) {
      setNameError("กรุณากรอกชื่อ-นามสกุลผู้รับ");
      hasError = true;
    }

    if (!phoneCheck.isValid) {
      setPhoneTouched(true);
      setPhoneError(phoneCheck.errorMessage);
      hasError = true;
    }

    if (cleanAddress.length === 0) {
      setAddressError("กรุณากรอกบ้านเลขที่หรือจุดสังเกตสำหรับจัดส่ง");
      hasError = true;
    }

    if (hasError) {
      if (cleanName.length === 0) {
        showToast("กรุณากรอกชื่อ-นามสกุลผู้รับ");
        nameInputRef.current?.focus();
        return;
      }
      if (!phoneCheck.isValid) {
        showToast(phoneCheck.errorMessage);
        phoneInputRef.current?.focus();
        return;
      }
      showToast("กรุณากรอกบ้านเลขที่หรือจุดสังเกต");
      addressInputRef.current?.focus();
      return;
    }

    const primaryListingId = cartItems[0].listingId;
    let serverOrderCode: string | undefined = undefined;

    if (isUuid(primaryListingId)) {
      if (!authUser) {
        showToast(
          "กรุณาเข้าสู่ระบบก่อนยืนยันคำสั่งซื้อ เพื่อติดตามสถานะได้แบบเรียลไทม์",
          "warning",
        );
        if (onClose) {
          onClose();
        }
        router.push("/login?next=%2Fmarket%2Fcheckout");
        return;
      }

      let subtotal = 0;
      const summaryParts: string[] = [];
      for (const item of cartItems) {
        subtotal += item.unitPrice * item.quantity;
        summaryParts.push(`${item.name} x${item.quantity}`);
      }

      let trackedPayment = TrackedPaymentMethod.Cash;
      if (paymentMethod === "promptpay") {
        trackedPayment = TrackedPaymentMethod.PromptPay;
      }

      const selectedAreaObj = getAreaById(areaId);
      setIsSubmittingOrder(true);
      try {
        const result = await createTrackedOrderAction({
          listingId: primaryListingId,
          orderType: OrderType.Market,
          paymentMethod: trackedPayment,
          itemsSummary: summaryParts.join(", "),
          scheduledAt: selectedSlot.label,
          serviceAddress: cleanAddress,
          subDistrict: selectedAreaObj.shortName,
          customerName: cleanName,
          customerPhone: phoneCheck.digits,
          totalAmount: subtotal,
        });

        if (!result.ok || !result.data) {
          showToast(result.message, "error");
          return;
        }
        serverOrderCode = result.data.orderCode;
        void refreshFromSupabase();
      } catch {
        showToast("ไม่สามารถส่งคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง", "error");
        return;
      } finally {
        setIsSubmittingOrder(false);
      }
    }

    const created = submitMarketOrder({
      slotId: selectedSlot.id,
      slotLabel: selectedSlot.label,
      areaId,
      customerName: cleanName,
      houseAddress: cleanAddress,
      phone: phoneCheck.digits,
      paymentMethod,
      note: "",
      serverOrderCode,
    });

    if (created) {
      setConfirmedOrder(created);
      setNameError("");
      setPhoneError("");
      setAddressError("");
      setPhoneTouched(false);
    }
  }

  const isPhoneValid =
    phone.trim().length > 0 && validateThaiPhone(phone).isValid;
  let phoneInputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15";
  if (phoneError.length > 0) {
    phoneInputClass =
      "h-11 w-full rounded-xl border border-rose-400 bg-rose-50/30 pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/15";
  }
  if (isPhoneValid) {
    phoneInputClass =
      "h-11 w-full rounded-xl border border-emerald-400 bg-white pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15";
  }

  let nameInputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15";
  if (nameError.length > 0) {
    nameInputClass =
      "h-11 w-full rounded-xl border border-rose-400 bg-rose-50/30 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/15";
  }

  let addressInputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15";
  if (addressError.length > 0) {
    addressInputClass =
      "h-11 w-full rounded-xl border border-rose-400 bg-rose-50/30 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/15";
  }

  let codCardClass =
    "flex min-h-[46px] w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-teal-300";
  let codCircleClass =
    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-white";
  let codLabelClass = "text-[13.5px] font-semibold text-slate-700";

  if (paymentMethod === "cod") {
    codCardClass =
      "flex min-h-[46px] w-full items-center gap-2.5 rounded-xl border-2 border-[#0d9488] bg-[#ecfdf5]/70 px-3.5 py-2.5 text-left shadow-sm transition";
    codCircleClass =
      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white";
    codLabelClass = "text-[13.5px] font-extrabold text-[#0f766e]";
  }

  let promptpayCardClass =
    "flex min-h-[46px] w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-teal-300";
  let promptpayCircleClass =
    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-white";
  let promptpayLabelClass = "text-[13.5px] font-semibold text-slate-700";

  if (paymentMethod === "promptpay") {
    promptpayCardClass =
      "flex min-h-[46px] w-full items-center gap-2.5 rounded-xl border-2 border-[#0d9488] bg-[#ecfdf5]/70 px-3.5 py-2.5 text-left shadow-sm transition";
    promptpayCircleClass =
      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white";
    promptpayLabelClass = "text-[13.5px] font-extrabold text-[#0f766e]";
  }

  const formattedSubtotal = subtotal.toLocaleString("th-TH");
  let confirmedAreaLabel = "";
  let confirmedPaymentLabel = "เก็บเงินปลายทาง (COD)";
  if (confirmedOrder) {
    confirmedAreaLabel = getAreaById(confirmedOrder.areaId).shortName;
    if (confirmedOrder.paymentMethod === "promptpay") {
      confirmedPaymentLabel = "โอนผ่าน พร้อมเพย์ (PromptPay)";
    }
  }

  let headerCartBadge = totalQuantity;
  if (confirmedOrder) {
    headerCartBadge = 0;
  }

  let overlayClass =
    "fixed inset-0 z-50 flex items-end justify-center overflow-hidden overscroll-contain bg-slate-900/55 backdrop-blur-[2px] md:items-center md:p-6";
  if (variant === "page") {
    overlayClass =
      "fixed inset-0 z-50 flex items-end justify-center overflow-hidden overscroll-contain bg-[#faf9f6]/90 bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.08),_transparent_55%)] backdrop-blur-sm md:items-center md:p-6";
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className={overlayClass}
    >
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf9f6] shadow-2xl md:max-h-[90vh] md:rounded-3xl">
        {/* Dialog Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3.5 md:px-6 md:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#f97316]">
              <ShoppingCart className="h-5 w-5" />
              {headerCartBadge > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#f97316] px-1 text-[10px] font-extrabold text-white shadow-sm">
                  {headerCartBadge}
                </span>
              )}
            </span>
            <div className="min-w-0">
              <h1
                id="checkout-dialog-title"
                className="truncate text-[16px] font-extrabold leading-tight text-slate-900 md:text-[18px]"
              >
                สั่งซื้อสินค้าตลาดชุมชน
              </h1>
              <p className="mt-0.5 truncate text-[12px] font-medium text-slate-500">
                ร้าน{primaryShop.name} ({primaryShop.areaShortName}) • ส่งฟรีใน
                อ.แว้ง
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              handleClose();
            }}
            aria-label="ปิดหน้าต่างสั่งซื้อ"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Scrollable Dialog Body */}
        <div className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain px-4 py-4 [-webkit-overflow-scrolling:touch] md:px-6 md:py-5">
          {/* Order Confirmation State */}
          {confirmedOrder && (
            <section className="mx-auto max-w-xl rounded-3xl border border-emerald-100 bg-white p-6 text-center shadow-sm md:p-8">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ecfdf5] text-[#0d9488]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                ยืนยันคำสั่งซื้อเรียบร้อยแล้ว!
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                ร้านค้าและแอดมินได้รับออเดอร์ของคุณแล้ว
                เตรียมจัดส่งตามรอบที่เลือกครับ
              </p>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-[#faf9f6] p-4 text-left text-sm">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                  <span className="text-xs font-semibold text-slate-500">
                    หมายเลขคำสั่งซื้อ
                  </span>
                  <span className="rounded-full bg-[#ecfdf5] px-3 py-0.5 text-xs font-extrabold text-[#0f766e]">
                    {confirmedOrder.id}
                  </span>
                </div>

                <dl className="mt-3 space-y-2 text-[13px]">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-slate-500">ร้านค้า</dt>
                    <dd className="text-right font-bold text-slate-900">
                      {confirmedOrder.shopName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-slate-500">รอบจัดส่ง</dt>
                    <dd className="text-right font-bold text-[#ea580c]">
                      {confirmedOrder.slotLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-slate-500">
                      ผู้รับ / พื้นที่
                    </dt>
                    <dd className="text-right font-semibold text-slate-800">
                      {confirmedOrder.customerName} ({confirmedAreaLabel})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-slate-500">ที่อยู่จัดส่ง</dt>
                    <dd className="text-right text-slate-700">
                      {confirmedOrder.houseAddress}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-slate-500">วิธีชำระเงิน</dt>
                    <dd className="text-right font-semibold text-slate-800">
                      {confirmedPaymentLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-slate-200/80 pt-2">
                    <dt className="font-bold text-slate-900">ยอดรวมทั้งสิ้น</dt>
                    <dd className="text-base font-extrabold text-slate-900">
                      {confirmedOrder.totalPrice.toLocaleString("th-TH")} บาท
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                {confirmedOrder.id.startsWith("KB-") && (
                  <Link
                    href={`/orders/${confirmedOrder.id}`}
                    onClick={() => {
                      if (onClose) {
                        onClose();
                      }
                    }}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-105"
                  >
                    <Package className="h-4 w-4" />
                    <span>ติดตามคำสั่งซื้อเรียลไทม์</span>
                  </Link>
                )}
                {!confirmedOrder.id.startsWith("KB-") && (
                  <Link
                    href="/profile?tab=orders"
                    onClick={() => {
                      if (onClose) {
                        onClose();
                      }
                    }}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
                  >
                    <Package className="h-4 w-4" />
                    <span>ดูประวัติคำสั่งซื้อ</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </section>
          )}

          {/* Empty Cart State */}
          {!confirmedOrder && cartItems.length === 0 && (
            <section className="mx-auto max-w-lg rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-[#f97316]">
                <ShoppingCart className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-slate-900">
                ตะกร้าสินค้ายังว่างอยู่
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                เลือกสินค้าจากตลาดชุมชนใกล้บ้าน
                หรือโหลดรายการตัวอย่างเพื่อทดลองสั่งซื้อได้ทันที
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    restoreDefaultCart();
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#ea580c]"
                >
                  <Package className="h-4 w-4" />
                  <span>โหลดรายการตัวอย่าง</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  กลับตลาดชุมชน
                </button>
              </div>
            </section>
          )}

          {/* Active Checkout Layout */}
          {!confirmedOrder && cartItems.length > 0 && (
            <form
              id="market-checkout-form"
              onSubmit={(event) => {
                handleSubmitOrder(event);
              }}
              className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"
            >
              {/* Left Column (col-span-8) */}
              <div className="min-w-0 space-y-4 lg:col-span-8">
                {/* Mobile Compact Shop Summary Card */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm md:hidden">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#f97316]">
                        <Store className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-extrabold leading-snug text-slate-900">
                          {primaryShop.name} ({primaryShop.areaShortName})
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-600">
                          {mobileShortSummary}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileItemsOpen((prev) => {
                          return !prev;
                        });
                      }}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700"
                    >
                      <span>แก้ไข</span>
                      {isMobileItemsOpen && (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                      {!isMobileItemsOpen && (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {isMobileItemsOpen && (
                    <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100 pt-2">
                      {cartItems.map((item) => {
                        const lineTotal = item.unitPrice * item.quantity;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2.5 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-slate-100 object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[12.5px] font-bold text-slate-900">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {item.unitLabel}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                                <button
                                  type="button"
                                  aria-label={`ลดจำนวน ${item.name}`}
                                  onClick={() => {
                                    updateCartItemQty(item.id, -1);
                                  }}
                                  className="flex h-7 w-7 items-center justify-center text-slate-600"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-6 text-center text-xs font-bold text-slate-900">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`เพิ่มจำนวน ${item.name}`}
                                  onClick={() => {
                                    updateCartItemQty(item.id, 1);
                                  }}
                                  className="flex h-7 w-7 items-center justify-center text-slate-600"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="w-10 text-right text-xs font-extrabold text-slate-900">
                                {lineTotal}.-
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Desktop Card 1: Cart Item List */}
                <section className="hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:block">
                  <div className="mb-3 flex items-center gap-2">
                    <ShoppingCart className="h-4.5 w-4.5 text-[#f97316]" />
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      รายการสินค้าที่เลือก
                    </h2>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {cartItems.map((item) => {
                      const lineTotal = item.unitPrice * item.quantity;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-14 w-14 shrink-0 rounded-xl border border-slate-100 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-bold text-slate-900">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {item.unitLabel}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-4">
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white shadow-2xs">
                              <button
                                type="button"
                                aria-label={`ลดจำนวน ${item.name}`}
                                onClick={() => {
                                  updateCartItemQty(item.id, -1);
                                }}
                                className="flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center text-sm font-bold text-slate-900">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`เพิ่มจำนวน ${item.name}`}
                                onClick={() => {
                                  updateCartItemQty(item.id, 1);
                                }}
                                className="flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="w-14 text-right text-[14.5px] font-extrabold text-slate-900">
                              {lineTotal}.-
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                    <span>รวมสินค้า {totalQuantity} รายการ</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-[14px] font-extrabold text-slate-900">
                      {formattedSubtotal} บาท
                    </span>
                  </div>
                </section>

                {/* Card 2: Batch Delivery Slot Selector */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-5">
                  <div className="flex items-start gap-2.5">
                    <Package className="mt-0.5 hidden h-5 w-5 shrink-0 text-[#f97316] md:block" />
                    <div>
                      <h2 className="text-[13.5px] font-extrabold text-slate-900 md:text-[15.5px]">
                        <span className="md:hidden">เลือกรอบจัดส่ง</span>
                        <span className="hidden md:inline">
                          เลือกรอบจัดส่ง (Batch Delivery)
                        </span>
                      </h2>
                      <p className="mt-0.5 hidden text-xs text-slate-500 md:block">
                        จัดส่งพร้อมกันตามรอบโดยไรเดอร์ชุมชน เพื่อประหยัดค่าส่ง
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                    {DELIVERY_SLOT_OPTIONS.map((option) => {
                      const isActive = selectedSlotId === option.id;
                      let cardClass =
                        "flex w-full items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition hover:border-orange-300";
                      let checkClass =
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-white";
                      let labelClass = "text-[13.5px] font-bold text-slate-800";

                      if (isActive) {
                        cardClass =
                          "flex w-full items-start gap-2.5 rounded-xl border-2 border-[#f97316] bg-[#fff7ed] px-3.5 py-3 text-left shadow-xs transition";
                        checkClass =
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f97316] text-white";
                        labelClass =
                          "text-[13.5px] font-extrabold text-slate-900";
                      }

                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => {
                            setSelectedSlotId(option.id);
                          }}
                          className={cardClass}
                        >
                          <span className={checkClass}>
                            {isActive && (
                              <Check className="h-3 w-3" strokeWidth={3} />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className={`block ${labelClass}`}>
                              {option.label}
                            </span>
                            <span className="mt-0.5 hidden flex-wrap items-center gap-1 text-[11.5px] text-slate-600 md:flex">
                              <span>{option.subtext}</span>
                              {option.highlightNote.length > 0 && (
                                <>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    <span>{option.highlightNote}</span>
                                  </span>
                                </>
                              )}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Card 3: Recipient & Address Form + Payment Method */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-5">
                  <div className="mb-3 hidden items-center gap-2 md:flex">
                    <MapPin className="h-4.5 w-4.5 text-[#0d9488]" />
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      ข้อมูลผู้รับและที่อยู่จัดส่ง
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-name"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        <span className="md:hidden">ชื่อผู้รับ</span>
                        <span className="hidden md:inline">ชื่อ-นามสกุล</span>
                      </label>
                      <input
                        ref={nameInputRef}
                        id="checkout-name"
                        type="text"
                        value={customerName}
                        onChange={(event) => {
                          handleNameChange(event.target.value);
                        }}
                        placeholder="สมชาย โพธิ์ทอง"
                        aria-invalid={nameError.length > 0}
                        className={nameInputClass}
                      />
                      {nameError.length > 0 && (
                        <p
                          role="alert"
                          className="mt-1 text-[11.5px] font-medium text-rose-600"
                        >
                          {nameError}
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-phone"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        เบอร์โทรศัพท์
                      </label>
                      <div className="relative">
                        <input
                          ref={phoneInputRef}
                          id="checkout-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          maxLength={15}
                          value={phone}
                          onChange={(event) => {
                            handlePhoneChange(event.target.value);
                          }}
                          onBlur={() => {
                            handlePhoneBlur();
                          }}
                          placeholder="081-234-5678"
                          aria-invalid={phoneError.length > 0}
                          aria-describedby="checkout-phone-error"
                          className={phoneInputClass}
                        />
                        {isPhoneValid && (
                          <CheckCircle2
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500"
                          />
                        )}
                      </div>
                      {phoneError.length > 0 && (
                        <p
                          id="checkout-phone-error"
                          role="alert"
                          className="mt-1 text-[11.5px] font-medium text-rose-600"
                        >
                          {phoneError}
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-area"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ตำบล
                      </label>
                      <div className="relative">
                        <select
                          id="checkout-area"
                          value={areaId}
                          onChange={(event) => {
                            setAreaId(
                              event.target.value as Exclude<
                                SubDistrictId,
                                "all"
                              >,
                            );
                          }}
                          className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-slate-900 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                        >
                          {checkoutAreas.map((area) => {
                            return (
                              <option key={area.id} value={area.id}>
                                {area.shortName}
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-address"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        บ้านเลขที่ / จุดสังเกต
                      </label>
                      <input
                        ref={addressInputRef}
                        id="checkout-address"
                        type="text"
                        value={houseAddress}
                        onChange={(event) => {
                          handleAddressChange(event.target.value);
                        }}
                        placeholder="45/2 หมู่ 1 ข้างตลาดเช้าแว้ง (ซอยมัสยิดกลาง)"
                        aria-invalid={addressError.length > 0}
                        className={addressInputClass}
                      />
                      {addressError.length > 0 && (
                        <p
                          role="alert"
                          className="mt-1 text-[11.5px] font-medium text-rose-600"
                        >
                          {addressError}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="mt-4">
                    <p className="mb-2 hidden text-xs font-bold text-slate-800 md:block">
                      วิธีชำระเงิน
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        aria-pressed={paymentMethod === "cod"}
                        onClick={() => {
                          setPaymentMethod("cod");
                        }}
                        className={codCardClass}
                      >
                        <span className={codCircleClass}>
                          {paymentMethod === "cod" && (
                            <Check className="h-3 w-3" strokeWidth={3} />
                          )}
                        </span>
                        <Banknote className="h-4 w-4 shrink-0 text-[#0d9488]" />
                        <span className={codLabelClass}>
                          เก็บเงินปลายทาง (COD)
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={paymentMethod === "promptpay"}
                        onClick={() => {
                          setPaymentMethod("promptpay");
                        }}
                        className={promptpayCardClass}
                      >
                        <span className={promptpayCircleClass}>
                          {paymentMethod === "promptpay" && (
                            <Check className="h-3 w-3" strokeWidth={3} />
                          )}
                        </span>
                        <Smartphone className="h-4 w-4 shrink-0 text-slate-600" />
                        <span className={promptpayLabelClass}>
                          โอนผ่าน พร้อมเพย์ (PromptPay)
                        </span>
                      </button>
                    </div>

                    {paymentMethod === "promptpay" && (
                      <div className="mt-2.5 rounded-xl border border-teal-200/80 bg-[#ecfdf5]/60 px-3.5 py-2.5 text-xs text-slate-700">
                        <p className="font-bold text-[#0f766e]">
                          พร้อมเพย์ชุมชนใกล้บ้าน: 081-234-5678
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          ชื่อบัญชี: กองทุนตลาดชุมชนแว้ง (ยอดโอน{" "}
                          {formattedSubtotal} บาท) — สามารถแจ้งสลิปผ่าน LINE
                          หลังยืนยันออเดอร์ได้ครับ
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Right Column (col-span-4): Sticky Order Summary (Desktop lg+) */}
              <aside className="hidden lg:sticky lg:top-0 lg:col-span-4 lg:block">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <h2 className="text-[16px] font-extrabold text-slate-900">
                    สรุปคำสั่งซื้อ
                  </h2>

                  <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-orange-100 bg-orange-50/70 px-2.5 py-2 text-[11px] font-bold tracking-tight text-slate-800">
                    <Store className="h-3.5 w-3.5 shrink-0 text-[#f97316]" />
                    <span>
                      ร้าน{primaryShop.name} ({primaryShop.areaShortName})
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-[13.5px]">
                    <div className="flex items-center justify-between gap-2 text-slate-600">
                      <dt>ค่าสินค้า ({totalQuantity} รายการ)</dt>
                      <dd className="font-bold text-slate-900">
                        {formattedSubtotal} บาท
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-slate-600">
                      <dt>ค่าจัดส่ง</dt>
                      <dd className="font-bold text-emerald-600">
                        ฟรี (ในพื้นที่อำเภอ)
                      </dd>
                    </div>
                  </dl>

                  <div className="my-4 border-t border-slate-100" />

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14.5px] font-extrabold text-slate-900">
                      ยอดรวมทั้งสิ้น
                    </span>
                    <span className="text-[20px] font-extrabold text-slate-900">
                      {formattedSubtotal} บาท
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[15px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98] disabled:opacity-60"
                  >
                    {isSubmittingOrder && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>ยืนยันคำสั่งซื้อ</span>
                  </button>

                  <p className="mt-2.5 text-center text-[11.5px] text-slate-500">
                    แอดมินและร้านค้าจะเตรียมจัดส่งตามรอบเวลา{" "}
                    {selectedSlot.clockOnly}
                  </p>
                </div>
              </aside>

              {/* Tablet Order Summary Card (md..lg only) */}
              <section className="hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:block lg:hidden">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      ยอดรวมทั้งสิ้น ({totalQuantity} รายการ) •
                      ค่าจัดส่งฟรีในอำเภอ
                    </p>
                    <p className="text-[22px] font-extrabold text-slate-900">
                      {formattedSubtotal} บาท
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="inline-flex h-12 min-w-[180px] items-center justify-center gap-2 rounded-xl bg-[#f97316] px-6 text-[15px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-60"
                  >
                    {isSubmittingOrder && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>ยืนยันคำสั่งซื้อ</span>
                  </button>
                </div>
              </section>
            </form>
          )}
        </div>

        {/* Mobile Sticky Bottom Checkout Bar (< md) */}
        {!confirmedOrder && cartItems.length > 0 && (
          <div className="shrink-0 border-t border-slate-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] md:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[13px] font-semibold text-slate-600">
                  ยอดรวม:{" "}
                </span>
                <span className="text-[17px] font-extrabold text-slate-900">
                  {formattedSubtotal}.-
                </span>
              </div>
              <button
                type="submit"
                form="market-checkout-form"
                disabled={isSubmittingOrder}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-5 text-[14px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98] disabled:opacity-60"
              >
                {isSubmittingOrder && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>ยืนยันสั่งซื้อ</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
