"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import {
  X,
  Eye,
  Leaf,
  Lock,
  Plus,
  Send,
  Star,
  Link2,
  Phone,
  Clock,
  Check,
  Pencil,
  Camera,
  Loader2,
  Package,
  XCircle,
  Banknote,
  Sparkles,
  Hourglass,
  ImagePlus,
  PhoneCall,
  Lightbulb,
  ArrowRight,
  BadgeCheck,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  MessageSquare,
} from "lucide-react";
import { updatePartnerListingAction } from "@/app/actions/klaibaan";

import { HornbillIcon } from "@/components/ui/HornbillIcon";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { LoadingOverlay } from "@/components/ui/LoadingOverlay";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { HornbillLogoGraphic } from "@/components/ui/WaengGraphicIcons";
import { EditListingModal } from "@/components/partner/EditListingModal";
import { ShopPreviewModal } from "@/components/partner/ShopPreviewModal";
import { ShopCoverPlaceholder } from "@/components/ui/ShopCoverPlaceholder";

import {
  getAreaById,
  getCategoryById,
  formatThaiTimeLabel,
} from "@/lib/format";
import { getShopPath } from "@/lib/username";
import type { PartnerListingRecord } from "@/types/klaibaan";
import { isValidImageFile, uploadPartnerImageFile } from "@/lib/uploadMedia";

const MAX_GALLERY = 5;

interface PartnerDashboardScreenProps {
  initialOwnedListings?: PartnerListingRecord[];
  initialNotice?: string | null;
}

function formatThaiSubmittedLabel(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return "เมื่อสักครู่";
    }
    const dayPart = date.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const timePart = date.toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${dayPart} • ${timePart} น.`;
  } catch {
    return formatThaiTimeLabel(isoString);
  }
}

export function PartnerDashboardScreen({
  initialOwnedListings = [],
  initialNotice = null,
}: PartnerDashboardScreenProps) {
  const router = useRouter();
  const {
    authUser,
    state,
    reviews,
    questions,
    refreshFromSupabase,
    updatePartnerAvailability,
    addOwnerReply,
    showToast,
  } = useKlaiBaan();

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [ownedListings, setOwnedListings] =
    useState<PartnerListingRecord[]>(initialOwnedListings);
  const [selectedListingId, setSelectedListingId] = useState<string>(() => {
    if (initialOwnedListings.length > 0) {
      return initialOwnedListings[0].id;
    }
    return "";
  });
  const [showPendingLimitNotice, setShowPendingLimitNotice] = useState<boolean>(
    initialNotice === "pending_limit",
  );
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isShopLinkCopied, setIsShopLinkCopied] = useState(false);

  function handleCopyShopLink(listing: PartnerListingRecord) {
    if (typeof window === "undefined") {
      return;
    }
    const shareUrl = `${window.location.origin}${getShopPath(listing)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          setIsShopLinkCopied(true);
          showToast("คัดลอกลิงก์ร้านเรียบร้อยแล้ว", "success");
          window.setTimeout(() => {
            setIsShopLinkCopied(false);
          }, 2000);
        })
        .catch(() => {
          showToast("ไม่สามารถคัดลอกลิงก์ได้", "error");
        });
      return;
    }
    showToast(`ลิงก์ร้าน: ${shareUrl}`, "success");
  }

  const hasAnyPendingListing = useMemo(() => {
    return ownedListings.some((item) => {
      return item.approvalStatus === "pending";
    });
  }, [ownedListings]);

  const canAddAnotherShop = !hasAnyPendingListing;
  const isAdminUser = Boolean(authUser && authUser.role === "admin");

  const activeListing = useMemo(() => {
    if (ownedListings.length === 0) {
      return null;
    }
    const found = ownedListings.find((item) => {
      return item.id === selectedListingId;
    });
    if (found) {
      return found;
    }
    return ownedListings[0];
  }, [ownedListings, selectedListingId]);

  const partnerQuestions = useMemo(() => {
    if (!activeListing) {
      return [];
    }
    return questions.filter((question) => {
      return question.listingId === activeListing.id && !question.isHidden;
    });
  }, [activeListing, questions]);

  const partnerReviews = useMemo(() => {
    if (!activeListing) {
      return [];
    }
    return reviews.filter((review) => {
      return review.listingId === activeListing.id && !review.isHidden;
    });
  }, [activeListing, reviews]);

  const latestUnanswered = partnerQuestions.find((question) => {
    return question.reply === null;
  });
  const latestQuestion = latestUnanswered ?? partnerQuestions[0] ?? null;

  let userDisplayName = "บัญชีพาร์ทเนอร์";
  if (authUser) {
    if (authUser.displayName && authUser.displayName.trim().length > 0) {
      userDisplayName = authUser.displayName.trim();
    } else {
      userDisplayName = authUser.email;
    }
  }

  let headerBadgeLabel = "พาร์ทเนอร์";
  let headerBadgeClass =
    "inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10.5px] font-bold text-[#0f766e]";
  if (activeListing) {
    if (activeListing.approvalStatus === "pending") {
      headerBadgeLabel = "รอตรวจสอบ";
      headerBadgeClass =
        "inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800";
    } else if (activeListing.approvalStatus === "approved") {
      headerBadgeLabel = "อนุมัติแล้ว";
      headerBadgeClass =
        "inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700";
    } else if (activeListing.approvalStatus === "rejected") {
      headerBadgeLabel = "ต้องแก้ไข";
      headerBadgeClass =
        "inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold text-rose-700";
    }
  }

  function handleAvailabilityToggle() {
    if (!activeListing || activeListing.approvalStatus !== "approved") {
      return;
    }
    const nextAvailable = !activeListing.isAvailable;
    setOwnedListings((prev) => {
      return prev.map((item) => {
        if (item.id !== activeListing.id) {
          return item;
        }
        return {
          ...item,
          isAvailable: nextAvailable,
          lastActiveAt: new Date().toISOString(),
        };
      });
    });
    updatePartnerAvailability(activeListing.id, nextAvailable);
  }

  function handleOwnerReplySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeListing || !latestQuestion) {
      return;
    }
    const trimmed = replyDraft.trim();
    if (trimmed.length === 0) {
      showToast("กรุณาพิมพ์ข้อความตอบกลับลูกค้า", "warning");
      return;
    }
    addOwnerReply(latestQuestion.id, activeListing.name, trimmed);
    setReplyDraft("");
  }

  async function handleQuickGalleryAdd(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !activeListing) {
      return;
    }
    if (activeListing.galleryUrls.length >= MAX_GALLERY) {
      showToast(`อัปโหลดรูปผลงานได้สูงสุด ${MAX_GALLERY} รูปครับ`, "warning");
      return;
    }
    if (!isValidImageFile(file)) {
      showToast(
        "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 4 MB ต่อรูป",
        "warning",
      );
      return;
    }

    setIsUploadingGallery(true);
    try {
      const uploaded = await uploadPartnerImageFile(file, "gallery");
      if (!uploaded.ok || !uploaded.url) {
        showToast(uploaded.message, "error");
        return;
      }
      const nextGallery = [...activeListing.galleryUrls, uploaded.url].slice(
        0,
        MAX_GALLERY,
      );
      const saveResult = await updatePartnerListingAction({
        listingId: activeListing.id,
        name: activeListing.name,
        mode: activeListing.mode,
        categoryId: activeListing.categoryId,
        subDistrictId: activeListing.areaId,
        phone: activeListing.phone,
        lineId: activeListing.lineId,
        startingPrice: activeListing.startingPrice,
        priceUnitLabel: activeListing.priceUnitLabel,
        deliverySlot: activeListing.deliverySlot,
        description: activeListing.description,
        avatarUrl: activeListing.rawAvatarUrl,
        coverUrl: activeListing.rawCoverUrl,
        galleryUrls: nextGallery,
        resubmit: false,
      });
      if (!saveResult.ok) {
        showToast(saveResult.message, "error");
        return;
      }
      setOwnedListings((prev) => {
        return prev.map((item) => {
          if (item.id !== activeListing.id) {
            return item;
          }
          return {
            ...item,
            galleryUrls: nextGallery,
          };
        });
      });
      showToast("เพิ่มรูปผลงานเรียบร้อยแล้ว", "success");
      void refreshFromSupabase();
    } finally {
      setIsUploadingGallery(false);
    }
  }

  async function handleQuickCoverUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !activeListing) {
      return;
    }
    if (!isValidImageFile(file)) {
      showToast(
        "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 4 MB ต่อรูป",
        "warning",
      );
      return;
    }

    setIsUploadingCover(true);
    try {
      const uploaded = await uploadPartnerImageFile(file, "cover");
      if (!uploaded.ok || !uploaded.url) {
        showToast(uploaded.message, "error");
        return;
      }
      const saveResult = await updatePartnerListingAction({
        listingId: activeListing.id,
        name: activeListing.name,
        mode: activeListing.mode,
        categoryId: activeListing.categoryId,
        subDistrictId: activeListing.areaId,
        phone: activeListing.phone,
        lineId: activeListing.lineId,
        startingPrice: activeListing.startingPrice,
        priceUnitLabel: activeListing.priceUnitLabel,
        deliverySlot: activeListing.deliverySlot,
        description: activeListing.description,
        avatarUrl: activeListing.rawAvatarUrl,
        coverUrl: uploaded.url,
        galleryUrls: activeListing.galleryUrls,
        resubmit: false,
      });
      if (!saveResult.ok) {
        showToast(saveResult.message, "error");
        return;
      }
      setOwnedListings((prev) => {
        return prev.map((item) => {
          if (item.id !== activeListing.id) {
            return item;
          }
          return {
            ...item,
            rawCoverUrl: uploaded.url ?? null,
            coverUrl: uploaded.url ?? "",
          };
        });
      });
      showToast("อัปโหลดรูปปกหน้าร้านเรียบร้อยแล้ว", "success");
      void refreshFromSupabase();
      router.refresh();
    } finally {
      setIsUploadingCover(false);
    }
  }

  function handleListingUpdated(updated: PartnerListingRecord) {
    setOwnedListings((prev) => {
      return prev.map((item) => {
        if (item.id !== updated.id) {
          return item;
        }
        return updated;
      });
    });
    setIsEditOpen(false);
    void refreshFromSupabase();
    router.refresh();
  }

  function renderAddShopCard() {
    if (canAddAnotherShop || isAdminUser) {
      return (
        <div className="rounded-3xl border border-orange-200/90 bg-gradient-to-br from-orange-50 via-white to-amber-50/70 p-4 text-center shadow-[0_6px_20px_rgba(249,115,22,0.08)]">
          <Link
            href="/partner/register"
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มร้านค้า / บริการใหม่</span>
          </Link>
          <p className="mt-2 text-[11.5px] font-medium text-slate-600">
            เปิดเพิ่มได้ไม่จำกัดสำหรับช่างและร้านค้าชุมชน อ.แว้ง
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-3xl border border-dashed border-amber-300/90 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 p-4 text-center">
        <button
          type="button"
          disabled
          className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-200/90 px-4 text-sm font-bold text-slate-400"
        >
          <Lock className="h-4 w-4" />
          <span>+ เพิ่มร้านค้า / บริการใหม่</span>
        </button>
        <p className="mt-2.5 text-[11.5px] font-bold leading-snug text-amber-900">
          สามารถเพิ่มร้านค้าเพิ่มเติมได้ หลังจากร้านแรกผ่านการอนุมัติแล้ว
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
          จำกัด 1 ร้านค้าในระหว่างรอตรวจสอบ
        </p>
      </div>
    );
  }

  function renderShopMetaStrip(item: PartnerListingRecord) {
    let lineText = "ยังไม่ได้ระบุ";
    if (item.lineId.trim().length > 0) {
      lineText = item.lineId.trim();
    }
    return (
      <div className="mt-3.5 grid grid-cols-3 gap-1.5 border-y border-slate-100 py-3">
        <div className="min-w-0 rounded-xl bg-[#faf8f5] px-2 py-2 text-center">
          <p className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-500">
            <Banknote className="h-3 w-3 shrink-0 text-[#f97316]" />
            <span>เริ่มต้น</span>
          </p>
          <p className="mt-0.5 truncate text-[12px] font-extrabold text-slate-900">
            ฿{item.startingPrice.toLocaleString("th-TH")}
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-[#faf8f5] px-2 py-2 text-center">
          <p className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-500">
            <Phone className="h-3 w-3 shrink-0 text-[#0d9488]" />
            <span>โทร</span>
          </p>
          <p className="mt-0.5 truncate text-[11px] font-bold text-slate-800">
            {item.phone}
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-[#faf8f5] px-2 py-2 text-center">
          <p className="flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-500">
            <MessageCircle className="h-3 w-3 shrink-0 text-[#06C755]" />
            <span>LINE</span>
          </p>
          <p className="mt-0.5 truncate text-[11px] font-bold text-slate-800">
            {lineText}
          </p>
        </div>
      </div>
    );
  }

  let activeCategoryLabel = "บริการชุมชน";
  let activeAreaShortName = "ต.แว้ง";
  let dailyViews = 0;
  let dailyCalls = 0;
  let emptyGallerySlots = 4;

  if (activeListing) {
    const cat = getCategoryById(activeListing.categoryId);
    activeCategoryLabel = cat.label;
    const area = getAreaById(activeListing.areaId);
    activeAreaShortName = activeListing.subDistrictShortName || area.shortName;
    const callCounter = state.callCounts[activeListing.id] ?? 0;
    dailyCalls = callCounter;
    dailyViews = Math.max(0, callCounter * 6);
    emptyGallerySlots = Math.max(0, 4 - activeListing.galleryUrls.length);
  }

  const hasUploadedMedia = Boolean(
    activeListing && (activeListing.rawAvatarUrl || activeListing.rawCoverUrl),
  );
  const hasGalleryAndDesc = Boolean(
    activeListing &&
    activeListing.description.trim().length > 0 &&
    activeListing.galleryUrls.length > 0,
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#faf8f5] bg-[radial-gradient(ellipse_at_top_left,_rgba(249,115,22,0.06),_transparent_42%),radial-gradient(ellipse_at_top_right,_rgba(13,148,136,0.07),_transparent_42%)]">
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          void handleQuickGalleryAdd(event);
        }}
        className="hidden"
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          void handleQuickCoverUpload(event);
        }}
        className="hidden"
      />

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-teal-100/90 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md md:hidden">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0d2420] shadow-sm ring-1 ring-emerald-400/35">
            <HornbillLogoGraphic className="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14.5px] font-extrabold leading-tight text-slate-900">
              จัดการหน้าร้าน
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className={headerBadgeClass}>{headerBadgeLabel}</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#ea580c]">
                <HornbillIcon className="h-2.5 w-2.5" />
                <span>อ.แว้ง</span>
              </span>
            </div>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link href="/profile" aria-label="โปรไฟล์สมาชิก">
            <DefaultAvatar
              src={authUser?.avatarUrl ?? activeListing?.rawAvatarUrl}
              alt={userDisplayName}
              className="h-8 w-8 border border-teal-200"
              iconClassName="h-4 w-4"
            />
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 md:px-6 md:py-6">
        {/* Pending Limit Notice Banner */}
        {showPendingLimitNotice && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-950 shadow-sm"
          >
            <Hourglass className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p className="flex-1 text-[13px] font-semibold leading-relaxed sm:text-[13.5px]">
              คุณมีร้านค้าที่กำลังรอแอดมินตรวจสอบอยู่
              กรุณารอการอนุมัติร้านแรกให้เรียบร้อยก่อน
              จึงจะสามารถลงทะเบียนร้านเพิ่มเติมได้ครับ
            </p>
            <button
              type="button"
              onClick={() => {
                setShowPendingLimitNotice(false);
              }}
              aria-label="ปิดการแจ้งเตือน"
              className="rounded-lg p-1 text-amber-700 transition hover:bg-amber-200/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Shop Switcher (when partner owns more than 1 listing) */}
        {ownedListings.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">
              เลือกร้านค้า ({ownedListings.length}):
            </span>
            {ownedListings.map((item) => {
              const isSelected = activeListing?.id === item.id;
              let chipClass =
                "inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-300";
              if (isSelected) {
                chipClass =
                  "inline-flex items-center gap-2 rounded-full border border-[#f97316] bg-[#f97316] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm";
              }
              let statusLabel = "รอตรวจ";
              let statusDotClass = "h-2 w-2 rounded-full bg-amber-400";
              if (item.approvalStatus === "approved") {
                statusLabel = "อนุมัติ";
                statusDotClass = "h-2 w-2 rounded-full bg-emerald-400";
              } else if (item.approvalStatus === "rejected") {
                statusLabel = "แก้ไข";
                statusDotClass = "h-2 w-2 rounded-full bg-rose-400";
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedListingId(item.id);
                  }}
                  className={chipClass}
                >
                  <span className={statusDotClass} />
                  <span className="max-w-[180px] truncate">{item.name}</span>
                  <span className="text-[10.5px] opacity-85">
                    ({statusLabel})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Breadcrumb & Page Title */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="เส้นทางหน้า"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
          >
            <Link href="/" className="hover:text-[#0d9488]">
              หน้าแรก
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-bold text-slate-800">แดชบอร์ดพาร์ทเนอร์</span>
          </nav>
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-white/85 px-3 py-1 text-[11.5px] font-bold text-emerald-800 shadow-xs sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-[#f97316]" />
            <span>สวัสดีครับ {userDisplayName}</span>
          </span>
        </div>

        {/* STATE 1: Empty State (No Listings Yet) */}
        {!activeListing && (
          <section className="mx-auto max-w-2xl py-4 sm:py-8">
            <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-[0_14px_45px_rgba(15,23,42,0.07)]">
              <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-teal-700 to-[#f97316] px-6 py-9 text-center text-white sm:px-10">
                <Leaf
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-5 -left-4 h-28 w-28 -rotate-12 text-emerald-950/20"
                />
                <Leaf
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-4 right-8 h-24 w-24 rotate-45 text-amber-200/20"
                />
                <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/95 p-2 shadow-lg ring-4 ring-white/25">
                  <img
                    src="/images/klaibaan-logo.png"
                    alt="ใกล้บ้าน อ.แว้ง"
                    className="h-full w-full object-contain"
                  />
                </div>
                <h1 className="relative mt-5 text-[22px] font-extrabold tracking-tight sm:text-[26px]">
                  ยินดีต้อนรับสู่ระบบจัดการร้านค้า ใกล้บ้าน
                </h1>
                <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/90">
                  เริ่มต้นลงทะเบียนช่างฝีมือหรือร้านค้าชุมชนใน อ.แว้ง
                  เพื่อให้ลูกค้าใกล้บ้านติดต่อหาคุณได้โดยตรง
                </p>
              </div>

              <div className="p-6 sm:p-8">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-3 text-center">
                    <p className="text-xs font-extrabold text-emerald-800">
                      ฟรี 0% ค่าธรรมเนียม
                    </p>
                    <p className="mt-0.5 text-[11px] text-emerald-700/80">
                      เปิดร้านไม่เสียค่าใช้จ่าย
                    </p>
                  </div>
                  <div className="rounded-2xl border border-orange-200/70 bg-orange-50/70 px-3 py-3 text-center">
                    <p className="text-xs font-extrabold text-[#ea580c]">
                      ลูกค้าติดต่อตรง
                    </p>
                    <p className="mt-0.5 text-[11px] text-orange-800/80">
                      โทรหรือแชท LINE ได้ทันที
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-200/70 bg-amber-50/70 px-3 py-3 text-center">
                    <p className="text-xs font-extrabold text-amber-900">
                      จัดการคิว 24 ชม.
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-800/80">
                      สลับว่าง/พักรับงานได้เอง
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link
                    href="/partner/register"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-6 text-[15px] font-extrabold text-white shadow-sm transition hover:opacity-95"
                  >
                    <span>ลงทะเบียนเปิดร้าน / รับงาน</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    กลับหน้าแรกชุมชน
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STATE 2: Pending Approval */}
        {activeListing && activeListing.approvalStatus === "pending" && (
          <div className="space-y-5">
            {/* Vibrant Amber Pending Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#f59e0b] via-[#fb923c] to-[#f97316] p-5 text-white shadow-[0_10px_30px_rgba(249,115,22,0.22)] sm:p-6">
              <Leaf
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-6 -right-4 h-36 w-36 -rotate-12 text-white/15"
              />
              <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/95 p-1.5 shadow-md">
                    <img
                      src="/images/klaibaan-logo.png"
                      alt="ใกล้บ้าน อ.แว้ง"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                      <Hourglass className="h-3 w-3" />
                      <span>กำลังตรวจสอบภายใน 24 ชม.</span>
                    </span>
                    <h1 className="mt-1 text-[19px] font-extrabold leading-snug sm:text-[22px]">
                      ร้าน &ldquo;{activeListing.name}&rdquo;
                      กำลังรอแอดมินตรวจสอบ
                    </h1>
                    <p className="mt-0.5 text-xs font-medium text-white/90 sm:text-[13px]">
                      ทีมงานใกล้บ้าน อ.แว้ง กำลังตรวจข้อมูลและรูปผลงาน
                      คุณยังแก้ไขรายละเอียดได้ตลอดเวลา
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditOpen(true);
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#ea580c] shadow-sm transition hover:bg-orange-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>แก้ไขข้อมูล</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPreviewOpen(true);
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/40 bg-white/15 px-4 text-xs font-extrabold text-white backdrop-blur-xs transition hover:bg-white/25"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>ดูตัวอย่าง</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Top 3-Step Connected Progress Timeline */}
            <section className="rounded-3xl border border-amber-200/80 bg-white p-4 shadow-[0_6px_24px_rgba(15,23,42,0.04)] sm:p-5">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
                <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[16%] right-[50%] top-3.5 hidden h-0.5 bg-[#0d9488] sm:block"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[50%] right-[16%] top-3.5 hidden border-t-2 border-dashed border-slate-300 sm:block"
                  />

                  <div className="relative flex items-start gap-2.5 sm:flex-col sm:items-center sm:text-center">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white shadow-sm ring-4 ring-[#ecfdf5] sm:mt-0">
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-[#0f766e]">
                        1. ส่งข้อมูลสมัคร
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-700">
                        เสร็จสมบูรณ์
                      </p>
                      <p
                        suppressHydrationWarning
                        className="mt-0.5 text-[10.5px] text-slate-500"
                      >
                        {formatThaiSubmittedLabel(activeListing.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="relative flex items-start gap-2.5 sm:flex-col sm:items-center sm:text-center">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f97316] text-white shadow-sm ring-4 ring-orange-100 sm:mt-0">
                      <Hourglass className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-[#ea580c]">
                        2. แอดมินตรวจสอบ
                      </p>
                      <p className="text-[11px] font-semibold text-amber-700">
                        กำลังดำเนินการ
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">
                        ตรวจข้อมูลและรูปผลงาน
                      </p>
                    </div>
                  </div>

                  <div className="relative flex items-start gap-2.5 sm:flex-col sm:items-center sm:text-center">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500 ring-4 ring-slate-100 sm:mt-0">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-slate-500">
                        3. อนุมัติ &amp; เปิดรับงาน
                      </p>
                      <p className="text-[11px] text-slate-400">
                        เมื่อผ่านการตรวจ
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-400">
                        แจ้งเตือนผ่านระบบทันที
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/70 px-4 py-3.5 lg:col-span-4">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-extrabold text-amber-950">
                    <Sparkles className="h-3.5 w-3.5 text-[#f97316]" />
                    <span>ขั้นตอนต่อไป</span>
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-amber-900/85">
                    เมื่อแอดมินอนุมัติแล้ว ระบบจะปลดล็อกปุ่ม
                    &ldquo;เปิดรับงาน&rdquo; และสถิติลูกค้าให้โดยอัตโนมัติ
                  </p>
                </div>
              </div>
            </section>

            {/* 2-Column Main Pending Grid */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Shop Card + Locked Add Shop Card */}
              <div className="space-y-4 lg:col-span-4">
                <article className="overflow-hidden rounded-3xl border border-amber-200/70 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
                  <div className="relative h-[178px] w-full overflow-hidden bg-gradient-to-br from-amber-200 via-orange-100 to-teal-100">
                    {activeListing.rawCoverUrl && (
                      <img
                        src={activeListing.rawCoverUrl}
                        alt={activeListing.name}
                        className="h-full w-full object-cover object-center"
                      />
                    )}
                    {!activeListing.rawCoverUrl && (
                      <ShopCoverPlaceholder
                        isMarket={activeListing.mode === "market"}
                        compact={true}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-900/10 to-transparent" />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100/95 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 shadow-sm backdrop-blur-xs">
                      <Hourglass className="h-3 w-3 text-amber-600" />
                      <span>รอตรวจสอบ</span>
                    </span>
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => {
                        coverInputRef.current?.click();
                      }}
                      className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/40 bg-slate-950/60 px-3 text-[11px] font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-slate-950/80 disabled:opacity-60"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {activeListing.rawCoverUrl && <span>เปลี่ยนรูปปก</span>}
                      {!activeListing.rawCoverUrl && <span>อัปโหลดรูปปก</span>}
                    </button>
                  </div>

                  <div className="relative px-5 pb-5 pt-11">
                    <div className="absolute -top-9 left-5">
                      <DefaultAvatar
                        src={activeListing.rawAvatarUrl}
                        alt={activeListing.name}
                        className="h-[76px] w-[76px] border-4 border-white shadow-md ring-2 ring-amber-200"
                        iconClassName="h-8 w-8"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-white shadow-sm"
                      >
                        <Clock className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <h2 className="text-[19px] font-extrabold leading-snug text-slate-900">
                      {activeListing.name}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {activeCategoryLabel} • {activeAreaShortName} (อ.แว้ง)
                    </p>

                    {renderShopMetaStrip(activeListing)}

                    {/* Locked Toggle Switch */}
                    <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-amber-900">
                        <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span className="truncate">
                          ยังไม่เปิดรับงาน (รออนุมัติ)
                        </span>
                      </div>
                      <div
                        aria-disabled="true"
                        className="relative h-6 w-11 shrink-0 cursor-not-allowed rounded-full bg-slate-300"
                      >
                        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm" />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditOpen(true);
                        }}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-2.5 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>แก้ไขข้อมูล</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPreviewOpen(true);
                        }}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50/70 px-2.5 text-xs font-extrabold text-[#ea580c] transition hover:bg-orange-100/70"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>ดูตัวอย่างหน้าร้าน</span>
                      </button>
                    </div>
                  </div>
                </article>

                {renderAddShopCard()}
              </div>

              {/* Right Column: Checklist + Gallery + Contact Admin */}
              <div className="space-y-4 lg:col-span-8">
                <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#0d9488] ring-1 ring-emerald-200/70">
                      <BadgeCheck className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-slate-900">
                        ความคืบหน้าการตรวจสอบ (Verification Checklist)
                      </h2>
                      <p className="text-xs text-slate-500">
                        แอดมินตรวจสอบข้อมูลทีละหัวข้อเพื่อความมั่นใจของชุมชน
                        อ.แว้ง
                      </p>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2.5">
                    <li className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/45 px-3.5 py-3">
                      <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-bold text-slate-800">
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                        <span className="truncate">
                          1. ข้อมูลผู้สมัครและเบอร์ติดต่อ ({activeListing.phone}
                          )
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <Check className="h-3 w-3" strokeWidth={3} />
                        <span>ตรวจสอบแล้ว</span>
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/45 px-3.5 py-3">
                      <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-bold text-slate-800">
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                        <span className="truncate">
                          2. หมวดหมู่และพื้นที่บริการ ({activeAreaShortName})
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <Check className="h-3 w-3" strokeWidth={3} />
                        <span>ตรวจสอบแล้ว</span>
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/45 px-3.5 py-3">
                      <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-bold text-slate-800">
                        <Hourglass className="h-4 w-4 shrink-0 text-amber-600" />
                        <span className="truncate">
                          3. รูปภาพโปรไฟล์และภาพปก
                        </span>
                      </span>
                      {hasUploadedMedia && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                          <span>กำลังพิจารณา</span>
                        </span>
                      )}
                      {!hasUploadedMedia && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
                          <span>ใช้รูปเริ่มต้น</span>
                        </span>
                      )}
                    </li>
                    <li className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/45 px-3.5 py-3">
                      <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-bold text-slate-800">
                        <Hourglass className="h-4 w-4 shrink-0 text-amber-600" />
                        <span className="truncate">
                          4. ภาพผลงานและรายละเอียดงาน
                        </span>
                      </span>
                      {hasGalleryAndDesc && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                          <span>กำลังพิจารณา</span>
                        </span>
                      )}
                      {!hasGalleryAndDesc && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                          <span>กำลังตรวจสอบ</span>
                        </span>
                      )}
                    </li>
                  </ul>

                  <p className="mt-3.5 flex items-start gap-2 rounded-2xl bg-[#faf8f5] px-3.5 py-2.5 text-xs font-medium text-slate-600">
                    <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span>
                      ระหว่างรอตรวจสอบ คุณสามารถกด &ldquo;แก้ไขข้อมูล&rdquo;
                      หรือเพิ่มรูปผลงานเพื่อให้ลูกค้าตัดสินใจได้ง่ายขึ้นครับ
                    </span>
                  </p>
                </section>

                <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#ea580c] ring-1 ring-orange-200/70">
                        <ImagePlus className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-[15.5px] font-extrabold text-slate-900">
                          รูปผลงานและหน้าร้าน
                        </h2>
                        <p className="text-xs text-slate-500">
                          แนบแล้ว {activeListing.galleryUrls.length}/
                          {MAX_GALLERY} รูป
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isUploadingGallery}
                      onClick={() => {
                        setIsEditOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#ea580c] transition hover:bg-orange-100"
                    >
                      <span>จัดการรูปภาพ</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                    {activeListing.galleryUrls.map((url, index) => {
                      return (
                        <div
                          key={`${url.slice(0, 24)}-${index}`}
                          className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs"
                        >
                          <img
                            src={url}
                            alt={`รูปผลงานที่ ${index + 1}`}
                            className="h-full w-full object-cover transition hover:scale-105"
                          />
                        </div>
                      );
                    })}
                    {Array.from({ length: emptyGallerySlots }).map(
                      (_unused, idx) => {
                        return (
                          <button
                            key={`slot-${idx}`}
                            type="button"
                            disabled={isUploadingGallery}
                            onClick={() => {
                              galleryInputRef.current?.click();
                            }}
                            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-orange-200/80 bg-[#fffaf5] text-[#ea580c]/70 transition hover:border-[#f97316] hover:bg-orange-50 hover:text-[#ea580c] disabled:opacity-60"
                            aria-label="เพิ่มรูปผลงาน"
                          >
                            {isUploadingGallery && idx === 0 && (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            )}
                            {!(isUploadingGallery && idx === 0) && (
                              <Plus className="h-5 w-5" />
                            )}
                            <span className="text-[10px] font-bold">
                              เพิ่มรูป
                            </span>
                          </button>
                        );
                      },
                    )}
                  </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-[#ecfdf5] via-white to-orange-50/60 px-4 py-3.5 text-xs font-medium text-[#0f766e]">
                  <div className="flex items-center gap-2.5">
                    <PhoneCall className="h-4 w-4 shrink-0 text-[#0d9488]" />
                    <span>
                      มีข้อสงสัยหรือต้องการเร่งตรวจ? ติดต่อแอดมินแว้ง{" "}
                      <strong className="font-extrabold">
                        LINE: @klaibaan
                      </strong>{" "}
                      หรือโทร{" "}
                      <strong className="font-extrabold">073-xxx-xxx</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STATE 3: Approved */}
        {activeListing && activeListing.approvalStatus === "approved" && (
          <div className="space-y-5">
            {/* Vibrant Hala-Bala Approved Hero Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-700 to-amber-500/90 p-5 text-white shadow-[0_12px_32px_rgba(13,148,136,0.22)] sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-10 -top-12 h-44 w-44 rounded-full bg-emerald-300/20 blur-2xl"
              />
              <Leaf
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-6 -right-4 h-36 w-36 -rotate-12 text-white/15"
              />
              <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/95 p-1.5 shadow-md">
                    <img
                      src="/images/klaibaan-logo.png"
                      alt="ใกล้บ้าน อ.แว้ง"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                        <BadgeCheck className="h-3.5 w-3.5 text-emerald-200" />
                        <span>อนุมัติแล้ว • พาร์ทเนอร์ยืนยันตัวตน</span>
                      </span>
                      {activeListing.isAvailable && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/30 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <span className="h-2 w-2 rounded-full bg-emerald-300" />
                          <span>เปิดรับงานอยู่</span>
                        </span>
                      )}
                      {!activeListing.isAvailable && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/40 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <span className="h-2 w-2 rounded-full bg-rose-200" />
                          <span>พักรับงานชั่วคราว</span>
                        </span>
                      )}
                    </div>
                    <h1 className="mt-1.5 text-[19px] font-extrabold leading-snug sm:text-[23px]">
                      ร้านค้า &ldquo;{activeListing.name}&rdquo;
                      ออนไลน์พร้อมรับงานแล้ว
                    </h1>
                    <p className="mt-0.5 text-xs font-medium text-white/90 sm:text-[13px]">
                      จัดการสถานะคิวงาน สถิติลูกค้า และตอบคำถามได้ครบในหน้าเดียว
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    href="/partner/dashboard/orders"
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 sm:text-[13px]"
                  >
                    <Package className="h-4 w-4" />
                    <span>ออเดอร์เข้า</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      handleCopyShopLink(activeListing);
                    }}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/40 bg-white/15 px-3.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/25 sm:text-[13px]"
                  >
                    {isShopLinkCopied && <Check className="h-4 w-4" />}
                    {!isShopLinkCopied && <Link2 className="h-4 w-4" />}
                    {isShopLinkCopied && <span>คัดลอกแล้ว</span>}
                    {!isShopLinkCopied && <span>คัดลอกลิงก์ร้าน</span>}
                  </button>
                  <Link
                    href={getShopPath(activeListing)}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-[#0f766e] shadow-sm transition hover:bg-emerald-50 sm:text-[13px]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>ดูหน้าร้านจริง</span>
                  </Link>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Shop Card + Toggle + Add Shop */}
              <div className="space-y-4 lg:col-span-4">
                <article className="overflow-hidden rounded-3xl border border-emerald-200/70 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
                  <div className="relative h-[178px] w-full overflow-hidden bg-gradient-to-br from-emerald-200 via-teal-100 to-amber-100">
                    {activeListing.rawCoverUrl && (
                      <img
                        src={activeListing.rawCoverUrl}
                        alt={activeListing.name}
                        className="h-full w-full object-cover object-center"
                      />
                    )}
                    {!activeListing.rawCoverUrl && (
                      <ShopCoverPlaceholder
                        isMarket={activeListing.mode === "market"}
                        compact={true}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-900/10 to-transparent" />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 shadow-sm backdrop-blur-xs">
                      <Check className="h-3 w-3" strokeWidth={3} />
                      <span>อนุมัติแล้ว</span>
                    </span>
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => {
                        coverInputRef.current?.click();
                      }}
                      className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/40 bg-slate-950/60 px-3 text-[11px] font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-slate-950/80 disabled:opacity-60"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {activeListing.rawCoverUrl && <span>เปลี่ยนรูปปก</span>}
                      {!activeListing.rawCoverUrl && <span>อัปโหลดรูปปก</span>}
                    </button>
                  </div>

                  <div className="relative px-5 pb-5 pt-11">
                    <div className="absolute -top-9 left-5">
                      <DefaultAvatar
                        src={activeListing.rawAvatarUrl}
                        alt={activeListing.name}
                        className="h-[76px] w-[76px] border-4 border-white shadow-md ring-2 ring-emerald-200"
                        iconClassName="h-8 w-8"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#0d9488] text-white shadow-sm"
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <h2 className="text-[19px] font-extrabold leading-snug text-slate-900">
                      {activeListing.name}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {activeCategoryLabel} • {activeAreaShortName} (อ.แว้ง)
                    </p>

                    {renderShopMetaStrip(activeListing)}

                    {/* Interactive Availability Toggle */}
                    <div
                      className={(() => {
                        if (activeListing.isAvailable) {
                          return "mt-3.5 flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3";
                        }
                        return "mt-3.5 flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 px-3.5 py-3";
                      })()}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500">
                          สถานะรับงานวันนี้
                        </p>
                        {activeListing.isAvailable && (
                          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-emerald-700">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                            <span>ว่าง • พร้อมรับงาน</span>
                          </p>
                        )}
                        {!activeListing.isAvailable && (
                          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-rose-600">
                            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                            <span>พักรับงาน</span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={activeListing.isAvailable}
                        aria-label="สลับสถานะรับงานวันนี้"
                        onClick={() => {
                          handleAvailabilityToggle();
                        }}
                        className={(() => {
                          if (activeListing.isAvailable) {
                            return "relative h-7 w-12 shrink-0 rounded-full bg-[#0d9488] shadow-inner transition";
                          }
                          return "relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition";
                        })()}
                      >
                        <span
                          className={(() => {
                            if (activeListing.isAvailable) {
                              return "absolute left-[22px] top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all";
                            }
                            return "absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all";
                          })()}
                        />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditOpen(true);
                        }}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-2.5 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>แก้ไขข้อมูลร้าน</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPreviewOpen(true);
                        }}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-[#ecfdf5] px-2.5 text-xs font-extrabold text-[#0f766e] transition hover:bg-teal-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>ดูตัวอย่าง</span>
                      </button>
                    </div>
                  </div>
                </article>

                {renderAddShopCard()}
              </div>

              {/* Right Column: KPIs + Q&A + Gallery + Recent Reviews */}
              <div className="space-y-4 lg:col-span-8">
                {/* 3 Vibrant KPI Stat Cards */}
                <section className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                  <div className="relative overflow-hidden rounded-3xl border border-teal-200/70 bg-gradient-to-br from-[#ecfdf5] via-white to-white p-3.5 shadow-[0_6px_22px_rgba(13,148,136,0.08)] sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="whitespace-nowrap text-[11px] font-bold text-teal-800 sm:text-xs">
                        เข้าชมวันนี้
                      </p>
                      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-[#0d9488] sm:flex">
                        <Eye className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <p className="text-[24px] font-extrabold leading-none text-slate-900 sm:text-[28px]">
                        {dailyViews}
                      </p>
                      <span className="text-[11px] font-semibold text-slate-500">
                        ครั้ง
                      </span>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-3xl border border-orange-200/70 bg-gradient-to-br from-orange-50 via-white to-white p-3.5 shadow-[0_6px_22px_rgba(249,115,22,0.08)] sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="whitespace-nowrap text-[11px] font-bold text-[#c2410c] sm:text-xs">
                        โทรติดต่อ
                      </p>
                      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-[#f97316] sm:flex">
                        <Phone className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <p className="text-[24px] font-extrabold leading-none text-slate-900 sm:text-[28px]">
                        {dailyCalls}
                      </p>
                      <span className="text-[11px] font-semibold text-slate-500">
                        ครั้ง
                      </span>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-white p-3.5 shadow-[0_6px_22px_rgba(245,158,11,0.09)] sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="whitespace-nowrap text-[11px] font-bold text-amber-800 sm:text-xs">
                        รีวิวเฉลี่ย
                      </p>
                      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-500 sm:flex">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <p className="text-[24px] font-extrabold leading-none text-slate-900 sm:text-[28px]">
                        {activeListing.ratingAvg.toFixed(1)}
                      </p>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {activeListing.reviewCount} รีวิว
                      </span>
                    </div>
                  </div>
                </section>

                {/* Customer Q&A Section */}
                <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#0d9488] ring-1 ring-emerald-200/70">
                        <MessageSquare className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-[15.5px] font-extrabold text-slate-900">
                          คำถามจากลูกค้า (Q&amp;A)
                        </h2>
                        <p className="text-xs text-slate-500">
                          ตอบกลับได้ไว
                          ช่วยให้ลูกค้ามั่นใจและตัดสินใจติดต่อเร็วขึ้น
                        </p>
                      </div>
                    </div>
                    {latestUnanswered && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                        รอตอบกลับ
                      </span>
                    )}
                  </div>

                  {!latestQuestion && (
                    <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-[#faf8f5] px-4 py-6 text-center">
                      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs">
                        <MessageSquare className="h-5 w-5" />
                      </span>
                      <p className="mt-2.5 text-xs font-bold text-slate-700">
                        ยังไม่มีคำถามจากลูกค้าในขณะนี้
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        เมื่อลูกค้าสอบถามผ่านหน้าร้าน
                        ข้อความจะแสดงให้ตอบกลับที่นี่
                      </p>
                    </div>
                  )}

                  {latestQuestion && (
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl border border-slate-200 bg-[#faf8f5] p-4">
                        <p className="text-xs font-bold text-slate-900">
                          {latestQuestion.authorName}
                        </p>
                        <p className="mt-1 text-sm text-slate-700">
                          {latestQuestion.message}
                        </p>
                        {latestQuestion.reply && (
                          <div className="mt-3 rounded-xl border border-teal-200 bg-[#ecfdf5]/80 px-3 py-2 text-xs text-slate-800">
                            <span className="mr-1.5 rounded bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                              เจ้าของร้าน/ช่าง
                            </span>
                            <span>{latestQuestion.reply.message}</span>
                          </div>
                        )}
                      </div>

                      {!latestQuestion.reply && (
                        <form
                          onSubmit={(event) => {
                            handleOwnerReplySubmit(event);
                          }}
                          className="flex flex-col gap-2 sm:flex-row"
                        >
                          <input
                            type="text"
                            value={replyDraft}
                            onChange={(event) => {
                              setReplyDraft(event.target.value);
                            }}
                            placeholder="พิมพ์ข้อความเพื่อตอบกลับลูกค้า..."
                            className="h-10 flex-1 rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-teal-500/15"
                          />
                          <button
                            type="submit"
                            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-4 text-xs font-bold text-white transition hover:bg-[#0f766e]"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>ตอบกลับลูกค้า</span>
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </section>

                {/* Gallery Management Section */}
                <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#ea580c] ring-1 ring-orange-200/70">
                        <ImagePlus className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-[15.5px] font-extrabold text-slate-900">
                          รูปผลงานและหน้าร้าน
                        </h2>
                        <p className="text-xs text-slate-500">
                          แนบแล้ว {activeListing.galleryUrls.length}/
                          {MAX_GALLERY} รูป
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isUploadingGallery}
                      onClick={() => {
                        setIsEditOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-[#ecfdf5] px-3 py-1.5 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100"
                    >
                      <span>จัดการทั้งหมด</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {activeListing.galleryUrls.map((url, index) => {
                      return (
                        <div
                          key={`${url.slice(0, 24)}-${index}`}
                          className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs"
                        >
                          <img
                            src={url}
                            alt={`รูปผลงานที่ ${index + 1}`}
                            className="h-full w-full object-cover transition hover:scale-105"
                          />
                        </div>
                      );
                    })}
                    {activeListing.galleryUrls.length < MAX_GALLERY && (
                      <button
                        type="button"
                        disabled={isUploadingGallery}
                        onClick={() => {
                          galleryInputRef.current?.click();
                        }}
                        className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-teal-200 bg-[#f0fdf9] text-[#0d9488] transition hover:border-[#0d9488] hover:bg-teal-50 disabled:opacity-60"
                      >
                        {isUploadingGallery && (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        )}
                        {!isUploadingGallery && <Plus className="h-5 w-5" />}
                        <span className="text-[10.5px] font-bold">
                          เพิ่มรูป
                        </span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Recent Reviews */}
                {partnerReviews.length > 0 && (
                  <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 ring-1 ring-amber-200/70">
                        <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                      </span>
                      <div>
                        <h2 className="text-[15.5px] font-extrabold text-slate-900">
                          รีวิวล่าสุดจากลูกค้า ({partnerReviews.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          เสียงตอบรับจริงจากเพื่อนบ้านใน อ.แว้ง
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {partnerReviews.slice(0, 3).map((review) => {
                        return (
                          <div
                            key={review.id}
                            className="rounded-2xl border border-slate-200/70 bg-[#faf8f5] p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-extrabold text-slate-900">
                                {review.authorName}
                              </p>
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                <span>{review.rating}.0</span>
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                              {review.comment}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STATE 4: Rejected */}
        {activeListing && activeListing.approvalStatus === "rejected" && (
          <div className="space-y-5">
            {/* Rose-to-Orange Action Hero Banner */}
            <div
              role="alert"
              className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#e11d48] via-[#f43f5e] to-[#f97316] p-5 text-white shadow-[0_10px_28px_rgba(225,29,72,0.22)] sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                    <XCircle className="h-6 w-6 text-white" />
                  </span>
                  <div className="space-y-1">
                    <h1 className="text-[18px] font-extrabold text-white sm:text-[20px]">
                      ข้อมูลไม่ผ่านการอนุมัติ
                    </h1>
                    <p className="text-[13px] font-medium leading-relaxed text-white/95">
                      {activeListing.rejectionReason ??
                        "กรุณาตรวจสอบและแก้ไขข้อมูลให้ครบถ้วน"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditOpen(true);
                  }}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-extrabold text-rose-700 shadow-sm transition hover:bg-rose-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>แก้ไขและส่งใหม่</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 lg:col-span-4">
                <article className="overflow-hidden rounded-3xl border border-rose-200 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
                  <div className="relative h-[178px] w-full overflow-hidden bg-slate-200">
                    {activeListing.rawCoverUrl && (
                      <img
                        src={activeListing.rawCoverUrl}
                        alt={activeListing.name}
                        className="h-full w-full object-cover object-center"
                      />
                    )}
                    {!activeListing.rawCoverUrl && (
                      <ShopCoverPlaceholder
                        isMarket={activeListing.mode === "market"}
                        compact={true}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-900/10 to-transparent" />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50/95 px-2.5 py-1 text-[11px] font-extrabold text-rose-700 shadow-sm">
                      <AlertCircle className="h-3 w-3" />
                      <span>ต้องแก้ไข</span>
                    </span>
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => {
                        coverInputRef.current?.click();
                      }}
                      className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/40 bg-slate-950/60 px-3 text-[11px] font-bold text-white shadow-sm backdrop-blur-xs transition hover:bg-slate-950/80 disabled:opacity-60"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {activeListing.rawCoverUrl && <span>เปลี่ยนรูปปก</span>}
                      {!activeListing.rawCoverUrl && <span>อัปโหลดรูปปก</span>}
                    </button>
                  </div>

                  <div className="relative px-5 pb-5 pt-11">
                    <div className="absolute -top-9 left-5">
                      <DefaultAvatar
                        src={activeListing.rawAvatarUrl}
                        alt={activeListing.name}
                        className="h-[76px] w-[76px] border-4 border-white shadow-md ring-2 ring-rose-200"
                        iconClassName="h-8 w-8"
                      />
                    </div>

                    <h2 className="text-[19px] font-extrabold text-slate-900">
                      {activeListing.name}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {activeCategoryLabel} • {activeAreaShortName} (อ.แว้ง)
                    </p>

                    {renderShopMetaStrip(activeListing)}

                    <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl border border-rose-200/70 bg-rose-50/50 px-3.5 py-2.5 text-xs font-bold text-rose-800">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-rose-500" />
                        <span>ยังไม่เปิดรับงาน</span>
                      </span>
                      <div className="relative h-6 w-11 rounded-full bg-slate-300">
                        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm" />
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditOpen(true);
                        }}
                        className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>แก้ไขข้อมูลและส่งตรวจสอบใหม่</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPreviewOpen(true);
                        }}
                        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>ดูตัวอย่างหน้าร้าน</span>
                      </button>
                    </div>
                  </div>
                </article>

                {renderAddShopCard()}
              </div>

              <div className="space-y-4 lg:col-span-8">
                <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)] sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/70">
                      <AlertCircle className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[16px] font-extrabold text-slate-900">
                        สิ่งที่ควรตรวจสอบก่อนส่งใหม่
                      </h2>
                      <p className="text-xs text-slate-500">
                        แก้ไขให้ครบถ้วนแล้วกดส่ง
                        ระบบจะนำกลับเข้าคิวรอแอดมินตรวจสอบทันที
                      </p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-[13px] text-slate-700">
                    <li className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/40 px-3.5 py-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                      <span>
                        ชื่อร้าน/ชื่อช่างชัดเจน ตรงกับบริการจริงใน อ.แว้ง
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/40 px-3.5 py-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                      <span>เบอร์โทรศัพท์ติดต่อได้จริงและครบ 9–10 หลัก</span>
                    </li>
                    <li className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/40 px-3.5 py-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                      <span>
                        รูปโปรไฟล์ รูปปก และรูปผลงานคมชัด
                        ไม่มีข้อความชวนเข้าใจผิด
                      </span>
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditOpen(true);
                    }}
                    className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-5 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95"
                  >
                    <Pencil className="h-4 w-4" />
                    <span>แก้ไขข้อมูลและส่งตรวจสอบใหม่</span>
                  </button>
                </section>
              </div>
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
              ขอบคุณที่เป็นส่วนหนึ่งในการขับเคลื่อนเศรษฐกิจชุมชนอำเภอแว้ง
            </p>
          </div>
        </div>
      </main>

      {/* Modals */}
      {activeListing && (
        <ShopPreviewModal
          isOpen={isPreviewOpen}
          mode={activeListing.mode}
          name={activeListing.name}
          categoryLabel={activeCategoryLabel}
          subDistrictShortName={activeAreaShortName}
          startingPrice={activeListing.startingPrice}
          phone={activeListing.phone}
          lineId={activeListing.lineId}
          otherContact=""
          deliverySlot={activeListing.deliverySlot ?? "รอบส่ง 16:30 น."}
          description={activeListing.description}
          avatarPhoto={activeListing.rawAvatarUrl}
          coverPhoto={activeListing.rawCoverUrl}
          photos={activeListing.galleryUrls}
          isFormComplete={true}
          isSubmitting={false}
          previewOnly={true}
          onClose={() => {
            setIsPreviewOpen(false);
          }}
          onConfirmSubmit={() => {
            setIsPreviewOpen(false);
          }}
        />
      )}

      {activeListing && (
        <EditListingModal
          isOpen={isEditOpen}
          listing={activeListing}
          resubmitMode={activeListing.approvalStatus === "rejected"}
          onClose={() => {
            setIsEditOpen(false);
          }}
          onSaved={(updated) => {
            handleListingUpdated(updated);
          }}
        />
      )}

      {/* Footer */}
      <footer className="mt-8 border-t border-orange-100/70 bg-white/70 py-4 text-center text-[11.5px] text-slate-500">
        © 2026 ใกล้บ้าน (KlaiBaan) — ระบบจัดการพาร์ทเนอร์ • อ.แว้ง จ.นราธิวาส •
        ดินแดนนกเงือก
      </footer>

      <LoadingOverlay
        isOpen={isUploadingCover}
        message="กำลังอัปโหลดรูปปกหน้าร้าน..."
        subMessage="ระบบกำลังบันทึกภาพปกใหม่ กรุณารอสักครู่"
      />
    </div>
  );
}
