import assert from "node:assert/strict";
import test from "node:test";
import { filled, frontOrders } from "../lib/frontrun";
import type { Bar } from "../lib/market";
const T = Date.parse("2026-12-29T14:15:00Z") / 1000, up = (n: number, sec: number, end: number, step: number): Bar[] => Array.from({ length: n }, (_, i) => { const c = 3600 - (n - 1 - i) * step; return { time: end - (n - i) * sec, open: c - step, close: c, high: c + 1, low: c - step - 1, volume: 1 }; });
test("entry before the level: a quarter ATR inside, trend side only for the ranges, stop order semantics", () => {
  const o = frontOrders(up(300, 900, T, 4), up(300, 3600, T - 900, 2), T), by = (r: string) => o.filter((x) => x.rule === r);
  assert.deepEqual(by("turtle55").map((x) => x.side), [1, -1]); assert.equal(by("orb").length, 0, "a close already left the range"); 
  for (const f of o) { assert.ok(f.side * (f.level - f.trigger) > 0 && f.side * (f.trigger - f.stop) > 0); }
  const f = by("turtle55")[0], b = (open: number, high: number): Bar => ({ time: T, open, high, low: open - 1, close: open, volume: 1 });
  assert.ok(filled(f, b(f.trigger - 1, f.trigger + 0.1))); assert.ok(!filled(f, b(f.trigger + 1, f.trigger + 2)), "already beyond it"); assert.ok(!filled(f, b(f.trigger - 1, f.trigger - 0.5)));
});
