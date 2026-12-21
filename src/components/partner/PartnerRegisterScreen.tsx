"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  ImagePlus,
  Info,
  Leaf,
  Loader2,
  ShoppingBasket,
  Wrench,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/data/mockData";
import { ShopPreviewModal } from "@/components/partner/ShopPreviewModal";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { validateThaiPhone } from "@/lib/format";
import {
  normalizeShopUsername,
  normalizeShopUsernameInput,
  validateShopUsername,
} from "@/lib/username";
import type { CategoryId, ListingMode, SubDistrictId } from "@/types/klaibaan";

const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export function PartnerRegisterScreen() {
  const router = useRouter();
  const { authUser, setAuthUser, areas, submitPartnerApplication, showToast } =
    useKlaiBaan();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<ListingMode>("service");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [categoryId, setCategoryId] = useState<CategoryId>("electrician");
  const [areaId, setAreaId] = useState<Exclude<SubDistrictId, "all">>("waeng");
  const [startingPrice, setStartingPrice] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [lineId, setLineId] = useState("");
  const [otherContact, setOtherContact] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("รอบส่ง 16:30 น.");
  const [description, setDescription] = useState("");
  const [avatarPhoto, setAvatarPhoto] = useState<string | null>(null);
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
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
    setSubmitError("");
    const matching = CATEGORIES.filter((category) => {
      return category.mode === nextMode;
    });
    if (matching.length > 0) {
      setCategoryId(matching[0].id);
    }
  }

  function isValidImageFile(file: File): boolean {
    const validType =
      file.type === "image/jpeg" ||
      file.type === "image/png" ||
      file.type === "image/webp";
    if (!validType) {
      return false;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return false;
    }
    return true;
  }

  function compressImageDataUrl(
    dataUrl: string,
    maxDimension: number,
    quality: number
  ): Promise<string> {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        let targetWidth = image.width;
        let targetHeight = image.height;
        if (targetWidth > maxDimension || targetHeight > maxDimension) {
          if (targetWidth >= targetHeight) {
            targetHeight = Math.round(
              (targetHeight * maxDimension) / targetWidth
            );
            targetWidth = maxDimension;
          } else {
            targetWidth = Math.round(
              (targetWidth * maxDimension) / targetHeight
            );
            targetHeight = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        if (compressed.length > 0) {
          resolve(compressed);
          return;
        }
        resolve(dataUrl);
      };
      image.onerror = () => {
        resolve(dataUrl);
      };
      image.src = dataUrl;
    });
  }

  function readFileAsDataUrl(
    file: File,
    maxDimension: number
  ): Promise<string | null> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          void compressImageDataUrl(reader.result, maxDimension, 0.82).then(
            (compressed) => {
              resolve(compressed);
            }
          );
          return;
        }
        resolve(null);
      };
      reader.onerror = () => {
        resolve(null);
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleSingleImageSelected(
    event: React.ChangeEvent<HTMLInputElement>,
    target: "avatar" | "cover"
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    if (!isValidImageFile(file)) {
      showToast(
        "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 4 MB ต่อรูป",
        "warning"
      );
      return;
    }
    let maxDimension = 1440;
    if (target === "avatar") {
      maxDimension = 512;
    }
    const dataUrl = await readFileAsDataUrl(file, maxDimension);
    if (!dataUrl) {
      showToast("ไม่สามารถอ่านไฟล์รูปภาพได้ กรุณาลองใหม่อีกครั้ง", "error");
      return;
    }
    if (target === "avatar") {
      setAvatarPhoto(dataUrl);
      return;
    }
    setCoverPhoto(dataUrl);
  }

  async function appendImageFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      showToast(`อัปโหลดรูปผลงานได้สูงสุด ${MAX_PHOTOS} รูปครับ`, "warning");
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    const validFiles: File[] = [];
    let skippedInvalid = false;

    for (const file of incoming) {
      if (!isValidImageFile(file)) {
        skippedInvalid = true;
        continue;
      }
      validFiles.push(file);
    }

    if (skippedInvalid) {
      showToast(
        "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 4 MB ต่อรูป",
        "warning"
      );
    }

    if (validFiles.length === 0) {
      return;
    }

    const results = await Promise.all(
      validFiles.map((file) => {
        return readFileAsDataUrl(file, 1280);
      })
    );
    const dataUrls: string[] = [];
    for (const url of results) {
      if (url) {
        dataUrls.push(url);
      }
    }
    if (dataUrls.length === 0) {
      return;
    }

    setPhotos((prev) => {
      return [...prev, ...dataUrls].slice(0, MAX_PHOTOS);
    });
  }

  function handleFilesSelected(event: React.ChangeEvent<HTMLInputElement>) {
    void appendImageFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event: React.DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragging(false);
    void appendImageFiles(event.dataTransfer.files);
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
      return 0;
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

  const parsedPrice = parsePriceNumber(startingPrice);
  const usernameCheck = validateShopUsername(normalizeShopUsername(username));
  const isUsernameValid = usernameCheck.isValid;
  const isPhoneValid =
    phone.trim().length > 0 && validateThaiPhone(phone).isValid;
  let isDeliverySlotComplete = true;
  if (mode === "market") {
    isDeliverySlotComplete = deliverySlot.trim().length > 0;
  }
  const isFormComplete =
    name.trim().length > 0 &&
    isUsernameValid &&
    categoryId.trim().length > 0 &&
    areaId.trim().length > 0 &&
    parsedPrice > 0 &&
    isPhoneValid &&
    description.trim().length > 0 &&
    isDeliverySlotComplete;

  function handleUsernameChange(rawValue: string) {
    const normalizedInput = normalizeShopUsernameInput(rawValue);
    setUsername(normalizedInput);
    if (submitError.length > 0) {
      setSubmitError("");
    }
    if (usernameTouched) {
      const check = validateShopUsername(
        normalizeShopUsername(normalizedInput)
      );
      if (check.isValid) {
        setUsernameError("");
      } else {
        setUsernameError(check.errorMessage);
      }
    }
  }

  function handleUsernameBlur() {
    setUsernameTouched(true);
    const cleaned = normalizeShopUsername(username);
    setUsername(cleaned);
    const check = validateShopUsername(cleaned);
    if (check.isValid) {
      setUsernameError("");
      return;
    }
    setUsernameError(check.errorMessage);
  }

  async function submitApplication() {
    setSubmitError("");

    const cleanName = name.trim();
    const cleanedUsername = normalizeShopUsername(username);
    const submittedUsernameCheck = validateShopUsername(cleanedUsername);
    const cleanDescription = description.trim();
    const phoneCheck = validateThaiPhone(phone);

    if (cleanName.length === 0) {
      setIsPreviewOpen(false);
      setSubmitError("กรุณากรอกชื่อร้านหรือชื่อช่าง");
      return;
    }

    if (!submittedUsernameCheck.isValid) {
      setIsPreviewOpen(false);
      setUsername(cleanedUsername);
      setUsernameTouched(true);
      setUsernameError(submittedUsernameCheck.errorMessage);
      setSubmitError(submittedUsernameCheck.errorMessage);
      return;
    }

    if (parsedPrice <= 0) {
      setIsPreviewOpen(false);
      setSubmitError("กรุณากรอกราคาเริ่มต้นให้มากกว่า 0 บาท");
      return;
    }

    if (!phoneCheck.isValid) {
      setIsPreviewOpen(false);
      setPhoneTouched(true);
      setPhoneError(phoneCheck.errorMessage);
      setSubmitError(phoneCheck.errorMessage);
      phoneInputRef.current?.focus();
      return;
    }

    if (cleanDescription.length === 0) {
      setIsPreviewOpen(false);
      setSubmitError("กรุณากรอกรายละเอียดงานหรือบริการ");
      return;
    }

    let priceUnitLabel = "เริ่มต้น";
    let finalDeliverySlot: string | undefined = undefined;
    if (mode === "market") {
      priceUnitLabel = "ราคาเริ่มต้น";
      finalDeliverySlot = deliverySlot;
    }

    let fullNote = cleanDescription;
    if (otherContact.trim().length > 0) {
      fullNote = `${cleanDescription} • ช่องทางติดต่ออื่น: ${otherContact.trim()}`;
    }

    setIsSubmitting(true);
    try {
      const result = await submitPartnerApplication({
        username: submittedUsernameCheck.normalized,
        name: cleanName,
        categoryId,
        areaId,
        phone: phoneCheck.digits,
        lineId: lineId.trim(),
        startingPrice: parsedPrice,
        priceUnitLabel,
        deliverySlot: finalDeliverySlot,
        avatarUrl: avatarPhoto,
        coverUrl: coverPhoto,
        samplePhotos: photos,
        note: fullNote,
      });

      if (!result.ok) {
        setIsPreviewOpen(false);
        setSubmitError(result.message);
        return;
      }

      setPhoneError("");
      setPhoneTouched(false);
      setUsernameError("");
      setUsernameTouched(false);
      setIsPreviewOpen(false);
      setSubmittedName(cleanName);
      setIsSubmitted(true);
      setIsRedirecting(true);
      if (authUser && authUser.role === "user") {
        setAuthUser({
          ...authUser,
          role: "partner",
        });
      }
      router.replace("/partner/dashboard");
      router.refresh();
    } catch {
      setIsPreviewOpen(false);
      setSubmitError("เกิดข้อผิดพลาดในการส่งใบสมัคร กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitApplication();
  }

  function handleResetForm() {
    setName("");
    setUsername("");
    setUsernameError("");
    setUsernameTouched(false);
    setStartingPrice("");
    setPhone("");
    setPhoneError("");
    setPhoneTouched(false);
    setLineId("");
    setOtherContact("");
    setDescription("");
    setAvatarPhoto(null);
    setCoverPhoto(null);
    setPhotos([]);
    setSubmitError("");
    setSubmittedName("");
    setIsSubmitted(false);
  }

  let namePlaceholder = "เช่น ช่างอับดุล การไฟฟ้า";
  let pricePlaceholder = "300";
  let linePlaceholder = "เช่น abdul_line";
  let descPlaceholder = "เช่น รับซ่อมแซม เดินสายไฟ ติดตั้งปั๊มน้ำ เครื่องใช้ไฟฟ้า...";
  if (mode === "market") {
    namePlaceholder = "เช่น กะซะห์ แกงถุงปักษ์ใต้";
    pricePlaceholder = "45";
    linePlaceholder = "เช่น kasah_food";
    descPlaceholder = "เช่น แกงถุงปักษ์ใต้ ขนมพื้นบ้าน ทำสดใหม่ทุกวัน...";
  }

  let serviceCardClass =
    "relative flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-orange-300 hover:bg-orange-50/20 sm:py-5";
  let marketCardClass =
    "relative flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-orange-300 hover:bg-orange-50/20 sm:py-5";

  if (mode === "service") {
    serviceCardClass =
      "relative flex flex-col items-center justify-center rounded-2xl border-2 border-[#f97316] bg-orange-50/55 px-3 py-4 text-center shadow-sm transition sm:py-5";
  } else {
    marketCardClass =
      "relative flex flex-col items-center justify-center rounded-2xl border-2 border-[#f97316] bg-orange-50/55 px-3 py-4 text-center shadow-sm transition sm:py-5";
  }

  let phoneInputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15";
  if (phoneError.length > 0) {
    phoneInputClass =
      "h-11 w-full rounded-xl border border-rose-400 bg-rose-50/30 pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/15";
  }
  if (isPhoneValid) {
    phoneInputClass =
      "h-11 w-full rounded-xl border border-emerald-400 bg-white pl-3.5 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15";
  }

  let dropzoneClass =
    "flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 bg-[#faf9f6] px-4 py-5 text-center transition hover:border-[#f97316] hover:bg-orange-50/40";
  if (isDragging) {
    dropzoneClass =
      "flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#f97316] bg-orange-50/70 px-4 py-5 text-center transition";
  }

  let selectedCategoryLabel = "บริการชุมชน";
  const matchedCategory = CATEGORIES.find((category) => {
    return category.id === categoryId;
  });
  if (matchedCategory) {
    selectedCategoryLabel = matchedCategory.label;
  }

  let selectedAreaShortName = "ต.แว้ง";
  const matchedArea = serviceAreas.find((area) => {
    return area.id === areaId;
  });
  if (matchedArea) {
    selectedAreaShortName = matchedArea.shortName;
  }

  let submitButtonClass =
    "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[15px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98] sm:flex-1";
  if (!isFormComplete && !isSubmitting) {
    submitButtonClass =
      "inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 text-[15px] font-extrabold text-slate-400 transition sm:flex-1";
  }
  if (isSubmitting) {
    submitButtonClass =
      "inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[15px] font-extrabold text-white opacity-75 shadow-sm transition sm:flex-1";
  }

  let otherContactColClass = "col-span-2 md:col-span-1 lg:col-span-2 min-w-0";
  if (mode === "market") {
    otherContactColClass = "col-span-2 md:col-span-1 lg:col-span-1 min-w-0";
  }

  let stepTwoCircleClass =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 ring-4 ring-orange-100/60";
  let stepTwoLabelClass = "text-[13.5px] font-extrabold text-[#ea580c]";
  let stepTwoText = "2. กรอกข้อมูลร้านค้า (กำลังทำ)";
  let stepThreeCircleClass =
    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500";
  let stepThreeLabelClass = "text-[13.5px] font-semibold text-slate-500";
  let stepThreeText = "3. รอแอดมินอนุมัติ";

  if (isSubmitted) {
    stepTwoCircleClass =
      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white";
    stepTwoLabelClass = "text-[13.5px] font-bold text-[#0f766e]";
    stepTwoText = "2. กรอกข้อมูลร้านค้า (เสร็จสิ้น ✓)";
    stepThreeCircleClass =
      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f97316] text-white ring-4 ring-orange-100";
    stepThreeLabelClass = "text-[13.5px] font-extrabold text-[#ea580c]";
    stepThreeText = "3. รอแอดมินอนุมัติ (กำลังตรวจสอบ)";
  }

  let partnerLoadingMessage = "กำลังส่งข้อมูลลงทะเบียนร้านค้า...";
  if (isRedirecting) {
    partnerLoadingMessage = "สมัครสำเร็จ กำลังเปิดแดชบอร์ดร้านค้า...";
  }

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-clip bg-[#faf8f5]">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 border-b border-teal-100/90 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            aria-label="กลับหน้าแรก"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <div className="flex min-w-0 flex-col items-center">
            <h1 className="truncate text-[16px] font-extrabold text-slate-900">
              ลงทะเบียนพาร์ทเนอร์
            </h1>
            <span className="mt-0.5 inline-flex rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#ea580c]">
              ขั้นตอนการเปิดร้าน / รับงาน
            </span>
          </div>

          <Link
            href="/"
            className="shrink-0 text-[13px] font-extrabold text-[#0d9488]"
          >
            ใกล้บ้าน
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 md:px-6 md:py-8 lg:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Desktop Left Column: Heading + 3-Step Vertical Stepper + Illustration */}
          <aside className="hidden space-y-6 lg:sticky lg:top-[96px] lg:col-span-4 lg:block">
            <div className="space-y-2">
              <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900">
                ลงทะเบียนเปิดร้าน / รับงาน
              </h1>
              <p className="text-[14px] leading-relaxed text-slate-600">
                กรอกข้อมูลร้านค้าหรือบริการของคุณ เพื่อเริ่มรับงานในชุมชน อ.แว้ง
              </p>
            </div>

            {/* 3-Step Vertical Stepper */}
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                <p className="text-[13.5px] font-bold text-[#0f766e]">
                  1. สร้างบัญชี (เสร็จสิ้น ✓)
                </p>
              </div>
              <div className="ml-3.5 h-5 w-[2px] bg-teal-200" />
              <div className="flex items-center gap-3">
                <span className={stepTwoCircleClass}>
                  {!isSubmitted && (
                    <span className="h-3 w-3 rounded-full bg-[#f97316]" />
                  )}
                  {isSubmitted && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>
                <p className={stepTwoLabelClass}>{stepTwoText}</p>
              </div>
              <div className="ml-3.5 h-5 w-[2px] bg-slate-200" />
              <div className="flex items-center gap-3">
                <span className={stepThreeCircleClass}>
                  {isSubmitted && <Clock className="h-3.5 w-3.5" />}
                </span>
                <p className={stepThreeLabelClass}>{stepThreeText}</p>
              </div>
            </div>

            {/* Community Visual Card */}
            <div className="overflow-hidden rounded-3xl border border-amber-200/70 bg-white shadow-sm">
              <img
                src="/images/klaibaan-community.jpg"
                alt="ภาพประกอบชุมชนใกล้บ้าน อ.แว้ง จ.นราธิวาส"
                className="aspect-[16/9] w-full object-cover object-center"
              />
              <div className="flex items-center justify-center gap-1.5 border-t border-amber-100/80 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/70 px-4 py-3 text-[13px] font-extrabold text-slate-800">
                <span>พาร์ทเนอร์ อ.แว้ง • ดินแดนนกเงือก</span>
                <Leaf className="h-4 w-4 text-emerald-600" />
              </div>
            </div>
          </aside>

          {/* Right Column (Desktop) / Single Centered Card (Tablet & Mobile) */}
          <section className="mx-auto w-full max-w-[680px] lg:col-span-8 lg:max-w-none">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:p-6 lg:p-7">
              {/* Tablet-only Card Header */}
              <div className="mb-5 hidden md:block lg:hidden">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-[22px] font-extrabold text-slate-900">
                    ลงทะเบียนพาร์ทเนอร์
                  </h1>
                  <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-3 py-0.5 text-[11.5px] font-bold text-[#ea580c]">
                    ขั้นตอนการเปิดร้าน / รับงาน
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-slate-500">
                  กรอกข้อมูลเพื่อลงทะเบียนช่างฝีมือ หรือร้านค้าชุมชนในตำบลของคุณ
                </p>
              </div>

              {isSubmitted && (
                <div className="space-y-5 py-6 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-3 py-0.5 text-xs font-bold text-[#ea580c]">
                      ขั้นตอนที่ 3 • รอแอดมินอนุมัติ
                    </span>
                    <h2 className="text-[22px] font-extrabold text-slate-900">
                      ส่งใบสมัครพาร์ทเนอร์เรียบร้อยแล้ว
                    </h2>
                    <p className="mx-auto max-w-md text-sm text-slate-600">
                      ข้อมูลของ{" "}
                      <span className="font-bold text-slate-900">
                        {submittedName}
                      </span>{" "}
                      ถูกส่งเข้าคิวตรวจสอบแล้ว แอดมินชุมชน อ.แว้ง
                      จะตรวจสอบและอนุมัติภายใน 24 ชม.
                    </p>
                    <p className="text-xs font-semibold text-[#0d9488]">
                      กำลังพาไปหน้าจัดการร้านเพื่อดูสถานะใบสมัคร...
                    </p>
                  </div>

                  <div className="flex flex-col justify-center gap-2.5 pt-2 sm:flex-row">
                    <Link
                      href="/partner/dashboard"
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-[#f97316] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#ea580c]"
                    >
                      ดูสถานะในหน้าจัดการร้าน
                    </Link>
                    <Link
                      href="/"
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      กลับหน้าแรกชุมชน
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        handleResetForm();
                      }}
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-teal-200 bg-[#ecfdf5] px-5 text-sm font-bold text-[#0f766e] transition hover:bg-teal-100"
                    >
                      ลงทะเบียนร้านเพิ่ม
                    </button>
                  </div>
                </div>
              )}

              {!isSubmitted && (
                <form
                  onSubmit={(event) => {
                    void handleSubmit(event);
                  }}
                  className="space-y-6"
                  noValidate
                >
                  {submitError.length > 0 && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Section 1: Partner Mode Selector */}
                  <div className="space-y-3">
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      1. เลือกประเภทพาร์ทเนอร์
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectMode("service");
                        }}
                        aria-pressed={mode === "service"}
                        className={serviceCardClass}
                      >
                        {mode === "service" && (
                          <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#f97316] text-white shadow-sm">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                        )}
                        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-[#0d9488] ring-1 ring-teal-100">
                          <Wrench className="h-5 w-5" />
                        </span>
                        <span className="mt-2 text-[13.5px] font-extrabold text-slate-900 sm:text-[14.5px]">
                          บริการ / ช่างฝีมือ
                        </span>
                        <span className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          ช่างซ่อม, ช่างไฟ, บริการต่างๆ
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
                          <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#f97316] text-white shadow-sm">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                        )}
                        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#f97316] ring-1 ring-orange-100">
                          <ShoppingBasket className="h-5 w-5" />
                        </span>
                        <span className="mt-2 text-[13.5px] font-extrabold text-slate-900 sm:text-[14.5px]">
                          ตลาด / ร้านอาหาร
                        </span>
                        <span className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          แกงถุง, ร้านอาหาร, ขนมไทย
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Section 2: Shop / Service Info */}
                  <div className="space-y-3">
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      2. ข้อมูลร้านค้า / บริการ
                    </h2>

                    <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                      {/* Name: Mobile/Tablet full, Desktop half */}
                      <div className="col-span-2 min-w-0 lg:col-span-1">
                        <label
                          htmlFor="partner-name"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          ชื่อร้าน หรือ ชื่อช่าง{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="partner-name"
                          type="text"
                          required
                          value={name}
                          onChange={(event) => {
                            setName(event.target.value);
                            if (submitError.length > 0) {
                              setSubmitError("");
                            }
                          }}
                          placeholder={namePlaceholder}
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>

                      {/* Shop Username / Public Link */}
                      <div className="col-span-2 min-w-0">
                        <label
                          htmlFor="partner-username"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          ลิงก์หน้าร้านของคุณ{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex h-11 w-full items-center overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#f97316] focus-within:ring-2 focus-within:ring-orange-500/15">
                          <span className="flex h-full shrink-0 items-center border-r border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-500">
                            klaibaan.com/{mode}/
                          </span>
                          <input
                            id="partner-username"
                            type="text"
                            required
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            value={username}
                            onChange={(event) => {
                              handleUsernameChange(event.target.value);
                            }}
                            onBlur={() => {
                              handleUsernameBlur();
                            }}
                            placeholder="chang-decha"
                            className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                        {usernameError.length > 0 && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-600">
                            {usernameError}
                          </p>
                        )}
                        {usernameError.length === 0 && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            ใช้ตัวอักษรภาษาอังกฤษพิมพ์เล็ก (a-z) ตัวเลข (0-9)
                            และขีดกลาง (-) ความยาว 3–40 ตัวอักษร เช่น
                            chang-decha หรือ kasah-food
                          </p>
                        )}
                      </div>

                      {/* Category */}
                      <div className="col-span-1 min-w-0">
                        <label
                          htmlFor="partner-category"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          หมวดหมู่ <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id="partner-category"
                            value={categoryId}
                            onChange={(event) => {
                              setCategoryId(event.target.value as CategoryId);
                            }}
                            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-900 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                          >
                            {filteredCategories.map((category) => {
                              return (
                                <option key={category.id} value={category.id}>
                                  {category.label}
                                </option>
                              );
                            })}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        </div>
                      </div>

                      {/* Sub-district */}
                      <div className="col-span-1 min-w-0">
                        <label
                          htmlFor="partner-area"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          ตำบลที่ให้บริการ{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id="partner-area"
                            value={areaId}
                            onChange={(event) => {
                              setAreaId(
                                event.target.value as Exclude<
                                  SubDistrictId,
                                  "all"
                                >
                              );
                            }}
                            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-900 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                          >
                            {serviceAreas.map((area) => {
                              return (
                                <option key={area.id} value={area.id}>
                                  {area.shortName}
                                </option>
                              );
                            })}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        </div>
                      </div>

                      {/* Starting Price */}
                      <div className="col-span-2 min-w-0 md:col-span-1">
                        <label
                          htmlFor="partner-price"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          ราคาเริ่มต้น (บาท){" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="partner-price"
                          type="text"
                          inputMode="numeric"
                          required
                          value={startingPrice}
                          onChange={(event) => {
                            const cleaned = event.target.value.replace(
                              /[^\d]/g,
                              ""
                            );
                            setStartingPrice(cleaned);
                            if (submitError.length > 0) {
                              setSubmitError("");
                            }
                          }}
                          placeholder={pricePlaceholder}
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>

                      {/* Phone */}
                      <div className="col-span-1 min-w-0">
                        <label
                          htmlFor="partner-phone"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          เบอร์โทรศัพท์{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            ref={phoneInputRef}
                            id="partner-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            required
                            maxLength={15}
                            value={phone}
                            onChange={(event) => {
                              handlePhoneChange(event.target.value);
                              if (submitError.length > 0) {
                                setSubmitError("");
                              }
                            }}
                            onBlur={() => {
                              handlePhoneBlur();
                            }}
                            placeholder="08x-xxx-xxxx"
                            aria-invalid={phoneError.length > 0}
                            aria-describedby="partner-phone-error"
                            className={phoneInputClass}
                          />
                          {isPhoneValid && (
                            <CheckCircle2
                              aria-hidden="true"
                              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500"
                            />
                          )}
                        </div>
                        {phoneError.length > 0 && (
                          <p
                            id="partner-phone-error"
                            role="alert"
                            className="mt-1 text-[11px] font-medium text-rose-600"
                          >
                            {phoneError}
                          </p>
                        )}
                      </div>

                      {/* LINE ID (Optional) */}
                      <div className="col-span-1 min-w-0">
                        <label
                          htmlFor="partner-line"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          LINE ID{" "}
                          <span className="font-medium text-slate-400">
                            (ไม่บังคับ)
                          </span>
                        </label>
                        <input
                          id="partner-line"
                          type="text"
                          value={lineId}
                          onChange={(event) => {
                            setLineId(event.target.value);
                          }}
                          placeholder={linePlaceholder}
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>

                      {/* Delivery Slot (Market mode only) */}
                      {mode === "market" && (
                        <div className="col-span-2 min-w-0 lg:col-span-1">
                          <label
                            htmlFor="partner-delivery-slot"
                            className="mb-1.5 block text-xs font-bold text-slate-800"
                          >
                            รอบจัดส่ง{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f97316]" />
                            <select
                              id="partner-delivery-slot"
                              value={deliverySlot}
                              onChange={(event) => {
                                setDeliverySlot(event.target.value);
                              }}
                              className="h-11 w-full appearance-none rounded-xl border border-orange-200 bg-orange-50/40 pl-9 pr-8 text-sm font-medium text-slate-900 focus:border-[#f97316] focus:outline-none"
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
                            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f97316]" />
                          </div>
                        </div>
                      )}

                      {/* Other Contact (Optional) */}
                      <div className={otherContactColClass}>
                        <label
                          htmlFor="partner-other-contact"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          เฟซบุ๊ก / ช่องทางติดต่ออื่น{" "}
                          <span className="font-medium text-slate-400">
                            (ไม่บังคับ)
                          </span>
                        </label>
                        <input
                          id="partner-other-contact"
                          type="text"
                          value={otherContact}
                          onChange={(event) => {
                            setOtherContact(event.target.value);
                          }}
                          placeholder="เฟซบุ๊ก / เพจร้าน / ช่องทางติดต่ออื่น"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>

                      {/* Description */}
                      <div className="col-span-2 min-w-0">
                        <label
                          htmlFor="partner-description"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          รายละเอียดงาน / บริการ{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          id="partner-description"
                          rows={3}
                          required
                          value={description}
                          onChange={(event) => {
                            setDescription(event.target.value);
                            if (submitError.length > 0) {
                              setSubmitError("");
                            }
                          }}
                          placeholder={descPlaceholder}
                          className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Separated Avatar, Cover, and Gallery Uploads */}
                  <div className="space-y-4">
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      3. รูปโปรไฟล์ ปกหน้าร้าน และผลงาน
                    </h2>

                    {/* Hidden File Inputs */}
                    <input
                      ref={avatarInputRef}
                      id="partner-avatar-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        void handleSingleImageSelected(event, "avatar");
                      }}
                      className="hidden"
                    />
                    <input
                      ref={coverInputRef}
                      id="partner-cover-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        void handleSingleImageSelected(event, "cover");
                      }}
                      className="hidden"
                    />
                    <input
                      ref={fileInputRef}
                      id="partner-gallery-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(event) => {
                        handleFilesSelected(event);
                      }}
                      className="hidden"
                    />

                    {/* Row 1: Avatar (1:1) & Cover Photo (16:9) */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {/* Avatar Slot */}
                      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-[#faf9f6] p-3.5">
                        <div className="flex items-center gap-3">
                          <DefaultAvatar
                            src={avatarPhoto}
                            alt="ตัวอย่างรูปโปรไฟล์"
                            className="h-[68px] w-[68px] border-2 border-dashed border-slate-300"
                            iconClassName="h-7 w-7"
                            tone="slate"
                          />
                          <div className="min-w-0">
                            <p className="text-[13px] font-extrabold text-slate-900">
                              รูปโปรไฟล์ / โลโก้ร้าน
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              แสดงเป็นวงกลม (แนะนำ 1:1, ไม่เกิน 4 MB)
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              avatarInputRef.current?.click();
                            }}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 text-xs font-bold text-[#ea580c] transition hover:border-[#f97316] hover:bg-orange-50"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            {avatarPhoto && <span>เปลี่ยนรูปโปรไฟล์</span>}
                            {!avatarPhoto && <span>อัปโหลดรูปโปรไฟล์</span>}
                          </button>
                          {avatarPhoto && (
                            <button
                              type="button"
                              onClick={() => {
                                setAvatarPhoto(null);
                              }}
                              aria-label="ลบรูปโปรไฟล์"
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Cover Slot */}
                      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-[#faf9f6] p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-[68px] w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white">
                            {coverPhoto && (
                              <img
                                src={coverPhoto}
                                alt="ตัวอย่างรูปปกหน้าร้าน"
                                className="h-full w-full object-cover object-center"
                              />
                            )}
                            {!coverPhoto && (
                              <ImagePlus className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-extrabold text-slate-900">
                              รูปปกหน้าร้าน
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              ภาพแบนเนอร์แนวนอน (แนะนำ 16:9, ไม่เกิน 4 MB)
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              coverInputRef.current?.click();
                            }}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 text-xs font-bold text-[#0f766e] transition hover:border-[#0d9488] hover:bg-[#ecfdf5]"
                          >
                            <ImagePlus className="h-3.5 w-3.5" />
                            {coverPhoto && <span>เปลี่ยนรูปปก</span>}
                            {!coverPhoto && <span>อัปโหลดรูปปก</span>}
                          </button>
                          {coverPhoto && (
                            <button
                              type="button"
                              onClick={() => {
                                setCoverPhoto(null);
                              }}
                              aria-label="ลบรูปปกหน้าร้าน"
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Portfolio / Gallery Photos */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="partner-gallery-input"
                          className="text-xs font-bold text-slate-800"
                        >
                          รูปผลงาน / สินค้าเพิ่มเติม{" "}
                          <span className="font-medium text-slate-400">
                            (ไม่บังคับ • สูงสุด {MAX_PHOTOS} รูป)
                          </span>
                        </label>
                        {photos.length > 0 && (
                          <span className="text-xs font-semibold text-slate-500">
                            เลือกแล้ว {photos.length} / {MAX_PHOTOS} รูป
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          fileInputRef.current?.click();
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => {
                          setIsDragging(false);
                        }}
                        onDrop={(event) => {
                          handleDrop(event);
                        }}
                        className={dropzoneClass}
                      >
                        <span className="inline-flex items-center gap-2 text-[14px] font-extrabold text-slate-800">
                          <ImagePlus className="h-5 w-5 text-slate-500" />
                          <span className="lg:hidden">
                            แตะเพื่ออัปโหลดรูปผลงาน
                          </span>
                          <span className="hidden lg:inline">
                            แตะเพื่ออัปโหลดรูปผลงาน หรือ ลากไฟล์มาที่นี่
                          </span>
                        </span>
                        <span className="text-[11.5px] text-slate-500">
                          เพิ่มรูปผลงานหน้างานหรือสินค้า (สูงสุด {MAX_PHOTOS}{" "}
                          รูป, JPG/PNG/WebP)
                        </span>
                      </button>

                      {photos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                          {photos.map((photoUrl, index) => {
                            return (
                              <div
                                key={`${photoUrl.slice(0, 28)}-${index}`}
                                className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm"
                              >
                                <img
                                  src={photoUrl}
                                  alt={`รูปผลงานที่ ${index + 1}`}
                                  className="h-full w-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleRemovePhoto(index);
                                  }}
                                  aria-label="ลบรูปผลงาน"
                                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Preview + Primary Submit Buttons + Approval Info Banner */}
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setIsPreviewOpen(true);
                        }}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50/70 px-4 text-[14.5px] font-extrabold text-[#ea580c] transition hover:border-[#f97316] hover:bg-orange-100/70 active:scale-[0.98] sm:w-auto sm:shrink-0"
                      >
                        <Eye className="h-4 w-4" />
                        <span>ดูตัวอย่างหน้าร้าน</span>
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmitting || !isFormComplete}
                        className={submitButtonClass}
                      >
                        {isSubmitting && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        {isSubmitting && <span>กำลังส่งใบสมัคร...</span>}
                        {!isSubmitting && (
                          <>
                            <span>ส่งใบสมัครพาร์ทเนอร์</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-teal-100 bg-[#ecfdf5]/85 px-3.5 py-2.5 text-xs font-medium text-[#0f766e]">
                      <Info className="h-4 w-4 shrink-0 text-[#0d9488]" />
                      <span>แอดมินจะตรวจสอบและอนุมัติภายใน 24 ชม.</span>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>

      <ShopPreviewModal
        isOpen={isPreviewOpen}
        mode={mode}
        name={name}
        categoryLabel={selectedCategoryLabel}
        subDistrictShortName={selectedAreaShortName}
        startingPrice={parsedPrice}
        phone={phone}
        lineId={lineId}
        otherContact={otherContact}
        deliverySlot={deliverySlot}
        description={description}
        avatarPhoto={avatarPhoto}
        coverPhoto={coverPhoto}
        photos={photos}
        isFormComplete={isFormComplete}
        isSubmitting={isSubmitting}
        onClose={() => {
          setIsPreviewOpen(false);
        }}
        onConfirmSubmit={() => {
          void submitApplication();
        }}
      />

      {/* Desktop Minimal Footer */}
      <footer className="hidden border-t border-orange-100/70 bg-white/70 py-4 text-center text-[11.5px] text-slate-500 lg:block">
        © 2026 ใกล้บ้าน (KlaiBaan) — รวมช่างชุมชนและตลาดของกิน • อ.แว้ง จ.นราธิวาส
      </footer>

      <LoadingOverlay
        isOpen={isSubmitting || isRedirecting}
        message={partnerLoadingMessage}
        subMessage="ระบบกำลังอัปโหลดรูปภาพและบันทึกข้อมูล กรุณารอสักครู่"
      />
    </div>
  );
}
