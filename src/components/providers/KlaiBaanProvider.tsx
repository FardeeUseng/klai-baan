"use client";

import {
  useMemo,
  useState,
  useEffect,
  useContext,
  useCallback,
  createContext,
} from "react";

import type {
  FeedMode,
  CartItem,
  QuickTagId,
  ReviewItem,
  AreaOption,
  CategoryId,
  ListingItem,
  QuestionItem,
  SubDistrictId,
  AlertSeverity,
  PaymentMethod,
  DeliverySlotId,
  PendingPartner,
  NotificationItem,
  PersistedAppState,
  BatchDeliveryGroup,
  SubmittedMarketOrder,
} from "@/types/klaibaan";
import type { AuthUserInfo } from "@/lib/auth";
import type { LiveSupabaseSnapshot } from "@/app/actions/klaibaan";
import type { CommunityAnnouncementItem } from "@/lib/supabase/types";

import {
  signOutAction,
  createOrderAction,
  submitReviewAction,
  deleteReviewAction,
  rejectPartnerAction,
  submitCommentAction,
  deleteCommentAction,
  approvePartnerAction,
  registerPartnerAction,
  toggleAvailabilityAction,
  toggleReviewHiddenAction,
  toggleCommentHiddenAction,
  toggleEmergencyAlertAction,
  fetchLiveSupabaseStateAction,
} from "@/app/actions/klaibaan";

import {
  getAreaById,
  getCategoryById,
  maskPhoneNumber,
  formatCurrentClockLabel,
} from "@/lib/format";
import {
  loadPersistedState,
  savePersistedState,
  createDefaultPersistedState,
} from "@/lib/storage";
import {
  getAllReviews,
  getAllListings,
  getAllQuestions,
  getAllNotifications,
  getBatchDeliveryGroups,
} from "@/lib/repository";

import { AREAS, INITIAL_CART_ITEMS } from "@/data/mockData";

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
  username: string;
  name: string;
  categoryId: CategoryId;
  areaId: Exclude<SubDistrictId, "all">;
  phone: string;
  lineId: string;
  startingPrice: number;
  priceUnitLabel: string;
  deliverySlot?: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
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
  serverOrderCode?: string;
}

function dataUrlToFile(dataUrl: string, fileNameBase: string): File | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return null;
  }
  const mimeType = match[1];
  const base64Payload = match[2];
  let binary = "";
  try {
    binary = window.atob(base64Payload);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  let ext = "jpg";
  if (mimeType === "image/png") {
    ext = "png";
  } else if (mimeType === "image/webp") {
    ext = "webp";
  }
  return new File([bytes], `${fileNameBase}.${ext}`, { type: mimeType });
}

async function uploadMediaIfDataUrl(
  rawUrl: string | null | undefined,
  slot: "avatar" | "cover" | "gallery",
  fileNameBase: string,
): Promise<{ ok: boolean; url: string | null; message: string }> {
  if (!rawUrl || rawUrl.trim().length === 0) {
    return { ok: true, url: null, message: "" };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("data:")) {
    return { ok: true, url: trimmed, message: "" };
  }
  const file = dataUrlToFile(trimmed, fileNameBase);
  if (!file) {
    return {
      ok: false,
      url: null,
      message: "ไม่สามารถแปลงไฟล์รูปภาพเพื่ออัปโหลดได้",
    };
  }
  const formData = new FormData();
  formData.append("file", file);
  formData.append("slot", slot);

  let response: Response;
  try {
    response = await fetch("/api/uploads/partner-media", {
      method: "POST",
      body: formData,
    });
  } catch {
    return {
      ok: false,
      url: null,
      message: "เชื่อมต่อระบบอัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  }

  let payload: {
    ok?: boolean;
    mode?: string;
    url?: string | null;
    message?: string;
  } = {};
  try {
    payload = (await response.json()) as {
      ok?: boolean;
      mode?: string;
      url?: string | null;
      message?: string;
    };
  } catch {
    return {
      ok: false,
      url: null,
      message: "อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  }

  if (!response.ok || !payload.ok) {
    let errText = "อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
    if (typeof payload.message === "string" && payload.message.length > 0) {
      errText = payload.message;
    }
    return { ok: false, url: null, message: errText };
  }

  if (payload.mode === "fallback" || !payload.url) {
    return { ok: true, url: trimmed, message: "" };
  }
  return { ok: true, url: payload.url, message: "" };
}

export type ToastVariant = "success" | "warning" | "error";

function inferToastVariant(message: string): ToastVariant {
  const errorPatterns = [
    "เกิดข้อผิดพลาด",
    "ไม่สามารถ",
    "ไม่สำเร็จ",
    "สิทธิ์ไม่เพียงพอ",
  ];
  for (const pattern of errorPatterns) {
    if (message.includes(pattern)) {
      return "error";
    }
  }

  const warningPatterns = [
    "กรุณา",
    "รองรับเฉพาะ",
    "สูงสุด",
    "ไม่ถูกต้อง",
    "ติดต่อแอดมิน",
    "ไม่พบ",
    "อย่างน้อย",
    "ต้องมี",
    "ไม่ตรงกัน",
    "โปรด",
    "เกิน",
  ];
  for (const pattern of warningPatterns) {
    if (message.includes(pattern)) {
      return "warning";
    }
  }

  return "success";
}

interface KlaiBaanContextValue {
  isHydrated: boolean;
  dataSource: "supabase" | "local";
  authUser: AuthUserInfo | null;
  setAuthUser: (user: AuthUserInfo | null) => void;
  signOut: () => Promise<boolean>;
  areas: AreaOption[];
  communityNews: CommunityAnnouncementItem[];
  refreshFromSupabase: () => Promise<void>;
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
  toastVariant: ToastVariant;
  clearToast: () => void;
  showToast: (message: string, variant?: ToastVariant) => void;
  isCheckoutOpen: boolean;
  openCheckout: () => void;
  closeCheckout: () => void;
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
  addOwnerReply: (
    questionId: string,
    ownerName: string,
    message: string,
  ) => void;
  updatePartnerAvailability: (listingId: string, isAvailable: boolean) => void;
  addPartnerPortfolioPhoto: (
    listingId: string,
    imageUrl: string,
    caption: string,
  ) => void;
  toggleEmergencyAlert: (isEnabled: boolean) => void;
  updateEmergencyAlert: (message: string, severity: AlertSeverity) => void;
  approvePartner: (partnerId: string) => void;
  rejectPartner: (partnerId: string) => void;
  submitPartnerApplication: (
    input: SubmitPartnerInput,
  ) => Promise<{ ok: boolean; message: string }>;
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
  submitMarketOrder: (
    input: SubmitMarketOrderInput,
  ) => SubmittedMarketOrder | null;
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
  const withoutPrefix = cleaned
    .replace(/^(คุณ|ป้า|ลุง|พี่|น้อง|ครู)/, "")
    .trim();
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

function remapCartItemsToLiveMarket(
  cartItems: CartItem[],
  snapshot: LiveSupabaseSnapshot | null,
): { items: CartItem[]; changed: boolean } {
  if (!snapshot) {
    return { items: cartItems, changed: false };
  }
  const liveMarketShop = snapshot.listings.find((item) => {
    return item.mode === "market";
  });
  if (!liveMarketShop) {
    return { items: cartItems, changed: false };
  }
  let changed = false;
  const items = cartItems.map((cartItem) => {
    if (cartItem.listingId === "market-pa-somanuk") {
      changed = true;
      return {
        ...cartItem,
        listingId: liveMarketShop.id,
        shopName: liveMarketShop.name,
        shopAreaId: liveMarketShop.areaId,
      };
    }
    return cartItem;
  });
  return { items, changed };
}

export function KlaiBaanProvider({
  children,
  initialSupabaseSnapshot = null,
  initialAuthUser = null,
}: {
  children: React.ReactNode;
  initialSupabaseSnapshot?: LiveSupabaseSnapshot | null;
  initialAuthUser?: AuthUserInfo | null;
}) {
  const [state, setState] = useState<PersistedAppState>(() => {
    const initial = createDefaultPersistedState();
    const mapped = remapCartItemsToLiveMarket(
      initial.cartItems,
      initialSupabaseSnapshot,
    );
    if (!mapped.changed) {
      return initial;
    }
    return {
      ...initial,
      cartItems: mapped.items,
    };
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [liveSnapshot, setLiveSnapshot] = useState<LiveSupabaseSnapshot | null>(
    initialSupabaseSnapshot,
  );
  const [dataSource, setDataSource] = useState<"supabase" | "local">(() => {
    if (initialSupabaseSnapshot) {
      return "supabase";
    }
    return "local";
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVariant, setToastVariant] = useState<ToastVariant>("success");
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(
    initialAuthUser,
  );
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setAuthUser(initialAuthUser);
  }, [initialAuthUser]);

  const openCheckout = useCallback(() => {
    setIsCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => {
    setIsCheckoutOpen(false);
  }, []);

  let activeEmergency = state.emergencyAlert;
  if (liveSnapshot) {
    activeEmergency = liveSnapshot.emergencyAlert;
  }

  const refreshFromSupabase = useCallback(async () => {
    try {
      const result = await fetchLiveSupabaseStateAction();
      if (!result.ok || result.mode !== "supabase" || !result.data) {
        return;
      }
      const snapshot = result.data;
      setLiveSnapshot(snapshot);
      setDataSource("supabase");

      setState((prev) => {
        const mapped = remapCartItemsToLiveMarket(prev.cartItems, snapshot);
        if (!mapped.changed) {
          return prev;
        }
        return {
          ...prev,
          cartItems: mapped.items,
        };
      });
    } catch {
      // Keep local fallback state on transient network failure
    }
  }, []);

  useEffect(() => {
    const loaded = loadPersistedState();
    const mapped = remapCartItemsToLiveMarket(
      loaded.cartItems,
      initialSupabaseSnapshot,
    );
    if (mapped.changed) {
      setState({
        ...loaded,
        cartItems: mapped.items,
      });
    } else {
      setState(loaded);
    }
    setIsHydrated(true);
    if (!initialSupabaseSnapshot) {
      void refreshFromSupabase();
    }
  }, [initialSupabaseSnapshot, refreshFromSupabase]);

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

  const showToast = useCallback((message: string, variant?: ToastVariant) => {
    let resolvedVariant: ToastVariant = inferToastVariant(message);
    if (variant) {
      resolvedVariant = variant;
    }
    setToastVariant(resolvedVariant);
    setToastMessage(message);
  }, []);

  const signOut = useCallback(async (): Promise<boolean> => {
    try {
      const result = await signOutAction();
      if (!result.ok) {
        showToast(result.message, "error");
        return false;
      }
      setAuthUser(null);
      showToast("ออกจากระบบเรียบร้อยแล้ว", "success");
      return true;
    } catch {
      showToast("ไม่สามารถออกจากระบบได้ กรุณาลองใหม่อีกครั้ง", "error");
      return false;
    }
  }, [showToast]);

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
      }).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("บันทึกรีวิวขอบคุณที่ช่วยแบ่งปันในชุมชนครับ");
    },
    [refreshFromSupabase, showToast],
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
      }).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("ส่งคำถามสาธารณะเรียบร้อยแล้ว");
    },
    [refreshFromSupabase, showToast],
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

      let questionSource = state.questions;
      if (liveSnapshot) {
        questionSource = liveSnapshot.questions;
      }
      const matchedQuestion = questionSource.find((item) => {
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
      }).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("บันทึกคำตอบจากเจ้าของร้าน/ช่างแล้ว");
    },
    [liveSnapshot, refreshFromSupabase, state.questions, showToast],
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
      }).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast(toastText);
    },
    [refreshFromSupabase, showToast],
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
    [showToast],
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
        title: activeEmergency.message,
        severity: activeEmergency.severity,
      }).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      if (isEnabled) {
        showToast("เปิดแถบแจ้งเตือนด่วนหน้าแรกแล้ว");
        return;
      }
      showToast("ปิดแถบแจ้งเตือนด่วนแล้ว");
    },
    [
      activeEmergency.message,
      activeEmergency.severity,
      refreshFromSupabase,
      showToast,
    ],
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
        isActive: activeEmergency.isEnabled,
        title: trimmed,
        severity,
      }).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("อัปเดตข้อความแจ้งเตือนฉุกเฉินแล้ว");
    },
    [activeEmergency.isEnabled, refreshFromSupabase, showToast],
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
      void approvePartnerAction(partnerId).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("อนุมัติพาร์ตเนอร์และเผยแพร่ขึ้นหน้าแรกแล้ว");
    },
    [refreshFromSupabase, showToast],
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
      void rejectPartnerAction(partnerId).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("ย้ายรายการไปสถานะขอเอกสารเพิ่มเติมแล้ว");
    },
    [refreshFromSupabase, showToast],
  );

  const submitPartnerApplication = useCallback(
    async (
      input: SubmitPartnerInput,
    ): Promise<{ ok: boolean; message: string }> => {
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
      if (input.avatarUrl && input.avatarUrl.trim().length > 0) {
        avatarUrl = input.avatarUrl.trim();
      }
      if (input.coverUrl && input.coverUrl.trim().length > 0) {
        coverUrl = input.coverUrl.trim();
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

      let ownerId: string | null = null;
      if (authUser) {
        ownerId = authUser.id;
      }

      const newPartner: PendingPartner = {
        id: `pending-user-${Date.now()}`,
        username: input.username.trim().toLowerCase(),
        ownerId,
        name: input.name.trim(),
        categoryId: input.categoryId,
        mode: category.mode,
        areaId: input.areaId,
        phone: input.phone.trim(),
        lineId: input.lineId.trim() || "@klaibaan",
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

      let res: { ok: boolean; mode: "supabase" | "fallback"; message: string };
      try {
        const avatarUpload = await uploadMediaIfDataUrl(
          input.avatarUrl,
          "avatar",
          "partner-avatar",
        );
        if (!avatarUpload.ok) {
          setState((prev) => {
            return {
              ...prev,
              pendingPartners: prev.pendingPartners.filter((item) => {
                return item.id !== newPartner.id;
              }),
            };
          });
          showToast(avatarUpload.message, "error");
          return { ok: false, message: avatarUpload.message };
        }

        const coverUpload = await uploadMediaIfDataUrl(
          input.coverUrl,
          "cover",
          "partner-cover",
        );
        if (!coverUpload.ok) {
          setState((prev) => {
            return {
              ...prev,
              pendingPartners: prev.pendingPartners.filter((item) => {
                return item.id !== newPartner.id;
              }),
            };
          });
          showToast(coverUpload.message, "error");
          return { ok: false, message: coverUpload.message };
        }

        const uploadedGalleryUrls: string[] = [];
        const rawGallery = input.samplePhotos ?? [];
        for (let index = 0; index < rawGallery.length; index += 1) {
          const itemUpload = await uploadMediaIfDataUrl(
            rawGallery[index],
            "gallery",
            `partner-gallery-${index}`,
          );
          if (!itemUpload.ok) {
            setState((prev) => {
              return {
                ...prev,
                pendingPartners: prev.pendingPartners.filter((item) => {
                  return item.id !== newPartner.id;
                }),
              };
            });
            showToast(itemUpload.message, "error");
            return { ok: false, message: itemUpload.message };
          }
          if (itemUpload.url) {
            uploadedGalleryUrls.push(itemUpload.url);
          }
        }

        res = await registerPartnerAction({
          username: input.username.trim().toLowerCase(),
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
          avatarDataUrl: avatarUpload.url,
          coverDataUrl: coverUpload.url,
          photoDataUrls: uploadedGalleryUrls,
        });
      } catch {
        setState((prev) => {
          return {
            ...prev,
            pendingPartners: prev.pendingPartners.filter((item) => {
              return item.id !== newPartner.id;
            }),
          };
        });
        const errMsg = "เกิดข้อผิดพลาดในการส่งคำขอ กรุณาลองใหม่อีกครั้ง";
        showToast(errMsg, "error");
        return { ok: false, message: errMsg };
      }

      if (!res.ok) {
        setState((prev) => {
          return {
            ...prev,
            pendingPartners: prev.pendingPartners.filter((item) => {
              return item.id !== newPartner.id;
            }),
          };
        });
        showToast(res.message, "error");
        return { ok: false, message: res.message };
      }

      if (res.mode === "supabase") {
        void refreshFromSupabase();
      }
      showToast("ส่งคำขอสมัครเรียบร้อย รอแอดมินอนุมัติครับ");
      return { ok: true, message: res.message };
    },
    [authUser, refreshFromSupabase, showToast],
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
    [showToast],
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
      let nextHiddenValue = true;
      if (liveSnapshot) {
        const matched = liveSnapshot.reviews.find((item) => {
          return item.id === reviewId;
        });
        if (matched) {
          nextHiddenValue = !matched.isHidden;
        }
      } else {
        nextHiddenValue = !state.hiddenReviewIds.includes(reviewId);
      }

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
      void toggleReviewHiddenAction(reviewId, nextHiddenValue).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("อัปเดตการแสดงผลรีวิวแล้ว");
    },
    [liveSnapshot, refreshFromSupabase, state.hiddenReviewIds, showToast],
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
      void deleteReviewAction(reviewId).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("ลบรีวิวออกจากระบบแล้ว");
    },
    [refreshFromSupabase, showToast],
  );

  const toggleQuestionHidden = useCallback(
    (questionId: string) => {
      let nextHiddenValue = true;
      if (liveSnapshot) {
        const matched = liveSnapshot.questions.find((item) => {
          return item.id === questionId;
        });
        if (matched) {
          nextHiddenValue = !matched.isHidden;
        }
      } else {
        nextHiddenValue = !state.hiddenQuestionIds.includes(questionId);
      }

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
      void toggleCommentHiddenAction(questionId, nextHiddenValue).then(
        (res) => {
          if (res.mode === "supabase") {
            void refreshFromSupabase();
          }
        },
      );
      showToast("อัปเดตการแสดงผลคำถามแล้ว");
    },
    [liveSnapshot, refreshFromSupabase, state.hiddenQuestionIds, showToast],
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
      void deleteCommentAction(questionId).then((res) => {
        if (res.mode === "supabase") {
          void refreshFromSupabase();
        }
      });
      showToast("ลบคำถามออกจากระบบแล้ว");
    },
    [refreshFromSupabase, showToast],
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
    [showToast],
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
          }),
        ),
      );
      let combinedShopName = "ตลาดชุมชนใกล้บ้าน";
      if (shopNames.length === 1) {
        combinedShopName = shopNames[0];
      }
      if (shopNames.length > 1) {
        combinedShopName = `${shopNames[0]} +${shopNames.length - 1} ร้าน`;
      }

      const orderNumber = 201 + state.marketOrders.length;
      let resolvedOrderId = `ORD-${orderNumber}`;
      if (
        typeof input.serverOrderCode === "string" &&
        input.serverOrderCode.trim().length > 0
      ) {
        resolvedOrderId = input.serverOrderCode.trim();
      }
      const newOrder: SubmittedMarketOrder = {
        id: resolvedOrderId,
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
      if (!input.serverOrderCode) {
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
        }).then((res) => {
          if (res.mode === "supabase") {
            void refreshFromSupabase();
          }
        });
      }
      showToast(`ยืนยันคำสั่งซื้อ ${newOrder.id} เรียบร้อยแล้ว`);
      return newOrder;
    },
    [
      refreshFromSupabase,
      state.cartItems,
      state.marketOrders.length,
      showToast,
    ],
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
    [showToast],
  );

  const resetAllDemoData = useCallback(() => {
    setState(createDefaultPersistedState());
    showToast("รีเซ็ตข้อมูลเดโมทั้งหมดเรียบร้อย");
  }, [showToast]);

  const effectiveState = useMemo<PersistedAppState>(() => {
    if (!liveSnapshot) {
      return state;
    }
    return {
      ...state,
      emergencyAlert: liveSnapshot.emergencyAlert,
    };
  }, [liveSnapshot, state]);

  const areas = useMemo<AreaOption[]>(() => {
    if (liveSnapshot && liveSnapshot.areas.length > 0) {
      return liveSnapshot.areas;
    }
    return AREAS;
  }, [liveSnapshot]);

  const communityNews = useMemo<CommunityAnnouncementItem[]>(() => {
    if (liveSnapshot) {
      return liveSnapshot.communityNews;
    }
    return [
      {
        id: "news-1",
        type: "market",
        categoryTag: "ตลาดนัด",
        title: "ตลาดคนเดินแว้ง พรุ่งนี้ 16:00 น.",
        content:
          "รวมของกินฮาลาล ผลไม้สดจากสวนบูเก๊ะตา และผ้าบาติกบ้านแว้งครบครัน",
        isActive: true,
        severity: "amber",
        createdAt: "2 ชม. ที่แล้ว",
      },
      {
        id: "news-2",
        type: "news",
        categoryTag: "ประกาศ",
        title: "หน่วยแพทย์เคลื่อนที่ ต.แว้ง",
        content: "ตรวจสุขภาพประจำปีฟรี ณ หน้าที่ว่าการอำเภอแว้ง",
        isActive: true,
        severity: "amber",
        createdAt: "วันนี้ 10:00 น.",
      },
      {
        id: "news-3",
        type: "event",
        categoryTag: "กิจกรรม",
        title: "ฉีดวัคซีนสัตว์เลี้ยงฟรี ณ ศาลาหมู่บ้าน",
        content: "นำสุนัขและแมวมารับบริการฉีดวัคซีนป้องกันโรคพิษสุนัขบ้า",
        isActive: true,
        severity: "amber",
        createdAt: "เมื่อวาน",
      },
    ];
  }, [liveSnapshot]);

  const listings = useMemo(() => {
    if (liveSnapshot) {
      return liveSnapshot.listings.map((listing) => {
        const override = state.listingOverrides[listing.id];
        if (
          !override ||
          !Array.isArray(override.extraPortfolio) ||
          override.extraPortfolio.length === 0
        ) {
          return listing;
        }
        return {
          ...listing,
          portfolio: [...override.extraPortfolio, ...listing.portfolio],
        };
      });
    }
    return getAllListings(state);
  }, [liveSnapshot, state]);

  const reviews = useMemo(() => {
    if (liveSnapshot) {
      return liveSnapshot.reviews;
    }
    return getAllReviews(state);
  }, [liveSnapshot, state]);

  const questions = useMemo(() => {
    if (liveSnapshot) {
      return liveSnapshot.questions;
    }
    return getAllQuestions(state);
  }, [liveSnapshot, state]);

  const deliveryGroups = useMemo(() => {
    if (liveSnapshot) {
      return liveSnapshot.deliveryGroups;
    }
    return getBatchDeliveryGroups(state);
  }, [liveSnapshot, state]);

  const notifications = useMemo(() => {
    return getAllNotifications(effectiveState);
  }, [effectiveState]);

  const pendingPartners = useMemo(() => {
    if (liveSnapshot) {
      return liveSnapshot.pendingPartners;
    }
    return state.pendingPartners.filter((partner) => {
      return (
        !state.approvedPartnerIds.includes(partner.id) &&
        !state.rejectedPartnerIds.includes(partner.id)
      );
    });
  }, [
    liveSnapshot,
    state.pendingPartners,
    state.approvedPartnerIds,
    state.rejectedPartnerIds,
  ]);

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
      dataSource,
      authUser,
      setAuthUser,
      signOut,
      areas,
      communityNews,
      refreshFromSupabase,
      state: effectiveState,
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
      toastVariant,
      clearToast,
      showToast,
      isCheckoutOpen,
      openCheckout,
      closeCheckout,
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
    dataSource,
    authUser,
    signOut,
    areas,
    communityNews,
    refreshFromSupabase,
    effectiveState,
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
    toastVariant,
    clearToast,
    showToast,
    isCheckoutOpen,
    openCheckout,
    closeCheckout,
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
