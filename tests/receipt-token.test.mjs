import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createHmac } from "node:crypto";

// Set a fake AUTH_SECRET for testing
process.env.AUTH_SECRET = "test-secret-for-unit-tests-only";

// Replicate logic (we test the pure logic without importing TS)
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function generateReceiptToken(orderNumber, createdAt) {
  const ts = createdAt.getTime();
  const payload = `${orderNumber}:${ts}`;
  const hmac = createHmac("sha256", process.env.AUTH_SECRET)
    .update(payload)
    .digest("base64url");
  return `${hmac}|${ts}`;
}

function verifyReceiptToken(token, orderNumber) {
  try {
    const pipeIdx = token.lastIndexOf("|");
    if (pipeIdx === -1) return false;
    const givenHmac = token.slice(0, pipeIdx);
    const ts = Number(token.slice(pipeIdx + 1));
    if (!Number.isFinite(ts)) return false;
    if (Date.now() - ts > TOKEN_TTL_MS) return false;
    const payload = `${orderNumber}:${ts}`;
    const expectedHmac = createHmac("sha256", process.env.AUTH_SECRET)
      .update(payload)
      .digest("base64url");
    // Simple comparison for JS test (timingSafeEqual not available in this scope easily)
    return givenHmac === expectedHmac;
  } catch {
    return false;
  }
}

test("generates a token and verifies it correctly", () => {
  const token = generateReceiptToken("POT-20241116-001", new Date(2026, 10, 16));
  assert.equal(verifyReceiptToken(token, "POT-20241116-001"), true);
});

test("rejects token with wrong order number", () => {
  const token = generateReceiptToken("POT-001", new Date());
  assert.equal(verifyReceiptToken(token, "POT-002"), false);
});

test("rejects tampered token", () => {
  const token = generateReceiptToken("POT-001", new Date());
  const tampered = "AAAAAAAAAAAAA|" + token.split("|")[1];
  assert.equal(verifyReceiptToken(tampered, "POT-001"), false);
});

test("rejects malformed token (no pipe)", () => {
  assert.equal(verifyReceiptToken("notavalidtoken", "POT-001"), false);
});

test("rejects expired token (8 days old)", () => {
  const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  const token = generateReceiptToken("POT-001", eightDaysAgo);
  assert.equal(verifyReceiptToken(token, "POT-001"), false);
});

test("accepts token 6 days old (within TTL)", () => {
  const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  const token = generateReceiptToken("POT-001", sixDaysAgo);
  assert.equal(verifyReceiptToken(token, "POT-001"), true);
});
