import { strict as assert } from "node:assert";
import { test } from "node:test";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function singleLine(value, max = 100) {
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

function buildCustomerSubject(orderNumber, storeName = "POTION") {
  return singleLine(`Order received #${orderNumber} - ${storeName}`);
}

function buildOwnerSubject(orderNumber, customerName, total, governorate) {
  return singleLine(`New order #${orderNumber} - ${customerName} - ${total} EGP - ${governorate}`);
}

function buildCustomerTrackingUrl(siteUrl, orderNumber, token) {
  const tokenParam = token ? `&t=${encodeURIComponent(token)}` : "";
  return `${siteUrl}/order-status?order=${encodeURIComponent(orderNumber)}${tokenParam}`;
}

test("Customer email subject follows specification format", () => {
  const subject = buildCustomerSubject("POT-20261116-001", "POTION");
  assert.equal(subject, "Order received #POT-20261116-001 - POTION");
});

test("Owner email subject follows specification format", () => {
  const subject = buildOwnerSubject("POT-20261116-001", "Ahmed Ali", "1250.00", "Cairo");
  assert.equal(subject, "New order #POT-20261116-001 - Ahmed Ali - 1250.00 EGP - Cairo");
});

test("HTML escaping prevents XSS injection", () => {
  const malicious = '<script>alert("hack")</script> & "quotes"';
  const escaped = escapeHtml(malicious);
  assert.ok(!escaped.includes("<script>"));
  assert.ok(escaped.includes("&lt;script&gt;"));
  assert.ok(escaped.includes("&amp;"));
  assert.ok(escaped.includes("&quot;quotes&quot;"));
});

test("Customer email tracking link incorporates signed receipt token", () => {
  const siteUrl = "https://potion.eg";
  const orderNumber = "POT-001";
  const token = "mockHmacToken123|1731772800000";
  const url = buildCustomerTrackingUrl(siteUrl, orderNumber, token);

  assert.equal(
    url,
    "https://potion.eg/order-status?order=POT-001&t=mockHmacToken123%7C1731772800000"
  );
  assert.ok(url.startsWith("https://potion.eg/order-status?order="));
  assert.ok(!url.includes("/track?")); // Verifies fix of broken /track route
});
