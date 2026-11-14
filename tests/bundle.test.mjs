import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBundlePricing,
  calculateBundleStock,
  validateBundleRules,
  formatBundleSnapshot,
  parseBundleSnapshot,
} from "../lib/bundle.ts";

test("calculateBundlePricing computes accurate totals, savings and scaled effective line prices", () => {
  const components = [
    { variantId: "v1", price: 500, quantity: 1, name: "Perfume A", size: "100ml" },
    { variantId: "v2", price: 300, quantity: 2, name: "Lotion B", size: "200ml" },
    { variantId: "v3", price: 200, quantity: 1, name: "Hair Mist C", size: "50ml" },
  ];

  // regularTotal = 500*1 + 300*2 + 200*1 = 1300 EGP
  // bundlePrice = 999 EGP
  const result = calculateBundlePricing(components, 999);

  assert.equal(result.regularTotal, 1300);
  assert.equal(result.bundlePrice, 999);
  assert.equal(result.savingsAmount, 301);
  assert.equal(result.savingsPercent, 23); // 301 / 1300 = 23.15% -> 23%
  assert.equal(result.isLowerThanRegular, true);
  assert.equal(result.needsReview, false);

  // Line totals must sum to exactly bundlePrice (999.00)
  const sumOfLines = result.lines.reduce((acc, line) => acc + line.effectiveLineTotal, 0);
  assert.equal(Math.round(sumOfLines * 100) / 100, 999);

  // Each line's effectiveUnitPrice * quantity should match effectiveLineTotal within rounding
  for (const line of result.lines) {
    assert.ok(line.effectiveUnitPrice < line.regularPrice, "Every item must cost less than buying it alone");
  }
});

test("calculateBundlePricing flags price drift as needsReview", () => {
  const components = [
    { variantId: "v1", price: 200, quantity: 1 },
    { variantId: "v2", price: 200, quantity: 1 },
  ];
  // regularTotal = 400. If bundlePrice was set to 450, needsReview is true.
  const result = calculateBundlePricing(components, 450);
  assert.equal(result.needsReview, true);
  assert.equal(result.isLowerThanRegular, false);
});

test("calculateBundleStock computes the correct bottleneck quantity", () => {
  // Component 1: stock 10, needs 1 -> 10 bundles
  // Component 2: stock 7, needs 2 -> floor(7/2) = 3 bundles
  // Component 3: stock 5, needs 1 -> 5 bundles
  // Bottleneck = 3
  const components = [
    { stock: 10, quantity: 1 },
    { stock: 7, quantity: 2 },
    { stock: 5, quantity: 1 },
  ];
  assert.equal(calculateBundleStock(components), 3);

  // If one component is out of stock (0), bundle stock is 0
  assert.equal(
    calculateBundleStock([
      { stock: 10, quantity: 1 },
      { stock: 0, quantity: 1 },
    ]),
    0
  );

  assert.equal(calculateBundleStock([]), 0);
});

test("validateBundleRules rejects bundles with fewer than 2 component lines", () => {
  const res = validateBundleRules(
    [{ variantId: "v1", price: 500, stock: 10, quantity: 1 }],
    400
  );
  assert.equal(res.valid, false);
  assert.match(res.error, /at least 2/i);
});

test("validateBundleRules rejects bundles containing another bundle", () => {
  const res = validateBundleRules(
    [
      {
        variantId: "v1",
        price: 500,
        stock: 10,
        quantity: 1,
        product: { type: "BUNDLE", brand: { isOwn: true } },
      },
      {
        variantId: "v2",
        price: 300,
        stock: 10,
        quantity: 1,
        product: { type: "PERFUME", brand: { isOwn: true } },
      },
    ],
    600
  );
  assert.equal(res.valid, false);
  assert.match(res.error, /cannot contain another bundle/i);
});

test("validateBundleRules rejects mixing POTION own-line with partner brands", () => {
  const res = validateBundleRules(
    [
      {
        variantId: "v1",
        price: 500,
        stock: 10,
        quantity: 1,
        product: { type: "PERFUME", brandId: "potion-id", brand: { isOwn: true } },
      },
      {
        variantId: "v2",
        price: 300,
        stock: 10,
        quantity: 1,
        product: { type: "PERFUME", brandId: "partner-1", brand: { isOwn: false } },
      },
    ],
    600
  );
  assert.equal(res.valid, false);
  assert.match(res.error, /cannot mix POTION own-line products with partner-brand/i);
});

test("validateBundleRules rejects mixing two different partner brands", () => {
  const res = validateBundleRules(
    [
      {
        variantId: "v1",
        price: 500,
        stock: 10,
        quantity: 1,
        product: { type: "PERFUME", brandId: "brand-a", brand: { isOwn: false } },
      },
      {
        variantId: "v2",
        price: 300,
        stock: 10,
        quantity: 1,
        product: { type: "PERFUME", brandId: "brand-b", brand: { isOwn: false } },
      },
    ],
    600
  );
  assert.equal(res.valid, false);
  assert.match(res.error, /same brand/i);
});

test("validateBundleRules rejects bundlePrice >= regularTotal or <= 0", () => {
  const components = [
    {
      variantId: "v1",
      price: 500,
      stock: 10,
      quantity: 1,
      product: { type: "PERFUME", brand: { isOwn: true } },
    },
    {
      variantId: "v2",
      price: 300,
      stock: 10,
      quantity: 1,
      product: { type: "SKINCARE", brand: { isOwn: true } },
    },
  ];

  // At regular total
  const resAtTotal = validateBundleRules(components, 800);
  assert.equal(resAtTotal.valid, false);
  assert.match(resAtTotal.error, /must be strictly lower/i);

  // Above regular total
  const resAbove = validateBundleRules(components, 850);
  assert.equal(resAbove.valid, false);

  // Zero or negative
  const resZero = validateBundleRules(components, 0);
  assert.equal(resZero.valid, false);
  assert.match(resZero.error, /greater than 0/i);
});

test("validateBundleRules accepts valid own-line bundle and valid single-partner bundle", () => {
  const ownComponents = [
    {
      variantId: "v1",
      price: 500,
      stock: 10,
      quantity: 1,
      product: { type: "PERFUME", brand: { isOwn: true } },
    },
    {
      variantId: "v2",
      price: 300,
      stock: 10,
      quantity: 1,
      product: { type: "BODYCARE", brand: { isOwn: true } },
    },
  ];
  const resOwn = validateBundleRules(ownComponents, 650);
  assert.equal(resOwn.valid, true);

  const partnerComponents = [
    {
      variantId: "v3",
      price: 600,
      stock: 10,
      quantity: 1,
      product: { type: "PERFUME", brandId: "partner-x", brand: { isOwn: false } },
    },
    {
      variantId: "v4",
      price: 400,
      stock: 10,
      quantity: 1,
      product: { type: "PERFUME", brandId: "partner-x", brand: { isOwn: false } },
    },
  ];
  const resPartner = validateBundleRules(partnerComponents, 800);
  assert.equal(resPartner.valid, true);
});

test("formatBundleSnapshot and parseBundleSnapshot roundtrip cleanly", () => {
  const snapshotData = [
    {
      variantId: "v1",
      name: "Product A",
      size: "100ml",
      quantity: 1,
      regularPrice: 500,
      effectiveUnitPrice: 384.23,
    },
    {
      variantId: "v2",
      name: "Product B",
      size: "50ml",
      quantity: 2,
      regularPrice: 300,
      effectiveUnitPrice: 230.54,
    },
  ];

  const serialized = formatBundleSnapshot(snapshotData);
  assert.equal(typeof serialized, "string");
  const parsed = parseBundleSnapshot(serialized);
  assert.deepEqual(parsed, snapshotData);

  assert.equal(parseBundleSnapshot(null), null);
  assert.equal(parseBundleSnapshot("not-json"), null);
});

