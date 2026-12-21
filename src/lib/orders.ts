import type { OrderDraftPayload } from "@/types/order";
import { OrderStatus, OrderType, PaymentMethod } from "@/types/order";

export const ORDER_STATUS_SEQUENCE: readonly OrderStatus[] = [
  OrderStatus.Pending,
  OrderStatus.Accepted,
  OrderStatus.InProgress,
  OrderStatus.Completed,
];

export const ALLOWED_ORDER_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  [OrderStatus.Pending]: [OrderStatus.Accepted, OrderStatus.Cancelled],
  [OrderStatus.Accepted]: [OrderStatus.InProgress, OrderStatus.Cancelled],
  [OrderStatus.InProgress]: [OrderStatus.Completed, OrderStatus.Cancelled],
  [OrderStatus.Completed]: [],
  [OrderStatus.Cancelled]: [],
};

export const PARTNER_SINGLE_STEP_NEXT: Partial<
  Record<OrderStatus, OrderStatus>
> = {
  [OrderStatus.Pending]: OrderStatus.Accepted,
  [OrderStatus.Accepted]: OrderStatus.InProgress,
  [OrderStatus.InProgress]: OrderStatus.Completed,
};

export const CUSTOMER_CANCELLABLE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  OrderStatus.Pending,
  OrderStatus.Accepted,
]);

export interface OrderStatusMeta {
  label: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  partnerActionLabel: string;
}

export function getOrderStatusMeta(
  status: OrderStatus,
  orderType: OrderType = OrderType.Service,
): OrderStatusMeta {
  switch (status) {
    case OrderStatus.Pending:
      return {
        label: "รอยืนยันคำสั่งซื้อ",
        description: "ส่งคำขอแล้ว รอร้านค้า/ช่างกดรับงาน",
        badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
        dotClass: "bg-amber-500",
        partnerActionLabel: "รับออเดอร์",
      };
    case OrderStatus.Accepted:
      if (orderType === OrderType.Market) {
        return {
          label: "ร้านรับออเดอร์แล้ว",
          description: "ทางร้านกำลังจัดเตรียมสินค้าและอาหารตามรอบส่ง",
          badgeClass: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80",
          dotClass: "bg-sky-500",
          partnerActionLabel: "แพ็กแล้ว / เริ่มจัดส่ง",
        };
      }
      return {
        label: "ช่างรับงานแล้ว",
        description: "ช่างยืนยันคิวงานแล้ว กำลังเตรียมตัวให้บริการ",
        badgeClass: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80",
        dotClass: "bg-sky-500",
        partnerActionLabel: "เริ่มดำเนินการ",
      };
    case OrderStatus.InProgress:
      if (orderType === OrderType.Market) {
        return {
          label: "กำลังจัดส่ง",
          description: "สินค้ากำลังเดินทางไปยังที่อยู่ของคุณ",
          badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80",
          dotClass: "bg-indigo-500",
          partnerActionLabel: "ส่งสำเร็จแล้ว",
        };
      }
      return {
        label: "กำลังดำเนินการ",
        description: "ช่างกำลังปฏิบัติงานตามรายละเอียดที่นัดหมาย",
        badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80",
        dotClass: "bg-indigo-500",
        partnerActionLabel: "ปิดงานเสร็จสิ้น",
      };
    case OrderStatus.Completed:
      return {
        label: "เสร็จสิ้น",
        description:
          "ดำเนินการและส่งมอบเรียบร้อยแล้ว ขอบคุณที่ใช้บริการใกล้บ้าน",
        badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
        dotClass: "bg-emerald-500",
        partnerActionLabel: "",
      };
    case OrderStatus.Cancelled:
      return {
        label: "ยกเลิกแล้ว",
        description: "คำสั่งซื้อนี้ถูกยกเลิกแล้ว",
        badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
        dotClass: "bg-rose-500",
        partnerActionLabel: "",
      };
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  if (method === PaymentMethod.PromptPay) {
    return "โอนเงิน / พร้อมเพย์";
  }
  return "ชำระเงินสด / ปลายทาง";
}

export function getOrderTypeLabel(orderType: OrderType): string {
  if (orderType === OrderType.Market) {
    return "สั่งซื้อตลาดชุมชน";
  }
  return "จองคิวบริการช่าง";
}

export function canTransitionOrderStatus(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
): boolean {
  const allowed = ALLOWED_ORDER_TRANSITIONS[fromStatus];
  return allowed.includes(toStatus);
}

export function getNextPartnerStatus(
  currentStatus: OrderStatus,
): OrderStatus | null {
  return PARTNER_SINGLE_STEP_NEXT[currentStatus] ?? null;
}

export function canCustomerCancelOrder(currentStatus: OrderStatus): boolean {
  return CUSTOMER_CANCELLABLE_STATUSES.has(currentStatus);
}

export function normalizeOrderStatus(raw: string): OrderStatus {
  switch (raw) {
    case OrderStatus.Accepted:
      return OrderStatus.Accepted;
    case OrderStatus.InProgress:
      return OrderStatus.InProgress;
    case OrderStatus.Completed:
      return OrderStatus.Completed;
    case OrderStatus.Cancelled:
      return OrderStatus.Cancelled;
    default:
      return OrderStatus.Pending;
  }
}

export function normalizeOrderType(raw: string): OrderType {
  if (raw === OrderType.Market) {
    return OrderType.Market;
  }
  return OrderType.Service;
}

export function normalizePaymentMethod(raw: string): PaymentMethod {
  if (raw === PaymentMethod.PromptPay) {
    return PaymentMethod.PromptPay;
  }
  return PaymentMethod.Cash;
}

export function generateOrderCode(): string {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.random() * alphabet.length);
    suffix += alphabet[idx];
  }
  return `KB-${year}${month}${day}-${suffix}`;
}

export const PAYMENT_SLIP_MAX_BYTES = 5 * 1024 * 1024;
export const PAYMENT_SLIP_ALLOWED_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function validatePaymentSlipFile(file: File): {
  isValid: boolean;
  errorMessage: string;
} {
  if (!PAYMENT_SLIP_ALLOWED_TYPES.has(file.type)) {
    return {
      isValid: false,
      errorMessage: "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้น",
    };
  }
  if (file.size > PAYMENT_SLIP_MAX_BYTES) {
    return {
      isValid: false,
      errorMessage: "ขนาดไฟล์สลิปต้องไม่เกิน 5 MB",
    };
  }
  return { isValid: true, errorMessage: "" };
}

export function getOrderDraftStorageKey(listingId: string): string {
  return `klaibaan_order_draft_${listingId}`;
}

export function saveOrderDraft(draft: OrderDraftPayload): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(
      getOrderDraftStorageKey(draft.listingId),
      JSON.stringify(draft),
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadOrderDraft(listingId: string): OrderDraftPayload | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(
      getOrderDraftStorageKey(listingId),
    );
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<OrderDraftPayload>;
    if (!parsed || typeof parsed.listingId !== "string") {
      return null;
    }
    return {
      listingId: parsed.listingId,
      orderType: normalizeOrderType(String(parsed.orderType ?? "service")),
      itemsSummary: String(parsed.itemsSummary ?? ""),
      note: String(parsed.note ?? ""),
      scheduledAt: String(parsed.scheduledAt ?? ""),
      serviceAddress: String(parsed.serviceAddress ?? ""),
      subDistrict: String(parsed.subDistrict ?? "ต.แว้ง"),
      customerName: String(parsed.customerName ?? ""),
      customerPhone: String(parsed.customerPhone ?? ""),
      totalAmount: String(parsed.totalAmount ?? ""),
      paymentMethod: normalizePaymentMethod(
        String(parsed.paymentMethod ?? "cash"),
      ),
    };
  } catch {
    return null;
  }
}

export function clearOrderDraft(listingId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.removeItem(getOrderDraftStorageKey(listingId));
  } catch {
    // ignore
  }
}

export function formatThaiOrderTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return isoString;
    }
    const datePart = date.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const timePart = date.toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${datePart} • ${timePart} น.`;
  } catch {
    return isoString;
  }
}
