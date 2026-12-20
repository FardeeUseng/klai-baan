"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  approvePartnerAction,
  createOrderAction,
  registerPartnerAction,
  submitCommentAction,
  submitReviewAction,
  toggleAvailabilityAction,
  toggleEmergencyAlertAction,
} from "@/app/actions/klaibaan";
import { INITIAL_CART_ITEMS } from "@/data/mockData";
import {
  formatCurrentClockLabel,
  getAreaById,
  getCategoryById,
  maskPhoneNumber,
} from "@/lib/format";
import {
  getAllListings,
  getAllNotifications,
  getAllQuestions,
  getAllReviews,
  getBatchDeliveryGroups,
} from "@/lib/repository";
import {
  createDefaultPersistedState,
  loadPersistedState,
  savePersistedState,
} from "@/lib/storage";
import type {
  AlertSeverity,
  BatchDeliveryGroup,
  CartItem,
  CategoryId,
  DeliverySlotId,
  FeedMode,
  ListingItem,
  NotificationItem,
  PaymentMethod,
  PendingPartner,
  PersistedAppState,
  QuestionItem,
  QuickTagId,
  ReviewItem,
  SubDistrictId,
  SubmittedMarketOrder,
} from "@/types/klaibaan";

interface AddReviewInput {
  listingId: string;
  authorName: string;
  rating: number;
  comment: string;
  tags: QuickTagId[];
  photoUrl: string | null;
}

interface AddQuestionInput {
  listingId: string;
  authorName: string;
  message: string;
}

interface SubmitPartnerInput {
  name: string;
  categoryId: CategoryId;
  areaId: Exclude<SubDistrictId, "all">;
  phone: string;
  lineId: string;
  startingPrice: number;
  priceUnitLabel: string;
  deliverySlot?: string;
  samplePhotos?: string[];
  note: string;
}

interface SubmitMarketOrderInput {
  slotId: DeliverySlotId;
  slotLabel: string;
  areaId: Exclude<SubDistrictId, "all">;
  customerName: string;
  houseAddress: string;
  phone: string;
  paymentMethod: PaymentMethod;
  note: string;
}

interface KlaiBaanContextValue {
  isHydrated: boolean;
  state: PersistedAppState;
  listings: ListingItem[];
  reviews: ReviewItem[];
  questions: QuestionItem[];
  deliveryGroups: BatchDeliveryGroup[];
  notifications: NotificationItem[];
  pendingPartners: PendingPartner[];
  unreadNotificationCount: number;
  searchQuery: string;
  selectedCategory: CategoryId | null;
  onlyAvailable: boolean;
  toastMessage: string | null;
  clearToast: () => void;
  showToast: (message: string) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (categoryId: CategoryId | null) => void;
  setOnlyAvailable: (enabled: boolean) => void;
  clearFeedFilters: () => void;
  setSelectedArea: (area: SubDistrictId) => void;
  setActiveMode: (mode: FeedMode) => void;
  recordCategoryClick: (categoryId: CategoryId) => void;
  resetCategoryPreferences: () => void;
  addReview: (input: AddReviewInput) => void;
  addQuestion: (input: AddQuestionInput) => void;
  addOwnerReply: (questionId: string, ownerName: string, message: string) => void;
  updatePartnerAvailability: (listingId: string, isAvailable: boolean) => void;
  addPartnerPortfolioPhoto: (
    listingId: string,
    imageUrl: string,
    caption: string
  ) => void;
  toggleEmergencyAlert: (isEnabled: boolean) => void;
  updateEmergencyAlert: (message: string, severity: AlertSeverity) => void;
  approvePartner: (partnerId: string) => void;
  rejectPartner: (partnerId: string) => void;
  submitPartnerApplication: (input: SubmitPartnerInput) => void;
  toggleBannerActive: (bannerId: string) => void;
  updateBannerWeight: (bannerId: string, weight: number) => void;
  toggleReviewHidden: (reviewId: string) => void;
  deleteReview: (reviewId: string) => void;
  toggleQuestionHidden: (questionId: string) => void;
  deleteQuestion: (questionId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  updateCartItemQty: (itemId: string, delta: number) => void;
  restoreDefaultCart: () => void;
  addListingToCart: (listing: ListingItem) => void;
  submitMarketOrder: (input: SubmitMarketOrderInput) => SubmittedMarketOrder | null;
  recordListingCall: (listingId: string) => void;
  toggleBookmarkListing: (listingId: string) => void;
  resetAllDemoData: () => void;
}

const KlaiBaanContext = createContext<KlaiBaanContextValue | null>(null);

function makeInitials(thaiName: string): string {
  const cleaned = thaiName.trim();
  if (cleaned.length === 0) {
    return "ลค";
  }
  const withoutPrefix = cleaned.replace(/^(คุณ|ป้า|ลุง|พี่|น้อง|ครู)/, "").trim();
  if (withoutPrefix.length >= 2) {
    return withoutPrefix.slice(0, 2);
  }
  return cleaned.slice(0, 2);
}

function getDefaultImagesForCategory(categoryId: CategoryId): {
  avatarUrl: string;
  coverUrl: string;
} {
  switch (categoryId) {
    case "electrician":
      return {
        avatarUrl: "/images/service-electrician.jpg",
        coverUrl: "/images/portfolio-panel.jpg",
      };
    case "ac":
      return {
        avatarUrl: "/images/service-ac.jpg",
        coverUrl: "/images/banner-ac-service.jpg",
      };
    case "plumber":
      return {
        avatarUrl: "/images/service-plumber.jpg",
        coverUrl: "/images/service-plumber.jpg",
      };
    case "garden":
      return {
        avatarUrl: "/images/service-garden.jpg",
        coverUrl: "/images/service-garden.jpg",
      };
    case "transport":
      return {
        avatarUrl: "/images/service-truck.jpg",
        coverUrl: "/images/service-truck.jpg",
      };
    case "food":
      return {
        avatarUrl: "/images/market-food.jpg",
        coverUrl: "/images/banner-food-delivery.jpg",
      };
    case "produce":
      return {
        avatarUrl: "/images/market-produce.jpg",
        coverUrl: "/images/banner-produce.jpg",
      };
    case "otop":
      return {
        avatarUrl: "/images/market-otop.jpg",
        coverUrl: "/images/market-otop.jpg",
      };
  }
}

export function KlaiBaanProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedAppState>(() => {
    return createDefaultPersistedState();
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const loaded = loadPersistedState();
    setState(loaded);
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    savePersistedState(state);
  }, [state, isHydrated]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
    return () => {
      window.clearTimeout(timer);
    };
  }, [toastMessage]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const setSelectedCategory = useCallback((categoryId: CategoryId | null) => {
    setState((prev) => {
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          selectedCategory: categoryId,
        },
      };
    });
  }, []);

  const setOnlyAvailable = useCallback((enabled: boolean) => {
    setState((prev) => {
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          onlyAvailable: enabled,
        },
      };
    });
  }, []);

  const clearFeedFilters = useCallback(() => {
    setSearchQuery("");
    setState((prev) => {
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          selectedArea: "all",
          activeMode: "all",
          selectedCategory: null,
          onlyAvailable: false,
        },
      };
    });
  }, []);

  const setSelectedArea = useCallback((area: SubDistrictId) => {
    setState((prev) => {
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          selectedArea: area,
        },
      };
    });
  }, []);

  const setActiveMode = useCallback((mode: FeedMode) => {
    setState((prev) => {
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          activeMode: mode,
        },
      };
    });
  }, []);

  const recordCategoryClick = useCallback((categoryId: CategoryId) => {
    setState((prev) => {
      const currentCount = prev.preferences.categoryClicks[categoryId] ?? 0;
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          categoryClicks: {
            ...prev.preferences.categoryClicks,
            [categoryId]: currentCount + 1,
          },
        },
      };
    });
  }, []);

  const resetCategoryPreferences = useCallback(() => {
    setState((prev) => {
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          categoryClicks: {},
        },
      };
    });
    showToast("รีเซ็ตความชอบหมวดหมู่แล้ว");
  }, [showToast]);

  const addReview = useCallback(
    (input: AddReviewInput) => {
      const trimmedComment = input.comment.trim();
      if (trimmedComment.length === 0) {
        return;
      }

      const safeAuthor = input.authorName.trim() || "ชาวบ้านในพื้นที่";
      const safeRating = Math.min(5, Math.max(1, Math.round(input.rating)));

      const newReview: ReviewItem = {
        id: `rev-user-${Date.now()}`,
        listingId: input.listingId,
        authorName: safeAuthor,
        authorInitials: makeInitials(safeAuthor),
        rating: safeRating,
        comment: trimmedComment,
        tags: input.tags,
        photoUrl: input.photoUrl,
        createdAt: new Date().toISOString(),
        isHidden: false,
      };

      setState((prev) => {
        return {
          ...prev,
          reviews: [newReview, ...prev.reviews],
        };
      });
      void submitReviewAction({
        listingId: input.listingId,
        authorName: safeAuthor,
        rating: safeRating,
        comment: trimmedComment,
        tags: input.tags,
        photoUrl: input.photoUrl,
      });
      showToast("บันทึกรีวิวขอบคุณที่ช่วยแบ่งปันในชุมชนครับ");
    },
    [showToast]
  );

  const addQuestion = useCallback(
    (input: AddQuestionInput) => {
      const trimmedMessage = input.message.trim();
      if (trimmedMessage.length === 0) {
        return;
      }

      const safeAuthor = input.authorName.trim() || "ลูกบ้านใกล้เคียง";
      const newQuestion: QuestionItem = {
        id: `qa-user-${Date.now()}`,
        listingId: input.listingId,
        authorName: safeAuthor,
        message: trimmedMessage,
        createdAt: new Date().toISOString(),
        reply: null,
        isHidden: false,
      };

      setState((prev) => {
        return {
          ...prev,
          questions: [newQuestion, ...prev.questions],
        };
      });
      void submitCommentAction({
        listingId: input.listingId,
        authorName: safeAuthor,
        message: trimmedMessage,
        isOwnerReply: false,
      });
      showToast("ส่งคำถามสาธารณะเรียบร้อยแล้ว");
    },
    [showToast]
  );

  const addOwnerReply = useCallback(
    (questionId: string, ownerName: string, message: string) => {
      const trimmedMessage = message.trim();
      if (trimmedMessage.length === 0) {
        return;
      }

      const replyRecord = {
        authorName: ownerName,
        message: trimmedMessage,
        createdAt: new Date().toISOString(),
      };

      const matchedQuestion = state.questions.find((item) => {
        return item.id === questionId;
      });
      let targetListingId = "service-decha-electric";
      if (matchedQuestion) {
        targetListingId = matchedQuestion.listingId;
      }

      setState((prev) => {
        const nextQuestions = prev.questions.map((question) => {
          if (question.id !== questionId) {
            return question;
          }
          return {
            ...question,
            reply: replyRecord,
          };
        });

        return {
          ...prev,
          questions: nextQuestions,
          ownerReplies: {
            ...prev.ownerReplies,
            [questionId]: replyRecord,
          },
        };
      });
      void submitCommentAction({
        listingId: targetListingId,
        authorName: ownerName,
        message: trimmedMessage,
        isOwnerReply: true,
        parentId: questionId,
      });
      showToast("บันทึกคำตอบจากเจ้าของร้าน/ช่างแล้ว");
    },
    [state.questions, showToast]
  );

  const updatePartnerAvailability = useCallback(
    (listingId: string, isAvailable: boolean) => {
      const nowIso = new Date().toISOString();
      let availabilityLabel = "พักรับงานชั่วคราว";
      let availabilityDetail = "พักรับงานชั่วคราว กรุณาทัก LINE สอบถามคิวถัดไป";
      let toastText = "เปลี่ยนสถานะเป็นพักรับงานชั่วคราวแล้ว";

      if (isAvailable) {
        availabilityLabel = "ว่างวันนี้";
        availabilityDetail = "ว่างพร้อมรับงานวันนี้ (อัปเดตล่าสุดเมื่อสักครู่)";
        toastText = "เปิดสถานะว่างพร้อมรับงานแล้ว ลูกค้าหน้าแรกจะเห็นทันที";
      }

      setState((prev) => {
        const currentOverride = prev.listingOverrides[listingId] ?? {};
        return {
          ...prev,
          listingOverrides: {
            ...prev.listingOverrides,
            [listingId]: {
              ...currentOverride,
              isAvailable,
              availabilityLabel,
              availabilityDetail,
              updatedAt: nowIso,
            },
          },
        };
      });
      void toggleAvailabilityAction({
        listingId,
        isAvailable,
      });
      showToast(toastText);
    },
    [showToast]
  );

  const addPartnerPortfolioPhoto = useCallback(
    (listingId: string, imageUrl: string, caption: string) => {
      if (imageUrl.trim().length === 0) {
        return;
      }

      const cleanCaption = caption.trim() || "ภาพผลงานล่าสุดจากผู้ให้บริการ";
      const newPhotoItem = {
        id: `port-user-${Date.now()}`,
        imageUrl,
        caption: cleanCaption,
      };

      setState((prev) => {
        const currentOverride = prev.listingOverrides[listingId] ?? {};
        const existingExtra = currentOverride.extraPortfolio ?? [];
        return {
          ...prev,
          listingOverrides: {
            ...prev.listingOverrides,
            [listingId]: {
              ...currentOverride,
              extraPortfolio: [newPhotoItem, ...existingExtra],
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
      showToast("เพิ่มรูปผลงานล่าสุดขึ้นหน้าร้านเรียบร้อยแล้ว");
    },
    [showToast]
  );

  const toggleEmergencyAlert = useCallback(
    (isEnabled: boolean) => {
      setState((prev) => {
        return {
          ...prev,
          emergencyAlert: {
            ...prev.emergencyAlert,
            isEnabled,
            updatedAtLabel: formatCurrentClockLabel(),
          },
        };
      });
      void toggleEmergencyAlertAction({
        isActive: isEnabled,
        title: state.emergencyAlert.message,
        severity: state.emergencyAlert.severity,
      });
      if (isEnabled) {
        showToast("เปิดแถบแจ้งเตือนด่วนหน้าแรกแล้ว");
        return;
      }
      showToast("ปิดแถบแจ้งเตือนด่วนแล้ว");
    },
    [state.emergencyAlert.message, state.emergencyAlert.severity, showToast]
  );

  const updateEmergencyAlert = useCallback(
    (message: string, severity: AlertSeverity) => {
      const trimmed = message.trim();
      if (trimmed.length === 0) {
        return;
      }
      setState((prev) => {
        return {
          ...prev,
          emergencyAlert: {
            ...prev.emergencyAlert,
            message: trimmed,
            severity,
            updatedAtLabel: formatCurrentClockLabel(),
          },
        };
      });
      void toggleEmergencyAlertAction({
        isActive: state.emergencyAlert.isEnabled,
        title: trimmed,
        severity,
      });
      showToast("อัปเดตข้อความแจ้งเตือนฉุกเฉินแล้ว");
    },
    [state.emergencyAlert.isEnabled, showToast]
  );

  const approvePartner = useCallback(
    (partnerId: string) => {
      setState((prev) => {
        if (prev.approvedPartnerIds.includes(partnerId)) {
          return prev;
        }

        const partner = prev.pendingPartners.find((item) => {
          return item.id === partnerId;
        });
        if (!partner) {
          return prev;
        }

        const area = getAreaById(partner.areaId);
        const category = getCategoryById(partner.categoryId);
        let cleanLineId = partner.lineId;
        if (partner.lineId.startsWith("@")) {
          cleanLineId = partner.lineId.slice(1);
        }

        let availabilityLabel = "ว่างวันนี้";
        let priceDisplay = `${partner.priceUnitLabel} ${partner.startingPrice}.-`;
        if (partner.mode === "market") {
          availabilityLabel = "รอบส่งเย็นนี้";
          priceDisplay = `${partner.priceUnitLabel} ${partner.startingPrice}.-`;
        }

        const approvedListing: ListingItem = {
          id: `approved-${partner.id}`,
          mode: partner.mode,
          categoryId: partner.categoryId,
          name: partner.name,
          shortTitle: partner.name,
          tagline: partner.note,
          description: partner.note,
          areaId: partner.areaId,
          serviceAreasLabel: `${area.shortName} + พื้นที่ใกล้เคียง`,
          startingPrice: partner.startingPrice,
          priceUnitLabel: partner.priceUnitLabel,
          priceDisplay,
          phone: partner.phone,
          phoneDisplay: maskPhoneNumber(partner.phone),
          lineId: partner.lineId,
          lineUrl: `https://line.me/R/ti/p/@${cleanLineId}`,
          avatarUrl: partner.avatarUrl,
          coverUrl: partner.coverUrl,
          imageUrl: partner.avatarUrl,
          isVerified: true,
          isAvailable: true,
          availabilityLabel,
          availabilityDetail: `เพิ่งได้รับการอนุมัติจากแอดมิน (${area.shortName})`,
          baseRating: 5.0,
          baseReviewCount: 1,
          baseTagCounts: {
            polite: 1,
            fair_price: 1,
          },
          keywords: [...category.searchKeywords.slice(0, 5), partner.name],
          portfolio: [
            {
              id: `port-${partner.id}-1`,
              imageUrl: partner.coverUrl,
              caption: `ผลงาน/สินค้าเริ่มต้นของ ${partner.name}`,
            },
          ],
          updatedAt: new Date().toISOString(),
          completedJobsToday: 0,
          responseTimeLabel: "ตอบกลับภายใน 20 นาที",
          workingHours: "08:00 - 18:00 น.",
        };

        return {
          ...prev,
          approvedPartnerIds: [...prev.approvedPartnerIds, partnerId],
          customListings: [approvedListing, ...prev.customListings],
          ownerJobCountOffset: prev.ownerJobCountOffset + 1,
        };
      });
      void approvePartnerAction(partnerId);
      showToast("อนุมัติพาร์ตเนอร์และเผยแพร่ขึ้นหน้าแรกแล้ว");
    },
    [showToast]
  );

  const rejectPartner = useCallback(
    (partnerId: string) => {
      setState((prev) => {
        if (prev.rejectedPartnerIds.includes(partnerId)) {
          return prev;
        }
        return {
          ...prev,
          rejectedPartnerIds: [...prev.rejectedPartnerIds, partnerId],
        };
      });
      showToast("ย้ายรายการไปสถานะขอเอกสารเพิ่มเติมแล้ว");
    },
    [showToast]
  );

  const submitPartnerApplication = useCallback(
    (input: SubmitPartnerInput) => {
      const category = getCategoryById(input.categoryId);
      const images = getDefaultImagesForCategory(input.categoryId);
      let avatarUrl = images.avatarUrl;
      let coverUrl = images.coverUrl;
      if (Array.isArray(input.samplePhotos) && input.samplePhotos.length > 0) {
        avatarUrl = input.samplePhotos[0];
        if (input.samplePhotos.length > 1) {
          coverUrl = input.samplePhotos[1];
        } else {
          coverUrl = input.samplePhotos[0];
        }
      }

      let resolvedPriceUnit = input.priceUnitLabel.trim();
      if (resolvedPriceUnit.length === 0) {
        resolvedPriceUnit = "เริ่มต้น";
      }

      let resolvedNote = input.note.trim();
      if (resolvedNote.length === 0) {
        resolvedNote = "ส่งคำขอสมัครจากหน้าลงทะเบียนพาร์ตเนอร์ รอแอดมินตรวจสอบ";
      }
      if (input.deliverySlot && input.deliverySlot.trim().length > 0) {
        resolvedNote = `${resolvedNote} (รอบจัดส่ง: ${input.deliverySlot.trim()})`;
      }

      const newPartner: PendingPartner = {
        id: `pending-user-${Date.now()}`,
        name: input.name.trim(),
        categoryId: input.categoryId,
        mode: category.mode,
        areaId: input.areaId,
        phone: input.phone.trim(),
        lineId: input.lineId.trim() || "@banraohub",
        startingPrice: Math.max(0, input.startingPrice),
        priceUnitLabel: resolvedPriceUnit,
        deliverySlot: input.deliverySlot,
        samplePhotos: input.samplePhotos,
        submittedAt: new Date().toISOString(),
        idCardVerified: true,
        note: resolvedNote,
        avatarUrl,
        coverUrl,
      };

      setState((prev) => {
        return {
          ...prev,
          pendingPartners: [newPartner, ...prev.pendingPartners],
        };
      });
      void registerPartnerAction({
        name: input.name.trim(),
        mode: category.mode,
        categoryId: input.categoryId,
        subDistrictId: input.areaId,
        phone: input.phone.trim(),
        lineId: input.lineId.trim(),
        startingPrice: Math.max(0, input.startingPrice),
        priceUnitLabel: resolvedPriceUnit,
        deliverySlot: input.deliverySlot,
        note: resolvedNote,
        photoDataUrls: input.samplePhotos,
      });
      showToast("ส่งคำขอสมัครเรียบร้อย รอแอดมินอนุมัติครับ");
    },
    [showToast]
  );

  const toggleBannerActive = useCallback(
    (bannerId: string) => {
      setState((prev) => {
        const nextBanners = prev.banners.map((banner) => {
          if (banner.id !== bannerId) {
            return banner;
          }
          return {
            ...banner,
            isActive: !banner.isActive,
          };
        });
        return {
          ...prev,
          banners: nextBanners,
        };
      });
      showToast("อัปเดตสถานะแบนเนอร์แล้ว");
    },
    [showToast]
  );

  const updateBannerWeight = useCallback((bannerId: string, weight: number) => {
    const safeWeight = Math.min(10, Math.max(1, Math.round(weight)));
    setState((prev) => {
      const nextBanners = prev.banners.map((banner) => {
        if (banner.id !== bannerId) {
          return banner;
        }
        return {
          ...banner,
          weight: safeWeight,
        };
      });
      return {
        ...prev,
        banners: nextBanners,
      };
    });
  }, []);

  const toggleReviewHidden = useCallback(
    (reviewId: string) => {
      setState((prev) => {
        const isCurrentlyHidden = prev.hiddenReviewIds.includes(reviewId);
        let nextHidden: string[] = [];
        if (isCurrentlyHidden) {
          nextHidden = prev.hiddenReviewIds.filter((id) => {
            return id !== reviewId;
          });
        } else {
          nextHidden = [...prev.hiddenReviewIds, reviewId];
        }
        return {
          ...prev,
          hiddenReviewIds: nextHidden,
        };
      });
      showToast("อัปเดตการแสดงผลรีวิวแล้ว");
    },
    [showToast]
  );

  const deleteReview = useCallback(
    (reviewId: string) => {
      setState((prev) => {
        if (prev.deletedReviewIds.includes(reviewId)) {
          return prev;
        }
        return {
          ...prev,
          deletedReviewIds: [...prev.deletedReviewIds, reviewId],
        };
      });
      showToast("ลบรีวิวออกจากระบบแล้ว");
    },
    [showToast]
  );

  const toggleQuestionHidden = useCallback(
    (questionId: string) => {
      setState((prev) => {
        const isCurrentlyHidden = prev.hiddenQuestionIds.includes(questionId);
        let nextHidden: string[] = [];
        if (isCurrentlyHidden) {
          nextHidden = prev.hiddenQuestionIds.filter((id) => {
            return id !== questionId;
          });
        } else {
          nextHidden = [...prev.hiddenQuestionIds, questionId];
        }
        return {
          ...prev,
          hiddenQuestionIds: nextHidden,
        };
      });
      showToast("อัปเดตการแสดงผลคำถามแล้ว");
    },
    [showToast]
  );

  const deleteQuestion = useCallback(
    (questionId: string) => {
      setState((prev) => {
        if (prev.deletedQuestionIds.includes(questionId)) {
          return prev;
        }
        return {
          ...prev,
          deletedQuestionIds: [...prev.deletedQuestionIds, questionId],
        };
      });
      showToast("ลบคำถามออกจากระบบแล้ว");
    },
    [showToast]
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => {
      if (prev.readNotificationIds.includes(notificationId)) {
        return prev;
      }
      return {
        ...prev,
        readNotificationIds: [...prev.readNotificationIds, notificationId],
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => {
      const allIds = getAllNotifications(prev).map((item) => {
        return item.id;
      });
      return {
        ...prev,
        readNotificationIds: allIds,
      };
    });
    showToast("อ่านแจ้งเตือนทั้งหมดแล้ว");
  }, [showToast]);

  const updateCartItemQty = useCallback((itemId: string, delta: number) => {
    setState((prev) => {
      const nextItems: CartItem[] = [];
      for (const item of prev.cartItems) {
        if (item.id !== itemId) {
          nextItems.push(item);
          continue;
        }
        const nextQty = item.quantity + delta;
        if (nextQty > 0) {
          nextItems.push({ ...item, quantity: nextQty });
        }
      }
      return {
        ...prev,
        cartItems: nextItems,
      };
    });
  }, []);

  const restoreDefaultCart = useCallback(() => {
    setState((prev) => {
      return {
        ...prev,
        cartItems: INITIAL_CART_ITEMS.map((item) => {
          return { ...item };
        }),
      };
    });
    showToast("โหลดรายการสินค้าตัวอย่างเรียบร้อย");
  }, [showToast]);

  const addListingToCart = useCallback(
    (listing: ListingItem) => {
      setState((prev) => {
        const existingIndex = prev.cartItems.findIndex((item) => {
          return item.listingId === listing.id;
        });

        if (existingIndex >= 0) {
          return prev;
        }

        const newItem: CartItem = {
          id: `cart-${listing.id}`,
          listingId: listing.id,
          shopName: listing.name,
          shopAreaId: listing.areaId,
          name: listing.shortTitle,
          unitLabel: listing.priceDisplay,
          unitPrice: Math.max(1, listing.startingPrice),
          quantity: 1,
          imageUrl: listing.imageUrl,
        };

        return {
          ...prev,
          cartItems: [...prev.cartItems, newItem],
        };
      });
      showToast(`เพิ่ม ${listing.shortTitle} ลงตะกร้าแล้ว`);
    },
    [showToast]
  );

  const submitMarketOrder = useCallback(
    (input: SubmitMarketOrderInput): SubmittedMarketOrder | null => {
      if (state.cartItems.length === 0) {
        return null;
      }

      let subtotal = 0;
      const summaryParts: string[] = [];
      for (const item of state.cartItems) {
        subtotal += item.unitPrice * item.quantity;
        summaryParts.push(`${item.name} x${item.quantity}`);
      }

      const shopNames = Array.from(
        new Set(
          state.cartItems.map((item) => {
            return item.shopName;
          })
        )
      );
      let combinedShopName = "ตลาดชุมชนใกล้บ้าน";
      if (shopNames.length === 1) {
        combinedShopName = shopNames[0];
      }
      if (shopNames.length > 1) {
        combinedShopName = `${shopNames[0]} +${shopNames.length - 1} ร้าน`;
      }

      const orderNumber = 201 + state.marketOrders.length;
      const newOrder: SubmittedMarketOrder = {
        id: `ORD-${orderNumber}`,
        slotId: input.slotId,
        slotLabel: input.slotLabel,
        areaId: input.areaId,
        customerName: input.customerName.trim(),
        houseAddress: input.houseAddress.trim(),
        phone: input.phone.trim(),
        shopName: combinedShopName,
        items: state.cartItems.map((item) => {
          return { ...item };
        }),
        itemsSummary: summaryParts.join(", "),
        totalPrice: subtotal,
        paymentMethod: input.paymentMethod,
        note: input.note.trim(),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        return {
          ...prev,
          cartItems: [],
          marketOrders: [newOrder, ...prev.marketOrders],
        };
      });
      void createOrderAction({
        listingId: state.cartItems[0].listingId,
        subDistrictId: input.areaId,
        customerName: input.customerName.trim(),
        customerPhone: input.phone.trim(),
        deliveryAddress: input.houseAddress.trim(),
        deliverySlot: input.slotLabel,
        itemsSummary: summaryParts.join(", "),
        totalAmount: subtotal,
        paymentMethod: input.paymentMethod,
      });
      showToast(`ยืนยันคำสั่งซื้อ ${newOrder.id} เรียบร้อยแล้ว`);
      return newOrder;
    },
    [state.cartItems, state.marketOrders.length, showToast]
  );

  const recordListingCall = useCallback((listingId: string) => {
    setState((prev) => {
      const current = prev.callCounts[listingId] ?? 0;
      return {
        ...prev,
        callCounts: {
          ...prev.callCounts,
          [listingId]: current + 1,
        },
      };
    });
  }, []);

  const toggleBookmarkListing = useCallback(
    (listingId: string) => {
      let added = false;
      setState((prev) => {
        const exists = prev.bookmarkedListingIds.includes(listingId);
        if (exists) {
          added = false;
          return {
            ...prev,
            bookmarkedListingIds: prev.bookmarkedListingIds.filter((id) => {
              return id !== listingId;
            }),
          };
        }
        added = true;
        return {
          ...prev,
          bookmarkedListingIds: [listingId, ...prev.bookmarkedListingIds],
        };
      });
      if (added) {
        showToast("บันทึกรายการโปรดเรียบร้อย");
        return;
      }
      showToast("นำออกจากรายการโปรดแล้ว");
    },
    [showToast]
  );

  const resetAllDemoData = useCallback(() => {
    setState(createDefaultPersistedState());
    showToast("รีเซ็ตข้อมูลเดโมทั้งหมดเรียบร้อย");
  }, [showToast]);

  const listings = useMemo(() => {
    return getAllListings(state);
  }, [state]);

  const reviews = useMemo(() => {
    return getAllReviews(state);
  }, [state]);

  const questions = useMemo(() => {
    return getAllQuestions(state);
  }, [state]);

  const deliveryGroups = useMemo(() => {
    return getBatchDeliveryGroups(state);
  }, [state]);

  const notifications = useMemo(() => {
    return getAllNotifications(state);
  }, [state]);

  const pendingPartners = useMemo(() => {
    return state.pendingPartners.filter((partner) => {
      return (
        !state.approvedPartnerIds.includes(partner.id) &&
        !state.rejectedPartnerIds.includes(partner.id)
      );
    });
  }, [state.pendingPartners, state.approvedPartnerIds, state.rejectedPartnerIds]);

  const unreadNotificationCount = useMemo(() => {
    let count = 0;
    for (const item of notifications) {
      if (!item.isRead) {
        count += 1;
      }
    }
    return count;
  }, [notifications]);

  const selectedCategory = state.preferences.selectedCategory;
  const onlyAvailable = state.preferences.onlyAvailable;

  const contextValue = useMemo<KlaiBaanContextValue>(() => {
    return {
      isHydrated,
      state,
      listings,
      reviews,
      questions,
      deliveryGroups,
      notifications,
      pendingPartners,
      unreadNotificationCount,
      searchQuery,
      selectedCategory,
      onlyAvailable,
      toastMessage,
      clearToast,
      showToast,
      setSearchQuery,
      setSelectedCategory,
      setOnlyAvailable,
      clearFeedFilters,
      setSelectedArea,
      setActiveMode,
      recordCategoryClick,
      resetCategoryPreferences,
      addReview,
      addQuestion,
      addOwnerReply,
      updatePartnerAvailability,
      addPartnerPortfolioPhoto,
      toggleEmergencyAlert,
      updateEmergencyAlert,
      approvePartner,
      rejectPartner,
      submitPartnerApplication,
      toggleBannerActive,
      updateBannerWeight,
      toggleReviewHidden,
      deleteReview,
      toggleQuestionHidden,
      deleteQuestion,
      markNotificationRead,
      markAllNotificationsRead,
      updateCartItemQty,
      restoreDefaultCart,
      addListingToCart,
      submitMarketOrder,
      recordListingCall,
      toggleBookmarkListing,
      resetAllDemoData,
    };
  }, [
    isHydrated,
    state,
    listings,
    reviews,
    questions,
    deliveryGroups,
    notifications,
    pendingPartners,
    unreadNotificationCount,
    searchQuery,
    selectedCategory,
    onlyAvailable,
    toastMessage,
    clearToast,
    showToast,
    clearFeedFilters,
    setSelectedArea,
    setActiveMode,
    setSelectedCategory,
    setOnlyAvailable,
    recordCategoryClick,
    resetCategoryPreferences,
    addReview,
    addQuestion,
    addOwnerReply,
    updatePartnerAvailability,
    addPartnerPortfolioPhoto,
    toggleEmergencyAlert,
    updateEmergencyAlert,
    approvePartner,
    rejectPartner,
    submitPartnerApplication,
    toggleBannerActive,
    updateBannerWeight,
    toggleReviewHidden,
    deleteReview,
    toggleQuestionHidden,
    deleteQuestion,
    markNotificationRead,
    markAllNotificationsRead,
    updateCartItemQty,
    restoreDefaultCart,
    addListingToCart,
    submitMarketOrder,
    recordListingCall,
    toggleBookmarkListing,
    resetAllDemoData,
  ]);

  return (
    <KlaiBaanContext.Provider value={contextValue}>
      {children}
    </KlaiBaanContext.Provider>
  );
}

export function useKlaiBaan(): KlaiBaanContextValue {
  const ctx = useContext(KlaiBaanContext);
  if (!ctx) {
    throw new Error("useKlaiBaan must be used inside KlaiBaanProvider");
  }
  return ctx;
}
