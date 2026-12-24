import test from "node:test";
import assert from "node:assert/strict";
import { atrs, ownHourly, secondChance, stairs } from "../lib/own";
const bar = (i: number, o: number, c: number) => ({ time: Date.parse("2026-11-02T00:00Z") / 1000 + i * 3600, open: o, close: c, high: Math.max(o, c) + 1, low: Math.min(o, c) - 1, volume: 1 });
const mk = (c: number[]) => c.map((x, i) => bar(i, i ? c[i - 1] : x, x));
test("Lépcső: smooth climb, small rest, then a close above the last candle", () => {
  const c = [...Array.from({ length: 40 }, (_, i) => 100 + (i % 2)), ...Array.from({ length: 22 }, (_, i) => 101 + i * 2), 141, 140, 145], b = mk(c), h = stairs(b, atrs(b), b.length - 1); assert.deepEqual(h, [{ i: b.length - 1, s: 1 }]);
  const d = b.map((x) => ({ ...x, open: 300 - x.open, close: 300 - x.close, high: 300 - x.low, low: 300 - x.high })); assert.equal(stairs(d, atrs(d), d.length - 1)[0].s, -1);
});
test("Második esély: break, return to the level, then away again, once", () => {
  const c = [...Array.from({ length: 70 }, (_, i) => 100 + (i % 2)), 106, 107, 102, 108, 109], b = mk(c), h = secondChance(b, atrs(b), 60); assert.deepEqual(h, [{ i: 73, s: 1 }]);
});
test("too little history gives nothing", () => assert.deepEqual(ownHourly(mk([1, 2, 3])), []));
