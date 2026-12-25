import assert from "node:assert/strict";
import test from "node:test";
import { pauseEntry, pauseState, pauseStop } from "../lib/goldpause";
import { goldBars } from "../lib/supertrend";
import type { Bar } from "../lib/market";
const F = Date.parse("2026-12-16T16:00Z") / 1000, mk = (f: (h: number) => number) => goldBars(Array.from({ length: 4200 }, (_, i): Bar => { const h = 4200 - i, c = f(h); return { time: F - h * 3600, open: c, close: c, high: c + 2, low: c - 2, volume: 1 }; }));
test("gold trend with a pause: sells only in a falling trend on a new two-day low, waits during a bounce", () => {
  const fall = pauseState(mk((h) => 3500 + h), F)!; assert.equal(fall.trend, -1); const e = pauseEntry(fall)!; assert.equal(e.side, -1); assert.ok(Math.abs(e.stop - e.entry - 2 * fall.atr) < 1e-9);
  const bounce = pauseState(mk((h) => (h > 40 ? 3500 + h : 3540 + (40 - h) * 1.5)), F)!; assert.equal(bounce.trend, -1); assert.equal(pauseEntry(bounce), null, "no trade in the bounce");
  assert.equal(pauseEntry(pauseState(mk((h) => 8000 - h), F)!)!.side, 1); assert.equal(pauseState(mk((h) => 3500 + h).slice(-1500), F), null, "too little history");
  assert.ok(pauseStop(fall, -1, 3600, F - 10 * 14400) < 3600 && pauseStop(fall, -1, 3600, F - 10 * 14400) > fall.four.at(-1)!.close);
});
import { goldTrend } from "../lib/goldpause";
test("the big gold trend: up, down, none, and too little history", () => {
  assert.equal(goldTrend(mk((h) => 8000 - h), [], F), 1); assert.equal(goldTrend(mk((h) => 3500 + h), [], F), -1); assert.equal(goldTrend(mk((h) => (h > 60 ? 3500 + h : 9000)), [], F), 0); assert.equal(goldTrend(mk((h) => h).slice(-900), [], F), null);
});
