import { test } from "node:test";
import assert from "node:assert/strict";
import { agree, earlyRange, fourTrends } from "../lib/earlyrange";
// Wednesday Dec 16, 2026, Berlin is UTC+1: the night 0:00–8:00 is a 100–120 range closing at 110, then the given closes from 8:00
const D0 = Date.parse("2026-12-15T23:00Z") / 1000;
const day = (after: number[], m = 1) => { const f = (x: number) => (m > 0 ? x : 220 - x), r = []; for (let i = -20; i < 32 + after.length; i++) { const c = i < 32 ? 110 : after[i - 32], h = i === 5 ? 120 : c, l = i === 6 ? 100 : c; r.push({ time: D0 + i * 900, open: f(c), close: f(c), high: Math.max(f(h), f(l)), low: Math.min(f(h), f(l)), volume: 1 }); } return r; };
test("early range: first close in the outer quarter, once a day, both sides", () => {
  const b = earlyRange(day([112, 115])); assert.deepEqual([b?.side, b?.stop, b?.target, b?.hi, b?.maxBars], [1, 100, 145, 120, 50]);
  const s = earlyRange(day([112, 115], -1)); assert.deepEqual([s?.side, s?.stop, s?.target], [-1, 120, 75]);
  assert.equal(earlyRange(day([112, 114.9])), null); assert.equal(earlyRange(day([115, 116])), null, "already happened"); assert.equal(earlyRange(day([121, 116])), null, "left the range first");
  assert.equal(earlyRange(day([])), null, "before 8:00"); assert.equal(earlyRange(day([...Array(32).fill(110), 116])), null, "after 16:00");
});
test("four trends agree on a steady rise and fall", () => {
  const T = Date.parse("2026-12-16T08:00Z") / 1000, mk = (sec: number, n: number, d: number) => Array.from({ length: n }, (_, i) => { const t = Math.floor(T / sec) * sec - (n - i) * sec, c = 3000 + d * (t - T) / 86400; return { time: t, open: c, high: c, low: c, close: c, volume: 1 }; });
  for (const d of [1, -1]) assert.deepEqual(fourTrends(mk(3600, 600, d), mk(14400, 500, d), mk(86400, 300, d), T), [d, d, d, d]);
  assert.equal(agree([1, 1, -1, 1], 1), 3);
});
