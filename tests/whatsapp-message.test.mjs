import { strict as assert } from "node:assert";
import { test } from "node:test";

function formatPrice(amount) {
  return `${Number(amount).toFixed(2)} EGP`;
}

function buildWhatsAppMessage(order, storeName = "POTION") {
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

  return `أهلاً بك يا ${customerName}، شكراً لطلبك من ${storeName}! 🌸\n\n📦 رقم الطلب: ${order.orderNumber}\n\nالمنتجات:\n${itemsList}${feeText}\n💵 الإجمالي المطلوب عند الاستلام (الدفع عند الاستلام فقط): ${formatPrice(grandTotal)}\n\n📍 عنوان التوصيل: ${order.city}، ${order.governorate}\n\nبرجاء تأكيد الطلب بالرد على هذه الرسالة حتى نتمكن من تجهيزه وشحنه لحضرتك في أقرب وقت. شكراً لك! ✨`;
}

test("buildWhatsAppMessage includes customer name, order number and store name", () => {
  const msg = buildWhatsAppMessage({
    orderNumber: "POT-12345",
    firstName: "Ahmed",
    lastName: "Ali",
    phone: "01012345678",
    city: "Maadi",
    governorate: "Cairo",
    total: 850,
    shippingFee: 50,
    items: [{ name: "Midnight Rose", size: "100ml", quantity: 1, price: 850 }],
  });

  assert.ok(msg.includes("Ahmed Ali"), "Must include customer full name");
  assert.ok(msg.includes("POTION"), "Must include brand name");
  assert.ok(msg.includes("POT-12345"), "Must include order number");
  assert.ok(msg.includes("Cairo"), "Must include governorate");
  assert.ok(msg.includes("900.00 EGP"), "Must compute and include grand total with shipping");
});

test("buildWhatsAppMessage handles missing shipping fee gracefully", () => {
  const msg = buildWhatsAppMessage({
    orderNumber: "POT-999",
    firstName: "Sara",
    phone: "01123456789",
    city: "Nasr City",
    governorate: "Cairo",
    total: 500,
    shippingFee: null,
    items: [{ name: "Amber Glow", quantity: 2, price: 250 }],
  });

  assert.ok(msg.includes("Sara"), "Must include customer name");
  assert.ok(msg.includes("500.00 EGP"), "Must include items total");
});
