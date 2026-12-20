"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Clock,
  Home,
  Plus,
  ShieldCheck,
  Store,
  Wrench,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/data/mockData";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { validateThaiPhone } from "@/lib/format";
import type { CategoryId, ListingMode, SubDistrictId } from "@/types/klaibaan";

const SERVICE_SAMPLE_PHOTOS = [
  "/images/portfolio-panel.jpg",
  "/images/service-plumber.jpg",
  "/images/service-electrician.jpg",
];

const MARKET_SAMPLE_PHOTOS = [
  "/images/market-food.jpg",
  "/images/market-produce.jpg",
  "/images/market-otop.jpg",
];

const WELCOME_IMAGE_URL = "/images/service-electrician.jpg";

export function PartnerRegisterScreen() {
  const { areas, submitPartnerApplication, showToast } = useKlaiBaan();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<ListingMode>("service");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<CategoryId>("electrician");
  const [areaId, setAreaId] = useState<Exclude<SubDistrictId, "all">>("waeng");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [lineId, setLineId] = useState("");
  const [startingPrice, setStartingPrice] = useState("เริ่มต้น 300 บาท");
  const [deliverySlot, setDeliverySlot] = useState("รอบส่ง 16:30 น.");
  const [photos, setPhotos] = useState<string[]>([
    "/images/portfolio-panel.jpg",
    "/images/service-plumber.jpg",
    "/images/service-electrician.jpg",
  ]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState("");

  const filteredCategories = useMemo(() => {
    return CATEGORIES.filter((category) => {
      return category.mode === mode;
    });
  }, [mode]);

  const serviceAreas = useMemo(() => {
    return areas.filter((area) => {
      return area.id !== "all";
    });
  }, [areas]);

  function handleSelectMode(nextMode: ListingMode) {
    setMode(nextMode);
    const matching = CATEGORIES.filter((category) => {
      return category.mode === nextMode;
    });
    if (matching.length > 0) {
      setCategoryId(matching[0].id);
    }

    if (nextMode === "market") {
      setStartingPrice("เริ่มต้น 45 บาท");
      setPhotos([...MARKET_SAMPLE_PHOTOS]);
      return;
    }

    setStartingPrice("เริ่มต้น 300 บาท");
    setPhotos([...SERVICE_SAMPLE_PHOTOS]);
  }

  function handleFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }

    const files = Array.from(fileList).slice(0, 4);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") {
          return;
        }
        const dataUrl = reader.result;
        setPhotos((prev) => {
          if (prev.length >= 4) {
            return prev;
          }
          return [...prev, dataUrl];
        });
      };
      reader.readAsDataURL(file);
    }
    event.target.value = "";
  }

  function handleAddMorePhoto() {
    let pool = SERVICE_SAMPLE_PHOTOS;
    if (mode === "market") {
      pool = MARKET_SAMPLE_PHOTOS;
    }
    const candidate = pool.find((path) => {
      return !photos.includes(path);
    });
    if (candidate) {
      setPhotos((prev) => {
        return [...prev, candidate];
      });
      return;
    }
    fileInputRef.current?.click();
  }

  function handleRemovePhoto(indexToRemove: number) {
    setPhotos((prev) => {
      return prev.filter((_item, index) => {
        return index !== indexToRemove;
      });
    });
  }

  function parsePriceNumber(raw: string): number {
    const digits = raw.replace(/\D/g, "");
    if (digits.length === 0) {
      return 300;
    }
    return Number(digits);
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanName = name.trim();
    const phoneCheck = validateThaiPhone(phone);

    if (cleanName.length === 0) {
      showToast("กรุณากรอกชื่อช่างหรือชื่อร้านค้า");
      return;
    }

    if (!phoneCheck.isValid) {
      setPhoneTouched(true);
      setPhoneError(phoneCheck.errorMessage);
      showToast(phoneCheck.errorMessage);
      phoneInputRef.current?.focus();
      return;
    }

    let priceUnitLabel = "เริ่มต้น";
    let finalDeliverySlot: string | undefined = undefined;
    if (mode === "market") {
      priceUnitLabel = "ราคาเริ่มต้น";
      finalDeliverySlot = deliverySlot;
    }

    submitPartnerApplication({
      name: cleanName,
      categoryId,
      areaId,
      phone: phoneCheck.digits,
      lineId: lineId.trim(),
      startingPrice: parsePriceNumber(startingPrice),
      priceUnitLabel,
      deliverySlot: finalDeliverySlot,
      samplePhotos: photos,
      note: startingPrice.trim(),
    });

    setPhoneError("");
    setPhoneTouched(false);
    setSubmittedName(cleanName);
    setIsSubmitted(true);
  }

  const isPhoneValid = phone.trim().length > 0 && validateThaiPhone(phone).isValid;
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

  let serviceCardClass =
    "relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-center transition hover:border-teal-300 sm:h-auto sm:flex-col sm:items-start sm:justify-start sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-left";
  let serviceIconClass = "text-slate-600";
  let serviceTitleClass = "truncate text-[13px] font-bold text-slate-800 sm:text-[14.5px] sm:font-extrabold sm:text-slate-900";
  let serviceSubtitleClass = "mt-0.5 hidden text-[11.5px] leading-snug text-slate-500 sm:block";

  if (mode === "service") {
    serviceCardClass =
      "relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border-2 border-[#0d9488] bg-[#0d9488] px-2.5 text-center text-white shadow-sm transition sm:h-auto sm:flex-col sm:items-start sm:justify-start sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-left";
    serviceIconClass = "text-white";
    serviceTitleClass = "truncate text-[13px] font-extrabold text-white sm:text-[14.5px]";
    serviceSubtitleClass = "mt-0.5 hidden text-[11.5px] leading-snug text-teal-50 sm:block";
  }

  let marketCardClass =
    "relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-center transition hover:border-orange-300 sm:h-auto sm:flex-col sm:items-start sm:justify-start sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-left";
  let marketIconClass = "text-slate-600";
  let marketTitleClass = "truncate text-[13px] font-bold text-slate-800 sm:text-[14.5px] sm:font-extrabold sm:text-slate-900";
  let marketSubtitleClass = "mt-0.5 hidden text-[11.5px] leading-snug text-slate-500 sm:block";

  if (mode === "market") {
    marketCardClass =
      "relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border-2 border-[#f97316] bg-[#f97316] px-2.5 text-center text-white shadow-sm transition sm:h-auto sm:flex-col sm:items-start sm:justify-start sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-left";
    marketIconClass = "text-white";
    marketTitleClass = "truncate text-[13px] font-extrabold text-white sm:text-[14.5px]";
    marketSubtitleClass = "mt-0.5 hidden text-[11.5px] leading-snug text-orange-50 sm:block";
  }

  let submitButtonClass =
    "inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0d9488] px-4 text-[15px] font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98]";
  let mobileProgressLabel = "ขั้นตอนที่ 1 จาก 2 • ข้อมูลผู้ให้บริการ (50%)";
  let mobileProgressWidth = "w-1/2 bg-[#0d9488]";
  let stepTwoCircleClass =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600";
  let stepTwoTextClass = "text-[13.5px] font-semibold text-slate-500";
  let tabletStepTwoCircleClass =
    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-600";
  let tabletStepTwoTextClass = "text-[11px] font-semibold text-slate-500";

  if (mode === "market") {
    submitButtonClass =
      "inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#f97316] px-4 text-[15px] font-bold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98]";
    mobileProgressWidth = "w-1/2 bg-[#f97316]";
  }

  if (isSubmitted) {
    mobileProgressLabel = "ขั้นตอนที่ 2 จาก 2 • ยืนยันตัวตน & รอตรวจสอบ (100%)";
    mobileProgressWidth = "w-full bg-emerald-500";
    stepTwoCircleClass =
      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-xs font-bold text-white";
    stepTwoTextClass = "text-[13.5px] font-bold text-slate-900";
    tabletStepTwoCircleClass =
      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-[11px] font-bold text-white";
    tabletStepTwoTextClass = "text-[11px] font-bold text-slate-900";
  }

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-[#faf9f6]">
      {/* Tablet & Desktop Top Header Bar */}
      <header className="sticky top-0 z-30 hidden h-[64px] border-b border-slate-200/80 bg-white md:block">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-5 lg:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0d9488] text-white shadow-sm">
              <Home className="h-5 w-5" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[15px] font-extrabold text-slate-900">
                KlaiBaan ใกล้บ้าน • สำหรับผู้ให้บริการ
              </p>
              <p className="hidden text-[11px] font-medium text-slate-500 lg:block">
                ระบบบริการชุมชน
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-4">
            <p className="hidden text-xs font-medium text-slate-600 lg:block">
              มีบัญชีอยู่แล้ว?{" "}
              <Link
                href="/partner/dashboard"
                className="font-bold text-[#0d9488] hover:underline"
              >
                เข้าสู่ระบบ
              </Link>
            </p>
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-[#0d9488]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>กลับหน้าหลัก</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Header (< md) */}
      <header className="sticky top-0 z-20 flex w-full items-center gap-2 border-b border-slate-100 bg-white px-3 py-3 md:hidden">
        <Link
          href="/"
          aria-label="ย้อนกลับ"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-slate-900">
          สมัครเป็นช่าง / เปิดร้านค้า
        </h1>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 md:px-6 md:py-6 lg:py-8">
        {/* Tablet Horizontal Banner + Stepper (md..lg only) */}
        <section className="mb-5 hidden items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-[#ecfdf5] px-5 py-3.5 shadow-sm md:flex lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={WELCOME_IMAGE_URL}
              alt="ช่างชุมชนใกล้บ้าน"
              className="h-12 w-12 shrink-0 rounded-xl border-2 border-white object-cover object-top shadow-sm"
            />
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-extrabold text-slate-900">
                ร่วมเป็นพาร์ทเนอร์กับใกล้บ้าน
              </p>
              <p className="text-xs font-medium text-slate-600">
                ลงทะเบียนฟรี ไม่มีค่าธรรมเนียม
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="flex flex-col items-center gap-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d9488] text-[11px] font-bold text-white">
                1
              </span>
              <span className="text-[11px] font-bold text-slate-900">
                ข้อมูลผู้ให้บริการ
              </span>
            </div>
            <span className="mb-4 h-0.5 w-12 rounded-full bg-teal-300" />
            <div className="flex flex-col items-center gap-1">
              <span className={tabletStepTwoCircleClass}>2</span>
              <span className={tabletStepTwoTextClass}>
                ยืนยันตัวตน & รอตรวจสอบ
              </span>
            </div>
          </div>
        </section>

        {/* Mobile Compact Horizontal Progress Bar (< md) */}
        <div className="mb-3.5 md:hidden">
          <p className="text-xs font-semibold text-slate-600">
            {mobileProgressLabel}
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ${mobileProgressWidth}`}
            />
          </div>
        </div>

        {/* Centered 12-Column Split Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left Column (col-span-4): Soft Mint Card (Desktop lg+ only) */}
          <aside className="hidden flex-col justify-between rounded-3xl border border-emerald-100 bg-[#ecfdf5] p-6 shadow-sm lg:col-span-4 lg:flex">
            <div>
              <div className="overflow-hidden rounded-2xl border-2 border-white bg-[#faf9f6] shadow-sm">
                <img
                  src={WELCOME_IMAGE_URL}
                  alt="ช่างและร้านค้าชุมชนใกล้บ้าน"
                  className="aspect-square w-full object-cover object-top"
                />
              </div>

              <h2 className="mt-5 text-[18px] font-extrabold leading-snug tracking-tight text-slate-900">
                ร่วมเป็นพาร์ทเนอร์กับใกล้บ้าน
              </h2>
              <p className="mt-1 text-[13px] font-medium text-slate-600">
                เพิ่มโอกาสรับงานและขายสินค้าให้คนในพื้นที่
              </p>

              <ul className="mt-4 space-y-2.5 text-[13px] font-medium text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#0d9488] text-[#0d9488]">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>เข้าถึงลูกค้าในอำเภอโดยตรง</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#0d9488] text-[#0d9488]">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>ลูกค้าโทรหาหรือทัก LINE ไม่ผ่านคนกลาง</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#0d9488] text-[#0d9488]">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>ลงทะเบียนฟรี ไม่มีค่าธรรมเนียม</span>
                </li>
              </ul>
            </div>

            {/* Vertical 2-Step Indicator */}
            <div className="mt-6 border-t border-emerald-200/70 pt-5">
              <div className="relative space-y-4">
                <span
                  aria-hidden="true"
                  className="absolute bottom-4 left-[13px] top-4 w-0.5 bg-emerald-200"
                />

                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-xs font-bold text-white shadow-sm">
                      1
                    </span>
                    <span className="text-[13.5px] font-extrabold text-slate-900">
                      ข้อมูลผู้ให้บริการ
                    </span>
                  </div>
                  <Check
                    className="h-4 w-4 shrink-0 text-[#0d9488]"
                    strokeWidth={2.8}
                  />
                </div>

                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={stepTwoCircleClass}>2</span>
                    <span className={stepTwoTextClass}>
                      ยืนยันตัวตน & รอตรวจสอบ
                    </span>
                  </div>
                  {isSubmitted && (
                    <Check
                      className="h-4 w-4 shrink-0 text-[#0d9488]"
                      strokeWidth={2.8}
                    />
                  )}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column (col-span-8): Crisp White Form Card */}
          <section className="min-w-0 max-w-full rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:rounded-3xl md:p-7 lg:col-span-8">
            {isSubmitted && (
              <div className="flex min-h-[380px] flex-col items-center justify-center space-y-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ecfdf5] text-[#0d9488]">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    ส่งคำขอลงทะเบียนเรียบร้อยแล้ว!
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
                    ระบบบันทึกข้อมูลของ{" "}
                    <strong className="text-slate-900">{submittedName}</strong>{" "}
                    เข้าคิวอนุมัติแอดมินเรียบร้อย แอดมินจะตรวจสอบและเปิดระบบให้ภายใน 24 ชม.
                  </p>
                </div>

                <div className="flex w-full max-w-sm flex-col gap-2.5 pt-2 sm:flex-row">
                  <Link
                    href="/admin"
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>ดูคิวอนุมัติ</span>
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    กลับหน้าแรก
                  </Link>
                </div>
              </div>
            )}

            {!isSubmitted && (
              <form
                onSubmit={(event) => {
                  handleSubmit(event);
                }}
                className="min-w-0 space-y-3.5 md:space-y-4"
              >
                <div className="hidden md:block">
                  <h1 className="text-[22px] font-extrabold text-slate-900">
                    สมัครเป็นช่าง / เปิดร้านค้า
                  </h1>
                  <p className="mt-0.5 text-[13px] font-medium text-slate-500">
                    กรอกข้อมูลเบื้องต้นเพื่อเปิดหน้าร้านและรับงานในชุมชน
                  </p>
                </div>

                {/* 2-Column Mode Selector (Compact single-row pills on mobile, rich cards on sm+) */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectMode("service");
                    }}
                    aria-pressed={mode === "service"}
                    className={serviceCardClass}
                  >
                    {mode === "service" && (
                      <span className="absolute right-3 top-3 hidden items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-[#0d9488] shadow-sm sm:inline-flex">
                        <Check className="h-3 w-3" strokeWidth={3} />
                        <span>เลือกแล้ว</span>
                      </span>
                    )}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Wrench className={`h-4 w-4 shrink-0 ${serviceIconClass}`} />
                      <span className={serviceTitleClass}>ช่าง & แรงงาน</span>
                      {mode === "service" && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-white sm:hidden"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <span className={serviceSubtitleClass}>
                      ช่างไฟฟ้า, แอร์, ประปา, ช่างสวน, รถรับจ้าง
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleSelectMode("market");
                    }}
                    aria-pressed={mode === "market"}
                    className={marketCardClass}
                  >
                    {mode === "market" && (
                      <span className="absolute right-3 top-3 hidden items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-[#f97316] shadow-sm sm:inline-flex">
                        <Check className="h-3 w-3" strokeWidth={3} />
                        <span>เลือกแล้ว</span>
                      </span>
                    )}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <Store className={`h-4 w-4 shrink-0 ${marketIconClass}`} />
                      <span className={marketTitleClass}>ร้านค้าชุมชน</span>
                      {mode === "market" && (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-white sm:hidden"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <span className={marketSubtitleClass}>
                      กับข้าว, ของสด, ผลไม้, สินค้าชุมชน
                    </span>
                  </button>
                </div>

                {/* 2-Column Form Grid (Tablet & Desktop), 1-Column Stack (Mobile) */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-bold text-slate-800">
                      ชื่อช่าง / ชื่อร้านค้า
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                      }}
                      placeholder="ช่างอับดุล ซ่อมไฟ & เดินสาย"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="partner-phone"
                      className="mb-1.5 block text-xs font-bold text-slate-800"
                    >
                      เบอร์โทรศัพท์
                    </label>
                    <div className="relative">
                      <input
                        ref={phoneInputRef}
                        id="partner-phone"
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
                        aria-describedby="partner-phone-error"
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
                        id="partner-phone-error"
                        role="alert"
                        className="mt-1 text-[11.5px] font-medium text-rose-600"
                      >
                        {phoneError}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-bold text-slate-800">
                      หมวดหมู่บริการ
                    </label>
                    <div className="relative">
                      <select
                        value={categoryId}
                        onChange={(event) => {
                          setCategoryId(event.target.value as CategoryId);
                        }}
                        className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-slate-900 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                      >
                        {filteredCategories.map((category) => {
                          return (
                            <option key={category.id} value={category.id}>
                              {category.label}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-bold text-slate-800">
                      LINE ID (ถ้ามี)
                    </label>
                    <input
                      type="text"
                      value={lineId}
                      onChange={(event) => {
                        setLineId(event.target.value);
                      }}
                      placeholder="line_decha"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                    />
                  </div>

                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-bold text-slate-800">
                      ตำบลที่ให้บริการ
                    </label>
                    <div className="relative">
                      <select
                        value={areaId}
                        onChange={(event) => {
                          setAreaId(
                            event.target.value as Exclude<SubDistrictId, "all">
                          );
                        }}
                        className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-slate-900 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                      >
                        {serviceAreas.map((area) => {
                          return (
                            <option key={area.id} value={area.id}>
                              {area.shortName} (และพื้นที่ใกล้เคียง)
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-bold text-slate-800">
                      ราคาเริ่มต้น / ค่าบริการ
                    </label>
                    <input
                      type="text"
                      value={startingPrice}
                      onChange={(event) => {
                        setStartingPrice(event.target.value);
                      }}
                      placeholder="เริ่มต้น 300 บาท"
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                    />
                  </div>

                  {mode === "market" && (
                    <div className="min-w-0 sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-bold text-slate-800">
                        รอบจัดส่ง (สำหรับร้านค้าชุมชน)
                      </label>
                      <div className="relative">
                        <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f97316]" />
                        <select
                          value={deliverySlot}
                          onChange={(event) => {
                            setDeliverySlot(event.target.value);
                          }}
                          className="h-11 w-full appearance-none rounded-xl border border-orange-200 bg-orange-50/40 pl-10 pr-9 text-sm font-medium text-slate-900 focus:border-[#f97316] focus:outline-none"
                        >
                          <option value="รอบส่ง 16:30 น.">
                            รอบส่ง 16:30 น.
                          </option>
                          <option value="รอบส่ง 18:00 น.">
                            รอบส่ง 18:00 น.
                          </option>
                          <option value="ทั้งรอบ 16:30 น. และ 18:00 น.">
                            ทั้งรอบ 16:30 น. และ 18:00 น.
                          </option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f97316]" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Horizontal Photo Upload Strip */}
                <div className="min-w-0">
                  <label className="mb-1.5 block text-xs font-bold text-slate-800">
                    เพิ่มรูปโปรไฟล์ & รูปผลงานล่าสุด
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(event) => {
                      handleFilesSelected(event);
                    }}
                    className="hidden"
                  />

                  <div className="flex min-w-0 items-stretch gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        fileInputRef.current?.click();
                      }}
                      className="flex h-[74px] w-[86px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-200 bg-[#faf9f6] px-2 text-center transition hover:border-[#0d9488] hover:bg-[#ecfdf5]/50 sm:h-[78px] sm:w-auto sm:flex-1"
                    >
                      <Camera className="h-5 w-5 text-slate-500" />
                      <span className="text-[10px] font-semibold leading-tight text-slate-600 sm:text-[11.5px]">
                        <span className="sm:hidden">เพิ่มรูปโปรไฟล์ & ผลงาน</span>
                        <span className="hidden sm:inline">
                          เพิ่มรูปถ่ายหน้างาน หรือรูปโปรไฟล์
                        </span>
                      </span>
                    </button>

                    <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-0.5 sm:flex-none sm:overflow-visible">
                      {photos.map((photoUrl, index) => {
                        return (
                          <div
                            key={`${photoUrl.slice(0, 32)}-${index}`}
                            className="relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm sm:h-[78px] sm:w-[78px]"
                          >
                            <img
                              src={photoUrl}
                              alt={`รูปที่ ${index + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                handleRemovePhoto(index);
                              }}
                              aria-label="ลบรูปภาพ"
                              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}

                      {photos.length < 4 && (
                        <button
                          type="button"
                          onClick={() => {
                            handleAddMorePhoto();
                          }}
                          className="flex h-[74px] w-[74px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-600 transition hover:border-[#0d9488] hover:bg-[#ecfdf5] hover:text-[#0d9488] sm:h-[78px] sm:w-[78px]"
                        >
                          <Plus className="h-5 w-5" />
                          <span className="text-[10.5px] font-bold">
                            เพิ่มรูป
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Full-Width Submit Action */}
                <div className="space-y-2 pt-1">
                  <button type="submit" className={submitButtonClass}>
                    ส่งคำขอลงทะเบียน
                  </button>
                  <p className="text-center text-[11.5px] font-medium text-slate-500">
                    แอดมินจะตรวจสอบและเปิดระบบให้ภายใน 24 ชม.
                  </p>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
