"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  LayoutDashboard,
  MapPin,
  RotateCcw,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { AREAS, CATEGORIES } from "@/data/mockData";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { getAreaById, getCategoryById, validateThaiPhone } from "@/lib/format";
import type { CategoryId, SubDistrictId } from "@/types/klaibaan";

export function ProfileView() {
  const {
    state,
    setSelectedArea,
    resetCategoryPreferences,
    submitPartnerApplication,
    showToast,
  } = useKlaiBaan();

  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<CategoryId>("electrician");
  const [areaId, setAreaId] = useState<Exclude<SubDistrictId, "all">>("banrai");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [lineId, setLineId] = useState("");
  const [startingPrice, setStartingPrice] = useState("300");
  const [note, setNote] = useState("");

  const currentArea = getAreaById(state.preferences.selectedArea);

  const clickedCategories = Object.entries(state.preferences.categoryClicks)
    .filter((entry) => {
      return typeof entry[1] === "number" && entry[1] > 0;
    })
    .toSorted((a, b) => {
      return (b[1] ?? 0) - (a[1] ?? 0);
    });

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

  function handleRegisterSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length === 0) {
      showToast("กรุณากรอกชื่อร้าน/ช่าง");
      return;
    }

    const phoneCheck = validateThaiPhone(phone);
    if (!phoneCheck.isValid) {
      setPhoneTouched(true);
      setPhoneError(phoneCheck.errorMessage);
      showToast(phoneCheck.errorMessage);
      return;
    }

    submitPartnerApplication({
      name,
      categoryId,
      areaId,
      phone: phoneCheck.digits,
      lineId,
      startingPrice: Number(startingPrice) || 300,
      priceUnitLabel: "เริ่มต้น",
      note,
    });

    setName("");
    setPhone("");
    setPhoneError("");
    setPhoneTouched(false);
    setLineId("");
    setStartingPrice("300");
    setNote("");
    setShowRegisterForm(false);
  }

  let chevronClass = "h-5 w-5 shrink-0 text-slate-400 transition";
  if (showRegisterForm) {
    chevronClass = "h-5 w-5 shrink-0 text-slate-400 transition rotate-90";
  }

  let profilePhoneInputClass =
    "h-10 w-full rounded-xl border border-slate-200 px-3 focus:border-teal-500 focus:outline-none";
  if (phoneError.length > 0) {
    profilePhoneInputClass =
      "h-10 w-full rounded-xl border border-rose-400 bg-rose-50/30 px-3 focus:border-rose-500 focus:outline-none";
  }

  return (
    <div className="min-h-full bg-[#faf9f6] pb-10">
      <div className="mx-auto max-w-4xl space-y-4 px-4 pt-4 md:px-6 md:pt-6">
        <header className="kb-card flex items-center gap-3.5 rounded-2xl p-4 md:p-5">
          <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-teal-100 bg-teal-50 shadow-sm md:h-16 md:w-16">
            <img
              src="/images/service-electrician.jpg"
              alt="ผู้ใช้งานชุมชน"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div>
            <h1 className="text-[17px] font-extrabold text-slate-900 md:text-xl">
              สมาชิกชุมชนบ้านไร่ • ใกล้บ้าน
            </h1>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-teal-700 md:text-sm">
              <MapPin className="h-3.5 w-3.5" />
              <span>พื้นที่ปัจจุบัน: {currentArea.name}</span>
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Default Area Setting */}
          <section className="kb-card rounded-2xl p-4">
            <label className="mb-1.5 block text-xs font-bold text-slate-800">
              ตำบล/พื้นที่ประจำของคุณ (จัดอันดับช่างใกล้บ้านให้อัตโนมัติ)
            </label>
            <select
              value={state.preferences.selectedArea}
              onChange={(event) => {
                setSelectedArea(event.target.value as SubDistrictId);
                showToast("บันทึกพื้นที่ประจำแล้ว");
              }}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            >
              {AREAS.map((area) => {
                return (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                );
              })}
            </select>
          </section>

          {/* Admin Shortcut Card */}
          <Link
            href="/admin"
            className="kb-card flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-teal-300"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">
                <LayoutDashboard className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[14px] font-extrabold text-slate-900">
                  ระบบจัดการแอดมิน
                </p>
                <p className="text-xs text-slate-500">
                  ควบคุมแจ้งเตือนฉุกเฉิน อนุมัติช่าง และรอบส่ง
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
          </Link>

          {/* Partner Onboarding Shortcut */}
          <Link
            href="/partner/register"
            className="kb-card flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-orange-300"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f97316] text-white">
                <UserPlus className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[14px] font-extrabold text-slate-900">
                  สมัครเป็นช่าง / เปิดร้านค้า
                </p>
                <p className="text-xs text-slate-500">
                  ส่งข้อมูลลงทะเบียนพร้อมรูปเข้าคิวอนุมัติแอดมิน
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
          </Link>

          {/* Partner Lite Dashboard Shortcut */}
          <Link
            href="/partner/dashboard"
            className="kb-card flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-teal-300"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d9488] text-white">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[14px] font-extrabold text-slate-900">
                  จัดการหน้าร้าน (Partner Lite)
                </p>
                <p className="text-xs text-slate-500">
                  เปิด/ปิดสถานะว่างรับงาน ตอบคำถาม และอัปเดตรูปผลงาน
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
          </Link>
        </div>

        {/* Personalization Insights */}
        <section className="kb-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <h2 className="text-[14px] font-extrabold text-slate-900">
                หมวดหมู่ที่ระบบแนะนำพิเศษให้คุณ
              </h2>
            </div>
            {clickedCategories.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  resetCategoryPreferences();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>รีเซ็ต</span>
              </button>
            )}
          </div>

          <p className="mt-1 text-xs text-slate-500">
            ระบบจะบันทึกจำนวนการคลิกหมวดหมู่ไว้ในเครื่อง (localStorage) เพื่อช่วยดันรายการที่ตรงความสนใจขึ้นมาบนหน้าแรก
          </p>

          {clickedCategories.length === 0 && (
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
              ยังไม่มีประวัติการคลิกหมวดหมู่ ลองกดเลือกหมวดบนหน้าแรกดูครับ
            </p>
          )}
          {clickedCategories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {clickedCategories.map(([catId, count]) => {
                const category = getCategoryById(catId as CategoryId);
                return (
                  <span
                    key={catId}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                  >
                    <span>{category.label}</span>
                    <span className="rounded-full bg-white px-1.5 text-[10px] text-emerald-700">
                      {count} ครั้ง
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </section>

        {/* Apply as Partner Demo Form */}
        <section className="kb-card rounded-2xl p-4">
          <button
            type="button"
            onClick={() => {
              setShowRegisterForm((prev) => {
                return !prev;
              });
            }}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <UserPlus className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[14px] font-extrabold text-slate-900">
                  สมัครเป็นช่าง / เปิดร้านค้าชุมชน
                </p>
                <p className="text-xs text-slate-500">
                  ทดสอบส่งข้อมูลเข้าคิวอนุมัติของแอดมินได้ทันที
                </p>
              </div>
            </div>
            <ChevronRight className={chevronClass} />
          </button>

          {showRegisterForm && (
            <form
              onSubmit={(event) => {
                handleRegisterSubmit(event);
              }}
              className="mt-3 space-y-2.5 border-t border-slate-100 pt-3 text-xs"
            >
              <input
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                }}
                placeholder="ชื่อช่าง หรือ ชื่อร้านค้า *"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 focus:border-teal-500 focus:outline-none"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={categoryId}
                  onChange={(event) => {
                    setCategoryId(event.target.value as CategoryId);
                  }}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 focus:border-teal-500 focus:outline-none"
                >
                  {CATEGORIES.map((category) => {
                    return (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    );
                  })}
                </select>
                <select
                  value={areaId}
                  onChange={(event) => {
                    setAreaId(
                      event.target.value as Exclude<SubDistrictId, "all">
                    );
                  }}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 focus:border-teal-500 focus:outline-none"
                >
                  {AREAS.filter((area) => {
                    return area.id !== "all";
                  }).map((area) => {
                    return (
                      <option key={area.id} value={area.id}>
                        {area.shortName}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <input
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
                    placeholder="เบอร์โทรศัพท์ * (เช่น 081-234-5678)"
                    aria-invalid={phoneError.length > 0}
                    aria-describedby="profile-phone-error"
                    className={profilePhoneInputClass}
                  />
                  {phoneError.length > 0 && (
                    <p
                      id="profile-phone-error"
                      role="alert"
                      className="mt-1 text-[11px] font-medium text-rose-600"
                    >
                      {phoneError}
                    </p>
                  )}
                </div>
                <input
                  type="text"
                  value={lineId}
                  onChange={(event) => {
                    setLineId(event.target.value);
                  }}
                  placeholder="LINE ID"
                  className="h-10 rounded-xl border border-slate-200 px-3 focus:border-teal-500 focus:outline-none"
                />
              </div>
              <input
                type="number"
                value={startingPrice}
                onChange={(event) => {
                  setStartingPrice(event.target.value);
                }}
                placeholder="ราคาเริ่มต้น (บาท)"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 focus:border-teal-500 focus:outline-none"
              />
              <textarea
                rows={2}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                }}
                placeholder="รายละเอียดบริการหรือสินค้าคร่าวๆ"
                className="w-full rounded-xl border border-slate-200 p-2.5 focus:border-teal-500 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[42px] w-full rounded-xl bg-teal-700 font-bold text-white transition hover:bg-teal-800"
              >
                ส่งคำขอสมัครเข้าคิวแอดมิน
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
