export type EmailLocale = "ar" | "en";

export function getEmailCopy(locale: EmailLocale) {
  if (locale === "en") return {
    direction: "ltr" as const,
    font: "Arial, Helvetica, sans-serif",
    phoneLabel: "Phone", whatsappLabel: "WhatsApp", feeToConfirm: "To be confirmed by phone", bundleLabel: "Bundle", openOrder: "Open Order in Admin", signoff: "With gratitude",
    whatsappGreeting: (name: string, store: string) => `Hello ${name}, thank you for your order from ${store}!`, whatsappOrder: "Order number", whatsappItems: "Products", whatsappShipping: "Shipping fee", whatsappTotal: "Amount due on delivery (Cash on Delivery)", whatsappAddress: "Delivery address", whatsappConfirm: "Please reply to confirm your order so we can prepare and ship it soon. Thank you!",
    receivedSubject: (order: string, store: string) => `Your ${store} order #${order} is received`,
    ownerSubject: (order: string, name: string, total: string, governorate: string) => `New order #${order} - ${name} - ${total} EGP - ${governorate}`,
    receivedTitle: (name: string) => `Thank you for your order, ${name}!`,
    receivedBody: (order: string, phone: string) => `We received your order #${order}. Our team will call you on ${phone} to confirm the details and delivery time. Please keep your phone nearby.`,
    items: "Ordered Products", product: "Product", quantity: "Qty", total: "Total", subtotal: "Subtotal", fee: "Delivery Fee", amountDue: "Amount Due on Delivery", address: "Delivery Address", track: "Track Your Order", cod: "Cash on Delivery", ownerTitle: "New Order", customer: "Customer", phone: "Phone", email: "Email", area: "Delivery Area", fullAddress: "Full Address", note: "Customer Note", actionRequired: "Action Required", callToConfirm: "Call the customer to confirm the order.", verifyAddress: "Verify the delivery address.", dispatch: "Dispatch the parcel with the courier for cash on delivery.", needsConfirmation: "Needs confirmation", courier: "Courier", trackingNumber: "Tracking Number", shippedAt: "Shipped At", statusHeading: (status: string) => `Order update: ${status}`, statusIntro: (status: string) => `Your order status is now ${status}.`, allRights: "All rights reserved.", footerCod: "Cash on Delivery", orderNumber: "Order Number", payCod: "Amount Due (Cash on Delivery)", paymentMethod: "Payment Method", inspect: "Please inspect your items upon delivery before paying the courier.", deliveryEta: "Delivery estimate",
  };
  return {
    direction: "rtl" as const,
    font: "Cairo, Tahoma, Arial, sans-serif",
    phoneLabel: "\u0627\u0644\u0647\u0627\u062a\u0641", whatsappLabel: "\u0648\u0627\u062a\u0633\u0627\u0628", feeToConfirm: "\u064a\u062a\u0645 \u062a\u0623\u0643\u064a\u062f\u0647\u0627 \u0647\u0627\u062a\u0641\u064a\u064b\u0627", bundleLabel: "\u0628\u0627\u0642\u0629", openOrder: "\u0627\u0641\u062a\u062d \u0627\u0644\u0637\u0644\u0628 \u0641\u064a \u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u062d\u0643\u0645", signoff: "\u0645\u0639 \u062e\u0627\u0644\u0635 \u0627\u0644\u062a\u0642\u062f\u064a\u0631",
    whatsappGreeting: (name: string, store: string) => `أهلًا ${name}، شكرًا لطلبك من ${store}!`, whatsappOrder: "رقم الطلب", whatsappItems: "المنتجات", whatsappShipping: "رسوم الشحن", whatsappTotal: "المبلغ المستحق عند الاستلام (الدفع عند الاستلام)", whatsappAddress: "عنوان التوصيل", whatsappConfirm: "يرجى تأكيد الطلب بالرد على هذه الرسالة حتى نبدأ تجهيزه وشحنه إليك. شكرًا لك!",
    receivedSubject: (order: string, store: string) => `تم استلام طلبك رقم ${order} من ${store}`,
    ownerSubject: (order: string, name: string, total: string, governorate: string) => `طلب جديد رقم ${order} - ${name} - ${total} جنيه - ${governorate}`,
    receivedTitle: (name: string) => `شكرًا لطلبك يا ${name}!`,
    receivedBody: (order: string, phone: string) => `استلمنا طلبك رقم ${order}. سيتصل بك فريقنا على ${phone} لتأكيد التفاصيل وموعد التوصيل. يرجى إبقاء هاتفك قريبًا.`,
    items: "المنتجات المطلوبة", product: "المنتج", quantity: "الكمية", total: "الإجمالي", subtotal: "المجموع الفرعي", fee: "رسوم التوصيل", amountDue: "المبلغ المستحق عند الاستلام", address: "عنوان التوصيل", track: "تتبع طلبك", cod: "الدفع عند الاستلام", ownerTitle: "طلب جديد", customer: "العميل", phone: "الهاتف", email: "البريد الإلكتروني", area: "منطقة التوصيل", fullAddress: "العنوان بالتفصيل", note: "ملاحظة العميل", actionRequired: "إجراءات مطلوبة", callToConfirm: "اتصل بالعميل لتأكيد الطلب.", verifyAddress: "تحقق من عنوان التوصيل.", dispatch: "أرسل الشحنة مع شركة التوصيل للدفع عند الاستلام.", needsConfirmation: "بانتظار التأكيد", courier: "شركة الشحن", trackingNumber: "رقم التتبع", shippedAt: "تاريخ الشحن", statusHeading: (status: string) => `تحديث الطلب: ${status}`, statusIntro: (status: string) => `حالة طلبك الآن: ${status}.`, allRights: "جميع الحقوق محفوظة.", footerCod: "الدفع عند الاستلام", orderNumber: "رقم الطلب", payCod: "المبلغ المستحق عند الاستلام", paymentMethod: "طريقة الدفع", inspect: "يرجى فحص المنتجات عند استلامها قبل الدفع لمندوب التوصيل.", deliveryEta: "موعد التوصيل المتوقع",
  };
}

export function getEmailStatus(locale: EmailLocale, status: string) {
  const en: Record<string, string> = { CONFIRMED: "Confirmed", PROCESSING: "Being prepared", SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
  const ar: Record<string, string> = { CONFIRMED: "تم التأكيد", PROCESSING: "قيد التجهيز", SHIPPED: "تم الشحن", DELIVERED: "تم التسليم", CANCELLED: "ملغي" };
  return (locale === "ar" ? ar : en)[status] || status;
}
