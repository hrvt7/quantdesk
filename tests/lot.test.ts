import test from "node:test";
import assert from "node:assert/strict";
import { lotFor, lossAt } from "../lib/lot";
test("the lot is rounded down so the loss stays inside the limit", () => {
  const r = lotFor(200, 5, 86, 4.7)!; assert.equal(r.lot, 0.46); assert.ok(r.loss <= 200 && r.loss > 195);
  assert.equal(lotFor(200, 2, 100)!.lot, 1); assert.equal(lotFor(200, 500, 100)!.lot, 0); assert.equal(lotFor(200, 0, 100), null); assert.equal(lotFor(0, 5, 100), null);
});
test("ten lots with a five-dollar stop on gold is far over a 200 limit", () => { assert.equal(Math.round(lossAt(10, 5, 86, 4.7)), 4347); });
