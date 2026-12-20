"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lightbulb,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  User,
  Utensils,
  Wrench,
} from "lucide-react";
import { signInAction, signUpAction } from "@/app/actions/klaibaan";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { sanitizeNextPath } from "@/lib/auth";

type AuthTabMode = "signin" | "signup";

export function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthUser, showToast } = useKlaiBaan();

  const nextParam = sanitizeNextPath(searchParams.get("next"));
  const initialTabParam = searchParams.get("tab");
  let initialTab: AuthTabMode = "signin";
  if (initialTabParam === "signup") {
    initialTab = "signup";
  }

  const [tab, setTab] = useState<AuthTabMode>(initialTab);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleTabChange(nextTab: AuthTabMode) {
    setTab(nextTab);
    setErrorMessage("");
    setSuccessMessage("");
    setInfoMessage("");
  }

  function handleForgotPasswordClick() {
    setErrorMessage("");
    setInfoMessage(
      "สำหรับเวอร์ชันทดลองใช้งาน (MVP) หากลืมรหัสผ่านกรุณาติดต่อแอดมินชุมชน อ.แว้ง เพื่อช่วยรีเซ็ตรหัสผ่านครับ"
    );
    showToast("กรุณาติดต่อแอดมินชุมชนเพื่อรีเซ็ตรหัสผ่าน");
  }

  function handleTermsLinkClick() {
    setInfoMessage(
      "ข้อตกลงเบื้องต้น: ให้ข้อมูลจริงที่ติดต่อได้ ไม่ลงโฆษณาหลอกลวง และเคารพมาตรฐานชุมชนใกล้บ้าน อ.แว้ง"
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setInfoMessage("");

    const cleanEmail = email.trim();
    if (cleanEmail.length === 0 || !cleanEmail.includes("@")) {
      setErrorMessage("กรุณากรอกอีเมลให้ถูกต้อง");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
      return;
    }

    if (tab === "signup") {
      if (displayName.trim().length === 0) {
        setErrorMessage("กรุณากรอกชื่อ-นามสกุล หรือชื่อที่ใช้ในระบบ");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน");
        return;
      }
      if (!acceptedTerms) {
        setErrorMessage("กรุณายอมรับข้อตกลงและเงื่อนไขการใช้งานก่อนสมัครบัญชี");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (tab === "signin") {
        const result = await signInAction({
          email: cleanEmail,
          password,
          nextPath: nextParam,
        });
        if (!result.ok || !result.data) {
          setErrorMessage(result.message);
          return;
        }
        setAuthUser(result.data.user);
        showToast("เข้าสู่ระบบเรียบร้อยแล้ว");
        router.push(result.data.redirectTo);
        router.refresh();
        return;
      }

      const result = await signUpAction({
        displayName: displayName.trim(),
        email: cleanEmail,
        password,
        nextPath: nextParam,
      });
      if (!result.ok || !result.data) {
        setErrorMessage(result.message);
        return;
      }
      if (result.data.needsEmailConfirm) {
        setSuccessMessage(result.message);
        setPassword("");
        setConfirmPassword("");
        return;
      }
      if (result.data.user && result.data.redirectTo) {
        setAuthUser(result.data.user);
        showToast("สมัครบัญชีพาร์ทเนอร์เรียบร้อยแล้ว");
        router.push(result.data.redirectTo);
        router.refresh();
      }
    } catch {
      setErrorMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  const cleanEmailForCheck = email.trim();
  const isEmailShapeValid =
    cleanEmailForCheck.length > 0 && cleanEmailForCheck.includes("@");
  const isPasswordShapeValid = password.length >= 6;

  let isFormComplete = false;
  if (tab === "signin") {
    isFormComplete = isEmailShapeValid && isPasswordShapeValid;
  } else {
    isFormComplete =
      displayName.trim().length > 0 &&
      isEmailShapeValid &&
      isPasswordShapeValid &&
      confirmPassword.length >= 6 &&
      confirmPassword === password &&
      acceptedTerms;
  }
  const isSubmitDisabled = isSubmitting || !isFormComplete;

  let submitButtonClass =
    "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[14.5px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98]";
  if (!isFormComplete && !isSubmitting) {
    submitButtonClass =
      "inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 text-[14.5px] font-extrabold text-slate-400 transition";
  }
  if (isSubmitting) {
    submitButtonClass =
      "inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[14.5px] font-extrabold text-white opacity-75 shadow-sm transition";
  }

  let welcomePrefix = "ยินดีต้อนรับสู่ระบบพาร์ทเนอร์ ";
  let welcomeSubtitle =
    "จัดการคิวงาน อัปเดตสถานะว่าง และติดตามคำสั่งซื้อจากลูกค้าใน อ.แว้ง จ.นราธิวาส ได้ในที่เดียว";
  if (tab === "signup") {
    welcomePrefix = "ร่วมเป็นส่วนหนึ่งกับ ";
    welcomeSubtitle =
      "สร้างบัญชีพาร์ทเนอร์วันนี้ เพื่อลงทะเบียนช่างฝีมือและร้านค้าในพื้นที่ตำบลของคุณ รับงานง่าย มีรายได้เพิ่มขึ้น";
  }

  let cardHeading = "เข้าสู่ระบบพาร์ทเนอร์";
  let cardSubtitle =
    "เข้าสู่ระบบเพื่อจัดการร้านค้า รับงาน และตรวจสอบคำสั่งซื้อ";
  let submitButtonLabel = "เข้าสู่ระบบพาร์ทเนอร์";
  if (tab === "signup") {
    cardHeading = "สมัครบัญชีพาร์ทเนอร์";
    cardSubtitle =
      "สร้างบัญชีผู้ใช้งานเพื่อลงทะเบียนข้อมูลร้านค้าและบริการของคุณ";
    submitButtonLabel = "สมัครบัญชีพาร์ทเนอร์";
  }

  let passwordInputType = "password";
  if (showPassword) {
    passwordInputType = "text";
  }
  let confirmPasswordInputType = "password";
  if (showConfirmPassword) {
    confirmPasswordInputType = "text";
  }

  let passwordAutoComplete = "current-password";
  let passwordPlaceholder = "กรอกรหัสผ่านของคุณ";
  if (tab === "signup") {
    passwordAutoComplete = "new-password";
    passwordPlaceholder = "อย่างน้อย 6 ตัวอักษร";
  }

  let desktopSignInTabClass =
    "inline-flex h-[52px] flex-1 items-center justify-center border-b-2 border-transparent text-[14px] font-semibold text-slate-500 transition hover:text-slate-800";
  let desktopSignUpTabClass =
    "inline-flex h-[52px] flex-1 items-center justify-center border-b-2 border-transparent text-[14px] font-semibold text-slate-500 transition hover:text-slate-800";
  if (tab === "signin") {
    desktopSignInTabClass =
      "inline-flex h-[52px] flex-1 items-center justify-center border-b-2 border-[#f97316] bg-orange-50/30 text-[14px] font-extrabold text-[#f97316] transition";
  } else {
    desktopSignUpTabClass =
      "inline-flex h-[52px] flex-1 items-center justify-center border-b-2 border-[#f97316] bg-orange-50/30 text-[14px] font-extrabold text-[#f97316] transition";
  }

  let mobileSignInPillClass =
    "inline-flex h-10 flex-1 items-center justify-center rounded-xl text-[13.5px] font-semibold text-slate-600 transition hover:text-slate-900";
  let mobileSignUpPillClass =
    "inline-flex h-10 flex-1 items-center justify-center rounded-xl text-[13.5px] font-semibold text-slate-600 transition hover:text-slate-900";
  if (tab === "signin") {
    mobileSignInPillClass =
      "inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#f97316] text-[13.5px] font-bold text-white shadow-sm transition";
  } else {
    mobileSignUpPillClass =
      "inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#f97316] text-[13.5px] font-bold text-white shadow-sm transition";
  }

  let nextNoticeText = "";
  if (nextParam === "/admin") {
    nextNoticeText = "กรุณาเข้าสู่ระบบด้วยบัญชีแอดมินเพื่อเข้าหน้าจัดการระบบ";
  } else if (nextParam === "/partner/register") {
    nextNoticeText =
      "กรุณาเข้าสู่ระบบหรือสมัครบัญชีพาร์ทเนอร์ เพื่อไปกรอกข้อมูลร้านค้าและบริการ";
  } else if (nextParam === "/partner/dashboard") {
    nextNoticeText =
      "กรุณาเข้าสู่ระบบเพื่อจัดการสถานะรับงานและข้อมูลร้านค้าของคุณ";
  } else if (nextParam === "/profile") {
    nextNoticeText = "กรุณาเข้าสู่ระบบเพื่อดูและจัดการโปรไฟล์ของคุณ";
  } else if (nextParam === "/notifications") {
    nextNoticeText = "กรุณาเข้าสู่ระบบเพื่อดูการแจ้งเตือนของคุณ";
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#faf8f5]">
      {/* Desktop Top Header */}
      <header className="hidden border-b border-orange-100/80 bg-white/95 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-sm ring-2 ring-teal-500/20">
              <img
                src="/images/hornbill-icon.png"
                alt="โลโก้นกเงือก ใกล้บ้าน อ.แว้ง"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="leading-tight">
              <span className="block text-[17px] font-extrabold tracking-tight text-slate-900">
                ใกล้บ้าน
              </span>
              <span className="block text-[11px] font-medium text-[#ea580c]">
                อ.แว้ง • ดินแดนนกเงือก
              </span>
            </span>
          </Link>

          <nav
            aria-label="ลิงก์หลักหน้าเข้าสู่ระบบ"
            className="flex items-center gap-6 text-[13.5px] font-semibold text-slate-700"
          >
            <Link href="/" className="transition hover:text-[#f97316]">
              หน้าแรก
            </Link>
            <Link
              href="/?mode=service"
              className="transition hover:text-[#f97316]"
            >
              ค้นหาช่าง / บริการ
            </Link>
            <Link
              href="/?mode=market"
              className="transition hover:text-[#f97316]"
            >
              ตลาดของกิน
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/partner/register"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#f97316] bg-orange-50 px-3.5 text-xs font-bold text-[#ea580c] transition hover:bg-[#f97316] hover:text-white"
            >
              สมัครเป็นพาร์ทเนอร์
            </Link>
            <button
              type="button"
              onClick={() => {
                handleTabChange("signin");
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              <User className="h-4 w-4 text-slate-500" />
              <span>เข้าสู่ระบบ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-8 md:px-6 lg:py-10">
        <div className="grid w-full max-w-[440px] grid-cols-1 gap-6 lg:max-w-none lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Desktop Left Column: Welcome + Visual + 3 Value Props */}
          <section className="hidden space-y-6 lg:col-span-6 lg:block">
            <div className="space-y-3">
              <h1 className="text-[34px] font-extrabold leading-tight tracking-tight text-slate-900">
                {welcomePrefix}
                <span className="whitespace-nowrap">ใกล้บ้าน</span>
              </h1>
              <p className="max-w-lg text-[15px] leading-relaxed text-slate-600">
                {welcomeSubtitle}
              </p>
            </div>

            {/* Community Visual Block */}
            <div className="overflow-hidden rounded-3xl border border-amber-200/70 bg-white shadow-sm">
              <img
                src="/images/klaibaan-community.jpg"
                alt="ภาพประกอบชุมชนใกล้บ้าน รวมช่างฝีมือ ไรเดอร์ส่งของ และตลาดอาหารชุมชน"
                className="aspect-[16/9] w-full object-cover object-center"
              />
              <div className="flex items-center justify-between gap-2 border-t border-amber-100/80 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/70 px-4 py-2.5 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 text-[#0f766e]">
                  <span className="h-2 w-2 rounded-full bg-[#10b981]" />
                  <span>เครือข่ายช่างและตลาดชุมชน อ.แว้ง จ.นราธิวาส</span>
                </span>
                <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-[#ea580c]">
                  ครบ 6 ตำบล
                </span>
              </div>
            </div>

            {/* 3 Value Props */}
            <ul className="space-y-4">
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0d9488] shadow-sm ring-1 ring-slate-200/80">
                  <Wrench className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[14.5px] font-extrabold text-slate-900">
                    สมัครฟรี ไม่มีค่าใช้จ่ายแรกเข้า
                  </p>
                  <p className="text-[13px] text-slate-500">
                    เปิดรับงานช่าง ซ่อมไฟฟ้า แอร์ ปั๊มน้ำ ตัดหญ้า และงานฝีมือ
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#f97316] shadow-sm ring-1 ring-slate-200/80">
                  <Utensils className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[14.5px] font-extrabold text-slate-900">
                    เพิ่มช่องทางขายอาหารและบริการ
                  </p>
                  <p className="text-[13px] text-slate-500">
                    แกงถุง ขนมพื้นบ้าน ผลไม้สด และสินค้าชุมชนรอบส่งเย็น 16:30 น.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200/80">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[14.5px] font-extrabold text-slate-900">
                    ระบบจัดการร้านค้าในมือถือ
                  </p>
                  <p className="text-[13px] text-slate-500">
                    อัปเดตสถานะว่าง/ไม่ว่าง รับออเดอร์ และตอบคำถามลูกค้าทันที
                  </p>
                </div>
              </li>
            </ul>
          </section>

          {/* Right Column (Desktop) / Single Column (Mobile) */}
          <section className="w-full lg:col-span-6">
            {/* Mobile Brand Header */}
            <div className="mb-5 text-center lg:hidden">
              <img
                src="/images/klaibaan-logo.png"
                alt="โลโก้ใกล้บ้าน อ.แว้ง"
                className="mx-auto h-20 w-20 object-contain drop-shadow-md"
              />
              <h1 className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#0d9488]">
                ใกล้บ้าน
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-600">
                รวมช่างชุมชนและตลาดของกินใกล้คุณ
              </p>
              <span className="mt-2 inline-flex rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11.5px] font-bold text-[#ea580c]">
                พื้นที่สำหรับช่าง &amp; ร้านค้าชุมชน
              </span>
            </div>

            {/* Mobile Pill Tab Switcher */}
            <div
              role="tablist"
              aria-label="เลือกรูปแบบการใช้งานบัญชี"
              className="mb-4 flex gap-1 rounded-2xl border border-slate-200 bg-slate-100/90 p-1 lg:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "signin"}
                onClick={() => {
                  handleTabChange("signin");
                }}
                className={mobileSignInPillClass}
              >
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "signup"}
                onClick={() => {
                  handleTabChange("signup");
                }}
                className={mobileSignUpPillClass}
              >
                สมัครบัญชีใหม่
              </button>
            </div>

            {/* White Auth Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
              {/* Desktop Underline Tab Switcher */}
              <div
                role="tablist"
                aria-label="เลือกรูปแบบการใช้งานบัญชีเดสก์ท็อป"
                className="hidden border-b border-slate-200 lg:flex"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "signin"}
                  onClick={() => {
                    handleTabChange("signin");
                  }}
                  className={desktopSignInTabClass}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "signup"}
                  onClick={() => {
                    handleTabChange("signup");
                  }}
                  className={desktopSignUpTabClass}
                >
                  สมัครบัญชีใหม่
                </button>
              </div>

              <div className="p-5 sm:p-6 lg:p-7">
                <div>
                  <h2 className="text-[20px] font-extrabold text-slate-900">
                    {cardHeading}
                  </h2>
                  <p className="mt-1 text-[13px] text-slate-500">
                    {cardSubtitle}
                  </p>
                </div>

                {nextNoticeText.length > 0 && (
                  <div className="mt-4 flex items-start gap-2 rounded-2xl border border-teal-200 bg-[#ecfdf5] px-3.5 py-2.5 text-xs font-medium text-[#0f766e]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{nextNoticeText}</span>
                  </div>
                )}

                {errorMessage.length > 0 && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {successMessage.length > 0 && (
                  <div
                    role="status"
                    className="mt-4 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {infoMessage.length > 0 && (
                  <div
                    role="status"
                    className="mt-4 flex items-start gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-sky-900"
                  >
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                <form
                  onSubmit={(event) => {
                    void handleSubmit(event);
                  }}
                  className="mt-5 space-y-4"
                  noValidate
                >
                  {tab === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-display-name"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ชื่อ-นามสกุล หรือ ชื่อที่ใช้ในระบบ
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="auth-display-name"
                          type="text"
                          autoComplete="name"
                          required
                          value={displayName}
                          onChange={(event) => {
                            setDisplayName(event.target.value);
                          }}
                          placeholder="เช่น ช่างอับดุล, กะซะห์ แกงถุงปักษ์ใต้"
                          className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="mb-1.5 block text-xs font-bold text-slate-800"
                    >
                      อีเมล
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (errorMessage.length > 0) {
                            setErrorMessage("");
                          }
                        }}
                        placeholder="example@email.com"
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="mb-1.5 block text-xs font-bold text-slate-800"
                    >
                      รหัสผ่าน
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-password"
                        type={passwordInputType}
                        autoComplete={passwordAutoComplete}
                        required
                        minLength={6}
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          if (errorMessage.length > 0) {
                            setErrorMessage("");
                          }
                        }}
                        placeholder={passwordPlaceholder}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowPassword((prev) => {
                            return !prev;
                          });
                        }}
                        aria-label="แสดงหรือซ่อนรหัสผ่าน"
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        {showPassword && <EyeOff className="h-4 w-4" />}
                        {!showPassword && <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {tab === "signin" && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(event) => {
                            setRememberMe(event.target.checked);
                          }}
                          className="h-4 w-4 rounded border-slate-300 accent-[#f97316]"
                        />
                        <span>จดจำฉัน</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          handleForgotPasswordClick();
                        }}
                        className="font-semibold text-[#ea580c] hover:underline"
                      >
                        ลืมรหัสผ่าน?
                      </button>
                    </div>
                  )}

                  {tab === "signup" && (
                    <>
                      <div>
                        <label
                          htmlFor="auth-confirm-password"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          ยืนยันรหัสผ่าน
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="auth-confirm-password"
                            type={confirmPasswordInputType}
                            autoComplete="new-password"
                            required
                            minLength={6}
                            value={confirmPassword}
                            onChange={(event) => {
                              setConfirmPassword(event.target.value);
                              if (errorMessage.length > 0) {
                                setErrorMessage("");
                              }
                            }}
                            placeholder="กรอกรหัสผ่านอีกครั้งเพื่อยืนยัน"
                            className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setShowConfirmPassword((prev) => {
                                return !prev;
                              });
                            }}
                            aria-label="แสดงหรือซ่อนยืนยันรหัสผ่าน"
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            {showConfirmPassword && (
                              <EyeOff className="h-4 w-4" />
                            )}
                            {!showConfirmPassword && (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(event) => {
                            setAcceptedTerms(event.target.checked);
                            if (errorMessage.length > 0) {
                              setErrorMessage("");
                            }
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#f97316]"
                        />
                        <span>
                          ฉันยอมรับ{" "}
                          <button
                            type="button"
                            onClick={() => {
                              handleTermsLinkClick();
                            }}
                            className="font-bold text-slate-900 underline decoration-slate-400 underline-offset-2 hover:text-[#ea580c]"
                          >
                            ข้อตกลงและเงื่อนไขการใช้งาน
                          </button>
                        </span>
                      </label>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitDisabled}
                    className={submitButtonClass}
                  >
                    {isSubmitting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>{submitButtonLabel}</span>
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                {/* Tab-specific Callout / Info Banner */}
                {tab === "signin" && (
                  <div className="mt-5 rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3.5 text-center">
                    <p className="text-xs font-semibold text-slate-700">
                      ยังไม่มีบัญชีพาร์ทเนอร์ใช่ไหม?
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        handleTabChange("signup");
                      }}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-extrabold text-[#ea580c] hover:underline"
                    >
                      <span>สมัครบัญชีใหม่เพื่อเริ่มรับงาน</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {tab === "signup" && (
                  <div className="mt-4 flex items-start gap-2 rounded-2xl border border-teal-100 bg-[#ecfdf5]/80 px-3.5 py-2.5 text-[11.5px] font-medium text-[#0f766e]">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                    <span>
                      เมื่อสมัครบัญชีเสร็จแล้ว ระบบจะพาคุณไปกรอกข้อมูลร้านค้าและบริการในหน้าถัดไปทันที
                    </span>
                  </div>
                )}

                {/* Desktop Footer Links inside card */}
                <div className="mt-5 hidden space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-500 lg:block">
                  {tab === "signup" && (
                    <p>
                      มีบัญชีพาร์ทเนอร์อยู่แล้ว?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          handleTabChange("signin");
                        }}
                        className="font-bold text-[#ea580c] hover:underline"
                      >
                        เข้าสู่ระบบที่นี่
                      </button>
                    </p>
                  )}
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 transition hover:text-[#0d9488]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>กลับหน้าหลัก</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Mobile Footer Links below card */}
            <div className="mt-5 space-y-2.5 text-center text-xs text-slate-500 lg:hidden">
              {tab === "signup" && (
                <p>
                  มีบัญชีพาร์ทเนอร์อยู่แล้ว?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      handleTabChange("signin");
                    }}
                    className="font-bold text-[#0f766e] underline underline-offset-2"
                  >
                    เข้าสู่ระบบที่นี่
                  </button>
                </p>
              )}
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-semibold text-slate-600 transition hover:text-[#0d9488]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>กลับสู่หน้าหลัก</span>
              </Link>
            </div>
          </section>
        </div>
      </main>

      {/* Desktop Minimal Footer */}
      <footer className="hidden border-t border-orange-100/70 bg-white/70 py-4 text-center text-[11.5px] text-slate-500 lg:block">
        © 2026 ใกล้บ้าน (KlaiBaan) — รวมช่างชุมชนและตลาดของกิน • อ.แว้ง จ.นราธิวาส
      </footer>
    </div>
  );
}
