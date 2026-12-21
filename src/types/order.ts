export enum OrderType {
  Service = "service",
  Market = "market",
}

export enum OrderStatus {
  Pending = "pending",
  Accepted = "accepted",
  InProgress = "in_progress",
  Completed = "completed",
  Cancelled = "cancelled",
}

export enum PaymentMethod {
  Cash = "cash",
  PromptPay = "promptpay",
}

export interface OrderRecord {
  id: string;
  order_code: string;
  listing_id: string;
  customer_id: string;
  order_type: OrderType;
  status: OrderStatus;
  payment_method: PaymentMethod;
  items_summary: string;
  note: string | null;
  scheduled_at: string | null;
  service_address: string;
  sub_district: string;
  customer_name: string;
  customer_phone: string;
  total_amount: number;
  payment_slip_path: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderStatusLogRecord {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export interface OrderListingSummary {
  id: string;
  username: string | null;
  owner_id: string | null;
  mode: OrderType;
  name: string;
  category: string;
  phone: string;
  line_id: string | null;
  avatar_url: string | null;
  price_label: string | null;
}

export interface OrderWithDetails {
  order: OrderRecord;
  listing: OrderListingSummary | null;
  logs: OrderStatusLogRecord[];
  signedSlipUrl: string | null;
  viewerRole: "customer" | "partner" | "admin";
}

export interface OrderDraftPayload {
  listingId: string;
  orderType: OrderType;
  itemsSummary: string;
  note: string;
  scheduledAt: string;
  serviceAddress: string;
  subDistrict: string;
  customerName: string;
  customerPhone: string;
  totalAmount: string;
  paymentMethod: PaymentMethod;
}

export interface OrderActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
  tableMissing?: boolean;
}
