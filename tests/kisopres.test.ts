import assert from "node:assert/strict"; import { test } from "node:test";
import { confirm, setups, sweepGap } from "../lib/kisopres"; import { jelText, pays } from "../lib/jelzes"; import type { Bar } from "../lib/market";
const mk = (p: number[]): Bar[] => p.map((c, i) => { const o = i ? p[i - 1] : c; return { time: i * 3600, open: o, high: Math.max(o, c) + 0.2, low: Math.min(o, c) - 0.2, close: c, volume: 1 }; });
const ln = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / n);
// flat, a low at 90, up to 110, down with a small bounce to 95, under 90, a sharp turn, back into the gap, up again
const path = [...ln(100, 101, 80), ...ln(101, 90, 11), ...ln(90, 110, 20), ...ln(110, 92, 12), ...ln(92, 95, 4), ...ln(95, 88, 5), 91, 94, 97, 99, 96, 93, 90.6], up = mk([...path, 94]);
test("buys on the candle that turns up out of the lowest gap", () => {
  const [s] = setups(up); assert.ok(s && Math.abs(s.low - 87.8) < 1e-9 && s.level < 90 && s.lo < s.hi); assert.equal(confirm(up, s), up.length - 1);
  const x = sweepGap(up)!; assert.equal(x.side, 1); assert.equal(x.entry, 94); assert.ok(x.stop < s.lo && Math.abs(x.target - 94 - 2 * (94 - x.stop)) < 1e-9);
  assert.equal(sweepGap(up.slice(0, -1)), null); assert.equal(sweepGap(mk([...path, 94, 97])), null);   // not before, and only once
});
test("the mirror sells; a close under the stop ends it", () => {
  const x = sweepGap(up.map((b) => ({ ...b, open: 200 - b.open, high: 200 - b.low, low: 200 - b.high, close: 200 - b.close })))!; assert.equal(x.side, -1); assert.ok(x.stop > 106 && x.target < 106);
  assert.equal(sweepGap(mk([...path, 86, 95])), null);
});
test("the notice is marked as new", () => { assert.ok(pays("sweep_gap", "1h") && !pays("sweep_gap", "15m")); const t = jelText([{ rule: "sweep_gap", tf: "1h", side: -1, entry: 100, stop: 110, targets: [80], live: [0, 0] }], 0, 0); assert.match(t, /Új szabály/); assert.match(t, /Kisöprés és rés/); assert.match(t, /legfelső résébe/); assert.match(t, /40 %/); });
test("the quarter-hour entry is announced as a new rule too", () => { assert.ok(pays("sweep_gap_q", "1h")); const t = jelText([{ rule: "sweep_gap_q", tf: "1h", side: 1, entry: 100, stop: 95, targets: [110], live: [0, 0] }], 0, 0); assert.match(t, /Új szabály/); assert.match(t, /negyedórás/); });
