import assert from "node:assert/strict";
import test from "node:test";
import { above200, stNow, supertrend } from "../lib/supertrend";
import type { Bar } from "../lib/market";
const D = Date.parse("2026-12-15T00:00Z") / 1000, mk = (f: (i: number) => number, n: number, end: number, sec = 3600): Bar[] => Array.from({ length: n }, (_, i) => { const o = f(i), c = f(i + 1); return { time: end - (n - i) * sec, open: o, close: c, high: Math.max(o, c) + 1, low: Math.min(o, c) - 1, volume: 1 }; });
test("Supertrend: a fall, then a sharp climb turns the line once; entry only on the turning candle and by day", () => {
  const f = (i: number) => (i < 380 ? 4000 - i : 3620 + (i - 380) * 5), all = mk(f, 420, D + 12 * 3600), s = supertrend(all), k = s.findIndex((x, i) => i > 380 && x.dir > 0);
  assert.ok(k > 380 && s[k - 1].dir < 0 && s.slice(k).every((x) => x.dir > 0)); const at = all.slice(0, k + 1), shift = (h: number) => at.map((x) => ({ ...x, time: x.time - at[k].time + D + h * 3600 }));
  const n = stNow(shift(10))!; assert.ok(n.entry && n.entry.stop < n.entry.price); assert.equal(stNow(shift(22))!.entry, null, "night"); assert.equal(stNow([...at, all[k + 1]])!.entry, null, "one candle later");
});
test("200-day filter: yesterday counts, today and Saturdays do not", () => {
  const up = mk((i) => 3000 + i, 300, D, 86400); assert.equal(above200(up, D + 3600), true); assert.equal(above200(mk((i) => 4000 - i, 300, D, 86400), D), false); assert.equal(above200(up.slice(-210), D), null);
});
