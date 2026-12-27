import assert from "node:assert/strict";
import test from "node:test";
import { away, clean, moment, place } from "../app/naplo/board";
import * as I from "../lib/mutatok";
const bar = (time: number, close: number, x: Partial<{ open: number; high: number; low: number; volume: number }> = {}) => ({ time, open: close, high: close + 1, low: close - 1, close, volume: 1, ...x });
test("drawings: a moment finds the same place back, also in a weekend gap and beyond both ends", () => {
  const b = [0, 900, 1800, 200000, 200900].map((time) => ({ time }));
  for (const i of [-3, 0, 1, 2, 3, 4, 9]) assert.equal(place(moment(i, b, 900), b, 900), i); assert.equal(place(100900, b, 900), 2.5); assert.equal(place(450, b, 900), 0.5);
});
test("drawings: distance to a line, and a ray that runs on", () => { const a = { x: 0, y: 0 }, b = { x: 10, y: 0 }; assert.equal(away({ x: 5, y: 3 }, a, b), 3); assert.equal(away({ x: 20, y: 0 }, a, b), 10); assert.equal(away({ x: 20, y: 0 }, a, b, true), 0); });
test("drawings: broken ones from storage are left out", () => { const ok = { i: "a", k: "vonal", p: [[1, 2], [3, 4]], c: "#fff", w: 2 }; assert.deepEqual(clean([ok, null, { ...ok, p: [[1, 2]] }, { ...ok, k: "mas" }, { ...ok, p: [[1, null], [3, 4]] }, { ...ok, k: "vetel" }]), [ok]); assert.deepEqual(clean("x"), []); });
test("indicators: known small cases", () => {
  assert.deepEqual(I.sma([1, 2, 3, 4], 2), [null, 1.5, 2.5, 3.5]); assert.deepEqual(I.ema([1, 2, 3, 5], 3), [null, null, 2, 3.5]);
  const r = I.rsi([1, 2, 3, 2, 3], 2); assert.deepEqual(r.map((x) => (x == null ? null : Math.round(x))), [null, null, 100, 50, 75]);   // Wilder by hand: gains 1,1,0,1 and losses 0,0,1,0
  assert.ok(I.rsi([5, 5, 5, 5], 2)[3] === 50); const d = 86400;
  assert.deepEqual(I.vwap([bar(d - 60, 9), bar(d, 10), bar(d + 60, 20, { volume: 3 })]), [null, 10, 17.5]); assert.deepEqual(I.vwap([bar(d + 60, 20, { volume: 3 })], [bar(d, 10)]), [17.5]);
});
test("breakout mark: only the measured markets and candle lengths, text from the study", () => {
  const b = Array.from({ length: 200 }, (_, i) => bar(i * 900, 100 + Math.sin(i) * 0.1)); b[150] = bar(150 * 900, 104, { high: 105 }); b[170] = bar(170 * 900, 101, { high: 106, volume: 9 });
  const x = I.breaks(b, "BTC", "15m"), y = x.find((q) => q.at === 170)!; assert.equal(y.level, 105); assert.equal(y.back, 170); assert.equal(y.third, 1); assert.equal(I.breakText(y, "BTC"), "nagy forgalom, 52%"); assert.equal(I.breaks(b, "ETH", "15m").length, 0); assert.equal(I.breaks(b, "BTC", "5m").length, 0);
});
