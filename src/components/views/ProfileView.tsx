"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  Eye,
  User,
  Mail,
  Lock,
  Star,
  Leaf,
  Clock,
  Store,
  Phone,
  Smile,
  EyeOff,
  LogOut,
  MapPin,
  Trash2,
  Camera,
  Circle,
  Loader2,
  Package,
  Sparkles,
  Bookmark,
  KeyRound,
  RotateCcw,
  Lightbulb,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  MessageCircle,
  LayoutDashboard,
} from "lucide-react";

import type { PartnerListingRecord, SubDistrictId } from "@/types/klaibaan";

import {
  updateUserPasswordAction,
  updateUserProfileAction,
} from "@/app/actions/klaibaan";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { CategoryIcon } from "@/components/home/CategoryIcon";
import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { CustomerOrdersTab } from "@/components/orders/CustomerOrdersTab";

import { CATEGORIES } from "@/data/mockData";

import { getShopPath } from "@/lib/username";
import { getRoleDisplayLabel } from "@/lib/auth";
import { isValidImageFile, uploadPartnerImageFile } from "@/lib/uploadMedia";
import { getAreaById, getCategoryById, validateThaiPhone } from "@/lib/format";

type ProfileTabId =
  | "personal"
  | "orders"
  | "saved"
  | "security"
  | "preferences";

interface ProfileViewProps {
  initialOwnedListings?: PartnerListingRecord[];
  initialTab?: string | null;
}

function resolveInitialProfileTab(
  rawTab: string | null | undefined,
): ProfileTabId {
  switch (rawTab) {
    case "orders":
      return "orders";
    case "saved":
      return "saved";
    case "security":
      return "security";
    case "preferences":
      return "preferences";
    default:
      return "personal";
  }
}

export function ProfileView({
  initialOwnedListings = [],
  initialTab = null,
}: ProfileViewProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const {
    areas,
    authUser,
    setAuthUser,
    signOut,
    listings,
    state,
    setSelectedArea,
    toggleBookmarkListing,
    resetCategoryPreferences,
    showToast,
  } = useKlaiBaan();

  const [activeTab, setActiveTab] = useState<ProfileTabId>(() => {
    return resolveInitialProfileTab(initialTab);
  });

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveInitialProfileTab(initialTab));
    }
  }, [initialTab]);
  const [displayName, setDisplayName] = useState(authUser?.displayName ?? "");
  const [nickname, setNickname] = useState(authUser?.nickname ?? "");
  const [phone, setPhone] = useState(authUser?.phone ?? "");
  const [tambon, setTambon] = useState(authUser?.tambon ?? "");
  const [lineId, setLineId] = useState(authUser?.lineId ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    authUser?.avatarUrl ?? null,
  );
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    setDisplayName(authUser?.displayName ?? "");
    setNickname(authUser?.nickname ?? "");
    setPhone(authUser?.phone ?? "");
    setTambon(authUser?.tambon ?? "");
    setLineId(authUser?.lineId ?? "");
    setAvatarUrl(authUser?.avatarUrl ?? null);
  }, [authUser]);

  const approvedShops = useMemo(() => {
    return initialOwnedListings.filter((item) => {
      return item.approvalStatus === "approved";
    });
  }, [initialOwnedListings]);

  const pendingShops = useMemo(() => {
    return initialOwnedListings.filter((item) => {
      return item.approvalStatus === "pending";
    });
  }, [initialOwnedListings]);

  const rejectedShops = useMemo(() => {
    return initialOwnedListings.filter((item) => {
      return item.approvalStatus === "rejected";
    });
  }, [initialOwnedListings]);

  const primaryShop = useMemo(() => {
    if (approvedShops.length > 0) {
      return approvedShops[0];
    }
    if (pendingShops.length > 0) {
      return pendingShops[0];
    }
    if (rejectedShops.length > 0) {
      return rejectedShops[0];
    }
    return null;
  }, [approvedShops, pendingShops, rejectedShops]);

  const bookmarkedListings = useMemo(() => {
    const idSet = new Set(state.bookmarkedListingIds);
    return listings.filter((item) => {
      return idSet.has(item.id);
    });
  }, [listings, state.bookmarkedListingIds]);

  const clickedCategories = useMemo(() => {
    return Object.entries(state.preferences.categoryClicks)
      .filter((entry) => {
        return typeof entry[1] === "number" && entry[1] > 0;
      })
      .toSorted((a, b) => {
        return (b[1] ?? 0) - (a[1] ?? 0);
      });
  }, [state.preferences.categoryClicks]);

  let greetingName = "สมาชิก";
  if (displayName.trim().length > 0) {
    greetingName = displayName.trim();
  } else if (nickname.trim().length > 0) {
    greetingName = nickname.trim();
  } else if (authUser && authUser.email.length > 0) {
    greetingName = authUser.email.split("@")[0];
  }

  let profileCardName = greetingName;
  if (displayName.trim().length > 0) {
    profileCardName = displayName.trim();
  }

  const isAdminUser = Boolean(authUser && authUser.role === "admin");
  const hasAnyShop = initialOwnedListings.length > 0;
  const isPartnerUser = Boolean(
    !isAdminUser && (hasAnyShop || (authUser && authUser.role === "partner")),
  );

  let roleSubtitle = "สมาชิกชุมชน ประจำอำเภอแว้ง (ดินแดนนกเงือก)";
  let verifiedBadgeText = "บัญชีสมาชิกชุมชน อ.แว้ง";
  let profileBannerGradient =
    "relative h-[126px] w-full overflow-hidden bg-gradient-to-br from-emerald-900 via-[#0d9488] to-teal-500";
  let profileCardBorderClass =
    "overflow-hidden rounded-3xl border border-teal-200/70 bg-white shadow-[0_8px_30px_rgba(15,118,110,0.07)]";
  let roleBadgeWrapClass =
    "inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-3 py-1 text-[11.5px] font-bold text-[#0f766e] ring-1 ring-teal-200";
  let cameraBtnClass =
    "absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#0d9488] text-white shadow-sm transition hover:bg-[#0f766e] disabled:opacity-60";

  if (isAdminUser) {
    roleSubtitle = "ผู้ดูแลระบบ ประจำอำเภอแว้ง (ดินแดนนกเงือก)";
    verifiedBadgeText = "ผู้ดูแลระบบชุมชน (Admin)";
    profileBannerGradient =
      "relative h-[126px] w-full overflow-hidden bg-gradient-to-br from-slate-950 via-slate-800 to-[#0f766e]";
    profileCardBorderClass =
      "overflow-hidden rounded-3xl border border-slate-300/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.09)]";
    roleBadgeWrapClass =
      "inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11.5px] font-bold text-white ring-1 ring-slate-700";
    cameraBtnClass =
      "absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60";
  } else if (approvedShops.length > 0 || isPartnerUser) {
    roleSubtitle =
      "โหมดพาร์ทเนอร์ / เจ้าของร้าน ประจำอำเภอแว้ง (ดินแดนนกเงือก)";
    verifiedBadgeText = "พาร์ทเนอร์ร้านค้า • อ.แว้ง";
    profileBannerGradient =
      "relative h-[126px] w-full overflow-hidden bg-gradient-to-br from-[#c2410c] via-[#f97316] to-amber-400";
    profileCardBorderClass =
      "overflow-hidden rounded-3xl border border-orange-200/90 bg-white shadow-[0_8px_30px_rgba(234,88,12,0.09)]";
    roleBadgeWrapClass =
      "inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[11.5px] font-extrabold text-[#c2410c] ring-1 ring-orange-200";
    cameraBtnClass =
      "absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#f97316] text-white shadow-sm transition hover:bg-[#ea580c] disabled:opacity-60";
  }
  if (pendingShops.length > 0 && approvedShops.length === 0 && !isAdminUser) {
    roleSubtitle = "พาร์ทเนอร์ (รอการอนุมัติ) ประจำอำเภอแว้ง (ดินแดนนกเงือก)";
    verifiedBadgeText = "กำลังรอแอดมินตรวจสอบ อ.แว้ง";
  }

  const isPhoneValid =
    phone.trim().length > 0 && validateThaiPhone(phone).isValid;

  let averageRatingText = "ยังไม่มีรีวิว";
  if (primaryShop && primaryShop.reviewCount > 0) {
    averageRatingText = `${primaryShop.ratingAvg.toFixed(1)} (${primaryShop.reviewCount} รีวิว)`;
  }

  async function handleAvatarFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    if (!isValidImageFile(file)) {
      showToast(
        "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 4 MB ต่อรูป",
        "warning",
      );
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const uploadRes = await uploadPartnerImageFile(file, "avatar");
      if (!uploadRes.ok || !uploadRes.url) {
        showToast(uploadRes.message, "error");
        return;
      }
      const saveRes = await updateUserProfileAction({
        displayName,
        nickname,
        phone,
        tambon,
        lineId,
        avatarUrl: uploadRes.url,
      });
      if (!saveRes.ok || !saveRes.data) {
        showToast(saveRes.message, "error");
        return;
      }
      setAvatarUrl(uploadRes.url);
      setAuthUser(saveRes.data.user);
      showToast("อัปโหลดรูปโปรไฟล์เรียบร้อยแล้ว", "success");
      router.refresh();
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanPhone = phone.trim();
    if (cleanPhone.length > 0) {
      const check = validateThaiPhone(cleanPhone);
      if (!check.isValid) {
        showToast(check.errorMessage, "warning");
        return;
      }
    }

    setIsSavingProfile(true);
    try {
      const result = await updateUserProfileAction({
        displayName,
        nickname,
        phone: cleanPhone,
        tambon,
        lineId,
        avatarUrl,
      });
      if (!result.ok || !result.data) {
        showToast(result.message, "error");
        return;
      }
      setAuthUser(result.data.user);
      showToast(result.message, "success");
      router.refresh();
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleSavePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 6) {
      showToast("รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร", "warning");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน", "warning");
      return;
    }

    setIsSavingPassword(true);
    try {
      const result = await updateUserPasswordAction(newPassword);
      if (!result.ok) {
        showToast(result.message, "error");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      showToast(result.message, "success");
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleConfirmSignOut() {
    setIsSigningOut(true);
    try {
      const ok = await signOut();
      if (ok) {
        setShowLogoutConfirm(false);
        router.push("/");
        router.refresh();
      }
    } finally {
      setIsSigningOut(false);
    }
  }

  function getTabButtonClass(tabId: ProfileTabId): string {
    if (activeTab === tabId) {
      if (isAdminUser) {
        return "flex w-full items-center gap-2.5 rounded-xl bg-slate-100 px-3.5 py-2.5 text-left text-[13px] font-extrabold text-slate-900 ring-1 ring-slate-300/80 transition";
      }
      if (isPartnerUser) {
        return "flex w-full items-center gap-2.5 rounded-xl bg-orange-50 px-3.5 py-2.5 text-left text-[13px] font-extrabold text-[#ea580c] ring-1 ring-orange-200/80 transition";
      }
      return "flex w-full items-center gap-2.5 rounded-xl bg-[#ecfdf5] px-3.5 py-2.5 text-left text-[13px] font-extrabold text-[#0f766e] ring-1 ring-teal-200/80 transition";
    }
    return "flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50";
  }

  let newPasswordType = "password";
  if (showNewPassword) {
    newPasswordType = "text";
  }
  let confirmPasswordType = "password";
  if (showConfirmPassword) {
    confirmPasswordType = "text";
  }

  const hasMinPasswordLength = newPassword.length >= 6;
  const hasPasswordLetter = /[A-Za-zก-ฮ]/.test(newPassword);
  const hasPasswordNumber = /\d/.test(newPassword);
  const hasLetterAndNumber = hasPasswordLetter && hasPasswordNumber;
  const passwordsMatch =
    newPassword.length > 0 &&
    confirmPassword.length > 0 &&
    newPassword === confirmPassword;
  const isPasswordFormReady = hasMinPasswordLength && passwordsMatch;

  let passwordStrengthScore = 0;
  if (hasMinPasswordLength) {
    passwordStrengthScore += 1;
  }
  if (hasLetterAndNumber) {
    passwordStrengthScore += 1;
  }
  if (newPassword.length >= 10) {
    passwordStrengthScore += 1;
  }

  let passwordStrengthLabel = "ยังไม่ได้กรอก";
  let passwordStrengthTextClass = "text-xs font-bold text-slate-400";
  let strengthBar1Class = "h-1.5 rounded-full bg-slate-200 transition-colors";
  let strengthBar2Class = "h-1.5 rounded-full bg-slate-200 transition-colors";
  let strengthBar3Class = "h-1.5 rounded-full bg-slate-200 transition-colors";

  if (newPassword.length > 0 && passwordStrengthScore === 0) {
    passwordStrengthLabel = "สั้นเกินไป";
    passwordStrengthTextClass = "text-xs font-bold text-rose-600";
    strengthBar1Class = "h-1.5 rounded-full bg-rose-500 transition-colors";
  } else if (passwordStrengthScore === 1) {
    passwordStrengthLabel = "พอใช้";
    passwordStrengthTextClass = "text-xs font-bold text-amber-700";
    strengthBar1Class = "h-1.5 rounded-full bg-amber-400 transition-colors";
  } else if (passwordStrengthScore === 2) {
    passwordStrengthLabel = "ปานกลาง";
    passwordStrengthTextClass = "text-xs font-bold text-amber-700";
    strengthBar1Class = "h-1.5 rounded-full bg-amber-500 transition-colors";
    strengthBar2Class = "h-1.5 rounded-full bg-amber-500 transition-colors";
  } else if (passwordStrengthScore >= 3) {
    passwordStrengthLabel = "ปลอดภัยดี";
    passwordStrengthTextClass = "text-xs font-bold text-emerald-700";
    strengthBar1Class = "h-1.5 rounded-full bg-emerald-500 transition-colors";
    strengthBar2Class = "h-1.5 rounded-full bg-emerald-500 transition-colors";
    strengthBar3Class = "h-1.5 rounded-full bg-emerald-500 transition-colors";
  }

  let maxCategoryClicks = 1;
  for (const entry of clickedCategories) {
    const val = Number(entry[1] ?? 0);
    if (val > maxCategoryClicks) {
      maxCategoryClicks = val;
    }
  }
  const clickedCategoryIdSet = new Set(
    clickedCategories.map((entry) => {
      return entry[0];
    }),
  );
  const unclickedCategories = CATEGORIES.filter((category) => {
    return !clickedCategoryIdSet.has(category.id);
  });

  let userRoleLabel = "ไม่ได้เข้าสู่ระบบ";
  if (authUser) {
    userRoleLabel = getRoleDisplayLabel(authUser.role);
  }
  let userEmailDisplay = "ยังไม่ได้เข้าสู่ระบบ";
  if (authUser && authUser.email.length > 0) {
    userEmailDisplay = authUser.email;
  }

  let partnerBannerLabel = "บัญชีสมาชิก • คำสั่งซื้อของฉัน";
  let partnerBannerTitle = "ติดตามสถานะออเดอร์และการจองคิวของคุณ";
  let partnerBannerDesc =
    "เช็กความคืบหน้าแบบเรียลไทม์ แนบสลิปโอนเงิน หรือจัดการรายการที่จองไว้ได้ในที่เดียว";
  let partnerBannerCta = "ดูคำสั่งซื้อของฉัน";
  let partnerBannerHref = "/partner/register";
  let partnerBannerBg =
    "bg-gradient-to-r from-[#0f766e] via-[#0d9488] to-[#10b981]";

  if (primaryShop) {
    const shopArea = getAreaById(primaryShop.areaId);
    const shortArea = primaryShop.subDistrictShortName || shopArea.shortName;
    partnerBannerLabel = "จัดการร้านค้าพาร์ทเนอร์";
    partnerBannerTitle = `ร้านค้าของคุณ: ${primaryShop.name}`;
    partnerBannerHref = "/partner/dashboard";
    partnerBannerBg =
      "bg-gradient-to-r from-[#c2410c] via-[#f97316] to-[#f59e0b]";

    if (primaryShop.approvalStatus === "approved") {
      partnerBannerDesc = `สถานะ: อนุมัติแล้ว • เปิดรับงานปกติ (${shortArea}) | จัดการคิวงาน ดูสถิติ และตอบคำถามลูกค้า`;
      partnerBannerCta = "ไปที่แดชบอร์ดร้านค้า";
    } else if (primaryShop.approvalStatus === "pending") {
      partnerBannerDesc = `สถานะ: รอแอดมินตรวจสอบ (${shortArea}) • จะเปิดระบบให้ภายใน 24 ชม.`;
      partnerBannerCta = "ดูสถานะใบสมัคร";
      partnerBannerBg =
        "bg-gradient-to-r from-[#f59e0b] via-[#fb923c] to-[#f97316]";
    } else if (primaryShop.approvalStatus === "rejected") {
      partnerBannerDesc = `สถานะ: ต้องแก้ไขข้อมูล (${shortArea}) • กดเข้าไปแก้ไขและส่งตรวจสอบใหม่ได้ทันที`;
      partnerBannerCta = "แก้ไขและส่งใหม่";
      partnerBannerBg =
        "bg-gradient-to-r from-[#e11d48] via-[#f97316] to-[#fb923c]";
    }
  } else if (isPartnerUser) {
    partnerBannerLabel = "โหมดพาร์ทเนอร์ • พร้อมเปิดร้าน";
    partnerBannerTitle = "เปิดร้านค้าหรือลงทะเบียนช่างชุมชน อ.แว้ง";
    partnerBannerDesc =
      "รับงานตรงจากลูกค้าในพื้นที่ ไม่มีค่าธรรมเนียม พร้อมระบบจัดการคิวงานและออเดอร์เรียลไทม์";
    partnerBannerCta = "ลงทะเบียนเปิดร้าน";
    partnerBannerHref = "/partner/register";
    partnerBannerBg =
      "bg-gradient-to-r from-[#c2410c] via-[#f97316] to-[#f59e0b]";
  }

  let profileLoadingMessage = "กำลังบันทึกข้อมูล...";
  if (isSigningOut) {
    profileLoadingMessage = "กำลังออกจากระบบ...";
  } else if (isUploadingAvatar) {
    profileLoadingMessage = "กำลังอัปโหลดรูปโปรไฟล์...";
  } else if (isSavingPassword) {
    profileLoadingMessage = "กำลังเปลี่ยนรหัสผ่าน...";
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] pb-12">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          void handleAvatarFileChange(event);
        }}
        className="hidden"
      />

      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-4 md:px-6 md:pt-6">
        {/* Breadcrumb & Welcome Header */}
        <div className="space-y-1.5">
          <nav
            aria-label="เส้นทางหน้า"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
          >
            <Link href="/" className="hover:text-[#0d9488]">
              หน้าแรก
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span>บัญชีของฉัน</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-bold text-slate-800">
              โปรไฟล์ &amp; ตั้งค่า
            </span>
          </nav>

          <h1 className="text-[22px] font-extrabold tracking-tight text-slate-900 md:text-[26px]">
            สวัสดีครับ คุณ{greetingName} ยินดีต้อนรับสู่โปรไฟล์ของคุณ
          </h1>
          <p className="text-xs font-medium text-slate-600 md:text-[13.5px]">
            {roleSubtitle}
          </p>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Profile Summary & Navigation Card */}
          <aside className="lg:col-span-4">
            <div className={profileCardBorderClass}>
              {/* Role-Aware Profile Canopy Banner */}
              <div className={profileBannerGradient}>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-8 -top-10 h-40 w-40 rounded-full bg-emerald-300/25 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 right-10 h-40 w-40 rounded-full bg-amber-300/35 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(255,255,255,0.16),transparent_55%),radial-gradient(circle_at_85%_80%,rgba(253,230,138,0.22),transparent_50%)]"
                />
                <Leaf
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 -left-2 h-20 w-20 -rotate-12 text-emerald-950/25"
                />
                <Leaf
                  aria-hidden="true"
                  className="pointer-events-none absolute left-14 top-2 h-12 w-12 rotate-45 text-emerald-200/25"
                />
                <Leaf
                  aria-hidden="true"
                  className="pointer-events-none absolute right-16 -top-2 h-14 w-14 -rotate-45 text-amber-100/20"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/35 via-transparent to-transparent" />
                <img
                  src="/images/klaibaan-logo.png"
                  alt="นกเงือก ใกล้บ้าน อ.แว้ง"
                  className="absolute bottom-3 right-3 h-14 w-14 object-contain drop-shadow-md"
                />
              </div>

              {/* Overlapping Circular Avatar with Camera Upload Trigger */}
              <div className="relative px-5 pb-5">
                <div className="relative mx-auto -mt-12 flex w-fit">
                  <DefaultAvatar
                    src={avatarUrl}
                    alt={profileCardName}
                    className="h-24 w-24 border-4 border-white shadow-md"
                    iconClassName="h-11 w-11"
                  />
                  <button
                    type="button"
                    disabled={isUploadingAvatar}
                    onClick={() => {
                      avatarInputRef.current?.click();
                    }}
                    aria-label="อัปโหลดรูปโปรไฟล์"
                    className={cameraBtnClass}
                  >
                    {isUploadingAvatar && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {!isUploadingAvatar && <Camera className="h-4 w-4" />}
                  </button>
                </div>

                <div className="mt-3 text-center">
                  <h2 className="text-[19px] font-extrabold text-slate-900">
                    {profileCardName}
                  </h2>
                  {authUser && (
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {authUser.email}
                    </p>
                  )}

                  <div className="mt-2.5 flex justify-center">
                    <span className={roleBadgeWrapClass}>
                      {isAdminUser && <ShieldCheck className="h-3.5 w-3.5" />}
                      {!isAdminUser && isPartnerUser && (
                        <Store className="h-3.5 w-3.5 text-[#f97316]" />
                      )}
                      {!isAdminUser && !isPartnerUser && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0d9488]" />
                      )}
                      <span>{verifiedBadgeText}</span>
                    </span>
                  </div>

                  {/* 3 Role-Aware Compact Stats Pills */}
                  {isPartnerUser && (
                    <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                      <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 px-1.5 py-2 text-center">
                        <p className="flex items-center justify-center gap-0.5 text-[11px] font-extrabold text-amber-800">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          <span className="truncate">{averageRatingText}</span>
                        </p>
                      </div>
                      <div className="rounded-xl border border-orange-200/70 bg-orange-50/70 px-1.5 py-2 text-center">
                        <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#c2410c]">
                          <Store className="h-3 w-3 text-[#f97316]" />
                          <span>{approvedShops.length} ร้าน</span>
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-1.5 py-2 text-center">
                        <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-700">
                          <Bookmark className="h-3 w-3 text-slate-500" />
                          <span>{bookmarkedListings.length} บันทึก</span>
                        </p>
                      </div>
                    </div>
                  )}

                  {!isPartnerUser && (
                    <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                      <div className="rounded-xl border border-teal-200/70 bg-[#ecfdf5] px-1.5 py-2 text-center">
                        <p className="flex items-center justify-center gap-0.5 text-[11px] font-bold text-[#0f766e]">
                          <MapPin className="h-3 w-3 shrink-0 text-[#0d9488]" />
                          <span className="truncate">
                            {tambon || "ยังไม่ระบุ"}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("orders");
                        }}
                        className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-1.5 py-2 text-center transition hover:bg-emerald-100"
                      >
                        <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-800">
                          <Package className="h-3 w-3 text-emerald-600" />
                          <span>ออเดอร์</span>
                        </p>
                      </button>
                      <div className="rounded-xl border border-orange-200/70 bg-orange-50/60 px-1.5 py-2 text-center">
                        <p className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#ea580c]">
                          <Bookmark className="h-3 w-3" />
                          <span>{bookmarkedListings.length} บันทึก</span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tab Navigation */}
                <nav
                  aria-label="เมนูโปรไฟล์"
                  className="mt-5 space-y-1 border-t border-slate-100 pt-4"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("personal");
                    }}
                    className={getTabButtonClass("personal")}
                  >
                    <User className="h-4 w-4 shrink-0" />
                    <span>ข้อมูลส่วนตัวและการติดต่อ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("orders");
                    }}
                    className={getTabButtonClass("orders")}
                  >
                    <Package className="h-4 w-4 shrink-0" />
                    <span>คำสั่งซื้อของฉัน</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("saved");
                    }}
                    className={getTabButtonClass("saved")}
                  >
                    <Bookmark className="h-4 w-4 shrink-0" />
                    <span>
                      ร้านค้าที่บันทึกไว้ ({bookmarkedListings.length} รายการ)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("security");
                    }}
                    className={getTabButtonClass("security")}
                  >
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>ความปลอดภัยและรหัสผ่าน</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("preferences");
                    }}
                    className={getTabButtonClass("preferences")}
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>ความชอบ &amp; ตั้งค่าพื้นที่</span>
                  </button>
                </nav>

                {authUser && authUser.role === "admin" && (
                  <div className="mt-2 border-t border-slate-100 pt-2">
                    <Link
                      href="/admin"
                      className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-[#0f766e] transition hover:bg-[#ecfdf5]"
                    >
                      <LayoutDashboard className="h-4 w-4 shrink-0" />
                      <span>ระบบจัดการแอดมิน</span>
                    </Link>
                  </div>
                )}

                {authUser && (
                  <div className="mt-2 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowLogoutConfirm(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Right Column: Partner Hero Banner + Active Tab Panel */}
          <section className="space-y-4 lg:col-span-8">
            {/* Role-Aware Hero Banner (Customer Hub vs Partner Studio) */}
            <div
              className={`flex flex-col justify-between gap-4 rounded-3xl p-5 text-white shadow-sm sm:flex-row sm:items-center sm:p-6 ${partnerBannerBg}`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                  {(primaryShop || isPartnerUser) && (
                    <Store className="h-6 w-6 text-white" />
                  )}
                  {!primaryShop && !isPartnerUser && (
                    <Package className="h-6 w-6 text-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold text-white/90">
                    {partnerBannerLabel}
                  </p>
                  <h2 className="text-[17px] font-extrabold leading-snug sm:text-[18.5px]">
                    {partnerBannerTitle}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-white/90">
                    {partnerBannerDesc}
                  </p>
                </div>
              </div>

              {primaryShop && (
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <Link
                    href={partnerBannerHref}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#ea580c] shadow-sm transition hover:bg-orange-50 sm:text-[13px]"
                  >
                    <span>{partnerBannerCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/partner/dashboard/orders"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-white/40 bg-white/15 px-3.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/25"
                  >
                    ออเดอร์เข้า
                  </Link>
                </div>
              )}

              {!primaryShop && isPartnerUser && (
                <Link
                  href={partnerBannerHref}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#ea580c] shadow-sm transition hover:bg-orange-50 sm:text-[13px]"
                >
                  <span>{partnerBannerCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              {!primaryShop && !isPartnerUser && (
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("orders");
                    }}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#0f766e] shadow-sm transition hover:bg-emerald-50 sm:text-[13px]"
                  >
                    <span>{partnerBannerCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    href="/partner/register"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-white/40 bg-white/15 px-3.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/25"
                  >
                    สมัครเปิดร้าน
                  </Link>
                </div>
              )}
            </div>

            {/* TAB 1: Personal Info & Contact */}
            {activeTab === "personal" && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                <div>
                  <h2 className="text-[17px] font-extrabold text-slate-900">
                    ข้อมูลส่วนตัว &amp; การติดต่อ
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    จัดการข้อมูลโปรไฟล์ผู้ใช้งานและช่องทางติดต่อสำหรับลูกค้าและชุมชน
                  </p>
                </div>

                <form
                  onSubmit={(event) => {
                    void handleSaveProfile(event);
                  }}
                  className="mt-5 space-y-4"
                  noValidate
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-display-name"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ชื่อ-นามสกุล
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="profile-display-name"
                          type="text"
                          value={displayName}
                          onChange={(event) => {
                            setDisplayName(event.target.value);
                          }}
                          placeholder="เช่น อับดุล รักดี"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-nickname"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ชื่อเล่น / ชื่อเรียก
                      </label>
                      <div className="relative">
                        <Smile className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
                        <input
                          id="profile-nickname"
                          type="text"
                          value={nickname}
                          onChange={(event) => {
                            setNickname(event.target.value);
                          }}
                          placeholder="เช่น ช่างอับดุล"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-phone"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        เบอร์โทรศัพท์ติดต่อ
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
                        <input
                          id="profile-phone"
                          type="tel"
                          inputMode="tel"
                          maxLength={15}
                          value={phone}
                          onChange={(event) => {
                            setPhone(event.target.value);
                          }}
                          placeholder="08x-xxx-xxxx"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-24 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                        {isPhoneValid && (
                          <span className="pointer-events-none absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>ถูกต้อง</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-line"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        LINE ID
                      </label>
                      <div className="relative">
                        <MessageCircle className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#06C755]" />
                        <input
                          id="profile-line"
                          type="text"
                          value={lineId}
                          onChange={(event) => {
                            setLineId(event.target.value);
                          }}
                          placeholder="เช่น abdul_line"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f97316] focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-area"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ตำบลที่อยู่ประจำ
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f97316]" />
                        <select
                          id="profile-area"
                          value={tambon}
                          onChange={(event) => {
                            const nextTambon = event.target.value;
                            setTambon(nextTambon);
                            const matchedArea = areas.find((area) => {
                              return (
                                area.id !== "all" &&
                                area.shortName === nextTambon
                              );
                            });
                            if (matchedArea) {
                              setSelectedArea(matchedArea.id as SubDistrictId);
                            }
                          }}
                          className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm font-medium text-slate-900 focus:border-[#f97316] focus:outline-none"
                        >
                          <option value="">เลือกตำบลของคุณ</option>
                          {areas
                            .filter((area) => {
                              return area.id !== "all";
                            })
                            .map((area) => {
                              return (
                                <option key={area.id} value={area.shortName}>
                                  {area.name}
                                </option>
                              );
                            })}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-email-readonly"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        อีเมลบัญชี (ไม่สามารถเปลี่ยนได้)
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="profile-email-readonly"
                          type="email"
                          value={authUser?.email ?? ""}
                          readOnly
                          disabled
                          className="h-11 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 pl-10 pr-9 text-sm text-slate-500"
                        />
                        <Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>
                        ชื่อ-นามสกุล เบอร์โทร
                        และตำบลจะถูกกรอกให้อัตโนมัติตอนจองคิวหรือสั่งซื้อสินค้า
                      </span>
                    </p>
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#f97316] px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98] disabled:opacity-70"
                    >
                      {isSavingProfile && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      <span>บันทึกการเปลี่ยนแปลง</span>
                      {!isSavingProfile && <Sparkles className="h-4 w-4" />}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: Saved / Bookmarked Listings */}
            {activeTab === "saved" && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-extrabold text-slate-900">
                      ร้านค้าและช่างที่บันทึกไว้
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      รายการที่คุณกดบันทึกไว้เพื่อให้กลับมาติดต่อได้ง่าย
                    </p>
                  </div>
                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#ea580c]">
                    {bookmarkedListings.length} รายการ
                  </span>
                </div>

                {bookmarkedListings.length === 0 && (
                  <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-[#faf9f6] px-4 py-8 text-center">
                    <Bookmark className="mx-auto h-7 w-7 text-slate-400" />
                    <p className="mt-2 text-sm font-bold text-slate-700">
                      ยังไม่มีร้านค้าที่บันทึกไว้
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      กดไอคอนบุ๊กมาร์กในหน้ารายละเอียดช่างหรือร้านค้าเพื่อเก็บไว้ที่นี่
                    </p>
                    <Link
                      href="/"
                      className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white hover:bg-[#0f766e]"
                    >
                      เลือกดูช่างและร้านค้าใน อ.แว้ง
                    </Link>
                  </div>
                )}

                {bookmarkedListings.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {bookmarkedListings.map((item) => {
                      const cat = getCategoryById(item.categoryId);
                      const area = getAreaById(item.areaId);
                      return (
                        <article
                          key={item.id}
                          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-3"
                        >
                          <img
                            src={item.avatarUrl}
                            alt={item.name}
                            className="h-14 w-14 shrink-0 rounded-xl object-cover object-top"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={getShopPath(item)}
                              className="block truncate text-sm font-extrabold text-slate-900 hover:text-[#0d9488]"
                            >
                              {item.name}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {cat.label} • {area.shortName} •{" "}
                              {item.priceUnitLabel} {item.startingPrice}.-
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              toggleBookmarkListing(item.id);
                            }}
                            aria-label="ลบออกจากที่บันทึกไว้"
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: My Orders (Realtime Tracking) */}
            {activeTab === "orders" && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                <CustomerOrdersTab />
              </div>
            )}

            {/* TAB 3: Security & Password */}
            {activeTab === "security" && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#0d9488] ring-1 ring-emerald-200/70">
                      <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[17px] font-extrabold text-slate-900">
                        ความปลอดภัยและรหัสผ่าน
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        ตรวจสอบสถานะความปลอดภัยบัญชีและตั้งค่ารหัสผ่านใหม่ได้ตลอดเวลา
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11.5px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>บัญชีได้รับการป้องกัน</span>
                  </span>
                </div>

                {/* Account Security Summary Strip */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200/80 bg-[#faf8f5] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                      <Mail className="h-3.5 w-3.5 text-[#0d9488]" />
                      <span>อีเมลเข้าสู่ระบบ</span>
                    </div>
                    <p
                      title={userEmailDisplay}
                      className="mt-1.5 truncate text-[13px] font-extrabold text-slate-900"
                    >
                      {userEmailDisplay}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                      ใช้ยืนยันตัวตนหลัก
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-[#faf8f5] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#f97316]" />
                      <span>สิทธิ์บัญชีปัจจุบัน</span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-extrabold text-slate-900">
                      {userRoleLabel}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      จัดการโดยระบบใกล้บ้าน
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-[#faf8f5] p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                      <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                      <span>ระบบรหัสผ่าน</span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-extrabold text-slate-900">
                      Supabase Auth
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      เข้ารหัสปลอดภัยทุกครั้ง
                    </p>
                  </div>
                </div>

                {/* Change Password Form */}
                <form
                  onSubmit={(event) => {
                    void handleSavePassword(event);
                  }}
                  className="mt-5 space-y-4 border-t border-slate-100 pt-5"
                  noValidate
                >
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      เปลี่ยนรหัสผ่านเข้าสู่ระบบ
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      กรอกรหัสผ่านใหม่ที่ต้องการใช้งาน
                      และยืนยันให้ตรงกันทั้งสองช่อง
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-new-password"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        รหัสผ่านใหม่
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="profile-new-password"
                          type={newPasswordType}
                          value={newPassword}
                          onChange={(event) => {
                            setNewPassword(event.target.value);
                          }}
                          placeholder="อย่างน้อย 6 ตัวอักษร"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setShowNewPassword((prev) => {
                              return !prev;
                            });
                          }}
                          aria-label="แสดงหรือซ่อนรหัสผ่านใหม่"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                        >
                          {showNewPassword && <EyeOff className="h-4 w-4" />}
                          {!showNewPassword && <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-confirm-password"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        ยืนยันรหัสผ่านใหม่
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="profile-confirm-password"
                          type={confirmPasswordType}
                          value={confirmPassword}
                          onChange={(event) => {
                            setConfirmPassword(event.target.value);
                          }}
                          placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                          className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setShowConfirmPassword((prev) => {
                              return !prev;
                            });
                          }}
                          aria-label="แสดงหรือซ่อนยืนยันรหัสผ่านใหม่"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                        >
                          {showConfirmPassword && (
                            <EyeOff className="h-4 w-4" />
                          )}
                          {!showConfirmPassword && <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Password Strength & Checklist */}
                  <div className="rounded-2xl border border-slate-200/75 bg-[#faf8f5] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        ระดับความปลอดภัยรหัสผ่าน
                      </span>
                      <span className={passwordStrengthTextClass}>
                        {passwordStrengthLabel}
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      <div className={strengthBar1Class} />
                      <div className={strengthBar2Class} />
                      <div className={strengthBar3Class} />
                    </div>
                    <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div className="flex items-center gap-1.5 text-xs">
                        {hasMinPasswordLength && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                        {!hasMinPasswordLength && (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                        )}
                        <span className="text-slate-700">
                          อย่างน้อย 6 ตัวอักษร
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs">
                        {hasLetterAndNumber && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                        {!hasLetterAndNumber && (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                        )}
                        <span className="text-slate-700">
                          ตัวอักษรผสมตัวเลข
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs">
                        {passwordsMatch && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                        {!passwordsMatch && (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                        )}
                        <span className="text-slate-700">รหัสผ่านตรงกัน</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>
                        แนะนำให้ใช้รหัสผ่านที่ยาวและไม่ซ้ำกับบริการออนไลน์อื่น
                      </span>
                    </p>
                    <button
                      type="submit"
                      disabled={isSavingPassword || !isPasswordFormReady}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                    >
                      {isSavingPassword && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {!isSavingPassword && <ShieldCheck className="h-4 w-4" />}
                      <span>บันทึกรหัสผ่านใหม่</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 4: Preferences & Feed Personalization */}
            {activeTab === "preferences" && (
              <div className="space-y-4">
                {/* Interest Categories Card */}
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#ea580c] ring-1 ring-orange-200/70">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-[17px] font-extrabold text-slate-900">
                          หมวดหมู่ที่คุณสนใจ
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          ระบบใช้ประวัติการเข้าชมเพื่อช่วยจัดอันดับช่างและร้านค้าให้เหมาะกับคุณ
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={clickedCategories.length === 0}
                      onClick={() => {
                        resetCategoryPreferences();
                        showToast(
                          "รีเซ็ตประวัติหมวดหมู่ที่สนใจแล้ว",
                          "success",
                        );
                      }}
                      className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#ea580c] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>รีเซ็ตประวัติ</span>
                    </button>
                  </div>

                  {clickedCategories.length === 0 && (
                    <div className="mt-5 rounded-2xl border border-dashed border-orange-200/90 bg-gradient-to-br from-[#fffaf5] via-white to-[#f0fdf9] p-4 sm:p-5">
                      <div className="text-center">
                        <p className="text-sm font-extrabold text-slate-800">
                          ยังไม่มีประวัติการคลิกหมวดหมู่
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          ลองเลือกสำรวจหมวดหมู่ยอดนิยมใน อ.แว้ง ด้านล่าง
                          เพื่อเริ่มปรับแต่งฟีดให้ตรงใจคุณ
                        </p>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {CATEGORIES.map((category) => {
                          return (
                            <Link
                              key={category.id}
                              href={`/?cat=${category.id}`}
                              className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-3 py-3 text-center shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-sm"
                            >
                              <span
                                className={`flex h-10 w-10 items-center justify-center rounded-xl transition group-hover:scale-105 ${category.bgClass} ${category.textClass}`}
                              >
                                <CategoryIcon
                                  iconKey={category.iconKey}
                                  className="h-5 w-5"
                                />
                              </span>
                              <span className="text-xs font-bold text-slate-800 group-hover:text-[#ea580c]">
                                {category.shortLabel}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {clickedCategories.length > 0 && (
                    <div className="mt-5 space-y-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {clickedCategories.map(([catId, count], index) => {
                          const numericCount = Number(count ?? 0);
                          const percent = Math.max(
                            12,
                            Math.round(
                              (numericCount / maxCategoryClicks) * 100,
                            ),
                          );
                          const cat = getCategoryById(
                            catId as Parameters<typeof getCategoryById>[0],
                          );
                          return (
                            <Link
                              key={catId}
                              href={`/?cat=${cat.id}`}
                              className="group rounded-2xl border border-slate-200/80 bg-[#faf8f5]/80 p-3.5 transition hover:border-orange-200 hover:bg-orange-50/40"
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.bgClass} ${cat.textClass}`}
                                >
                                  <CategoryIcon
                                    iconKey={cat.iconKey}
                                    className="h-5 w-5"
                                  />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-[13px] font-extrabold text-slate-900 group-hover:text-[#ea580c]">
                                      {cat.label}
                                    </p>
                                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-extrabold text-slate-600 ring-1 ring-slate-200/80">
                                      #{index + 1}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                                    เข้าชม {numericCount} ครั้ง
                                  </p>
                                </div>
                              </div>
                              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#f97316] to-[#0d9488] transition-all"
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </Link>
                          );
                        })}
                      </div>

                      {unclickedCategories.length > 0 && (
                        <div className="border-t border-slate-100 pt-4">
                          <p className="mb-2.5 text-xs font-bold text-slate-600">
                            สำรวจหมวดหมู่อื่นเพิ่มเติม
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {unclickedCategories.map((category) => {
                              return (
                                <Link
                                  key={category.id}
                                  href={`/?cat=${category.id}`}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#ea580c]"
                                >
                                  <span className={category.textClass}>
                                    <CategoryIcon
                                      iconKey={category.iconKey}
                                      className="h-3.5 w-3.5"
                                    />
                                  </span>
                                  <span>{category.shortLabel}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Preferred Area Selector Card */}
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#0d9488] ring-1 ring-emerald-200/70">
                      <MapPin className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-slate-900">
                        พื้นที่ประจำของคุณ (อ.แว้ง)
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        เลือกตำบลที่คุณอยู่ประจำ
                        เพื่อให้ระบบแนะนำช่างและร้านค้าใกล้บ้านก่อน
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {areas.map((area) => {
                      const isSelected =
                        state.preferences.selectedArea === area.id;
                      let chipClass =
                        "flex items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-[#f0fdf9]";
                      if (isSelected) {
                        chipClass =
                          "flex items-center justify-between gap-1.5 rounded-xl border border-[#f97316] bg-orange-50 px-3 py-2.5 text-left text-xs font-extrabold text-[#ea580c] ring-1 ring-orange-200";
                      }
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => {
                            setSelectedArea(area.id);
                            showToast("บันทึกพื้นที่ประจำแล้ว", "success");
                          }}
                          className={chipClass}
                        >
                          <span className="truncate">{area.shortName}</span>
                          {isSelected && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#f97316]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Partner Application Status Summary */}
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 ring-1 ring-slate-200/80">
                        <Store className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-[16px] font-extrabold text-slate-900">
                          สถานะร้านค้าทั้งหมดของบัญชีนี้
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          ติดตามสถานะการตรวจสอบร้านค้าหรือบริการที่คุณลงทะเบียนไว้
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      {initialOwnedListings.length} ร้าน
                    </span>
                  </div>

                  {initialOwnedListings.length === 0 && (
                    <div className="mt-4 flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-slate-300 bg-[#faf8f5] px-5 py-5 text-center sm:flex-row sm:text-left">
                      <div className="flex flex-col items-center gap-3 sm:flex-row">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#f97316]">
                          <Store className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-slate-800">
                            คุณยังไม่ได้ลงทะเบียนร้านค้าหรือบริการ
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            เปิดร้านฟรี ไม่มีค่าธรรมเนียม รับงานตรงจากลูกค้าใน
                            อ.แว้ง
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/partner/register"
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#ea580c]"
                      >
                        <span>ลงทะเบียนเปิดร้าน</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}

                  {initialOwnedListings.length > 0 && (
                    <div className="mt-4 space-y-2.5">
                      {initialOwnedListings.map((shop) => {
                        const cat = getCategoryById(shop.categoryId);
                        let statusPillClass =
                          "inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900";
                        let statusText = "รอตรวจสอบ";
                        if (shop.approvalStatus === "approved") {
                          statusPillClass =
                            "inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800";
                          statusText = "อนุมัติแล้ว";
                        } else if (shop.approvalStatus === "rejected") {
                          statusPillClass =
                            "inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800";
                          statusText = "ต้องแก้ไข";
                        }
                        return (
                          <Link
                            key={shop.id}
                            href="/partner/dashboard"
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#faf8f5]/70 px-3.5 py-3 transition hover:border-orange-200 hover:bg-orange-50/40"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <DefaultAvatar
                                src={shop.rawAvatarUrl}
                                alt={shop.name}
                                className="h-10 w-10 shrink-0 rounded-xl border border-white shadow-sm"
                                iconClassName="h-5 w-5"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-extrabold text-slate-900">
                                  {shop.name}
                                </p>
                                <p className="truncate text-[11px] font-medium text-slate-500">
                                  {cat.shortLabel} • {shop.subDistrictShortName}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className={statusPillClass}>
                                {shop.approvalStatus === "approved" && (
                                  <CheckCircle2 className="h-3 w-3" />
                                )}
                                {shop.approvalStatus !== "approved" && (
                                  <Clock className="h-3 w-3" />
                                )}
                                <span>{statusText}</span>
                              </span>
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Community Partner Footer Badge */}
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-[#ecfdf5]/85 px-4 py-3.5">
              <img
                src="/images/klaibaan-logo.png"
                alt="ใกล้บ้าน อ.แว้ง"
                className="h-10 w-10 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="text-[13.5px] font-extrabold text-slate-900">
                  ชุมชนพาร์ทเนอร์ใกล้บ้าน อ.แว้ง
                </p>
                <p className="text-xs text-slate-600">
                  ดินแดนนกเงือก •
                  คุณเป็นส่วนหนึ่งในการขับเคลื่อนเศรษฐกิจชุมชนตำบลแว้ง
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="ยืนยันออกจากระบบ"
        description="คุณต้องการออกจากระบบบัญชีใกล้บ้านใช่หรือไม่?"
        confirmLabel="ออกจากระบบ"
        cancelLabel="ยกเลิก"
        variant="danger"
        isLoading={isSigningOut}
        onCancel={() => {
          setShowLogoutConfirm(false);
        }}
        onConfirm={() => {
          void handleConfirmSignOut();
        }}
      />

      <LoadingOverlay
        isOpen={
          isUploadingAvatar ||
          isSavingProfile ||
          isSavingPassword ||
          isSigningOut
        }
        message={profileLoadingMessage}
      />
    </div>
  );
}
