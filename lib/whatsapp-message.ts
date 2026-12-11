import { formatPrice } from "@/lib/utils";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { BRAND_NAME } from "@/lib/brand";
import { getEmailCopy } from "@/lib/email/copy";

export interface WhatsAppOrderInput {
  locale?: "ar" | "en";
  orderNumber: string;
  firstName: string;
  lastName?: string;
  phone: string;
  city: string;
  governorate: string;
  total: number;
  shippingFee: number | null;
  items: Array<{
    name: string;
    size?: string | null;
    quantity: number;
    price: number;
  }>;
}

/**
 * Builds a friendly, polite Egyptian Arabic/English confirmation message
 * for the customer via WhatsApp.
 */
export function buildWhatsAppMessage(order: WhatsAppOrderInput, storeName = BRAND_NAME): string {
  const customerName = `${order.firstName}${order.lastName ? ` ${order.lastName}` : ""}`.trim();
  const locale = order.locale === "en" ? "en" : "ar";
  const copy = getEmailCopy(locale);
  const grandTotal = order.total + (order.shippingFee ?? 0);
  const items = order.items.map((item) => `- ${item.quantity}x ${item.name}${item.size ? ` (${item.size})` : ""}`).join("\n");
  const shipping = order.shippingFee == null ? "" : `\n${copy.whatsappShipping}: ${formatPrice(order.shippingFee)}`;
  return `${copy.whatsappGreeting(customerName, storeName)}\n\n${copy.whatsappOrder}: ${order.orderNumber}\n\n${copy.whatsappItems}:\n${items}${shipping}\n\n${copy.whatsappTotal}: ${formatPrice(grandTotal)}\n\n${copy.whatsappAddress}: ${order.city}\u060c ${order.governorate}\n\n${copy.whatsappConfirm}`;
}

/**
 * Returns the wa.me link with prefilled confirmation message.
 */
export function buildWhatsAppOrderLink(
  order: WhatsAppOrderInput,
  storeName = BRAND_NAME
): string | null {
  const message = buildWhatsAppMessage(order, storeName);
  return buildWhatsAppUrl(order.phone, message);
}
