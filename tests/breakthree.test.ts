import assert from "node:assert/strict"; import test from "node:test"; import { BK3, breakThree } from "../lib/breakthree"; import type { Bar } from "../lib/market";
/** A slow rise with a swing high at `top`, a dip, then a poke through it whose closes are given relative to the level. */
const rise = (after: number[], s = 1): Bar[] => {
  const mid = [...[...Array(430)].map((_, i) => 1000 + i * 0.5), 1230, ...[...Array(20)].map((_, i) => 1212 + i * 0.4)]; const bars: Bar[] = mid.map((m, i) => ({ time: i * 3600, open: m, high: m + 1, low: m - 1, close: m, volume: 1 }));
  for (const d of after) { const c = 1231 + d, i = bars.length; bars.push({ time: i * 3600, open: c - 1, high: Math.max(c + 1, 1232), low: c - 2, close: c, volume: 1 }); }
  return s > 0 ? bars : bars.map((b) => ({ ...b, open: 4000 - b.open, high: 4000 - b.low, low: 4000 - b.high, close: 4000 - b.close }));
};
test("three closes beyond the level give a trade, stop one range behind the level, target twice the risk", () => {
  const x = breakThree(rise([2, 3, 4]))!; assert.equal(x.side, 1); assert.equal(x.level, 1231); assert.equal(x.entry, 1235); assert.ok(x.stop < 1231 && x.stop > 1215); assert.ok(Math.abs(x.target - x.entry - BK3.target * (x.entry - x.stop)) < 1e-9);
  const y = breakThree(rise([2, 3, 4], -1))!; assert.equal(y.side, -1); assert.ok(Math.abs(y.level - 2769) < 1e-9 && Math.abs(y.stop - (4000 - x.stop)) < 1e-9); });
test("two closes, a close back inside or a fourth close give nothing", () => { for (const a of [[2, 3], [2, -1, 4], [2, 3, 4, 5]]) assert.equal(breakThree(rise(a)), null); });
test("too little history gives nothing", () => assert.equal(breakThree(rise([2, 3, 4]).slice(-300)), null));
