// Isolated check of the shipping rules used by the order API (pure logic).
import assert from "node:assert/strict";
const roundMoney = (n) => Math.round(n * 100) / 100;
const amountDue = (o) => o.total + (o.shippingFee ?? 0);
// Same comparison as app/api/orders/route.ts
const feeChanged = (expected, server) => expected !== undefined && (expected ?? null) !== server;

assert.equal(roundMoney(60.005), 60.01);
assert.equal(amountDue({ total: 500, shippingFee: 60 }), 560);
assert.equal(amountDue({ total: 500, shippingFee: null }), 500);
assert.equal(feeChanged(60, 60), false);
assert.equal(feeChanged(null, null), false);
assert.equal(feeChanged(60, 70), true);
assert.equal(feeChanged(null, 70), true);   // admin added a price meanwhile
assert.equal(feeChanged(60, null), true);   // admin removed it meanwhile
assert.equal(feeChanged(undefined, 70), false); // old client: accept server fee
console.log("shipping fee checks passed");
