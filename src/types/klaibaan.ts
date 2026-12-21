export type ListingMode = "service" | "market";

export type FeedMode = "all" | ListingMode;

export type SubDistrictId =
  | "all"
  | "waeng"
  | "kayukla"
  | "kholo"
  | "lojut"
  | "maedong"
  | "erawan";

export type CategoryId =
  | "electrician"
  | "ac"
  | "plumber"
  | "garden"
  | "transport"
  | "food"
  | "produce"
  | "otop";

export type QuickTagId =
  | "punctual"
  | "fair_price"
  | "neat_work"
  | "polite"
  | "fresh"
  | "tasty";

export type AlertSeverity = "amber" | "red";

export type DeliverySlotId = "slot_1630" | "slot_0800" | "slot_1800";

export type PaymentMethod = "cod" | "promptpay";

export interface CartItem {
  id: string;
  listingId: string;
  shopName: string;
  shopAreaId: Exclude<SubDistrictId, "all">;
  name: string;
  unitLabel: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
}

export interface SubmittedMarketOrder {
  id: string;
  slotId: DeliverySlotId;
  slotLabel: string;
  areaId: Exclude<SubDistrictId, "all">;
  customerName: string;
  houseAddress: string;
  phone: string;
  shopName: string;
  items: CartItem[];
  itemsSummary: string;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  note: string;
  createdAt: string;
}

export interface AreaOption {
  id: SubDistrictId;
  name: string;
  shortName: string;
  district: string;
}

export interface CategoryItem {
  id: CategoryId;
  label: string;
  shortLabel: string;
  mode: ListingMode;
  iconKey: CategoryId;
  bgClass: string;
  textClass: string;
  searchKeywords: string[];
}

export interface QuickTagMeta {
  id: QuickTagId;
  label: string;
  applicableModes: ListingMode[];
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaText: string;
  imageUrl: string;
  targetListingId: string | null;
  targetCategoryId: CategoryId | null;
  weight: number;
  isActive: boolean;
  sponsorName: string;
}

export interface ReviewItem {
  id: string;
  listingId: string;
  authorName: string;
  authorInitials: string;
  rating: number;
  comment: string;
  tags: QuickTagId[];
  photoUrl: string | null;
  createdAt: string;
  isHidden: boolean;
  ownerReply?: QuestionReply | null;
}

export interface QuestionReply {
  authorName: string;
  message: string;
  createdAt: string;
}

export interface QuestionItem {
  id: string;
  listingId: string;
  authorName: string;
  message: string;
  createdAt: string;
  reply: QuestionReply | null;
  isHidden: boolean;
}

export interface PortfolioItem {
  id: string;
  imageUrl: string;
  caption: string;
}

export interface ListingItem {
  id: string;
  username?: string | null;
  ownerId?: string | null;
  mode: ListingMode;
  categoryId: CategoryId;
  name: string;
  shortTitle: string;
  tagline: string;
  description: string;
  areaId: Exclude<SubDistrictId, "all">;
  serviceAreasLabel: string;
  startingPrice: number;
  priceUnitLabel: string;
  priceDisplay: string;
  phone: string;
  phoneDisplay: string;
  lineId: string;
  lineUrl: string;
  avatarUrl: string;
  coverUrl: string;
  imageUrl: string;
  isVerified: boolean;
  isAvailable: boolean;
  availabilityLabel: string;
  availabilityDetail: string;
  baseRating: number;
  baseReviewCount: number;
  baseTagCounts: Partial<Record<QuickTagId, number>>;
  keywords: string[];
  portfolio: PortfolioItem[];
  updatedAt: string;
  completedJobsToday: number;
  responseTimeLabel: string;
  workingHours: string;
}

export interface EmergencyAlertState {
  isEnabled: boolean;
  severity: AlertSeverity;
  message: string;
  updatedAtLabel: string;
}

export type PartnerApprovalStatus = "pending" | "approved" | "rejected";

export interface PartnerListingRecord {
  id: string;
  username?: string | null;
  ownerId: string | null;
  name: string;
  mode: ListingMode;
  categoryId: CategoryId;
  areaId: Exclude<SubDistrictId, "all">;
  subDistrictShortName: string;
  phone: string;
  lineId: string;
  startingPrice: number;
  priceUnitLabel: string;
  deliverySlot: string | null;
  description: string;
  rawAvatarUrl: string | null;
  rawCoverUrl: string | null;
  avatarUrl: string;
  coverUrl: string;
  galleryUrls: string[];
  isVerified: boolean;
  isAvailable: boolean;
  ratingAvg: number;
  reviewCount: number;
  approvalStatus: PartnerApprovalStatus;
  rejectionReason: string | null;
  createdAt: string;
  lastActiveAt: string;
}

export interface PendingPartner {
  id: string;
  username?: string | null;
  ownerId?: string | null;
  name: string;
  categoryId: CategoryId;
  mode: ListingMode;
  areaId: Exclude<SubDistrictId, "all">;
  phone: string;
  lineId: string;
  startingPrice: number;
  priceUnitLabel: string;
  deliverySlot?: string;
  samplePhotos?: string[];
  submittedAt: string;
  idCardVerified: boolean;
  note: string;
  avatarUrl: string;
  coverUrl: string;
}

export interface ListingOverride {
  isAvailable?: boolean;
  availabilityLabel?: string;
  availabilityDetail?: string;
  updatedAt?: string;
  extraPortfolio?: PortfolioItem[];
}

export interface DeliveryOrderItem {
  id: string;
  customerName: string;
  houseAddress: string;
  phone: string;
  shopName: string;
  itemsSummary: string;
  totalPrice: number;
  isCod: boolean;
  note: string;
}

export interface BatchDeliveryGroup {
  id: string;
  slotId: DeliverySlotId;
  slotLabel: string;
  areaId: Exclude<SubDistrictId, "all">;
  riderName: string;
  orders: DeliveryOrderItem[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  createdAtLabel: string;
  kind: "alert" | "review" | "approval" | "delivery";
  targetHref: string;
  isRead: boolean;
}

export interface RankedListing {
  listing: ListingItem;
  displayRating: number;
  displayReviewCount: number;
  bayesianScore: number;
  rankingScore: number;
  matchedArea: boolean;
  personalizedBoost: number;
  matchReason: string | null;
}

export interface UserPreferences {
  selectedArea: SubDistrictId;
  activeMode: FeedMode;
  selectedCategory: CategoryId | null;
  onlyAvailable: boolean;
  categoryClicks: Partial<Record<CategoryId, number>>;
}

export interface PersistedAppState {
  schemaVersion: number;
  preferences: UserPreferences;
  emergencyAlert: EmergencyAlertState;
  banners: BannerItem[];
  customListings: ListingItem[];
  listingOverrides: Record<string, ListingOverride>;
  ownerReplies: Record<string, QuestionReply>;
  reviews: ReviewItem[];
  questions: QuestionItem[];
  pendingPartners: PendingPartner[];
  approvedPartnerIds: string[];
  rejectedPartnerIds: string[];
  hiddenReviewIds: string[];
  deletedReviewIds: string[];
  hiddenQuestionIds: string[];
  deletedQuestionIds: string[];
  readNotificationIds: string[];
  ownerJobCountOffset: number;
  cartItems: CartItem[];
  marketOrders: SubmittedMarketOrder[];
  callCounts: Record<string, number>;
  bookmarkedListingIds: string[];
}
