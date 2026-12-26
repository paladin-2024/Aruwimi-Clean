import assert from "node:assert/strict";
import test from "node:test";
import { modeFor, orderMessage, packsAt, posFor } from "./order.ts";
test("thresholds match the ERP", () => { assert.deepEqual([1, 49, 50, 399, 400, 1000].map(modeFor), ["pickup", "pickup", "delivery", "delivery", "label", "label"]); });
test("slider covers 1 to 1000, never goes back, and its marks land on the thresholds", () => {
  assert.deepEqual([packsAt(0), packsAt(400), packsAt(750), packsAt(1000)], [1, 50, 400, 1000]);
  for (let i = 1; i <= 1000; i++) assert.ok(packsAt(i) >= packsAt(i - 1));
  for (const n of [1, 12, 49, 50, 200, 400, 1000]) assert.equal(packsAt(posFor(n)), n);
});
test("message", () => { const m = orderMessage("fr", { packs: 1, bottles: 24, mode: "pickup", commune: "", logo: false }); assert.match(m, /1 paquet d/); assert.doesNotMatch(m, /Livraison|logo/); });
