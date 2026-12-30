import assert from "node:assert/strict";
import { test } from "node:test";
import { EARLY2, levels, touch } from "../lib/elobb";
import { pays } from "../lib/jelzes";
const b = Array.from({ length: 100 }, (_, i) => ({ time: i * 14400, open: 100, high: 110, low: 90, close: 100, volume: 1 })), r = EARLY2[0], l = levels(r, b)!, m = (low: number, high: number, close: number) => ({ time: 1, open: close, high, low, close, volume: 1 });
test("enters just before the level, stop and target counted from the level", () => {
  assert.deepEqual(l, { up: 110, dn: 90, atr: 20 }); assert.equal(touch(r, l, m(92.1, 95, 93)), null);
  assert.deepEqual(touch(r, l, m(91.9, 95, 92)), { side: -1, entry: 92, stop: 110, target: 60, level: 90 }); assert.equal(touch(r, l, m(100, 108, 107.5))!.side, 1);
});
test("no entry on a side that already closed beyond, and no private notice from an unproven rule", () => {
  const c = [...b.slice(0, -1), { ...b[99], low: 88, close: 88 }]; assert.equal(levels(r, c)!.dn, 88);
  assert.ok(EARLY2.every((x) => !pays(x.key, x.tf)));
});
