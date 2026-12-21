"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import {
  X,
  Leaf,
  Send,
  Star,
  Check,
  Clock,
  Link2,
  Phone,
  Images,
  Share2,
  MapPin,
  PenLine,
  Sparkles,
  Banknote,
  Bookmark,
  BadgeCheck,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  CalendarCheck,
  MessageCircle,
  MessageSquare,
} from "lucide-react";

import type {
  QuickTagId,
  ListingItem,
  ListingMode,
  PortfolioItem,
} from "@/types/klaibaan";

import { CategoryIcon } from "@/components/home/CategoryIcon";
import { AuthGateModal } from "@/components/auth/AuthGateModal";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { OrderBookingModal } from "@/components/orders/OrderBookingModal";
import { ShopCoverPlaceholder } from "@/components/ui/ShopCoverPlaceholder";

import { QUICK_TAGS } from "@/data/mockData";

import {
  getAreaById,
  getCategoryById,
  getQuickTagLabel,
  formatThaiTimeLabel,
} from "@/lib/format";
import { getShopPath } from "@/lib/username";
import { getListingRatingMetrics } from "@/lib/ranking";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";

interface PartnerDetailScreenProps {
  listingId: string;
  expectedMode?: ListingMode;
}

const SLUG_ALIASES: Record<string, { id: string; nameHint: string }> = {
  "abdul-electrician": { id: "service-decha-electric", nameHint: "ช่างอับดุล" },
  "decha-electrician": { id: "service-decha-electric", nameHint: "ช่างอับดุล" },
  decha: { id: "service-decha-electric", nameHint: "ช่างอับดุล" },
  "kasah-food": { id: "market-pa-somanuk", nameHint: "กะซะห์" },
  "pa-somanuk": { id: "market-pa-somanuk", nameHint: "กะซะห์" },
  "pa-maew": { id: "market-pa-maew-produce", nameHint: "มะห์รอม" },
};

function resolveListing(
  listings: ListingItem[],
  rawId: string,
): ListingItem | null {
  const exact = listings.find((item) => {
    return item.id === rawId;
  });
  if (exact) {
    return exact;
  }

  const normalizedRaw = rawId.trim().toLowerCase();
  const byUsername = listings.find((item) => {
    return (
      typeof item.username === "string" &&
      item.username.toLowerCase() === normalizedRaw
    );
  });
  if (byUsername) {
    return byUsername;
  }

  const aliasTarget = SLUG_ALIASES[rawId];
  if (aliasTarget) {
    const aliasedById = listings.find((item) => {
      return item.id === aliasTarget.id;
    });
    if (aliasedById) {
      return aliasedById;
    }
    const aliasedByName = listings.find((item) => {
      return item.name.includes(aliasTarget.nameHint);
    });
    if (aliasedByName) {
      return aliasedByName;
    }
  }

  const partial = listings.find((item) => {
    return item.id.includes(rawId);
  });
  if (partial) {
    return partial;
  }

  return null;
}

function formatRelativeThaiDate(isoDate: string): string {
  const parsedMs = Date.parse(isoDate);
  if (Number.isNaN(parsedMs)) {
    return formatThaiTimeLabel(isoDate);
  }
  const diffMinutes = Math.max(1, Math.floor((Date.now() - parsedMs) / 60000));
  if (diffMinutes < 60) {
    return `${diffMinutes} นาทีที่แล้ว`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ชม. ที่แล้ว`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return "เมื่อวานนี้";
  }
  if (diffDays < 7) {
    return `${diffDays} วันที่แล้ว`;
  }
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) {
    return `${diffWeeks} สัปดาห์ที่แล้ว`;
  }
  return formatThaiTimeLabel(isoDate);
}

export function PartnerDetailScreen({
  listingId,
  expectedMode,
}: PartnerDetailScreenProps) {
  const router = useRouter();
  const {
    authUser,
    dataSource,
    state,
    listings,
    reviews,
    questions,
    addReview,
    addQuestion,
    addListingToCart,
    openCheckout,
    recordListingCall,
    toggleBookmarkListing,
    showToast,
  } = useKlaiBaan();

  const [activeTab, setActiveTab] = useState<"reviews" | "qa">("reviews");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTags, setReviewTags] = useState<QuickTagId[]>([]);
  const [reviewComment, setReviewComment] = useState("");
  const [questionAuthor, setQuestionAuthor] = useState("");
  const [questionMessage, setQuestionMessage] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [singleLightboxPhoto, setSingleLightboxPhoto] =
    useState<PortfolioItem | null>(null);
  const [isShopLinkCopied, setIsShopLinkCopied] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isAuthGateOpen, setIsAuthGateOpen] = useState(false);

  useBodyScrollLock(lightboxIndex !== null || singleLightboxPhoto !== null);

  const listing = useMemo(() => {
    return resolveListing(listings, listingId);
  }, [listings, listingId]);

  useEffect(() => {
    if (typeof window === "undefined" || !listing) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("openOrder") !== "1") {
      return;
    }
    params.delete("openOrder");
    const nextSearch = params.toString();
    let cleanUrl = window.location.pathname;
    if (nextSearch.length > 0) {
      cleanUrl = `${window.location.pathname}?${nextSearch}`;
    }
    router.replace(cleanUrl, { scroll: false });

    if (!authUser) {
      setIsAuthGateOpen(true);
      return;
    }
    if (listing.ownerId && authUser.id === listing.ownerId) {
      return;
    }
    setIsOrderModalOpen(true);
  }, [listing, authUser, router]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxIndex(null);
        setSingleLightboxPhoto(null);
        return;
      }
      if (lightboxIndex === null || !listing) {
        return;
      }
      const total = listing.portfolio.length;
      if (total <= 1) {
        return;
      }
      if (event.key === "ArrowRight") {
        setLightboxIndex((prev) => {
          if (prev === null) {
            return null;
          }
          return (prev + 1) % total;
        });
      }
      if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) => {
          if (prev === null) {
            return null;
          }
          return (prev - 1 + total) % total;
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, listing]);

  const listingReviews = useMemo(() => {
    if (!listing) {
      return [];
    }
    return reviews.filter((review) => {
      return review.listingId === listing.id && !review.isHidden;
    });
  }, [listing, reviews]);

  const listingQuestions = useMemo(() => {
    if (!listing) {
      return [];
    }
    return questions.filter((question) => {
      return question.listingId === listing.id && !question.isHidden;
    });
  }, [listing, questions]);

  const ratingMetrics = useMemo(() => {
    if (!listing) {
      return { rating: 0, count: 0 };
    }
    if (dataSource === "supabase") {
      return {
        rating: listing.baseRating,
        count: listing.baseReviewCount,
      };
    }
    return getListingRatingMetrics(listing, reviews);
  }, [dataSource, listing, reviews]);

  const applicableTags = useMemo(() => {
    if (!listing) {
      return [];
    }
    return QUICK_TAGS.filter((tag) => {
      return tag.applicableModes.includes(listing.mode);
    });
  }, [listing]);

  const tagCounts = useMemo(() => {
    const counts: Partial<Record<QuickTagId, number>> = {};
    if (!listing) {
      return counts;
    }
    for (const tag of applicableTags) {
      const base = listing.baseTagCounts[tag.id] ?? 0;
      counts[tag.id] = base;
    }
    for (const review of state.reviews) {
      if (review.listingId !== listing.id || review.isHidden) {
        continue;
      }
      for (const tagId of review.tags) {
        counts[tagId] = (counts[tagId] ?? 0) + 1;
      }
    }
    return counts;
  }, [listing, applicableTags, state.reviews]);

  if (!listing) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
        <p className="text-base font-extrabold text-slate-900">
          ไม่พบข้อมูลผู้ให้บริการหรือร้านค้านี้
        </p>
        <p className="mt-1 text-sm text-slate-500">
          รายการอาจถูกนำออกหรือลิงก์ไม่ถูกต้อง
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#0d9488] px-5 text-sm font-bold text-white"
        >
          กลับหน้าแรกชุมชน
        </Link>
      </div>
    );
  }

  const resolvedMode = expectedMode ?? listing.mode;
  const isMarket = listing.mode === "market";
  const isBookmarked = state.bookmarkedListingIds.includes(listing.id);
  const isListingOwner = Boolean(
    authUser && listing.ownerId && authUser.id === listing.ownerId,
  );
  const orderReturnPath = `${getShopPath(listing)}?openOrder=1`;

  function handleOpenOrderFlow() {
    if (!authUser) {
      setIsAuthGateOpen(true);
      return;
    }
    if (isListingOwner) {
      showToast("นี่คือร้านค้าของคุณ");
      return;
    }
    setIsOrderModalOpen(true);
  }

  let modeBreadcrumbLabel = "หาช่าง & แรงงาน";
  let modeBreadcrumbHref = "/?mode=service";
  let contactCardTitle = "ติดต่อช่างโดยตรง";
  let callButtonDesktopLabel = `โทรหาช่าง (${listing.phoneDisplay})`;
  let contactFooterNote = "ติดต่อช่างโดยตรง ไม่คิดค่าธรรมเนียม";
  let priceSectionLabel = "ค่าบริการเริ่มต้น";
  let priceSubNote = "ประเมินตามหน้างาน";
  let serviceAreasDisplay = listing.serviceAreasLabel;

  if (resolvedMode === "market" || isMarket) {
    modeBreadcrumbLabel = "ตลาดชุมชน";
    modeBreadcrumbHref = "/?mode=market";
  }

  if (isMarket) {
    contactCardTitle = "ติดต่อร้านโดยตรง";
    callButtonDesktopLabel = `โทรหาร้าน (${listing.phoneDisplay})`;
    contactFooterNote = "ติดต่อร้านค้าโดยตรง จัดส่งรวมรอบชุมชน";
    priceSectionLabel = "ราคาเริ่มต้น";
    priceSubNote = "ส่งฟรีในพื้นที่อำเภอ";
  }

  if (listing.id === "service-decha-electric") {
    serviceAreasDisplay =
      "ต.แว้ง, ต.โละจูด, ต.แม่ดง, ต.กายูคละ, ต.ฆอเลาะ, ต.เอราวัณ";
  }

  let statusPillLabel = "ว่างพร้อมรับงานวันนี้";
  let statusPillShortLabel = "ว่างวันนี้";
  let statusDotClass = "bg-emerald-500";
  let statusPillClass =
    "inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-white/95 px-3 py-1 text-xs font-extrabold text-emerald-700 shadow-sm backdrop-blur-xs";
  let statusInlinePillClass =
    "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200";

  if (isMarket && listing.isAvailable) {
    statusPillLabel = listing.availabilityLabel;
    statusPillShortLabel = "เปิดรับออเดอร์";
  }

  if (!listing.isAvailable) {
    statusPillLabel = "พักรับงานชั่วคราว";
    statusPillShortLabel = "พักรับงาน";
    statusDotClass = "bg-rose-500";
    statusPillClass =
      "inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/95 px-3 py-1 text-xs font-extrabold text-rose-700 shadow-sm backdrop-blur-xs";
    statusInlinePillClass =
      "inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200";
  }

  const categoryMeta = getCategoryById(listing.categoryId);
  const areaMeta = getAreaById(listing.areaId);

  let heroCoverUrl = "";
  if (listing.coverUrl && listing.coverUrl.trim().length > 0) {
    heroCoverUrl = listing.coverUrl.trim();
  }

  let avatarRingClass =
    "h-full w-full rounded-full border-4 border-white object-cover object-top shadow-lg ring-2 ring-emerald-200/90";
  let contactHeaderClass =
    "relative overflow-hidden bg-gradient-to-br from-emerald-900 via-[#0d9488] to-teal-600 p-5 text-white";
  let primaryAccentIconBg =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#0d9488] ring-1 ring-emerald-200/70";
  let cardBorderAccent = "border-emerald-200/60";
  let heroBgGradient =
    "bg-gradient-to-br from-emerald-900 via-teal-700 to-amber-500";

  if (isMarket) {
    avatarRingClass =
      "h-full w-full rounded-full border-4 border-white object-cover object-top shadow-lg ring-2 ring-orange-200/90";
    contactHeaderClass =
      "relative overflow-hidden bg-gradient-to-br from-[#ea580c] via-[#f97316] to-amber-500 p-5 text-white";
    primaryAccentIconBg =
      "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#ea580c] ring-1 ring-orange-200/70";
    cardBorderAccent = "border-orange-200/60";
    heroBgGradient =
      "bg-gradient-to-br from-orange-700 via-[#f97316] to-amber-400";
  }

  let heroCoverObjectClass = "h-full w-full object-cover object-top";
  if (isMarket) {
    heroCoverObjectClass = "h-full w-full object-cover object-center";
  }

  const displayedTagPills = applicableTags.filter((tag) => {
    return (tagCounts[tag.id] ?? 0) > 0;
  });

  const desktopPortfolioPhotos = listing.portfolio.slice(0, 4);
  const totalPortfolioCount = listing.portfolio.length;
  const extraPortfolioCount = Math.max(0, totalPortfolioCount - 4);

  let activeLightboxItem: PortfolioItem | null = singleLightboxPhoto;
  if (lightboxIndex !== null && listing.portfolio[lightboxIndex]) {
    activeLightboxItem = listing.portfolio[lightboxIndex];
  }

  let reviewsTabClass =
    "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-slate-500 transition hover:text-slate-800";
  let qaTabClass =
    "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-slate-500 transition hover:text-slate-800";

  if (activeTab === "reviews") {
    reviewsTabClass =
      "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-[13px] font-extrabold text-[#0f766e] shadow-xs ring-1 ring-slate-200/80 transition";
  } else {
    qaTabClass =
      "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-[13px] font-extrabold text-[#0f766e] shadow-xs ring-1 ring-slate-200/80 transition";
  }

  function handleToggleReviewTag(tagId: QuickTagId) {
    setReviewTags((prev) => {
      if (prev.includes(tagId)) {
        return prev.filter((item) => {
          return item !== tagId;
        });
      }
      return [...prev, tagId];
    });
  }

  function getCanonicalShareUrl(): string {
    if (typeof window === "undefined") {
      return "";
    }
    if (listing) {
      return `${window.location.origin}${getShopPath(listing)}`;
    }
    return window.location.href;
  }

  function handleCopyShopLink() {
    if (typeof window === "undefined") {
      return;
    }
    const shareUrl = getCanonicalShareUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          setIsShopLinkCopied(true);
          showToast("คัดลอกลิงก์ร้านเรียบร้อยแล้ว");
          window.setTimeout(() => {
            setIsShopLinkCopied(false);
          }, 2000);
        })
        .catch(() => {
          showToast("ไม่สามารถคัดลอกลิงก์ได้");
        });
      return;
    }
    showToast("คัดลอกลิงก์: " + shareUrl);
  }

  function handleNativeShare() {
    if (typeof window === "undefined") {
      return;
    }
    const shareUrl = getCanonicalShareUrl();
    if (navigator.share && listing) {
      navigator
        .share({
          title: listing.name,
          text: `${listing.name} • ${listing.priceDisplay} (${areaMeta.shortName} อ.แว้ง)`,
          url: shareUrl,
        })
        .catch(() => {
          // user dismissed share dialog
        });
      return;
    }
    handleCopyShopLink();
  }

  let saveButtonClass =
    "inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2 text-[11.5px] font-bold text-slate-700 shadow-xs transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800";
  if (isBookmarked) {
    saveButtonClass =
      "inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-2 text-[11.5px] font-extrabold text-amber-800 shadow-xs transition hover:bg-amber-100";
  }

  let copyButtonClass =
    "inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-2 text-[11.5px] font-bold text-slate-700 shadow-xs transition hover:border-teal-300 hover:bg-[#ecfdf5] hover:text-[#0f766e]";
  if (isShopLinkCopied) {
    copyButtonClass =
      "inline-flex h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#0d9488] bg-[#ecfdf5] px-2 text-[11.5px] font-extrabold text-[#0f766e] shadow-xs transition";
  }

  function handleCallClick() {
    if (!listing) {
      return;
    }
    recordListingCall(listing.id);
    showToast(`บันทึกการโทรติดต่อ ${listing.name} แล้ว`);
  }

  function handleReviewSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing) {
      return;
    }
    const cleanComment = reviewComment.trim();
    if (cleanComment.length === 0) {
      showToast("กรุณากรอกความคิดเห็นก่อนส่งรีวิว");
      return;
    }

    let author = reviewAuthor.trim();
    if (author.length === 0) {
      author = "เพื่อนบ้านในพื้นที่";
    }

    addReview({
      listingId: listing.id,
      authorName: author,
      rating: reviewRating,
      comment: cleanComment,
      tags: reviewTags,
      photoUrl: null,
    });

    setReviewAuthor("");
    setReviewRating(5);
    setReviewTags([]);
    setReviewComment("");
    setShowReviewForm(false);
  }

  function handleQuestionSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing) {
      return;
    }
    const cleanMsg = questionMessage.trim();
    if (cleanMsg.length === 0) {
      showToast("กรุณาพิมพ์คำถามก่อนส่ง");
      return;
    }

    let author = questionAuthor.trim();
    if (author.length === 0) {
      author = "ผู้ใช้งานในพื้นที่";
    }

    addQuestion({
      listingId: listing.id,
      authorName: author,
      message: cleanMsg,
    });

    setQuestionAuthor("");
    setQuestionMessage("");
  }

  function handlePrevLightbox() {
    if (lightboxIndex === null || totalPortfolioCount <= 1) {
      return;
    }
    setLightboxIndex(
      (lightboxIndex - 1 + totalPortfolioCount) % totalPortfolioCount,
    );
  }

  function handleNextLightbox() {
    if (lightboxIndex === null || totalPortfolioCount <= 1) {
      return;
    }
    setLightboxIndex((lightboxIndex + 1) % totalPortfolioCount);
  }

  let bookmarkIconClass = "h-5 w-5 text-slate-600";
  if (isBookmarked) {
    bookmarkIconClass = "h-5 w-5 fill-amber-400 text-amber-500";
  }

  const displayedPriceValue = `${listing.priceUnitLabel} ${listing.startingPrice.toLocaleString("th-TH")} บาท`;
  let qaPromptTarget = "ช่าง";
  if (isMarket) {
    qaPromptTarget = "ร้านค้า";
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#faf8f5] bg-[radial-gradient(ellipse_at_top_left,_rgba(13,148,136,0.06),_transparent_45%),radial-gradient(ellipse_at_top_right,_rgba(249,115,22,0.06),_transparent_45%)] pb-24 md:pb-12">
      {/* Mobile Top Bar (< md) */}
      <header className="sticky top-0 z-30 flex w-full items-center gap-2 border-b border-slate-200/70 bg-white/95 px-3 py-3 backdrop-blur-md md:hidden">
        <Link
          href={modeBreadcrumbHref}
          aria-label="ย้อนกลับ"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-[15.5px] font-extrabold text-slate-900">
          {listing.name}
        </h1>
      </header>

      {/* Main Content Container */}
      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-3 md:px-6 md:pt-5">
        {/* Desktop Breadcrumb */}
        <div className="hidden items-center justify-between gap-3 md:flex">
          <nav
            aria-label="breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500"
          >
            <Link href="/" className="hover:text-[#0d9488]">
              หน้าแรก
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <Link href={modeBreadcrumbHref} className="hover:text-[#0d9488]">
              {modeBreadcrumbLabel}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-bold text-slate-800">{listing.name}</span>
          </nav>
        </div>

        {/* 12-Column Responsive Split Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
          {/* Left Column (col-span-8) */}
          <div className="min-w-0 space-y-5 lg:col-span-8">
            {/* 1. Hero Cover + Profile Card */}
            <section
              className={`overflow-hidden rounded-3xl border bg-white shadow-[0_12px_36px_rgba(15,23,42,0.06)] ${cardBorderAccent}`}
            >
              {/* Cinematic Cover Banner */}
              <div
                className={`relative h-[196px] w-full overflow-hidden sm:h-[240px] lg:h-[260px] ${heroBgGradient}`}
              >
                {heroCoverUrl.length > 0 && (
                  <img
                    src={heroCoverUrl}
                    alt={`ภาพปก ${listing.name}`}
                    className={heroCoverObjectClass}
                  />
                )}
                {heroCoverUrl.length === 0 && (
                  <ShopCoverPlaceholder isMarket={isMarket} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-slate-900/20" />

                {/* Top Floating Category & Area Pill */}
                <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5 sm:left-5 sm:top-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11.5px] font-extrabold text-slate-800 shadow-sm backdrop-blur-xs">
                    <span className={categoryMeta.textClass}>
                      <CategoryIcon
                        iconKey={categoryMeta.iconKey}
                        className="h-3.5 w-3.5"
                      />
                    </span>
                    <span>{categoryMeta.label}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                    <MapPin className="h-3 w-3 text-amber-300" />
                    <span>{areaMeta.shortName}</span>
                  </span>
                </div>

                {/* Bottom Right Floating Status Pill */}
                <div className="absolute bottom-3.5 right-3.5 sm:bottom-4 sm:right-5">
                  <span className={statusPillClass}>
                    <span
                      className={`h-2 w-2 rounded-full ${statusDotClass}`}
                    />
                    <span className="sm:hidden">{statusPillShortLabel}</span>
                    <span className="hidden sm:inline">{statusPillLabel}</span>
                  </span>
                </div>
              </div>

              {/* Overlapping Avatar + Identity & Details */}
              <div className="relative px-4 pb-5 sm:px-6 sm:pb-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
                  <div className="relative -mt-12 h-24 w-24 shrink-0 sm:-mt-14 sm:h-28 sm:w-28">
                    <img
                      src={listing.avatarUrl}
                      alt={listing.name}
                      className={avatarRingClass}
                    />
                    {listing.isVerified && (
                      <span
                        title="ยืนยันตัวตนแล้ว"
                        className="absolute bottom-0.5 right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#10b981] text-white shadow-md sm:h-8 sm:w-8"
                      >
                        <Check className="h-4 w-4" strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 sm:pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[21px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[26px]">
                        {listing.name}
                      </h2>
                      {listing.isVerified && (
                        <BadgeCheck className="h-5.5 w-5.5 shrink-0 fill-emerald-500 text-white" />
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {listing.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-[#0f766e] ring-1 ring-emerald-200/80">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#10b981]" />
                          <span>ยืนยันตัวตนแล้ว • อ.แว้ง</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11.5px] font-extrabold text-amber-800 ring-1 ring-amber-200/80">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>{ratingMetrics.rating.toFixed(1)}</span>
                        <span className="font-semibold text-amber-700/80">
                          ({ratingMetrics.count} รีวิว)
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prominent Share / Copy Link / Save Action Strip (Mobile & Tablet — Desktop uses sticky contact card) */}
                <div
                  aria-label="แชร์ คัดลอกลิงก์ และบันทึกร้าน"
                  className="mt-4 grid grid-cols-3 gap-2 lg:hidden"
                >
                  <button
                    type="button"
                    onClick={() => {
                      handleNativeShare();
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-xs transition hover:border-teal-300 hover:bg-[#ecfdf5] hover:text-[#0f766e]"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    <span>แชร์</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleCopyShopLink();
                    }}
                    className={copyButtonClass}
                  >
                    {isShopLinkCopied && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    )}
                    {!isShopLinkCopied && (
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    )}
                    {isShopLinkCopied && <span>คัดลอกแล้ว</span>}
                    {!isShopLinkCopied && <span>คัดลอกลิงก์</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      toggleBookmarkListing(listing.id);
                    }}
                    aria-pressed={isBookmarked}
                    className={saveButtonClass}
                  >
                    <Bookmark className={bookmarkIconClass} />
                    {isBookmarked && <span>บันทึกแล้ว</span>}
                    {!isBookmarked && <span>บันทึก</span>}
                  </button>
                </div>

                {/* Quick Info Strip */}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-[#faf8f5] px-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#f97316] shadow-xs">
                      <Banknote className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold text-slate-500">
                        {priceSectionLabel}
                      </p>
                      <p className="truncate text-[12.5px] font-extrabold text-slate-900">
                        ฿{listing.startingPrice.toLocaleString("th-TH")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-[#faf8f5] px-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0d9488] shadow-xs">
                      <Clock className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold text-slate-500">
                        เวลาทำการ
                      </p>
                      <p className="truncate text-[12px] font-bold text-slate-800">
                        {listing.workingHours}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-[#faf8f5] px-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-semibold text-slate-500">
                        ตอบกลับโดยเฉลี่ย
                      </p>
                      <p className="truncate text-[12px] font-bold text-slate-800">
                        {listing.responseTimeLabel}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Full Shop Description (visible on both mobile & desktop) */}
                <div className="mt-4 rounded-2xl border border-slate-200/70 bg-[#faf8f5]/80 p-4">
                  <p className="text-xs font-extrabold text-slate-800">
                    รายละเอียดบริการและจุดเด่น
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-slate-700">
                    {listing.description}
                  </p>
                  {displayedTagPills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200/60 pt-3">
                      {displayedTagPills.slice(0, 4).map((tag) => {
                        return (
                          <span
                            key={tag.id}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-white px-2.5 py-1 text-[11.5px] font-bold text-[#0f766e] shadow-2xs"
                          >
                            <Check
                              className="h-3.5 w-3.5 text-[#10b981]"
                              strokeWidth={2.6}
                            />
                            <span>
                              {tag.label} ({tagCounts[tag.id] ?? 0})
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Mobile & Tablet Action Buttons (< lg) */}
                <div className="mt-4 space-y-2.5 lg:hidden">
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={`tel:${listing.phone}`}
                      onClick={() => {
                        handleCallClick();
                      }}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-teal-600 px-3 text-[13.5px] font-extrabold text-white shadow-sm transition hover:opacity-95 active:scale-[0.98]"
                    >
                      <Phone className="h-4 w-4 shrink-0" />
                      <span>โทรเลย</span>
                    </a>
                    <a
                      href={listing.lineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#06c755] px-3 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#05b04c] active:scale-[0.98]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>ทัก LINE</span>
                    </a>
                  </div>
                  {isListingOwner && (
                    <div className="space-y-2 rounded-2xl border border-teal-200/80 bg-[#ecfdf5] p-3 text-center">
                      <p className="text-xs font-bold text-[#0f766e]">
                        นี่คือร้านค้าของคุณ
                      </p>
                      <Link
                        href="/partner/dashboard/orders"
                        className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0d9488] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#0f766e]"
                      >
                        จัดการออเดอร์ร้านนี้ →
                      </Link>
                    </div>
                  )}
                  {!isListingOwner && !isMarket && (
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenOrderFlow();
                      }}
                      className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-[13.5px] font-extrabold text-white shadow-sm transition hover:opacity-95"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      <span>จองคิวบริการในระบบ</span>
                    </button>
                  )}
                  {!isListingOwner && isMarket && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleOpenOrderFlow();
                        }}
                        className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:opacity-95"
                      >
                        <CalendarCheck className="h-4 w-4" />
                        <span>สั่งซื้อสินค้าในระบบ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          addListingToCart(listing);
                          openCheckout();
                        }}
                        className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-4 text-[13px] font-extrabold text-[#ea580c] transition hover:bg-orange-100"
                      >
                        <ShoppingCart className="h-4 w-4" />
                        <span>ใส่ตะกร้ารอบส่ง</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 2. Recent Work Portfolio Card */}
            <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)] md:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className={primaryAccentIconBg}>
                    <Images className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-[15.5px] font-extrabold text-slate-900">
                      ผลงานและรูปภาพหน้าร้าน
                    </h3>
                    <p className="text-xs text-slate-500">
                      แตะที่รูปเพื่อดูภาพขยายแบบเต็มจอ
                    </p>
                  </div>
                </div>
                {totalPortfolioCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSingleLightboxPhoto(null);
                      setLightboxIndex(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-[#ecfdf5] px-3 py-1.5 text-xs font-bold text-[#0f766e] transition hover:bg-teal-100"
                  >
                    <span>ดูทั้งหมด ({totalPortfolioCount} รูป)</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {totalPortfolioCount === 0 && (
                <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-200 bg-[#faf8f5] px-4 py-8 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs">
                    <Images className="h-5 w-5" />
                  </span>
                  <p className="mt-1 text-xs font-bold text-slate-700">
                    ยังไม่มีรูปภาพผลงานเพิ่มเติม
                  </p>
                  <p className="text-[11px] text-slate-500">
                    สามารถทัก LINE
                    หรือโทรสอบถามตัวอย่างงานเพิ่มเติมได้โดยตรงครับ
                  </p>
                </div>
              )}

              {totalPortfolioCount > 0 && (
                <>
                  {/* Desktop 4-Column Featured Grid */}
                  <div className="hidden grid-cols-2 gap-3 md:grid lg:grid-cols-4">
                    {desktopPortfolioPhotos.map((item, idx) => {
                      const isLastWithMore =
                        idx === desktopPortfolioPhotos.length - 1 &&
                        extraPortfolioCount > 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSingleLightboxPhoto(null);
                            setLightboxIndex(idx);
                          }}
                          className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left shadow-xs"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.caption}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-3 pb-2.5 pt-6">
                            <p className="line-clamp-1 text-[11px] font-bold text-white">
                              {item.caption}
                            </p>
                          </div>
                          {isLastWithMore && (
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 text-base font-extrabold text-white backdrop-blur-[1px]">
                              +{extraPortfolioCount} รูป
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Mobile Horizontal Scrollable Strip */}
                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 md:hidden">
                    {listing.portfolio.map((item, idx) => {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSingleLightboxPhoto(null);
                            setLightboxIndex(idx);
                          }}
                          className="relative h-[112px] w-[136px] shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left shadow-xs"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.caption}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent px-2 pb-1.5 pt-4">
                            <p className="line-clamp-1 text-[10px] font-bold text-white">
                              {item.caption}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </section>

            {/* 3. Reviews & Q&A Card */}
            <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="px-4 pt-4 md:px-6 md:pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 ring-1 ring-amber-200/80">
                      <MessageSquare className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-[15.5px] font-extrabold text-slate-900">
                        รีวิวจากลูกค้า &amp; ถาม-ตอบ (Q&amp;A)
                      </h3>
                      <p className="text-xs text-slate-500">
                        เสียงตอบรับจริงจากเพื่อนบ้านในพื้นที่ อ.แว้ง
                      </p>
                    </div>
                  </div>
                  {activeTab === "reviews" && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowReviewForm((prev) => {
                          return !prev;
                        });
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-teal-200 bg-[#ecfdf5] px-3.5 text-xs font-extrabold text-[#0f766e] transition hover:bg-emerald-100"
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      <span>เขียนรีวิว</span>
                    </button>
                  )}
                </div>

                {/* Segmented Pill Tab Switcher */}
                <div className="mt-4 flex items-center gap-1 rounded-2xl bg-[#faf8f5] p-1 ring-1 ring-slate-200/70">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("reviews");
                    }}
                    className={reviewsTabClass}
                  >
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="md:hidden">
                      รีวิว ({listingReviews.length})
                    </span>
                    <span className="hidden md:inline">
                      รีวิวจากลูกค้า ({ratingMetrics.count})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("qa");
                    }}
                    className={qaTabClass}
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span className="md:hidden">
                      ถาม-ตอบ ({listingQuestions.length})
                    </span>
                    <span className="hidden md:inline">
                      ถาม-ตอบ Q&amp;A ({listingQuestions.length})
                    </span>
                  </button>
                </div>
              </div>

              {/* Reviews Tab Panel */}
              {activeTab === "reviews" && (
                <div className="p-4 md:p-6">
                  {/* Rating Summary Banner */}
                  <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/80 via-white to-[#f0fdf9] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-white shadow-xs ring-1 ring-amber-200/80">
                        <span className="text-[22px] font-extrabold leading-none text-slate-900">
                          {ratingMetrics.rating.toFixed(1)}
                        </span>
                        <span className="mt-0.5 text-[10px] font-bold text-amber-700">
                          เต็ม 5.0
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((starIndex) => {
                            let starStyle = "h-4 w-4 text-slate-200";
                            if (starIndex <= Math.round(ratingMetrics.rating)) {
                              starStyle =
                                "h-4 w-4 fill-amber-400 text-amber-400";
                            }
                            return (
                              <Star key={starIndex} className={starStyle} />
                            );
                          })}
                        </div>
                        <p className="mt-1 text-xs font-bold text-slate-700">
                          จาก {ratingMetrics.count} รีวิวของชุมชน อ.แว้ง
                        </p>
                      </div>
                    </div>

                    {displayedTagPills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {displayedTagPills.slice(0, 3).map((tag) => {
                          return (
                            <span
                              key={`summary-tag-${tag.id}`}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f766e]"
                            >
                              <Check
                                className="h-3 w-3 text-emerald-500"
                                strokeWidth={3}
                              />
                              <span>
                                {tag.label} ({tagCounts[tag.id] ?? 0})
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {showReviewForm && (
                    <form
                      onSubmit={(event) => {
                        handleReviewSubmit(event);
                      }}
                      className="mb-5 space-y-3 rounded-2xl border border-teal-200/80 bg-[#faf9f6] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-slate-900">
                          เขียนรีวิวให้ {listing.shortTitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setShowReviewForm(false);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                        >
                          ยกเลิก
                        </button>
                      </div>

                      <div>
                        <p className="mb-1 text-xs font-bold text-slate-700">
                          ให้คะแนนดาว
                        </p>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((starValue) => {
                            let starClass = "h-6 w-6 text-slate-300";
                            if (starValue <= reviewRating) {
                              starClass =
                                "h-6 w-6 fill-amber-400 text-amber-400";
                            }
                            return (
                              <button
                                key={starValue}
                                type="button"
                                aria-label={`ให้ ${starValue} ดาว`}
                                onClick={() => {
                                  setReviewRating(starValue);
                                }}
                                className="rounded p-0.5 transition hover:scale-110"
                              >
                                <Star className={starClass} />
                              </button>
                            );
                          })}
                          <span className="ml-2 text-xs font-bold text-slate-700">
                            {reviewRating}.0 / 5.0
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="mb-1.5 text-xs font-bold text-slate-700">
                          จุดเด่นที่ประทับใจ (เลือกได้หลายข้อ)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {applicableTags.map((tag) => {
                            const selected = reviewTags.includes(tag.id);
                            let tagBtnClass =
                              "rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition hover:border-teal-300";
                            if (selected) {
                              tagBtnClass =
                                "rounded-full border border-[#0d9488] bg-[#ecfdf5] px-3 py-1 text-xs font-bold text-[#0f766e]";
                            }
                            return (
                              <button
                                key={tag.id}
                                type="button"
                                onClick={() => {
                                  handleToggleReviewTag(tag.id);
                                }}
                                className={tagBtnClass}
                              >
                                {tag.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <input
                        type="text"
                        value={reviewAuthor}
                        onChange={(event) => {
                          setReviewAuthor(event.target.value);
                        }}
                        placeholder="ชื่อของคุณ (เช่น คุณซุลกีฟลี ต.แว้ง)"
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none"
                      />

                      <textarea
                        rows={3}
                        value={reviewComment}
                        onChange={(event) => {
                          setReviewComment(event.target.value);
                        }}
                        placeholder="เล่าประสบการณ์ใช้บริการหรือคุณภาพสินค้า..."
                        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none"
                      />

                      <button
                        type="submit"
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
                      >
                        <Send className="h-4 w-4" />
                        <span>ส่งรีวิว</span>
                      </button>
                    </form>
                  )}

                  {listingReviews.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-[#faf8f5] px-4 py-8 text-center">
                      <p className="text-xs font-bold text-slate-700">
                        ยังไม่มีรีวิวสำหรับผู้ให้บริการนี้
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        เป็นคนแรกที่แบ่งปันประสบการณ์ให้เพื่อนบ้านใน อ.แว้ง
                        ได้เลย!
                      </p>
                    </div>
                  )}

                  {listingReviews.length > 0 && (
                    <div className="space-y-3">
                      {listingReviews.map((review) => {
                        return (
                          <article
                            key={review.id}
                            className="rounded-2xl border border-slate-200/75 bg-[#faf8f5]/70 p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-orange-100 text-xs font-extrabold text-amber-900 shadow-2xs ring-2 ring-white">
                                  {review.authorInitials}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[13.5px] font-extrabold text-slate-900">
                                    {review.authorName}
                                  </p>
                                  <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                                    {review.comment}
                                  </p>
                                  {review.tags.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                      {review.tags.map((tagId) => {
                                        return (
                                          <span
                                            key={tagId}
                                            className="rounded-full border border-emerald-200/70 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-[#0f766e]"
                                          >
                                            {getQuickTagLabel(tagId)}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col items-end gap-0.5">
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  <span>{review.rating.toFixed(1)}</span>
                                </span>
                                <span className="text-[10.5px] text-slate-400">
                                  {formatRelativeThaiDate(review.createdAt)}
                                </span>
                              </div>
                            </div>

                            {review.photoUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setLightboxIndex(null);
                                  setSingleLightboxPhoto({
                                    id: `rev-photo-${review.id}`,
                                    imageUrl: review.photoUrl ?? "",
                                    caption: `รีวิวจาก ${review.authorName}`,
                                  });
                                }}
                                className="ml-13 mt-2.5 h-20 w-24 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
                              >
                                <img
                                  src={review.photoUrl}
                                  alt={`รูปรีวิวจาก ${review.authorName}`}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            )}

                            {review.ownerReply && (
                              <div className="ml-13 mt-2.5 rounded-xl border border-emerald-200/80 bg-[#ecfdf5] px-3.5 py-2.5 text-[12.5px]">
                                <span className="inline-flex items-center rounded bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                  เจ้าของร้าน/ช่าง
                                </span>
                                <p className="mt-1 font-medium text-slate-700">
                                  <strong className="text-slate-900">
                                    {review.ownerReply.authorName}:
                                  </strong>{" "}
                                  {review.ownerReply.message}
                                </p>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Q&A Tab Panel */}
              {activeTab === "qa" && (
                <div className="p-4 md:p-5">
                  <form
                    onSubmit={(event) => {
                      handleQuestionSubmit(event);
                    }}
                    className="mb-5 space-y-2.5 rounded-2xl border border-slate-200 bg-[#faf9f6] p-3.5"
                  >
                    <p className="text-xs font-extrabold text-slate-800">
                      สอบถามเพิ่มเติมก่อนโทรหา{qaPromptTarget}
                    </p>
                    <input
                      type="text"
                      value={questionAuthor}
                      onChange={(event) => {
                        setQuestionAuthor(event.target.value);
                      }}
                      placeholder="ชื่อของคุณ (เช่น คุณซุลกีฟลี ต.แว้ง)"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none"
                    />
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={questionMessage}
                        onChange={(event) => {
                          setQuestionMessage(event.target.value);
                        }}
                        placeholder="พิมพ์คำถาม เช่น ว่างเข้ามาดูงานเย็นนี้ไหมครับ..."
                        className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f766e]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>ส่งคำถาม</span>
                      </button>
                    </div>
                  </form>

                  {listingQuestions.length === 0 && (
                    <p className="py-6 text-center text-sm text-slate-500">
                      ยังไม่มีคำถามสำหรับผู้ให้บริการนี้ สอบถามได้เลยครับ
                    </p>
                  )}

                  <div className="divide-y divide-slate-100">
                    {listingQuestions.map((question) => {
                      return (
                        <article
                          key={question.id}
                          className="py-3.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13px] font-extrabold text-slate-900">
                              {question.authorName}
                            </p>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatRelativeThaiDate(question.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] text-slate-700">
                            {question.message}
                          </p>

                          {question.reply && (
                            <div className="mt-2.5 rounded-xl border border-emerald-200/70 bg-[#ecfdf5]/70 px-3.5 py-2.5 text-[12.5px]">
                              <span className="inline-flex items-center rounded bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                [เจ้าของร้าน/ช่าง]
                              </span>
                              <p className="mt-1 font-medium text-slate-700">
                                <strong className="text-slate-900">
                                  {question.reply.authorName}:
                                </strong>{" "}
                                {question.reply.message}
                              </p>
                            </div>
                          )}

                          {!question.reply && (
                            <span className="mt-2 inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              รอผู้ให้บริการตอบกลับ
                            </span>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column (col-span-4): Sticky Contact Card + Trust Badge (Desktop lg+) */}
          <aside className="hidden space-y-4 lg:sticky lg:top-[84px] lg:col-span-4 lg:block">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_36px_rgba(15,23,42,0.08)]">
              {/* Vibrant Gradient Header */}
              <div className={contactHeaderClass}>
                <Leaf
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-5 -right-4 h-24 w-24 -rotate-12 text-white/15"
                />
                <div className="relative flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-white/90">
                    {contactCardTitle}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs">
                    <span
                      className={`h-2 w-2 rounded-full ${statusDotClass}`}
                    />
                    <span>{statusPillShortLabel}</span>
                  </span>
                </div>
                <div className="relative mt-3 flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-white/80">
                      {priceSectionLabel}
                    </p>
                    <p className="text-[30px] font-extrabold leading-tight tracking-tight text-white">
                      ฿{listing.startingPrice.toLocaleString("th-TH")}
                    </p>
                    <p className="text-[11.5px] font-medium text-white/85">
                      {displayedPriceValue} • {priceSubNote}
                    </p>
                  </div>
                </div>
              </div>

              {/* Contact Info & Action Buttons */}
              <div className="p-5">
                <div className="space-y-3 text-[13px]">
                  <div className="flex items-start gap-2.5 rounded-2xl bg-[#faf8f5] px-3 py-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#f97316] shadow-2xs">
                      <MapPin className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-500">
                        พื้นที่ให้บริการ
                      </p>
                      <p className="text-xs font-bold text-slate-800">
                        {serviceAreasDisplay}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl bg-[#faf8f5] px-3 py-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#0d9488] shadow-2xs">
                      <Clock className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-500">
                        เวลาทำการ
                      </p>
                      <p className="text-xs font-bold text-slate-800">
                        {listing.workingHours}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  <a
                    href={`tel:${listing.phone}`}
                    onClick={() => {
                      handleCallClick();
                    }}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0d9488] to-teal-600 px-4 text-[13.5px] font-extrabold text-white shadow-sm transition hover:opacity-95 active:scale-[0.98]"
                  >
                    <Phone className="h-4 w-4 shrink-0" />
                    <span>{callButtonDesktopLabel}</span>
                  </a>

                  <a
                    href={listing.lineUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#06c755] px-4 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#05b04c] active:scale-[0.98]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>ทัก LINE โดยตรง</span>
                  </a>

                  {isListingOwner && (
                    <div className="space-y-2 rounded-2xl border border-teal-200/80 bg-[#ecfdf5] p-3.5 text-center">
                      <p className="text-xs font-bold text-[#0f766e]">
                        นี่คือร้านค้าของคุณ
                      </p>
                      <Link
                        href="/partner/dashboard/orders"
                        className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0d9488] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#0f766e]"
                      >
                        จัดการออเดอร์ร้านนี้ →
                      </Link>
                    </div>
                  )}

                  {!isListingOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenOrderFlow();
                      }}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 text-[13.5px] font-extrabold text-white shadow-sm transition hover:opacity-95 active:scale-[0.98]"
                    >
                      <CalendarCheck className="h-4 w-4 shrink-0" />
                      {isMarket && <span>สั่งซื้อสินค้าในระบบ</span>}
                      {!isMarket && <span>จองคิวบริการในระบบ</span>}
                    </button>
                  )}

                  {!isListingOwner && isMarket && (
                    <button
                      type="button"
                      onClick={() => {
                        addListingToCart(listing);
                        openCheckout();
                      }}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 text-[13px] font-extrabold text-[#ea580c] transition hover:bg-orange-100 active:scale-[0.98]"
                    >
                      <ShoppingCart className="h-4 w-4 shrink-0" />
                      <span>ใส่ตะกร้ารอบส่ง 16:30</span>
                    </button>
                  )}
                </div>

                {/* Sticky Share / Copy / Save Actions */}
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleNativeShare();
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-[#faf8f5] px-2 text-[11.5px] font-bold text-slate-700 transition hover:border-teal-300 hover:bg-[#ecfdf5] hover:text-[#0f766e]"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    <span>แชร์</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleCopyShopLink();
                    }}
                    className={copyButtonClass}
                  >
                    {isShopLinkCopied && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    )}
                    {!isShopLinkCopied && (
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    )}
                    {isShopLinkCopied && <span>คัดลอกแล้ว</span>}
                    {!isShopLinkCopied && <span>คัดลอก</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      toggleBookmarkListing(listing.id);
                    }}
                    aria-pressed={isBookmarked}
                    className={saveButtonClass}
                  >
                    <Bookmark className={bookmarkIconClass} />
                    {isBookmarked && <span>บันทึกแล้ว</span>}
                    {!isBookmarked && <span>บันทึก</span>}
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <span className={statusInlinePillClass}>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`}
                    />
                    <span>{statusPillShortLabel}</span>
                  </span>
                  <span>• {listing.responseTimeLabel}</span>
                </div>

                <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
                  {contactFooterNote}
                </p>
              </div>
            </div>

            {/* Community Trust Card */}
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-[#ecfdf5]/85 p-4">
              <img
                src="/images/klaibaan-logo.png"
                alt="ใกล้บ้าน อ.แว้ง"
                className="h-10 w-10 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">
                  มั่นใจกับเครือข่ายใกล้บ้าน อ.แว้ง
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  ติดต่อเจ้าของร้านและช่างในพื้นที่โดยตรง ไม่หักค่าธรรมเนียม
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Full-Screen Portfolio Lightbox Modal */}
      {activeLightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ภาพขยายผลงาน"
          onClick={() => {
            setLightboxIndex(null);
            setSingleLightboxPhoto(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-black/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(event) => {
              event.stopPropagation();
            }}
            className="relative flex w-full max-w-3xl flex-col items-center"
          >
            <button
              type="button"
              onClick={() => {
                setLightboxIndex(null);
                setSingleLightboxPhoto(null);
              }}
              aria-label="ปิดภาพขยาย"
              className="absolute -top-11 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative w-full overflow-hidden rounded-2xl bg-black shadow-2xl">
              <img
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.caption}
                className="max-h-[75vh] w-full object-contain"
              />

              {lightboxIndex !== null && totalPortfolioCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handlePrevLightbox();
                    }}
                    aria-label="ภาพก่อนหน้า"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleNextLightbox();
                    }}
                    aria-label="ภาพถัดไป"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="mt-3 flex w-full items-center justify-between gap-3 text-white">
              <p className="text-sm font-medium">
                {activeLightboxItem.caption}
              </p>
              {lightboxIndex !== null && (
                <span className="shrink-0 rounded-full bg-white/15 px-3 py-0.5 text-xs font-bold">
                  {lightboxIndex + 1} / {totalPortfolioCount}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <AuthGateModal
        isOpen={isAuthGateOpen}
        shopName={listing.name}
        isMarket={isMarket}
        returnPath={orderReturnPath}
        onClose={() => {
          setIsAuthGateOpen(false);
        }}
      />

      <OrderBookingModal
        isOpen={isOrderModalOpen}
        listing={listing}
        onClose={() => {
          setIsOrderModalOpen(false);
        }}
      />
    </div>
  );
}
