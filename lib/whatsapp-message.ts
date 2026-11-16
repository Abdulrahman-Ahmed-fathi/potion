import { formatPrice } from "@/lib/utils";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { BRAND_NAME } from "@/lib/brand";

export interface WhatsAppOrderInput {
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
export function buildWhatsAppMessage(
  order: WhatsAppOrderInput,
  storeName = BRAND_NAME
): string {
  const customerName = `${order.firstName}${order.lastName ? ` ${order.lastName}` : ""}`.trim();
  const fee = order.shippingFee ?? 0;
  const grandTotal = order.total + fee;

  const itemsList = order.items
    .map((item) => `• ${item.quantity}× ${item.name}${item.size ? ` (${item.size})` : ""}`)
    .join("\n");

  const feeText =
    order.shippingFee !== null && order.shippingFee !== undefined
      ? `\n🚚 مصاريف الشحن: ${formatPrice(order.shippingFee)}`
      : "";

  return `أهلاً بك يا ${customerName}، شكراً لطلبك من ${storeName}! 🌸

📦 رقم الطلب: ${order.orderNumber}

المنتجات:
${itemsList}
${feeText}
💵 الإجمالي المطلوب عند الاستلام (الدفع عند الاستلام فقط): ${formatPrice(grandTotal)}

📍 عنوان التوصيل: ${order.city}، ${order.governorate}

برجاء تأكيد الطلب بالرد على هذه الرسالة حتى نتمكن من تجهيزه وشحنه لحضرتك في أقرب وقت. شكراً لك! ✨`;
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
