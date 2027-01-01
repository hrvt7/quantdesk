import test from "node:test";
import assert from "node:assert/strict";
import { costShare, costSplit } from "../lib/costs";
test("the cost share grows as the stop gets tighter", () => { const a = costShare("GOLD", 3650, 3630), b = costShare("GOLD", 3650, 3649); assert.ok(a < 0.1 && b > 0.2 && Math.abs(b / a - 20) < 1e-6); });
test("only new trades count, split by the cost at entry, with the first stop", () => {
  const t = { symbol: "GOLD", entry: 3650, stop: 3650, init_stop: 3630, opened_at: "2026-12-24T10:00:00Z", closed_at: "x", r: 1.5 }, s = costSplit([t, { ...t, init_stop: 3649, r: -1.2 }, { ...t, closed_at: null, r: null }, { ...t, opened_at: "2026-12-24T09:00:00Z" }]);
  assert.deepEqual([s.keep.n, s.keep.open, s.keep.eur, s.skip.n, s.skip.eur], [1, 1, 1500, 1, -1200]);
});

test("the ETH structure breakout of Dec 26 costs more than half its risk, a normal gold one passes", () => { assert.ok(costShare("ETH", 1574.26, 1568.78) > 0.5); assert.ok(costShare("GOLD", 3598.7, 3605.85) < 0.2); });
