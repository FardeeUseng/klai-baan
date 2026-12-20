"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Images,
  MapPin,
  MessageCircle,
  MessageSquare,
  PenLine,
  Phone,
  Send,
  Share2,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";
import { QUICK_TAGS } from "@/data/mockData";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { formatThaiTimeLabel, getQuickTagLabel } from "@/lib/format";
import { getListingRatingMetrics } from "@/lib/ranking";
import { useBodyScrollLock } from "@/lib/useBodyScrollLock";
import type {
  ListingItem,
  ListingMode,
  PortfolioItem,
  QuickTagId,
} from "@/types/klaibaan";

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
  rawId: string
): ListingItem | null {
  const exact = listings.find((item) => {
    return item.id === rawId;
  });
  if (exact) {
    return exact;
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
  const {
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

  useBodyScrollLock(lightboxIndex !== null || singleLightboxPhoto !== null);

  const listing = useMemo(() => {
    return resolveListing(listings, listingId);
  }, [listings, listingId]);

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
    serviceAreasDisplay = "ต.แว้ง, ต.โละจูด, ต.แม่ดง, ต.กายูคละ, ต.ฆอเลาะ, ต.เอราวัณ";
  }

  let statusPillLabel = "ว่างพร้อมรับงานวันนี้";
  let statusPillShortLabel = "ว่างวันนี้";
  let statusDotClass = "bg-[#10b981]";
  let statusPillClass =
    "inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-2.5 py-1 text-xs font-bold text-[#0f766e]";

  if (isMarket && listing.isAvailable) {
    statusPillLabel = listing.availabilityLabel;
    statusPillShortLabel = "เปิดรับออเดอร์";
  }

  if (!listing.isAvailable) {
    statusPillLabel = "พักรับงานชั่วคราว";
    statusPillShortLabel = "พักรับงาน";
    statusDotClass = "bg-rose-500";
    statusPillClass =
      "inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700";
  }

  const displayedTagPills = applicableTags.filter((tag) => {
    return (tagCounts[tag.id] ?? 0) > 0;
  });

  const desktopPortfolioPhotos = listing.portfolio.slice(0, 4);
  const totalPortfolioCount = listing.portfolio.length;

  let activeLightboxItem: PortfolioItem | null = singleLightboxPhoto;
  if (lightboxIndex !== null && listing.portfolio[lightboxIndex]) {
    activeLightboxItem = listing.portfolio[lightboxIndex];
  }

  let reviewsTabClass =
    "inline-flex items-center gap-1.5 border-b-2 border-transparent px-4 py-3 text-[13.5px] font-semibold text-slate-500 transition hover:text-slate-800";
  let qaTabClass =
    "inline-flex items-center gap-1.5 border-b-2 border-transparent px-4 py-3 text-[13.5px] font-semibold text-slate-500 transition hover:text-slate-800";

  if (activeTab === "reviews") {
    reviewsTabClass =
      "inline-flex items-center gap-1.5 border-b-2 border-[#0d9488] px-4 py-3 text-[13.5px] font-extrabold text-[#0d9488]";
  } else {
    qaTabClass =
      "inline-flex items-center gap-1.5 border-b-2 border-[#0d9488] px-4 py-3 text-[13.5px] font-extrabold text-[#0d9488]";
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

  function handleShare() {
    if (typeof window === "undefined") {
      return;
    }
    const shareUrl = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          showToast("คัดลอกลิงก์โปรไฟล์เรียบร้อยแล้ว");
        })
        .catch(() => {
          showToast("ไม่สามารถคัดลอกลิงก์ได้");
        });
      return;
    }
    showToast("แชร์ลิงก์: " + shareUrl);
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
    setLightboxIndex((lightboxIndex - 1 + totalPortfolioCount) % totalPortfolioCount);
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
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#faf9f6] pb-12">
      {/* Mobile Top Bar (< md) */}
      <header className="sticky top-0 z-30 flex w-full items-center gap-2 border-b border-slate-100 bg-white px-3 py-3 md:hidden">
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
        <button
          type="button"
          onClick={() => {
            handleShare();
          }}
          aria-label="แชร์โปรไฟล์"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
        >
          <Share2 className="h-4.5 w-4.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            toggleBookmarkListing(listing.id);
          }}
          aria-label="บันทึกรายการโปรด"
          aria-pressed={isBookmarked}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-slate-100"
        >
          <Bookmark className={bookmarkIconClass} />
        </button>
      </header>

      {/* Main Content Container */}
      <div className="mx-auto max-w-5xl px-4 pt-3 md:px-6 md:pt-5">
        {/* Desktop Breadcrumb */}
        <nav
          aria-label="breadcrumb"
          className="mb-4 hidden items-center gap-1.5 text-xs font-medium text-slate-500 md:flex"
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

        {/* 12-Column Responsive Split Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
          {/* Left Column (col-span-8) */}
          <div className="min-w-0 space-y-4 lg:col-span-8">
            {/* 1. Profile Header Card */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-6">
              <div className="flex items-start gap-4 md:gap-5">
                <div className="flex shrink-0 flex-col items-center">
                  <div className="relative h-20 w-20 md:h-28 md:w-28">
                    <img
                      src={listing.avatarUrl}
                      alt={listing.name}
                      className="h-full w-full rounded-full border-4 border-white object-cover object-top shadow-sm ring-1 ring-slate-200"
                    />
                    {listing.isVerified && (
                      <span
                        title="ยืนยันตัวตนแล้ว"
                        className="absolute bottom-0.5 right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#10b981] text-white shadow-sm md:h-7 md:w-7"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  {listing.isVerified && (
                    <span className="mt-2 hidden items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-[#0f766e] md:inline-flex">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#10b981]" />
                      <span>ยืนยันตัวตนแล้ว</span>
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] font-extrabold leading-tight text-slate-900 md:text-[23px]">
                    {listing.name}
                  </h2>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={statusPillClass}>
                      <span className={`h-2 w-2 rounded-full ${statusDotClass}`} />
                      <span className="md:hidden">{statusPillShortLabel}</span>
                      <span className="hidden md:inline">{statusPillLabel}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 text-[13px] font-bold text-slate-900">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span>{ratingMetrics.rating.toFixed(1)}</span>
                      <span className="font-medium text-slate-500">
                        ({ratingMetrics.count} รีวิว)
                      </span>
                    </span>
                  </div>

                  <p className="mt-2.5 hidden text-[13.5px] leading-relaxed text-slate-600 md:block">
                    {listing.description}
                  </p>

                  {displayedTagPills.length > 0 && (
                    <div className="mt-3 hidden flex-wrap gap-2 md:flex">
                      {displayedTagPills.slice(0, 3).map((tag) => {
                        return (
                          <span
                            key={tag.id}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-[#ecfdf5] px-3 py-1 text-xs font-bold text-[#0f766e]"
                          >
                            <Check className="h-3.5 w-3.5 text-[#10b981]" strokeWidth={2.5} />
                            <span>
                              {tag.label} ({tagCounts[tag.id] ?? 0})
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Mobile Compact Tags & 2-Col Quick Action Buttons */}
              {displayedTagPills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 md:hidden">
                  {displayedTagPills.slice(0, 2).map((tag) => {
                    return (
                      <span
                        key={tag.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200/80 bg-[#ecfdf5] px-2.5 py-1 text-[11.5px] font-bold text-[#0f766e]"
                      >
                        <Check className="h-3 w-3 text-[#10b981]" strokeWidth={2.6} />
                        <span>{tag.label}</span>
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="mt-3.5 grid grid-cols-2 gap-2.5 lg:hidden">
                <a
                  href={`tel:${listing.phone}`}
                  onClick={() => {
                    handleCallClick();
                  }}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-3 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98]"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>โทรเลย</span>
                </a>
                <a
                  href={listing.lineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#06c755] px-3 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#05b04c] active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>ทัก LINE</span>
                </a>
              </div>
              {isMarket && (
                <button
                  type="button"
                  onClick={() => {
                    addListingToCart(listing);
                    openCheckout();
                  }}
                  className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-4 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#ea580c] lg:hidden"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>สั่งซื้อผ่านตลาดชุมชน</span>
                </button>
              )}
            </section>

            {/* 2. Recent Work Portfolio Card */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Images className="h-4.5 w-4.5 text-[#0d9488]" />
                  <h3 className="text-[14.5px] font-extrabold text-slate-900 md:text-[15.5px]">
                    ผลงานล่าสุด (Portfolio)
                  </h3>
                </div>
                {totalPortfolioCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSingleLightboxPhoto(null);
                      setLightboxIndex(0);
                    }}
                    className="text-xs font-bold text-[#0d9488] hover:underline"
                  >
                    ดูทั้งหมด ({totalPortfolioCount} รูป)
                  </button>
                )}
              </div>

              {totalPortfolioCount === 0 && (
                <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                  ยังไม่มีรูปภาพผลงานเพิ่มเติม
                </p>
              )}

              {totalPortfolioCount > 0 && (
                <>
                  {/* Desktop 4-Column Grid */}
                  <div className="hidden grid-cols-4 gap-3 md:grid">
                    {desktopPortfolioPhotos.map((item, idx) => {
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSingleLightboxPhoto(null);
                            setLightboxIndex(idx);
                          }}
                          className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left shadow-xs"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.caption}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-2.5 pb-2 pt-5">
                            <p className="line-clamp-1 text-[11px] font-semibold text-white">
                              {item.caption}
                            </p>
                          </div>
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
                          className="relative h-[92px] w-[104px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.caption}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </section>

            {/* 3. Reviews & Q&A Card */}
            <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="hidden items-center justify-between gap-2 px-5 pt-4 md:flex">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4.5 w-4.5 text-[#0d9488]" />
                  <h3 className="text-[15.5px] font-extrabold text-slate-900">
                    รีวิวจากลูกค้า & ถาม-ตอบ (Q&A)
                  </h3>
                </div>
                {activeTab === "reviews" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowReviewForm((prev) => {
                        return !prev;
                      });
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-[#ecfdf5] px-3 text-xs font-bold text-[#0f766e] transition hover:bg-emerald-100"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    <span>เขียนรีวิว</span>
                  </button>
                )}
              </div>

              {/* 2-Tab Switcher */}
              <div className="flex items-center border-b border-slate-100 px-2 md:mt-2 md:px-4">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("reviews");
                  }}
                  className={reviewsTabClass}
                >
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="md:hidden">รีวิว ({listingReviews.length})</span>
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
                    ถาม-ตอบ Q&A ({listingQuestions.length})
                  </span>
                </button>
              </div>

              {/* Reviews Tab Panel */}
              {activeTab === "reviews" && (
                <div className="p-4 md:p-5">
                  <div className="mb-3 flex justify-end md:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setShowReviewForm((prev) => {
                          return !prev;
                        });
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-[#ecfdf5] px-3 text-xs font-bold text-[#0f766e]"
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      <span>เขียนรีวิว</span>
                    </button>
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
                              starClass = "h-6 w-6 fill-amber-400 text-amber-400";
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
                    <p className="py-6 text-center text-sm text-slate-500">
                      ยังไม่มีรีวิวสำหรับผู้ให้บริการนี้ เป็นคนแรกที่เขียนรีวิวเลย!
                    </p>
                  )}

                  <div className="divide-y divide-slate-100">
                    {listingReviews.map((review) => {
                      return (
                        <article key={review.id} className="py-4 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-extrabold text-amber-800">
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
                                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {review.tags.map((tagId) => {
                                      return (
                                        <span
                                          key={tagId}
                                          className="rounded bg-[#ecfdf5] px-2 py-0.5 text-[10.5px] font-semibold text-[#0f766e]"
                                        >
                                          {getQuickTagLabel(tagId)}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1 text-xs font-bold text-slate-800">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              <span>{review.rating.toFixed(1)}</span>
                              <span className="hidden text-slate-400 sm:inline">
                                • {formatRelativeThaiDate(review.createdAt)}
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
                              className="ml-12 mt-2.5 h-20 w-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                            >
                              <img
                                src={review.photoUrl}
                                alt={`รูปรีวิวจาก ${review.authorName}`}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          )}

                          {review.ownerReply && (
                            <div className="ml-12 mt-2.5 rounded-xl border border-emerald-200/70 bg-[#ecfdf5]/70 px-3.5 py-2.5 text-[12.5px]">
                              <span className="inline-flex items-center rounded bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                [เจ้าของร้าน/ช่าง]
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

          {/* Right Column (col-span-4): Sticky Contact Card (Desktop lg+) */}
          <aside className="hidden lg:sticky lg:top-[84px] lg:col-span-4 lg:block">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Phone className="h-4.5 w-4.5 text-[#0d9488]" />
                <h2 className="text-[16px] font-extrabold text-slate-900">
                  {contactCardTitle}
                </h2>
              </div>

              <div className="mt-4 flex items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
                <span className="text-[13px] font-medium text-slate-600">
                  {priceSectionLabel}
                </span>
                <div className="text-right">
                  <p className="text-[15.5px] font-extrabold text-slate-900">
                    {displayedPriceValue}
                  </p>
                  <p className="text-[11px] text-slate-500">{priceSubNote}</p>
                </div>
              </div>

              <div className="mt-3.5 space-y-3 text-[13px]">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-bold text-slate-800">พื้นที่บริการ:</p>
                    <p className="text-slate-600">{serviceAreasDisplay}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <div>
                    <p className="font-bold text-slate-800">เวลาทำการ:</p>
                    <p className="text-slate-600">{listing.workingHours}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <a
                  href={`tel:${listing.phone}`}
                  onClick={() => {
                    handleCallClick();
                  }}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-4 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98]"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>{callButtonDesktopLabel}</span>
                </a>

                <a
                  href={listing.lineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#06c755] px-4 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#05b04c] active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>ทัก LINE โดยตรง</span>
                </a>

                {isMarket && (
                  <button
                    type="button"
                    onClick={() => {
                      addListingToCart(listing);
                      openCheckout();
                    }}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-4 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98]"
                  >
                    <ShoppingCart className="h-4 w-4 shrink-0" />
                    <span>สั่งซื้อผ่านตลาดชุมชน</span>
                  </button>
                )}
              </div>

              <p className="mt-3 text-center text-[11px] font-medium text-slate-500">
                {contactFooterNote}
              </p>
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
              <p className="text-sm font-medium">{activeLightboxItem.caption}</p>
              {lightboxIndex !== null && (
                <span className="shrink-0 rounded-full bg-white/15 px-3 py-0.5 text-xs font-bold">
                  {lightboxIndex + 1} / {totalPortfolioCount}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
