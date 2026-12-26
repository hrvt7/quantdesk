import assert from "node:assert/strict";
import test from "node:test";
import { directions, nyOf, replay, waiting } from "../lib/dovy";
import type { Bar } from "../lib/market";
// one New York morning: a flat range, a push through its low, the close back inside, a gap, the return to it; compared once with the research code on 419 398 candles: 117 of 117 trades the same
const T0 = Date.parse("2026-12-08T09:00:00Z") / 1000;   // 4:00 in New York
const mk = (flip = 1) => { const rows: number[][] = []; for (let i = 0; i < 70; i++) { const u = i % 4 < 2; rows.push(u ? [99.5, 101, 99.4, 100.5] : [100.5, 100.6, 99, 99.5]); }
  rows.push([99.5, 99.6, 98, 99.4], [99.4, 100, 99.3, 99.9], [99.9, 101.2, 99.8, 101.1], [101.1, 101.6, 100.4, 101.5], [101.5, 101.7, 100.9, 101.2], [101.2, 101.3, 99.7, 100.6]); for (let i = 0; i < 12; i++) rows.push([100.6 + i, 101.7 + i, 100.5 + i, 101.6 + i]);
  return rows.map(([o, h, l, c], i): Bar => ({ time: T0 + i * 300, open: flip > 0 ? o : 200 - o, high: flip > 0 ? h : 200 - l, low: flip > 0 ? l : 200 - h, close: flip > 0 ? c : 200 - c, volume: 100 })); };
test("the Nasdaq checklist: order at the gap, buys and sells mirrored", () => {
  const day = nyOf(T0).day, up = mk(1), dn = mk(-1), a = waiting(up.slice(0, 75), day, 1), b = waiting(dn.slice(0, 75), day, -1);
  assert.equal(a.length, 1); assert.equal(b.length, 1); assert.ok(a[0].stop < 98 && Math.abs(a[0].limit - 99.8) < 1e-9); assert.ok(Math.abs(b[0].limit - (200 - a[0].limit)) < 1e-9 && Math.abs(b[0].stop - (200 - a[0].stop)) < 1e-9);
  assert.equal(waiting(up.slice(0, 75), day, -1).length, 0); assert.equal(waiting(up.slice(0, 75), day, 0).length, 0); assert.equal(waiting(up.slice(0, 77), day, 1).length, 0);   // wrong way, no direction, already touched
  const r = replay(up, new Map([[day, 1]])); assert.equal(r.length, 1); assert.equal(r[0].time, up[75].time); assert.ok(r[0].r > 3.9);
});
test("the Nasdaq checklist: last week's candle gives the direction, a weak one leaves it to the days", () => {
  const w = (i: number, c: number): Bar => ({ time: Date.parse("2026-11-30T15:00:00Z") / 1000 + i * 86400, open: 100 + i, high: 101 + i, low: 99 + i, close: c, volume: 1 });
  assert.equal(directions([0, 1, 2, 3, 4].map((i) => w(i, 100.8 + i)), "2026-12-07").get("2026-12-07"), 1); assert.equal(directions([0, 1, 2, 3, 4].map((i) => w(i, 100.8 + i))).get("2026-12-02"), 0);
});
