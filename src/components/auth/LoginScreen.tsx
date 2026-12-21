"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  Eye,
  Info,
  Lock,
  Mail,
  User,
  Phone,
  EyeOff,
  Wrench,
  Loader2,
  Utensils,
  ArrowLeft,
  Lightbulb,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import { signInAction, signUpAction } from "@/app/actions/klaibaan";

import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { HornbillLogoGraphic } from "@/components/ui/WaengGraphicIcons";

import {
  loginSchema,
  registerSchema,
  getFirstZodErrorMessage,
} from "@/lib/validations/auth";
import { sanitizeNextPath } from "@/lib/auth";

export type AuthScreenMode = "login" | "register";

interface LoginScreenProps {
  initialMode?: AuthScreenMode;
}

type FieldErrorMap = Partial<
  Record<
    "full_name" | "phone" | "email" | "password" | "confirm_password",
    string
  >
>;

function extractFieldErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): FieldErrorMap {
  const errors: FieldErrorMap = {};
  for (const issue of issues) {
    const firstKey = issue.path[0];
    if (
      firstKey === "full_name" ||
      firstKey === "phone" ||
      firstKey === "email" ||
      firstKey === "password" ||
      firstKey === "confirm_password"
    ) {
      if (!errors[firstKey]) {
        errors[firstKey] = issue.message;
      }
    }
  }
  return errors;
}

function buildAuthRouteWithNext(
  basePath: "/login" | "/register",
  nextParam: string | null,
): string {
  if (nextParam) {
    return `${basePath}?next=${encodeURIComponent(nextParam)}`;
  }
  return basePath;
}

export function LoginScreen({ initialMode = "login" }: LoginScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthUser, showToast } = useKlaiBaan();

  const mode: AuthScreenMode = initialMode;
  const isRegister = mode === "register";
  const nextParam = sanitizeNextPath(searchParams.get("next"));
  const loginHref = buildAuthRouteWithNext("/login", nextParam);
  const registerHref = buildAuthRouteWithNext("/register", nextParam);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function clearFieldError(key: keyof FieldErrorMap) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const nextErrors = { ...prev };
        delete nextErrors[key];
        return nextErrors;
      });
    }
    if (errorMessage.length > 0) {
      setErrorMessage("");
    }
  }

  function handleForgotPasswordClick() {
    setErrorMessage("");
    setInfoMessage(
      "สำหรับเวอร์ชันทดลองใช้งาน (MVP) หากลืมรหัสผ่านกรุณาติดต่อแอดมินชุมชน อ.แว้ง เพื่อช่วยรีเซ็ตรหัสผ่านครับ",
    );
    showToast("กรุณาติดต่อแอดมินชุมชนเพื่อรีเซ็ตรหัสผ่าน");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setInfoMessage("");
    setFieldErrors({});

    if (!isRegister) {
      const parsedLogin = loginSchema.safeParse({
        email,
        password,
      });
      if (!parsedLogin.success) {
        setFieldErrors(extractFieldErrors(parsedLogin.error.issues));
        setErrorMessage(getFirstZodErrorMessage(parsedLogin.error));
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await signInAction({
          email: parsedLogin.data.email,
          password: parsedLogin.data.password,
          nextPath: nextParam,
        });
        if (!result.ok || !result.data) {
          setErrorMessage(result.message);
          return;
        }
        setAuthUser(result.data.user);
        showToast("เข้าสู่ระบบเรียบร้อยแล้ว", "success");
        router.push(result.data.redirectTo);
        router.refresh();
      } catch {
        setErrorMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const parsedRegister = registerSchema.safeParse({
      full_name: fullName,
      phone,
      email,
      password,
      confirm_password: confirmPassword,
    });
    if (!parsedRegister.success) {
      setFieldErrors(extractFieldErrors(parsedRegister.error.issues));
      setErrorMessage(getFirstZodErrorMessage(parsedRegister.error));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUpAction({
        fullName: parsedRegister.data.full_name,
        phone: parsedRegister.data.phone,
        email: parsedRegister.data.email,
        password: parsedRegister.data.password,
        confirmPassword: parsedRegister.data.confirm_password,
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
        showToast("สมัครสมาชิกเรียบร้อยแล้ว", "success");
        router.push(result.data.redirectTo);
        router.refresh();
      }
    } catch {
      setErrorMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  let submitButtonClass =
    "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[14.5px] font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98]";
  if (isSubmitting) {
    submitButtonClass =
      "inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[14.5px] font-extrabold text-white opacity-75 shadow-sm transition";
  }

  let welcomePrefix = "ยินดีต้อนรับสู่ ";
  let welcomeSubtitle =
    "เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน เพื่อจองคิวช่าง สั่งซื้อสินค้า และติดตามสถานะคำสั่งซื้อใน อ.แว้ง จ.นราธิวาส ได้แบบเรียลไทม์";
  let cardHeading = "เข้าสู่ระบบ";
  let cardSubtitle = "ใช้อีเมลและรหัสผ่านของคุณเพื่อเข้าสู่ระบบใกล้บ้าน";
  let submitButtonLabel = "เข้าสู่ระบบ";
  let passwordAutoComplete = "current-password";
  let passwordPlaceholder = "กรอกรหัสผ่านของคุณ";

  if (isRegister) {
    welcomePrefix = "ร่วมเป็นสมาชิก ";
    welcomeSubtitle =
      "สมัครสมาชิกฟรีวันนี้ เพื่อจองคิวบริการ สั่งอาหารและสินค้าชุมชน ติดตามออเดอร์แบบเรียลไทม์ หรือลงทะเบียนเปิดร้านพาร์ทเนอร์";
    cardHeading = "สมัครสมาชิกใหม่";
    cardSubtitle = "กรอกข้อมูลด้านล่างเพื่อสร้างบัญชีผู้ใช้งานใกล้บ้าน";
    submitButtonLabel = "สมัครสมาชิกใหม่";
    passwordAutoComplete = "new-password";
    passwordPlaceholder = "อย่างน้อย 6 ตัวอักษร";
  }

  let passwordInputType = "password";
  if (showPassword) {
    passwordInputType = "text";
  }
  let confirmPasswordInputType = "password";
  if (showConfirmPassword) {
    confirmPasswordInputType = "text";
  }
  let loadingMessage = "กำลังเข้าสู่ระบบ...";
  if (isRegister) {
    loadingMessage = "กำลังสมัครสมาชิกใหม่...";
  }

  let desktopSignInTabClass =
    "inline-flex h-[52px] flex-1 items-center justify-center border-b-2 border-transparent text-[14px] font-semibold text-slate-500 transition hover:text-slate-800";
  let desktopSignUpTabClass =
    "inline-flex h-[52px] flex-1 items-center justify-center border-b-2 border-transparent text-[14px] font-semibold text-slate-500 transition hover:text-slate-800";
  if (!isRegister) {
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
  if (!isRegister) {
    mobileSignInPillClass =
      "inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#f97316] text-[13.5px] font-bold text-white shadow-sm transition";
  } else {
    mobileSignUpPillClass =
      "inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#f97316] text-[13.5px] font-bold text-white shadow-sm transition";
  }

  let nextNoticeText = "";
  if (nextParam) {
    if (nextParam === "/admin" || nextParam.startsWith("/admin/")) {
      nextNoticeText = "กรุณาเข้าสู่ระบบด้วยบัญชีแอดมินเพื่อเข้าหน้าจัดการระบบ";
    } else if (nextParam.includes("openOrder=1")) {
      nextNoticeText =
        "หลังเข้าสู่ระบบหรือสมัครสมาชิก ระบบจะพากลับไปยังหน้าร้านและเปิดแบบฟอร์มสั่งซื้อ / จองคิวให้ทันทีครับ";
    } else if (nextParam.startsWith("/partner/register")) {
      nextNoticeText =
        "กรุณาเข้าสู่ระบบหรือสมัครสมาชิก เพื่อไปกรอกข้อมูลร้านค้าและบริการ";
    } else if (nextParam.startsWith("/partner/dashboard")) {
      nextNoticeText =
        "กรุณาเข้าสู่ระบบเพื่อจัดการสถานะรับงานและข้อมูลร้านค้าของคุณ";
    } else if (nextParam.startsWith("/orders/")) {
      nextNoticeText = "กรุณาเข้าสู่ระบบเพื่อดูสถานะคำสั่งซื้อแบบเรียลไทม์";
    } else if (nextParam.startsWith("/profile")) {
      nextNoticeText = "กรุณาเข้าสู่ระบบเพื่อดูและจัดการโปรไฟล์ของคุณ";
    } else if (nextParam.startsWith("/notifications")) {
      nextNoticeText = "กรุณาเข้าสู่ระบบเพื่อดูการแจ้งเตือนของคุณ";
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#faf8f5]">
      {/* Desktop Top Header */}
      <header className="hidden border-b border-orange-100/80 bg-white/95 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#0d2420] shadow-sm ring-2 ring-emerald-400/35">
              <HornbillLogoGraphic className="h-10 w-10" />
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
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-8 md:px-6 lg:py-10">
        <div className="grid w-full max-w-[440px] grid-cols-1 gap-6 lg:max-w-none lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Desktop Left Column */}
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

            <ul className="space-y-4">
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0d9488] shadow-sm ring-1 ring-slate-200/80">
                  <Wrench className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[14.5px] font-extrabold text-slate-900">
                    จองคิวช่างชุมชนง่ายและปลอดภัย
                  </p>
                  <p className="text-[13px] text-slate-500">
                    ซ่อมไฟฟ้า แอร์ ปั๊มน้ำ ตัดหญ้า และงานฝีมือในพื้นที่ใกล้บ้าน
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#f97316] shadow-sm ring-1 ring-slate-200/80">
                  <Utensils className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[14.5px] font-extrabold text-slate-900">
                    สั่งของกินและสินค้าท้องถิ่น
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
                    ติดตามสถานะคำสั่งซื้อเรียลไทม์
                  </p>
                  <p className="text-[13px] text-slate-500">
                    ดูความคืบหน้าตั้งแต่รับออเดอร์จนส่งถึงหน้าบ้าน
                    พร้อมแนบสลิปปลอดภัย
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
            </div>

            {/* Mobile Pill Tab Switcher */}
            <div
              role="tablist"
              aria-label="เลือกรูปแบบการใช้งานบัญชี"
              className="mb-4 flex gap-1 rounded-2xl border border-slate-200 bg-slate-100/90 p-1 lg:hidden"
            >
              <Link
                href={loginHref}
                role="tab"
                aria-selected={!isRegister}
                className={mobileSignInPillClass}
              >
                เข้าสู่ระบบ
              </Link>
              <Link
                href={registerHref}
                role="tab"
                aria-selected={isRegister}
                className={mobileSignUpPillClass}
              >
                สมัครสมาชิกใหม่
              </Link>
            </div>

            {/* White Auth Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
              {/* Desktop Underline Tab Switcher */}
              <div
                role="tablist"
                aria-label="เลือกรูปแบบการใช้งานบัญชีเดสก์ท็อป"
                className="hidden border-b border-slate-200 lg:flex"
              >
                <Link
                  href={loginHref}
                  role="tab"
                  aria-selected={!isRegister}
                  className={desktopSignInTabClass}
                >
                  เข้าสู่ระบบ
                </Link>
                <Link
                  href={registerHref}
                  role="tab"
                  aria-selected={isRegister}
                  className={desktopSignUpTabClass}
                >
                  สมัครสมาชิกใหม่
                </Link>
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
                  {isRegister && (
                    <>
                      <div>
                        <label
                          htmlFor="auth-full-name"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          ชื่อ-นามสกุล *
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="auth-full-name"
                            name="full_name"
                            type="text"
                            autoComplete="name"
                            required
                            value={fullName}
                            onChange={(event) => {
                              setFullName(event.target.value);
                              clearFieldError("full_name");
                            }}
                            placeholder="เช่น สมชาย ใจดี หรือ คุณนูร"
                            className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                          />
                        </div>
                        {fieldErrors.full_name && (
                          <p className="mt-1 text-[11.5px] font-medium text-rose-600">
                            {fieldErrors.full_name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="mb-1.5 block text-xs font-bold text-slate-800"
                        >
                          เบอร์โทรศัพท์ (10 หลัก) *
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="auth-phone"
                            name="phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            required
                            value={phone}
                            onChange={(event) => {
                              setPhone(event.target.value);
                              clearFieldError("phone");
                            }}
                            placeholder="08X-XXX-XXXX"
                            className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                          />
                        </div>
                        {fieldErrors.phone && (
                          <p className="mt-1 text-[11.5px] font-medium text-rose-600">
                            {fieldErrors.phone}
                          </p>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="mb-1.5 block text-xs font-bold text-slate-800"
                    >
                      อีเมล *
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          clearFieldError("email");
                        }}
                        placeholder="example@email.com"
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="mt-1 text-[11.5px] font-medium text-rose-600">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="mb-1.5 block text-xs font-bold text-slate-800"
                    >
                      รหัสผ่าน *
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-password"
                        name="password"
                        type={passwordInputType}
                        autoComplete={passwordAutoComplete}
                        required
                        minLength={6}
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          clearFieldError("password");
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
                    {fieldErrors.password && (
                      <p className="mt-1 text-[11.5px] font-medium text-rose-600">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  {!isRegister && (
                    <div className="flex items-center justify-end text-xs">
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

                  {isRegister && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ยืนยันรหัสผ่าน *
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="auth-confirm-password"
                          name="confirm_password"
                          type={confirmPasswordInputType}
                          autoComplete="new-password"
                          required
                          minLength={6}
                          value={confirmPassword}
                          onChange={(event) => {
                            setConfirmPassword(event.target.value);
                            clearFieldError("confirm_password");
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
                          {!showConfirmPassword && <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {fieldErrors.confirm_password && (
                        <p className="mt-1 text-[11.5px] font-medium text-rose-600">
                          {fieldErrors.confirm_password}
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={submitButtonClass}
                  >
                    {isSubmitting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>{submitButtonLabel}</span>
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>

                  {isRegister && (
                    <p className="text-center text-[11px] text-slate-500">
                      การสมัครสมาชิกถือว่าคุณยอมรับข้อตกลงการใช้งานชุมชนใกล้บ้าน
                      อ.แว้ง
                    </p>
                  )}
                </form>

                {!isRegister && (
                  <div className="mt-5 rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3.5 text-center">
                    <p className="text-xs font-semibold text-slate-700">
                      ยังไม่มีบัญชีใช่ไหม?
                    </p>
                    <Link
                      href={registerHref}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-extrabold text-[#ea580c] hover:underline"
                    >
                      <span>สมัครสมาชิกใหม่</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}

                {isRegister && (
                  <div className="mt-4 flex items-start gap-2 rounded-2xl border border-teal-100 bg-[#ecfdf5]/80 px-3.5 py-2.5 text-[11.5px] font-medium text-[#0f766e]">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                    <span>
                      เมื่อสมัครสมาชิกเรียบร้อย
                      ระบบจะเข้าสู่ระบบและพากลับไปหน้าที่ต้องการโดยอัตโนมัติ
                      (หากระบบส่งอีเมลยืนยัน
                      กรุณาคลิกลิงก์ในกล่องข้อความก่อนเข้าสู่ระบบ)
                    </span>
                  </div>
                )}

                <div className="mt-5 hidden space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-500 lg:block">
                  {isRegister && (
                    <p>
                      มีบัญชีอยู่แล้ว?{" "}
                      <Link
                        href={loginHref}
                        className="font-bold text-[#ea580c] hover:underline"
                      >
                        เข้าสู่ระบบที่นี่
                      </Link>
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
              {isRegister && (
                <p>
                  มีบัญชีอยู่แล้ว?{" "}
                  <Link
                    href={loginHref}
                    className="font-bold text-[#0f766e] underline underline-offset-2"
                  >
                    เข้าสู่ระบบที่นี่
                  </Link>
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
        © 2026 ใกล้บ้าน (KlaiBaan) — รวมช่างชุมชนและตลาดของกิน • อ.แว้ง
        จ.นราธิวาส
      </footer>

      <LoadingOverlay
        isOpen={isSubmitting}
        message={loadingMessage}
        subMessage="ระบบกำลังตรวจสอบข้อมูล กรุณารอสักครู่"
      />
    </div>
  );
}
