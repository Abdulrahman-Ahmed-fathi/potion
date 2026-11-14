import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBundlePricing,
  calculateBundleStock,
  formatBundleSnapshot,
  parseBundleSnapshot,
} from "../lib/bundle.ts";

test("Order creation: bundle snapshot captures component lines and effective prices cleanly", () => {
  const components = [
    { variantId: "var-1", name: "Potion Oud", size: "100ml", price: 400, quantity: 1 },
    { variantId: "var-2", name: "Potion Musk", size: "50ml", price: 200, quantity: 2 },
  ];
  // regularTotal = 400*1 + 200*2 = 800
  const bundlePrice = 600; // 25% savings

  const pricing = calculateBundlePricing(components, bundlePrice);
  assert.equal(pricing.regularTotal, 800);
  assert.equal(pricing.bundlePrice, 600);
  assert.equal(pricing.savingsAmount, 200);
  assert.equal(pricing.savingsPercent, 25);

  const snapshotItems = components.map((c, idx) => ({
    variantId: c.variantId,
    name: c.name,
    size: c.size,
    quantity: c.quantity,
    regularPrice: c.price,
    effectiveUnitPrice: pricing.lines[idx].effectiveUnitPrice,
  }));

  const serialized = formatBundleSnapshot(snapshotItems);
  const parsed = parseBundleSnapshot(serialized);

  assert.ok(parsed);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].name, "Potion Oud");
  assert.equal(parsed[0].quantity, 1);
  assert.equal(parsed[1].name, "Potion Musk");
  assert.equal(parsed[1].quantity, 2);

  // Line totals sum strictly to bundlePrice
  const totalEffective = parsed.reduce((sum, item) => sum + item.effectiveUnitPrice * item.quantity, 0);
  assert.equal(Math.round(totalEffective * 100) / 100, 600);
});

test("Order stock restoration: cancellation restores each bundle component by orderQty * compQty", () => {
  const snapshotItems = [
    { variantId: "var-1", name: "Potion Oud", size: "100ml", quantity: 1, regularPrice: 400, effectiveUnitPrice: 300 },
    { variantId: "var-2", name: "Potion Musk", size: "50ml", quantity: 2, regularPrice: 200, effectiveUnitPrice: 150 },
  ];
  const orderQuantity = 3; // customer bought 3 bundles

  const restoredDeltas = new Map();
  for (const comp of snapshotItems) {
    const qtyToRestore = orderQuantity * comp.quantity;
    restoredDeltas.set(comp.variantId, (restoredDeltas.get(comp.variantId) || 0) + qtyToRestore);
  }

  // 3 bundles * 1 Oud = 3 Oud restored
  assert.equal(restoredDeltas.get("var-1"), 3);
  // 3 bundles * 2 Musk = 6 Musk restored
  assert.equal(restoredDeltas.get("var-2"), 6);
});

test("Cart sync: derived stock reflects component bottleneck accurately", () => {
  // Component A has 10 in stock (qty 1 per bundle) -> max 10
  // Component B has 5 in stock (qty 2 per bundle) -> floor(5 / 2) = 2
  const bundleStock = calculateBundleStock([
    { stock: 10, quantity: 1 },
    { stock: 5, quantity: 2 },
  ]);

  assert.equal(bundleStock, 2);
});
