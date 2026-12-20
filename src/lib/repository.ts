import {
  BATCH_DELIVERY_GROUPS,
  INITIAL_LISTINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_QUESTIONS,
  INITIAL_REVIEWS,
} from "@/data/mockData";
import type {
  BatchDeliveryGroup,
  DeliveryOrderItem,
  DeliverySlotId,
  ListingItem,
  NotificationItem,
  PersistedAppState,
  QuestionItem,
  ReviewItem,
  SubDistrictId,
} from "@/types/klaibaan";

/**
 * Data access repository designed to isolate mock data + localStorage state
 * so Phase 2 can replace these methods with Supabase queries without
 * rewriting UI components.
 */
export function getAllListings(state: PersistedAppState): ListingItem[] {
  const combined = [...INITIAL_LISTINGS, ...state.customListings];
  const overrides = state.listingOverrides;

  return combined.map((listing) => {
    const override = overrides[listing.id];
    if (!override) {
      return listing;
    }

    let nextIsAvailable = listing.isAvailable;
    if (typeof override.isAvailable === "boolean") {
      nextIsAvailable = override.isAvailable;
    }

    let nextAvailabilityLabel = listing.availabilityLabel;
    if (typeof override.availabilityLabel === "string") {
      nextAvailabilityLabel = override.availabilityLabel;
    }

    let nextAvailabilityDetail = listing.availabilityDetail;
    if (typeof override.availabilityDetail === "string") {
      nextAvailabilityDetail = override.availabilityDetail;
    }

    let nextUpdatedAt = listing.updatedAt;
    if (typeof override.updatedAt === "string") {
      nextUpdatedAt = override.updatedAt;
    }

    let nextPortfolio = listing.portfolio;
    if (Array.isArray(override.extraPortfolio) && override.extraPortfolio.length > 0) {
      nextPortfolio = [...override.extraPortfolio, ...listing.portfolio];
    }

    return {
      ...listing,
      isAvailable: nextIsAvailable,
      availabilityLabel: nextAvailabilityLabel,
      availabilityDetail: nextAvailabilityDetail,
      updatedAt: nextUpdatedAt,
      portfolio: nextPortfolio,
    };
  });
}

export function getAllReviews(state: PersistedAppState): ReviewItem[] {
  const deletedSet = new Set(state.deletedReviewIds);
  const hiddenSet = new Set(state.hiddenReviewIds);
  const combined = [...state.reviews, ...INITIAL_REVIEWS];

  const result: ReviewItem[] = [];
  for (const review of combined) {
    if (deletedSet.has(review.id)) {
      continue;
    }
    result.push({
      ...review,
      isHidden: review.isHidden || hiddenSet.has(review.id),
    });
  }

  return result.toSorted((a, b) => {
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

export function getAllQuestions(state: PersistedAppState): QuestionItem[] {
  const deletedSet = new Set(state.deletedQuestionIds);
  const hiddenSet = new Set(state.hiddenQuestionIds);
  const ownerReplies = state.ownerReplies;
  const combined = [...state.questions, ...INITIAL_QUESTIONS];

  const result: QuestionItem[] = [];
  for (const question of combined) {
    if (deletedSet.has(question.id)) {
      continue;
    }

    let resolvedReply = question.reply;
    const savedReply = ownerReplies[question.id];
    if (savedReply) {
      resolvedReply = savedReply;
    }

    result.push({
      ...question,
      reply: resolvedReply,
      isHidden: question.isHidden || hiddenSet.has(question.id),
    });
  }

  return result.toSorted((a, b) => {
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

function getRiderForArea(areaId: Exclude<SubDistrictId, "all">): string {
  if (areaId === "banrai") {
    return "พี่อ้น (วินชุมชนสาย 1)";
  }
  if (areaId === "nongna") {
    return "น้องเจมส์ (ทีมส่งชุมชนสาย 2)";
  }
  return "พี่โต้ง (สายห้วยแห้ง-วังหิน)";
}

function getSlotLabelForId(slotId: DeliverySlotId): string {
  if (slotId === "slot_0800") {
    return "รอบเช้า 08:00 น.";
  }
  if (slotId === "slot_1800") {
    return "รอบ 18:00 น.";
  }
  return "รอบ 16:30 น.";
}

export function getBatchDeliveryGroups(
  state?: PersistedAppState
): BatchDeliveryGroup[] {
  const groups: BatchDeliveryGroup[] = BATCH_DELIVERY_GROUPS.map((group) => {
    return {
      ...group,
      orders: group.orders.map((order) => {
        return { ...order };
      }),
    };
  });

  if (!state || !Array.isArray(state.marketOrders) || state.marketOrders.length === 0) {
    return groups;
  }

  for (const order of state.marketOrders) {
    let orderNote = order.note.trim();
    if (order.paymentMethod === "promptpay") {
      if (orderNote.length > 0) {
        orderNote = `พร้อมเพย์ (รอตรวจสลิป) • ${orderNote}`;
      } else {
        orderNote = "พร้อมเพย์ (รอตรวจสลิป)";
      }
    }

    const deliveryItem: DeliveryOrderItem = {
      id: order.id,
      customerName: order.customerName,
      houseAddress: order.houseAddress,
      phone: order.phone,
      shopName: order.shopName,
      itemsSummary: order.itemsSummary,
      totalPrice: order.totalPrice,
      isCod: order.paymentMethod === "cod",
      note: orderNote,
    };

    const existing = groups.find((group) => {
      return group.slotId === order.slotId && group.areaId === order.areaId;
    });

    if (existing) {
      existing.orders.unshift(deliveryItem);
      continue;
    }

    groups.unshift({
      id: `batch-${order.slotId}-${order.areaId}`,
      slotId: order.slotId,
      slotLabel: getSlotLabelForId(order.slotId),
      areaId: order.areaId,
      riderName: getRiderForArea(order.areaId),
      orders: [deliveryItem],
    });
  }

  return groups;
}

export function getAllNotifications(
  state: PersistedAppState
): NotificationItem[] {
  const readSet = new Set(state.readNotificationIds);
  const notifications: NotificationItem[] = INITIAL_NOTIFICATIONS.map((item) => {
    if (item.id === "notif-1") {
      return {
        ...item,
        body: state.emergencyAlert.message,
        createdAtLabel: state.emergencyAlert.updatedAtLabel,
        isRead: readSet.has(item.id),
      };
    }

    if (item.id === "notif-4") {
      const pendingCount = state.pendingPartners.filter((partner) => {
        return (
          !state.approvedPartnerIds.includes(partner.id) &&
          !state.rejectedPartnerIds.includes(partner.id)
        );
      }).length;
      return {
        ...item,
        body: `พบรายการสมัครใหม่ ${pendingCount} รายการในระบบจัดการแอดมิน`,
        isRead: readSet.has(item.id),
      };
    }

    return {
      ...item,
      isRead: readSet.has(item.id),
    };
  });

  return notifications;
}
