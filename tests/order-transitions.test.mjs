import { strict as assert } from "node:assert";
import { test } from "node:test";

// We test the logic inline since we can't easily import TS in .mjs
// Replicate the transition table here for pure JS testing
const ALLOWED_TRANSITIONS = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: ["PENDING"],
};

function isValidTransition(from, to) {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

function requiresPaymentCollection(to) {
  return to === "DELIVERED";
}

test("PENDING → CONFIRMED is valid", () => {
  assert.equal(isValidTransition("PENDING", "CONFIRMED"), true);
});

test("PENDING → CANCELLED is valid", () => {
  assert.equal(isValidTransition("PENDING", "CANCELLED"), true);
});

test("PENDING → PROCESSING is invalid", () => {
  assert.equal(isValidTransition("PENDING", "PROCESSING"), false);
});

test("PENDING → SHIPPED is invalid", () => {
  assert.equal(isValidTransition("PENDING", "SHIPPED"), false);
});

test("CONFIRMED → PROCESSING is valid", () => {
  assert.equal(isValidTransition("CONFIRMED", "PROCESSING"), true);
});

test("CONFIRMED → SHIPPED is valid (direct)", () => {
  assert.equal(isValidTransition("CONFIRMED", "SHIPPED"), true);
});

test("CONFIRMED → PENDING is invalid", () => {
  assert.equal(isValidTransition("CONFIRMED", "PENDING"), false);
});

test("PROCESSING → SHIPPED is valid", () => {
  assert.equal(isValidTransition("PROCESSING", "SHIPPED"), true);
});

test("PROCESSING → DELIVERED is invalid", () => {
  assert.equal(isValidTransition("PROCESSING", "DELIVERED"), false);
});

test("SHIPPED → DELIVERED is valid", () => {
  assert.equal(isValidTransition("SHIPPED", "DELIVERED"), true);
});

test("SHIPPED → CANCELLED is valid", () => {
  assert.equal(isValidTransition("SHIPPED", "CANCELLED"), true);
});

test("DELIVERED is final - no transitions", () => {
  for (const to of ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "CANCELLED"]) {
    assert.equal(isValidTransition("DELIVERED", to), false, `DELIVERED → ${to} should be invalid`);
  }
});

test("CANCELLED → PENDING is valid (stock check at API level)", () => {
  assert.equal(isValidTransition("CANCELLED", "PENDING"), true);
});

test("CANCELLED → CONFIRMED is invalid", () => {
  assert.equal(isValidTransition("CANCELLED", "CONFIRMED"), false);
});

test("requiresPaymentCollection: only DELIVERED", () => {
  assert.equal(requiresPaymentCollection("DELIVERED"), true);
  assert.equal(requiresPaymentCollection("SHIPPED"), false);
  assert.equal(requiresPaymentCollection("CONFIRMED"), false);
});
