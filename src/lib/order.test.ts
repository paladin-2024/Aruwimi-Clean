import assert from "node:assert/strict";
import test from "node:test";
import { modeFor, newToken, packsAt, posFor } from "./order.ts";
test("thresholds match the ERP", () => { assert.deepEqual([1, 49, 50, 399, 400, 1000].map((n) => modeFor(n)), ["pickup", "pickup", "delivery", "delivery", "label", "label"]); });
test("slider covers 1 to 1000, never goes back, and its marks land on the thresholds, whatever staff set", () => {
  for (const r of [{ deliveryFrom: 50, labelFrom: 400 }, { deliveryFrom: 52, labelFrom: 333 }]) {
    assert.deepEqual([0, 400, 750, 1000].map((p) => packsAt(p, r)), [1, r.deliveryFrom, r.labelFrom, 1000]);
    for (let i = 1; i <= 1000; i++) assert.ok(packsAt(i, r) >= packsAt(i - 1, r), `${i}`);
  }
  for (const n of [1, 12, 49, 50, 200, 400, 1000]) assert.equal(packsAt(posFor(n)), n);
});
test("token is a v4 uuid, new each time", () => { assert.match(newToken(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); assert.notEqual(newToken(), newToken()); });
