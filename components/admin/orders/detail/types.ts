import type { OrderStatus } from "@/lib/order-transitions";

export interface OrderEvent {
  id: string;
  type: string;
  message: string;
  meta: string | null;
  actorEmail: string | null;
  createdAt: string;
}

export interface OrderDetailItem {
  id: string;
  name: string;
  size: string | null;
  quantity: number;
  price: number;
  bundleItemsSnapshot?: string | null;
  product?: {
    id: string;
    name: string;
    imageUrl: string;
    slug: string;
  };
}

export interface OrderDetail {
  id: string;
  locale: "ar" | "en";
  orderNumber: string;
  status: OrderStatus;
  confirmationStatus: "NOT_CONTACTED" | "NO_ANSWER" | "CONFIRMED";
  paymentStatus: "PENDING" | "COLLECTED";
  paymentCollectedAt: string | null;
  paymentCollectedAmount: number | null;
  confirmedAt: string | null;
  adminNote: string | null;
  lastEmailStatus: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  shippedAt: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  notes: string | null;
  subtotal: number;
  discount: number;
  total: number;
  shippingFee: number | null;
  amountDue: number;
  shippingFeeMissing: boolean;
  previousOrdersCount: number;
  suggestedShippingFee: number | null;
  createdAt: string;
  items: OrderDetailItem[];
  events: OrderEvent[];
}
