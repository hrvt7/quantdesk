import assert from "node:assert/strict";
import test from "node:test";
import type { Bar } from "../lib/market";
import { four, kvText, mixBars, twoShift } from "../lib/ketvaltas";
// a path through given prices, four 15m candles a point; compared once with the research code on 2009-2026: the same 456 full signals
const T0 = Date.parse("2026-12-07T22:00:00Z") / 1000;
const path = (p: number[], step = 16) => { const b: (Bar & { sec: number })[] = []; let t = T0; for (let k = 1; k < p.length; k++) for (let j = 0; j < step; j++) { const o = p[k - 1] + ((p[k] - p[k - 1]) * j) / step, c = p[k - 1] + ((p[k] - p[k - 1]) * (j + 1)) / step; b.push({ time: t, open: o, high: Math.max(o, c) + 0.1, low: Math.min(o, c) - 0.1, close: c, volume: 1, sec: 900 }); t += 900; } return b; };
const down = [100, 110, 120, 110, 100, 90, 95, 101, 93, 85, 75, 65, 60, 70, 80, 90, 105, 120, 110, 100, 88];
test("4h candles start at 17:00 New York, summer and winter", () => { assert.equal(four(T0 + 5000), T0); const s = Date.parse("2026-07-07T21:00:00Z") / 1000; assert.equal(four(s + 14399), s); assert.equal(four(s - 1), s - 14400); });
test("a shift up, then back to half of the move: one signal, stop at the start of the move, target twice the risk", () => {
  const b = path(down), x = twoShift(b, b.at(-1)!.time + 900).filter((q) => q.side > 0); assert.equal(x.length, 1);
  assert.equal(x[0].kind, "half"); assert.ok(Math.abs(x[0].stop - 59.9) < 1e-6); assert.ok(Math.abs(x[0].target - x[0].entry - 2 * (x[0].entry - x[0].stop)) < 1e-6); assert.ok(x[0].entry < 91 && x[0].entry > 85);
});
test("mirrored prices give the mirrored signal", () => {
  const b = path(down), m = b.map((x) => ({ ...x, open: 200 - x.open, close: 200 - x.close, high: 200 - x.low, low: 200 - x.high })), e = b.at(-1)!.time + 900, f = (q: ReturnType<typeof twoShift>) => q.map((x) => [x.kind, x.time, x.side]);
  assert.deepEqual(f(twoShift(m, e)).map(([k, t, s]) => [k, t, -(s as number)]), f(twoShift(b, e)));
});
test("hourly candles before the 15m ones never overlap; the message shows broker prices", () => {
  const b = path(down), h: Bar[] = []; for (let i = 0; i < b.length; i += 4) { const g = b.slice(i, i + 4); h.push({ time: g[0].time, open: g[0].open, close: g[3].close, high: Math.max(...g.map((x) => x.high)), low: Math.min(...g.map((x) => x.low)), volume: 1 }); }
  const m = mixBars(h, b.slice(100)); for (let i = 1; i < m.length; i++) assert.equal(m[i].time, m[i - 1].time + m[i - 1].sec);
  const e = b.at(-1)!.time + 900, a = twoShift(b, e).at(-1)!, c = twoShift(m, e).at(-1)!; assert.equal(a.time, c.time); assert.equal(a.stop, c.stop);
  const t = kvText({ ...a, kind: "full", entry: 3560, stop: 3550, target: 3580 }, 8); assert.match(t, /MOST: arany VÉTEL/); assert.match(t, /Belépő: 3\s552,0/); assert.doesNotMatch(t, /https?:/);
});
