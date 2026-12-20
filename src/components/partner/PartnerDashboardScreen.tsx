"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  Bold,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Code2,
  DollarSign,
  ExternalLink,
  Eye,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Images,
  Italic,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Paperclip,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  RemoveFormatting,
  Search,
  Send,
  Settings,
  Star,
  Store,
  X,
} from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { Sparkline } from "@/components/ui/Sparkline";
import {
  formatThaiTimeLabel,
  getAreaById,
  getCategoryById,
} from "@/lib/format";
import { getListingRatingMetrics } from "@/lib/ranking";

type PartnerSectionId =
  | "overview"
  | "qa"
  | "reviews"
  | "portfolio"
  | "pricing"
  | "profile";

const DEFAULT_PARTNER_ID = "service-decha-electric";

const EXTRA_SAMPLE_PHOTOS = [
  {
    url: "/images/service-plumber.jpg",
    caption: "งานติดตั้งระบบไฟปั๊มน้ำและเบรกเกอร์กันดูด",
  },
  {
    url: "/images/service-electrician.jpg",
    caption: "ตรวจเช็กตู้ควบคุมไฟฟ้าประจำบ้าน ต.แว้ง",
  },
  {
    url: "/images/portfolio-panel.jpg",
    caption: "จัดระเบียบสายไฟตู้คอนซูเมอร์ยูนิตเรียบร้อย",
  },
];

const MOCK_CALL_HISTORY = [
  {
    id: "call-1",
    callerName: "คุณซุลกีฟลี ม.3",
    area: "ต.แว้ง",
    timeLabel: "14:15 น.",
    duration: "3 นาที 12 วิ",
  },
  {
    id: "call-2",
    callerName: "กะห์มาเรียม",
    area: "ต.โละจูด",
    timeLabel: "11:42 น.",
    duration: "4 นาที 05 วิ",
  },
  {
    id: "call-3",
    callerName: "ร้านชำบังดอลอ",
    area: "ต.แว้ง",
    timeLabel: "10:08 น.",
    duration: "2 นาที 48 วิ",
  },
  {
    id: "call-4",
    callerName: "คุณฟารีดะห์",
    area: "ต.แม่ดง",
    timeLabel: "09:20 น.",
    duration: "3 นาที 50 วิ",
  },
];

function extractShortGreetingName(fullName: string): string {
  const firstToken = fullName.trim().split(" ")[0];
  if (firstToken && firstToken.length > 0) {
    return firstToken;
  }
  return fullName;
}

function makeAvatarInitials(authorName: string): string {
  const stripped = authorName
    .replace(/^(คุณ|พี่|ป้า|ลุง|น้อง|ครู)/, "")
    .trim();
  if (stripped.length >= 2) {
    return stripped.slice(0, 2);
  }
  return authorName.trim().slice(0, 2);
}

export function PartnerDashboardScreen() {
  const {
    dataSource,
    state,
    listings,
    reviews,
    questions,
    updatePartnerAvailability,
    addOwnerReply,
    addPartnerPortfolioPhoto,
    showToast,
  } = useKlaiBaan();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replyPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const [activeSection, setActiveSection] =
    useState<PartnerSectionId>("overview");
  const [selectedPartnerId, setSelectedPartnerId] = useState(DEFAULT_PARTNER_ID);
  const [searchQuery, setSearchQuery] = useState("");
  const [replyDraft, setReplyDraft] = useState("");
  const [attachedReplyNote, setAttachedReplyNote] = useState<string | null>(
    null
  );
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showCallHistoryModal, setShowCallHistoryModal] = useState(false);

  const partner = useMemo(() => {
    const found = listings.find((item) => {
      return item.id === selectedPartnerId;
    });
    if (found) {
      return found;
    }
    const primary = listings.find((item) => {
      return item.name.includes("ช่างอับดุล");
    });
    if (primary) {
      return primary;
    }
    const firstService = listings.find((item) => {
      return item.mode === "service";
    });
    if (firstService) {
      return firstService;
    }
    return listings[0];
  }, [listings, selectedPartnerId]);

  const partnerQuestions = useMemo(() => {
    if (!partner) {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((question) => {
      if (question.listingId !== partner.id || question.isHidden) {
        return false;
      }
      if (q.length === 0) {
        return true;
      }
      return (
        question.message.toLowerCase().includes(q) ||
        question.authorName.toLowerCase().includes(q)
      );
    });
  }, [partner, questions, searchQuery]);

  const partnerReviews = useMemo(() => {
    if (!partner) {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((review) => {
      if (review.listingId !== partner.id || review.isHidden) {
        return false;
      }
      if (q.length === 0) {
        return true;
      }
      return (
        review.comment.toLowerCase().includes(q) ||
        review.authorName.toLowerCase().includes(q)
      );
    });
  }, [partner, reviews, searchQuery]);

  const unansweredQuestions = useMemo(() => {
    return partnerQuestions.filter((question) => {
      return question.reply === null;
    });
  }, [partnerQuestions]);

  const unansweredQuestion = unansweredQuestions[0] ?? null;
  const latestQuestion = unansweredQuestion ?? partnerQuestions[0] ?? null;

  if (!partner) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <p className="text-sm font-bold text-slate-800">
          ไม่พบข้อมูลหน้าร้านผู้ให้บริการ
        </p>
        <Link
          href="/"
          className="mt-3 rounded-xl bg-[#0d9488] px-4 py-2 text-xs font-bold text-white"
        >
          กลับหน้าแรกชุมชน
        </Link>
      </div>
    );
  }

  const area = getAreaById(partner.areaId);
  const category = getCategoryById(partner.categoryId);
  let metrics = getListingRatingMetrics(partner, reviews);
  if (dataSource === "supabase") {
    metrics = {
      rating: partner.baseRating,
      count: partner.baseReviewCount,
    };
  }
  const shortGreetingName = extractShortGreetingName(partner.name);

  let viewsToday = 42;
  let baseCallsToday = 6;
  if (partner.id !== DEFAULT_PARTNER_ID) {
    viewsToday = 28;
    baseCallsToday = 4;
  }
  const extraCalls = state.callCounts[partner.id] ?? 0;
  const callsToday = baseCallsToday + extraCalls;
  let partnerPublicHref = `/service/${partner.id}`;
  if (partner.mode === "market") {
    partnerPublicHref = `/market/${partner.id}`;
  }

  const fiveStarCount = Math.max(1, metrics.count - 2);

  let heroCardClass =
    "rounded-2xl border border-teal-200/80 bg-[#eefaf7] px-4 py-4 shadow-sm transition lg:px-5 lg:py-4";
  let statusDotClass = "h-2.5 w-2.5 rounded-full bg-[#10b981]";
  let statusTextClass =
    "text-[18px] font-extrabold text-emerald-700 lg:text-[17px]";
  let statusHeadline = "ว่างพร้อมรับงาน";
  let statusHelper = `ลูกค้าในพื้นที่ ${area.shortName} สามารถเห็นเบอร์โทรและติดต่อคุณได้ทันที`;
  let switchTrackClass =
    "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full bg-[#0d9488] p-1 shadow-inner transition";
  let switchKnobClass =
    "inline-block h-6 w-6 translate-x-6 rounded-full bg-white shadow transition";
  let onlineBadgeClass =
    "inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/80";
  let onlineDotClass = "h-2 w-2 rounded-full bg-emerald-500";
  let onlineBadgeText = "กำลังออนไลน์";

  if (!partner.isAvailable) {
    heroCardClass =
      "rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 shadow-sm transition lg:px-5 lg:py-4";
    statusDotClass = "h-2.5 w-2.5 rounded-full bg-rose-500";
    statusTextClass = "text-[18px] font-extrabold text-rose-700 lg:text-[17px]";
    statusHeadline = "พักรับงานชั่วคราว";
    statusHelper = "หน้าแรกจะแสดงสถานะพักรับงานจนกว่าคุณจะเปิดรับอีกครั้ง";
    switchTrackClass =
      "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full bg-slate-300 p-1 shadow-inner transition";
    switchKnobClass =
      "inline-block h-6 w-6 translate-x-0 rounded-full bg-white shadow transition";
    onlineBadgeClass =
      "inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200";
    onlineDotClass = "h-2 w-2 rounded-full bg-rose-500";
    onlineBadgeText = "พักรับงาน";
  }

  const navItems: Array<{
    id: PartnerSectionId;
    label: string;
    badge: number | null;
    activeBadgeStyle: string;
    idleBadgeStyle: string;
  }> = [
    {
      id: "overview",
      label: "แดชบอร์ดหลัก",
      badge: null,
      activeBadgeStyle: "",
      idleBadgeStyle: "",
    },
    {
      id: "qa",
      label: "คำถามลูกค้า (Q&A)",
      badge: unansweredQuestions.length,
      activeBadgeStyle: "bg-white/25 text-white",
      idleBadgeStyle: "bg-[#f97316] text-white",
    },
    {
      id: "reviews",
      label: "รีวิว & คะแนน",
      badge: metrics.count,
      activeBadgeStyle: "bg-white/25 text-white",
      idleBadgeStyle: "bg-[#f97316] text-white",
    },
    {
      id: "portfolio",
      label: "อัลบั้มผลงาน",
      badge: null,
      activeBadgeStyle: "",
      idleBadgeStyle: "",
    },
    {
      id: "pricing",
      label: "อัตราค่าบริการ",
      badge: null,
      activeBadgeStyle: "",
      idleBadgeStyle: "",
    },
    {
      id: "profile",
      label: "ข้อมูลหน้าร้าน & พื้นที่",
      badge: null,
      activeBadgeStyle: "",
      idleBadgeStyle: "",
    },
  ];

  function renderNavIcon(id: PartnerSectionId) {
    switch (id) {
      case "overview":
        return <LayoutDashboard className="h-4 w-4 shrink-0" />;
      case "qa":
        return <MessageSquare className="h-4 w-4 shrink-0" />;
      case "reviews":
        return <Star className="h-4 w-4 shrink-0" />;
      case "portfolio":
        return <Images className="h-4 w-4 shrink-0" />;
      case "pricing":
        return <DollarSign className="h-4 w-4 shrink-0" />;
      case "profile":
        return <Store className="h-4 w-4 shrink-0" />;
    }
  }

  function handleReplySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!latestQuestion || !partner) {
      return;
    }
    if (replyDraft.trim().length === 0) {
      showToast("กรุณาพิมพ์ข้อความตอบกลับลูกค้าก่อนส่ง");
      return;
    }
    let finalMessage = replyDraft.trim();
    if (attachedReplyNote) {
      finalMessage = `${finalMessage} (${attachedReplyNote})`;
    }
    addOwnerReply(latestQuestion.id, partner.name, finalMessage);
    setReplyDraft("");
    setAttachedReplyNote(null);
  }

  function handleReplyPhotoAttach(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setAttachedReplyNote(`แนบรูป: ${file.name}`);
    showToast(`แนบรูป "${file.name}" พร้อมส่งคำตอบแล้ว`);
    event.target.value = "";
  }

  function handleWorkPhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !partner) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        return;
      }
      addPartnerPortfolioPhoto(
        partner.id,
        reader.result,
        `อัปเดตผลงานเมื่อ ${formatThaiTimeLabel(new Date().toISOString())}`
      );
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function handleAddSamplePortfolio() {
    if (!partner) {
      return;
    }
    const existingUrls = new Set(
      partner.portfolio.map((item) => {
        return item.imageUrl;
      })
    );
    const pick = EXTRA_SAMPLE_PHOTOS.find((sample) => {
      return !existingUrls.has(sample.url);
    });
    if (pick) {
      addPartnerPortfolioPhoto(partner.id, pick.url, pick.caption);
      return;
    }
    addPartnerPortfolioPhoto(
      partner.id,
      "/images/portfolio-panel.jpg",
      `งานตรวจเช็กไฟฟ้าเพิ่มเติม (${formatThaiTimeLabel(new Date().toISOString())})`
    );
  }

  const isOverview = activeSection === "overview";
  const showQa = isOverview || activeSection === "qa";
  const showPortfolio = isOverview || activeSection === "portfolio";
  const showReviews = isOverview || activeSection === "reviews";
  const showServiceInfo =
    isOverview || activeSection === "profile" || activeSection === "pricing";

  let rowGridClass = "grid grid-cols-1 gap-5";
  if (isOverview) {
    rowGridClass = "grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]";
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#faf9f6]">
      {/* Hidden shared file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(event) => {
          handleWorkPhotoChange(event);
        }}
        className="hidden"
      />
      <input
        ref={replyPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={(event) => {
          handleReplyPhotoAttach(event);
        }}
        className="hidden"
      />

      {/* Desktop Full-Width Top Header Bar */}
      <header className="sticky top-0 z-30 hidden h-[68px] border-b border-slate-200 bg-white lg:block">
        <div className="flex h-full w-full items-center justify-between gap-4 px-5">
          {/* Brand */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d9488] text-white shadow-sm transition hover:bg-[#0f766e]"
              aria-label="กลับหน้าชุมชน"
            >
              <Home className="h-5 w-5" />
            </Link>
            <div className="leading-tight">
              <p className="text-[15.5px] font-extrabold text-slate-900">
                KlaiBaan ใกล้บ้าน • สำหรับผู้ให้บริการ (Partner Portal)
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-[11px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <BadgeCheck className="h-3.5 w-3.5 fill-emerald-100" />
                  <span>พาร์ตเนอร์ยืนยันแล้ว</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#0d9488]" />
                  <span>อ.แว้ง • {area.shortName}</span>
                </span>
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="hidden max-w-[340px] flex-1 items-center rounded-full border border-slate-200 bg-[#faf9f6] px-3.5 py-2 transition focus-within:border-[#0d9488] focus-within:bg-white lg:flex">
            <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
              }}
              placeholder="ค้นหาคำถาม รีวิว หรือประวัติงาน..."
              aria-label="ค้นหาคำถาม รีวิว หรือประวัติงาน"
              className="w-full bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Right Status + Bell + Profile */}
          <div className="flex shrink-0 items-center gap-3">
            <span className={onlineBadgeClass}>
              <span className={onlineDotClass} />
              <span>{onlineBadgeText}</span>
            </span>

            <button
              type="button"
              onClick={() => {
                setActiveSection("qa");
              }}
              aria-label="คำถามรอตอบ"
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-[#ecfdf5] hover:text-[#0d9488]"
            >
              <Bell className="h-4 w-4" />
              {unansweredQuestions.length > 0 && (
                <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSettingsModal(true);
              }}
              className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left transition hover:bg-slate-50"
            >
              <img
                src={partner.avatarUrl}
                alt={partner.name}
                className="h-9 w-9 rounded-full border border-slate-200 object-cover object-top"
              />
              <div className="leading-tight">
                <p className="max-w-[130px] truncate text-xs font-bold text-slate-900">
                  {shortGreetingName}
                </p>
                <p className="max-w-[130px] truncate text-[10.5px] text-slate-500">
                  {category.label}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Header */}
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-3 md:px-5">
          <Link
            href="/"
            aria-label="กลับหน้าแรกชุมชน"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="truncate text-[16px] font-extrabold text-slate-900">
            จัดการหน้าร้าน (Partner Lite)
          </h1>
          <button
            type="button"
            onClick={() => {
              setShowSettingsModal(true);
            }}
            aria-label="ตั้งค่าหน้าร้าน"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>

        <div className="no-scrollbar hidden gap-2 overflow-x-auto px-5 pb-3 md:flex">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            let pillClass =
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600";
            if (isActive) {
              pillClass =
                "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0d9488] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm";
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                }}
                className={pillClass}
              >
                {renderNavIcon(item.id)}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Full-Width Left-Sidebar Desktop Workspace */}
      <div className="flex flex-1 items-start">
        {/* Desktop Full-Height White Sidebar */}
        <aside
          aria-label="เมนูพาร์ตเนอร์"
          className="no-scrollbar sticky top-[68px] hidden h-[calc(100vh-68px)] w-[228px] shrink-0 flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white px-3 py-4 lg:flex"
        >
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              let buttonClass =
                "flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium text-slate-700 transition hover:bg-slate-50";
              let badgeClass = item.idleBadgeStyle;
              if (isActive) {
                buttonClass =
                  "flex w-full items-center justify-between gap-2 rounded-xl bg-[#0d9488] px-3.5 py-2.5 text-left text-[13.5px] font-bold text-white shadow-sm transition";
                badgeClass = item.activeBadgeStyle;
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                  }}
                  className={buttonClass}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {renderNavIcon(item.id)}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== null && (
                    <span
                      className={`inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold ${badgeClass}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setShowSettingsModal(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>ตั้งค่าระบบ</span>
            </button>
          </nav>

          {/* Bottom Support Links matching mockup */}
          <div className="space-y-1 border-t border-slate-100 pt-3">
            <a
              href="tel:0810009999"
              className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#ecfdf5] hover:text-[#0d9488]"
            >
              <PhoneCall className="h-4 w-4 text-slate-500" />
              <span>สายด่วนพาร์ตเนอร์</span>
            </a>
            <button
              type="button"
              onClick={() => {
                showToast("ศูนย์ช่วยเหลือพาร์ตเนอร์เปิดทำการทุกวัน 08:00 - 20:00 น.");
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-[#ecfdf5] hover:text-[#0d9488]"
            >
              <HelpCircle className="h-4 w-4 text-slate-500" />
              <span>ศูนย์ช่วยเหลือ</span>
            </button>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="mx-auto w-full max-w-[460px] flex-1 space-y-4 px-4 py-4 md:max-w-none md:px-5 lg:space-y-5 lg:p-6">
          {/* Mobile/Tablet Profile Card */}
          <section className="kb-card flex items-center gap-3.5 rounded-2xl p-3.5 lg:hidden">
            <div className="relative h-16 w-16 shrink-0">
              <img
                src={partner.avatarUrl}
                alt={partner.name}
                className="h-full w-full rounded-full border-2 border-[#ecfdf5] object-cover object-top shadow-sm"
              />
              {partner.isVerified && (
                <span className="absolute bottom-0 right-0 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-emerald-600 shadow">
                  <BadgeCheck className="h-4 w-4 fill-emerald-100" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[16.5px] font-extrabold leading-snug text-slate-900">
                {partner.name}
              </h2>
              <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                {area.shortName} • {category.label}
              </p>
              <Link
                href={partnerPublicHref}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#0d9488] hover:underline"
              >
                <span>ดูหน้าร้านจริง</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </section>

          {/* Desktop Greeting + Inline Availability Status Card */}
          {isOverview && (
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
              <div className="hidden lg:block">
                <h1 className="text-[28px] font-extrabold leading-tight text-slate-900">
                  สวัสดีครับ {shortGreetingName}!
                </h1>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  ข้อมูลอัปเดตล่าสุดของร้านวันนี้
                </p>
              </div>

              <div aria-label="สถานะรับงานวันนี้" className={heroCardClass}>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-1 flex-col gap-1 lg:flex-row lg:items-center lg:gap-5">
                    <p className="shrink-0 text-xs font-bold text-slate-800 lg:text-[13.5px]">
                      สถานะรับงานวันนี้:
                    </p>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={statusDotClass} />
                        <span className={statusTextClass}>
                          {statusHeadline}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600 lg:text-[12px]">
                        {statusHelper}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={partner.isAvailable}
                    aria-label="เปิดหรือปิดสถานะว่างพร้อมรับงาน"
                    onClick={() => {
                      updatePartnerAvailability(
                        partner.id,
                        !partner.isAvailable
                      );
                    }}
                    className={switchTrackClass}
                  >
                    <span className={switchKnobClass} />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 4-Column KPI Row on Desktop / 3-Column Compact Row on Mobile */}
          {isOverview && (
            <section
              aria-label="สถิติวันนี้"
              className="grid grid-cols-3 gap-2.5 lg:grid-cols-4 lg:gap-4"
            >
              {/* KPI 1: Views */}
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-2.5 py-3.5 text-center lg:border-slate-200/80 lg:bg-white lg:p-4 lg:text-left lg:shadow-sm">
                <div className="flex items-center justify-center gap-2 lg:justify-start">
                  <Eye className="h-4 w-4 text-[#0d9488]" />
                  <p className="hidden text-[13px] font-bold text-slate-800 lg:inline">
                    คนเข้าชมร้านวันนี้
                  </p>
                </div>
                <div className="mt-1.5 flex items-end justify-center gap-2 lg:mt-3 lg:justify-between">
                  <div>
                    <p className="text-[17px] font-extrabold leading-tight text-slate-900 lg:text-[26px]">
                      {viewsToday} คน
                    </p>
                    <p className="mt-0.5 text-[10.5px] font-semibold text-slate-600 lg:mt-1 lg:text-xs lg:text-emerald-700">
                      <span className="lg:hidden">เข้าชมวันนี้</span>
                      <span className="hidden lg:inline">+12% จากเมื่อวาน</span>
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <Sparkline points={[18, 24, 21, 30, 35, viewsToday]} />
                  </div>
                </div>
              </div>

              {/* KPI 2: Calls */}
              <div className="rounded-2xl border border-emerald-100 bg-[#ecfdf5] px-2.5 py-3.5 text-center lg:border-slate-200/80 lg:bg-white lg:p-4 lg:text-left lg:shadow-sm">
                <div className="flex items-center justify-center gap-2 lg:justify-start">
                  <PhoneCall className="h-4 w-4 text-[#0d9488]" />
                  <p className="hidden text-[13px] font-bold text-slate-800 lg:inline">
                    ลูกค้ากดโทรติดต่อ
                  </p>
                </div>
                <div className="mt-1.5 flex items-end justify-center gap-2 lg:mt-3 lg:justify-between">
                  <div>
                    <p className="text-[17px] font-extrabold leading-tight text-slate-900 lg:text-[26px]">
                      {callsToday} ครั้ง
                    </p>
                    <p className="mt-0.5 text-[10.5px] font-semibold text-slate-600 lg:mt-1 lg:text-xs">
                      <span className="lg:hidden">กดโทรหา</span>
                      <span className="hidden lg:inline">
                        เฉลี่ย 3.4 นาที/สาย
                      </span>
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <Sparkline points={[2, 4, 3, 5, 3, callsToday]} />
                  </div>
                </div>
              </div>

              {/* KPI 3 (Desktop only): Unanswered Questions */}
              <div className="hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:block">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-slate-600" />
                    <span className="text-[13px] font-bold text-slate-800">
                      คำถามรอตอบ
                    </span>
                  </span>
                  {unansweredQuestions.length > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      รอตอบกลับ
                    </span>
                  )}
                  {unansweredQuestions.length === 0 && (
                    <span className="rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      ครบแล้ว
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[26px] font-extrabold leading-tight text-slate-900">
                  {unansweredQuestions.length} ข้อความ
                </p>
              </div>

              {/* KPI 4: Average Rating */}
              <div className="rounded-2xl border border-amber-100 bg-amber-50/80 px-2.5 py-3.5 text-center lg:border-slate-200/80 lg:bg-white lg:p-4 lg:text-left lg:shadow-sm">
                <div className="flex items-center justify-center gap-2 lg:justify-start">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <p className="hidden text-[13px] font-bold text-slate-800 lg:inline">
                    คะแนนรีวิวเฉลี่ย
                  </p>
                </div>
                <div className="mt-1.5">
                  <p className="text-[17px] font-extrabold leading-tight text-slate-900 lg:mt-3 lg:text-[26px]">
                    {metrics.rating.toFixed(1)}
                    <span className="hidden text-sm font-medium text-slate-400 lg:inline">
                      {" "}
                      / 5.0
                    </span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-semibold text-slate-600 lg:mt-1 lg:text-xs lg:text-slate-500">
                    <span className="lg:hidden">{metrics.count} รีวิว</span>
                    <span className="hidden lg:inline">
                      {metrics.count} รีวิว (5 ดาว {fiveStarCount} รีวิว)
                    </span>
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Middle Row: Q&A (1.5fr) | Portfolio (1fr) */}
          {(showQa || showPortfolio) && (
            <div className={rowGridClass}>
              {showQa && (
                <section className="kb-card rounded-2xl p-4 lg:p-5">
                  <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <MessageSquare className="h-4 w-4 text-[#0d9488]" />
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      คำถามล่าสุดจากลูกค้า (Q&A)
                    </h2>
                  </div>

                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <p className="text-[13px] font-bold text-slate-800">
                      คำถามรอตอบกลับ ({unansweredQuestions.length} รายการ)
                    </p>
                    {unansweredQuestion && (
                      <span className="inline-flex rounded-md bg-amber-100/90 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                        ใหม่
                      </span>
                    )}
                    {!unansweredQuestion && latestQuestion && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>ตอบครบแล้ว</span>
                      </span>
                    )}
                  </div>

                  {!latestQuestion && (
                    <p className="rounded-xl bg-[#faf9f6] py-6 text-center text-xs text-slate-500">
                      ไม่พบคำถามจากลูกค้าในเงื่อนไขนี้
                    </p>
                  )}

                  {latestQuestion && (
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#faf9f6] p-3.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-[#0d9488]">
                          {makeAvatarInitials(latestQuestion.authorName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900">
                            {latestQuestion.authorName}{" "}
                            <span className="font-normal text-slate-400">
                              • {formatThaiTimeLabel(latestQuestion.createdAt)}
                            </span>
                          </p>
                          <p className="mt-1 text-[13.5px] leading-relaxed text-slate-800">
                            {latestQuestion.message}
                          </p>

                          {latestQuestion.reply && (
                            <div className="mt-2.5 rounded-lg border-l-2 border-[#0d9488] bg-[#ecfdf5] px-3 py-2">
                              <span className="inline-flex rounded bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                [เจ้าของร้าน/ช่าง]
                              </span>
                              <p className="mt-1 text-xs leading-relaxed text-slate-800">
                                {latestQuestion.reply.message}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {!latestQuestion.reply && (
                        <form
                          onSubmit={(event) => {
                            handleReplySubmit(event);
                          }}
                          className="space-y-2.5"
                        >
                          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-[#0d9488] focus-within:ring-2 focus-within:ring-teal-500/15">
                            <textarea
                              rows={3}
                              value={replyDraft}
                              onChange={(event) => {
                                setReplyDraft(event.target.value);
                              }}
                              placeholder="พิมพ์ข้อความตอบกลับลูกค้า..."
                              className="w-full resize-none bg-transparent p-3 pb-1 text-sm text-slate-900 focus:outline-none"
                            />
                            <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/50 px-3 py-1.5 text-slate-400">
                              <Bold className="h-3.5 w-3.5" />
                              <Italic className="h-3.5 w-3.5" />
                              <button
                                type="button"
                                onClick={() => {
                                  replyPhotoInputRef.current?.click();
                                }}
                                aria-label="แนบรูปจากเครื่องมือ"
                                className="hover:text-[#0d9488]"
                              >
                                <ImageIcon className="h-3.5 w-3.5" />
                              </button>
                              <Code2 className="h-3.5 w-3.5" />
                              <RemoveFormatting className="h-3.5 w-3.5" />
                            </div>
                          </div>

                          {attachedReplyNote && (
                            <p className="text-[11.5px] font-semibold text-[#0d9488]">
                              {attachedReplyNote}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                replyPhotoInputRef.current?.click();
                              }}
                              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-[#0d9488]"
                            >
                              <Paperclip className="h-3.5 w-3.5" />
                              <span>แนบรูปภาพ</span>
                            </button>
                            <button
                              type="submit"
                              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98]"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>ส่งคำตอบกลับ</span>
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </section>
              )}

              {showPortfolio && (
                <section className="kb-card rounded-2xl p-4 lg:p-5">
                  <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <Camera className="h-4 w-4 text-[#0d9488]" />
                    <h2 className="text-[15.5px] font-extrabold text-slate-900">
                      จัดการผลงานหน้าร้าน (Portfolio)
                    </h2>
                  </div>

                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-[13px] font-bold text-slate-800">
                      รูปภาพผลงาน ({partner.portfolio.length} รูป)
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection("portfolio");
                      }}
                      className="text-xs font-bold text-[#0d9488] hover:underline"
                    >
                      + จัดการอัลบั้ม
                    </button>
                  </div>

                  <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-3 lg:gap-2.5 lg:overflow-visible xl:grid-cols-5">
                    {partner.portfolio.map((item) => {
                      return (
                        <div
                          key={item.id}
                          className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:aspect-square lg:h-auto lg:w-full"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.caption}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        fileInputRef.current?.click();
                      }}
                      className="flex h-[84px] w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-[#faf9f6] text-slate-600 transition hover:border-[#0d9488] hover:bg-[#ecfdf5] hover:text-[#0d9488] lg:aspect-square lg:h-auto lg:w-full"
                    >
                      <Plus className="h-5 w-5" />
                      <span className="text-[10.5px] font-bold">
                        อัปโหลดรูปใหม่
                      </span>
                    </button>
                  </div>

                  {activeSection === "portfolio" && (
                    <button
                      type="button"
                      onClick={() => {
                        handleAddSamplePortfolio();
                      }}
                      className="mt-3 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-[#0d9488] hover:text-[#0d9488]"
                    >
                      + เพิ่มรูปตัวอย่างด่วน
                    </button>
                  )}
                </section>
              )}
            </div>
          )}

          {/* Bottom Row: Recent Reviews (1.5fr) | Service Info & Area (1fr) */}
          {(showReviews || showServiceInfo) && (
            <div className={rowGridClass}>
              {showReviews && (
                <section className="kb-card rounded-2xl p-4 lg:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <h2 className="text-[15.5px] font-extrabold text-slate-900">
                        ความคิดเห็นล่าสุดจากลูกค้า (Recent Reviews)
                      </h2>
                    </div>
                  </div>

                  <p className="mb-3 text-[13px] font-bold text-slate-800">
                    รีวิวและคำชมล่าสุด ({metrics.count} รีวิว)
                  </p>

                  {partnerReviews.length === 0 && (
                    <p className="py-5 text-center text-xs text-slate-500">
                      ยังไม่มีรีวิวในเงื่อนไขนี้
                    </p>
                  )}

                  <div className="divide-y divide-slate-100">
                    {partnerReviews.map((review) => {
                      return (
                      <div
                        key={review.id}
                        className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-[#0d9488]">
                          {review.authorInitials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-900">
                            <span>{review.authorName}</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-600">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              <span>{review.rating.toFixed(1)}</span>
                            </span>
                            <span className="font-normal text-slate-400">
                              • {formatThaiTimeLabel(review.createdAt)}
                            </span>
                          </p>
                          <p className="mt-1 text-[13px] leading-relaxed text-slate-700">
                            {review.comment}
                          </p>
                          {review.photoUrl && (
                            <img
                              src={review.photoUrl}
                              alt={`รูปจากรีวิวของ ${review.authorName}`}
                              className="mt-2 h-16 w-16 rounded-lg object-cover ring-1 ring-slate-200"
                            />
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {showServiceInfo && (
                <section className="kb-card flex flex-col justify-between rounded-2xl p-4 lg:p-5">
                  <div>
                    <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
                      <MapPin className="h-4 w-4 text-[#0d9488]" />
                      <h2 className="text-[15.5px] font-extrabold text-slate-900">
                        ข้อมูลบริการและพื้นที่รับงาน
                      </h2>
                    </div>

                    <div className="space-y-3 text-[13px]">
                      <div className="flex items-start gap-3">
                        <span className="w-[88px] shrink-0 font-semibold text-slate-500">
                          บริการหลัก:
                        </span>
                        <span className="flex-1 font-semibold text-slate-900">
                          {category.label} / {partner.tagline}
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="w-[88px] shrink-0 font-semibold text-slate-500">
                          พื้นที่บริการ:
                        </span>
                        <span className="flex-1 font-semibold text-slate-900">
                          {partner.serviceAreasLabel}
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="w-[88px] shrink-0 font-semibold text-slate-500">
                          ราคาเริ่มต้น:
                        </span>
                        <span className="flex-1 font-bold text-[#0d9488]">
                          {partner.priceDisplay} (ตามประเมินหน้างาน)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettingsModal(true);
                      }}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-[#0d9488]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>แก้ไขข้อมูลบริการ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCallHistoryModal(true);
                      }}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-[#0d9488]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#0d9488]" />
                      <span>ดูประวัติการโทร ({callsToday} สาย)</span>
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Mobile Footer Link */}
          <button
            type="button"
            onClick={() => {
              setShowSettingsModal(true);
            }}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-[#0d9488] lg:hidden"
          >
            <Pencil className="h-4 w-4 text-[#0d9488]" />
            <span>แก้ไขข้อมูลบริการ / ตั้งค่าหน้าร้าน</span>
          </button>
        </main>
      </div>

      {/* Settings & Demo Switcher Modal */}
      {showSettingsModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตั้งค่าหน้าร้านผู้ให้บริการ
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowSettingsModal(false);
                }}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4 text-xs">
              <div>
                <label className="mb-1.5 block font-bold text-slate-700">
                  สลับบัญชีผู้ให้บริการเพื่อทดสอบ (Demo)
                </label>
                <select
                  value={partner.id}
                  onChange={(event) => {
                    setSelectedPartnerId(event.target.value);
                    setReplyDraft("");
                  }}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#0d9488] focus:outline-none"
                >
                  {listings.map((item) => {
                    return (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1 rounded-xl bg-[#faf9f6] p-3 text-slate-700">
                <p>
                  <strong>เบอร์โทร:</strong> {partner.phoneDisplay}
                </p>
                <p>
                  <strong>LINE ID:</strong> {partner.lineId}
                </p>
                <p>
                  <strong>ราคา:</strong> {partner.priceDisplay}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-1">
                <Link
                  href={partnerPublicHref}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] font-bold text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>เปิดดูหน้าร้านสาธารณะ</span>
                </Link>
                <Link
                  href="/partner/register"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50"
                >
                  สมัครเพิ่มช่าง / ร้านค้าใหม่
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Call History Modal */}
      {showCallHistoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                ประวัติการโทรติดต่อวันนี้ ({MOCK_CALL_HISTORY.length} รายการล่าสุด)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCallHistoryModal(false);
                }}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 p-4">
              {MOCK_CALL_HISTORY.map((call) => {
                return (
                  <div
                    key={call.id}
                    className="flex items-center justify-between py-2.5 text-xs first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {call.callerName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {call.area} • {call.timeLabel}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[11px] font-bold text-[#0d9488]">
                      {call.duration}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
