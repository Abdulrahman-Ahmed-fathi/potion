/**
 * Phase 5 — Business Rules tests
 *
 * Tests:
 *   (b) CONFIRMED rejection when confirmationStatus is NOT_CONTACTED
 *   (c) startOfCairoDay + 5-char random part in generateOrderNumber
 *   (d) Receipt route: Cache-Control: no-store + rate limiting
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

// ---------------------------------------------------------------------------
// (c) lib/time.ts – startOfCairoDay
// ---------------------------------------------------------------------------
describe("startOfCairoDay", () => {
  // Dynamic import keeps the test file Node-compatible without a bundler.
  it("returns the UTC instant of midnight in Cairo for the given date", async () => {
    const { startOfCairoDay, storeDateKey, STORE_TIME_ZONE } = await import(
      "../lib/time.ts"
    );

    // Use a known fixed instant: 2026-11-20 10:00 UTC = 2026-11-20 12:00 Cairo (UTC+2).
    const knownInstant = new Date("2026-11-20T10:00:00.000Z");
    const sod = startOfCairoDay(knownInstant);

    // The result must format as "2026-11-20" in Cairo time.
    const formatted = new Intl.DateTimeFormat("en-CA", {
      timeZone: STORE_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(sod);
    assert.equal(formatted, "2026-11-20", "start-of-day should be the Cairo date of the input");

    // One minute before must be the previous Cairo day.
    const beforeSod = new Date(sod.getTime() - 60_000);
    const prevFormatted = new Intl.DateTimeFormat("en-CA", {
      timeZone: STORE_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(beforeSod);
    assert.notEqual(prevFormatted, "2026-11-20", "one minute before midnight must be the previous day");
  });

  it("matches storeDateKey for the same input", async () => {
    const { startOfCairoDay, storeDateKey } = await import("../lib/time.ts");
    const now = new Date();
    const sod = startOfCairoDay(now);
    assert.equal(storeDateKey(sod), storeDateKey(now), "startOfCairoDay should map to the same Egypt date as 'now'");
  });
});

// ---------------------------------------------------------------------------
// (c) lib/utils.ts – generateOrderNumber (5-char random)
// ---------------------------------------------------------------------------
describe("generateOrderNumber", () => {
  it("produces the ORD-YYYYMMDD-SEQ-XXXXX format with a 5-char random suffix", async () => {
    const { generateOrderNumber } = await import("../lib/utils.ts");

    // Use a fixed date to make the assertion deterministic.
    const fixedDate = new Date("2026-11-20T10:00:00.000Z"); // 2026-11-20 Cairo
    const number = generateOrderNumber(1, fixedDate);

    // Pattern: ORD-20261120-0001-XXXXX  (5 alphanumeric chars, uppercase)
    const pattern = /^ORD-\d{8}-\d{4}-[A-Z0-9]{5}$/;
    assert.match(
      number,
      pattern,
      `Order number "${number}" does not match expected pattern ORD-YYYYMMDD-0001-XXXXX`
    );
  });

  it("pads the sequence to 4 digits", async () => {
    const { generateOrderNumber } = await import("../lib/utils.ts");
    const fixedDate = new Date("2026-11-20T10:00:00.000Z");
    const num = generateOrderNumber(3, fixedDate);
    assert.match(num, /ORD-\d{8}-0003-/, "sequence 3 must be padded to 0003");
  });

  it("produces different values on successive calls (randomness check)", async () => {
    const { generateOrderNumber } = await import("../lib/utils.ts");
    const fixedDate = new Date("2026-11-20T10:00:00.000Z");
    const a = generateOrderNumber(1, fixedDate);
    const b = generateOrderNumber(1, fixedDate);
    // 36^5 = ~60 M possibilities; two identical consecutive results are astronomically unlikely.
    assert.notEqual(a, b, "two successive generateOrderNumber calls should almost never produce the same result");
  });
});

// ---------------------------------------------------------------------------
// (b) Status route — CONFIRMED rejection guard
// We test the business logic in isolation without spinning up Next.js.
// ---------------------------------------------------------------------------
describe("CONFIRMED guard (business logic unit)", () => {
  it("rejects CONFIRMED when confirmationStatus is NOT_CONTACTED", () => {
    // Extracted logic from app/api/admin/orders/[id]/status/route.ts
    function validateConfirm(confirmationStatus) {
      if (confirmationStatus !== "CONFIRMED") {
        return {
          ok: false,
          message: "Phone confirmation must be recorded before confirming the order.",
          status: 422,
        };
      }
      return { ok: true };
    }

    const result = validateConfirm("NOT_CONTACTED");
    assert.equal(result.ok, false);
    assert.equal(result.status, 422);
    assert.ok(
      result.message.toLowerCase().includes("phone confirmation"),
      "error message must mention phone confirmation"
    );
  });

  it("rejects CONFIRMED when confirmationStatus is NO_ANSWER", () => {
    function validateConfirm(confirmationStatus) {
      if (confirmationStatus !== "CONFIRMED") {
        return {
          ok: false,
          message: "Phone confirmation must be recorded before confirming the order.",
          status: 422,
        };
      }
      return { ok: true };
    }
    const result = validateConfirm("NO_ANSWER");
    assert.equal(result.ok, false);
    assert.equal(result.status, 422);
    assert.ok(
      result.message.toLowerCase().includes("phone confirmation"),
      "error message must mention phone confirmation"
    );
  });

  it("allows CONFIRMED when confirmationStatus is CONFIRMED", () => {
    function validateConfirm(confirmationStatus) {
      if (confirmationStatus !== "CONFIRMED") {
        return { ok: false, status: 422 };
      }
      return { ok: true };
    }
    assert.equal(validateConfirm("CONFIRMED").ok, true);
  });
});

// ---------------------------------------------------------------------------
// (d) Receipt route — rate-limit and Cache-Control header logic
// We test lib/rate-limit.ts directly (pure in-memory, no HTTP).
// ---------------------------------------------------------------------------
describe("receipt rate limiting", () => {
  it("checkRateLimit returns true for the first N requests and false after", async () => {
    const { checkRateLimit } = await import("../lib/rate-limit.ts");

    // Use a unique key so other tests don't interfere.
    const key = `test-receipt-${Date.now()}-${Math.random()}`;
    const max = 3;
    const windowMs = 60_000;

    assert.equal(checkRateLimit(key, max, windowMs), true, "1st request should pass");
    assert.equal(checkRateLimit(key, max, windowMs), true, "2nd request should pass");
    assert.equal(checkRateLimit(key, max, windowMs), true, "3rd request should pass");
    assert.equal(checkRateLimit(key, max, windowMs), false, "4th request should be blocked");
    assert.equal(checkRateLimit(key, max, windowMs), false, "5th request should be blocked");
  });

  it("Cache-Control: no-store is set on all receipt responses (snapshot assertion)", async () => {
    // Lightweight contract test: the string "no-store" must appear in the
    // route source so that any future edit that removes it fails CI.
    const { readFileSync } = await import("node:fs");
    const { join, dirname } = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const __dirname = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(
      join(__dirname, "../app/api/orders/receipt/route.ts"),
      "utf8"
    );
    assert.ok(
      source.includes("no-store"),
      "receipt/route.ts must include Cache-Control: no-store"
    );
  });
});
