import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, chances, dayScale, levelsOf } from "../lib/advisor";
import { blackout } from "../lib/macro";
const near = (x: number, y: number, m = "") => assert.ok(Math.abs(x - y) < 0.0015, `${m} ${x} ~ ${y}`);
test("chances equal the fitted model", () => {
  for (const [a, b, n, u, d] of [[0.5, 0.5, 0.186, 0.421, 0.394], [0.2, 0.6, 0.056, 0.726, 0.218], [0.6, 0.2, 0.064, 0.234, 0.703]]) { const c = chances(a, b)!; near(c.none, n, "none"); near(c.up, u, "up"); near(c.down, d, "down"); near(c.none + c.up + c.down, 1); }
  assert.equal(chances(0.05, 0.5), null); assert.equal(chances(0.5, 1.6), null);
});
test("a short mirrors the levels; the wrong side of a level gives nothing", () => {
  const l = assess({ side: 1, entry: 100, stop: 95, target: 110 }, 104, 10)!, c = chances(0.6, 0.9)!; near(l.hit!, c.up); near(l.out!, c.down); near(l.nowR!, 0.8); assert.equal(l.win, 6); assert.equal(l.lose, 9);
  const s = assess({ side: -1, entry: 100, stop: 105, target: 90 }, 96, 10)!; near(s.hit!, chances(0.9, 0.6)!.down); near(s.nowR!, 0.8);
  assert.equal(assess({ side: 1, entry: 100, stop: 95, target: 110 }, 111, 10), null); assert.equal(assess({ side: 1, entry: 100, stop: 105, target: 110 }, 104, 10), null);
  assert.equal(assess({ side: 1, entry: 100, stop: 95, target: 110 }, 100, 5)!.hit, null);
});
test("day scale and levels", () => {
  const T = Date.parse("2026-12-23T09:00Z") / 1000, bar = (time: number, high: number, low: number) => ({ time, open: low, high, low, close: (high + low) / 2, volume: 1 });
  near(dayScale(Array.from({ length: 120 }, (_, i) => bar(i * 900, 101, 99))), 2 * Math.sqrt(96));
  const m15 = Array.from({ length: 80 }, (_, i) => { const t = T - (80 - i) * 900; return bar(t, t < Date.parse("2026-12-22T23:00Z") / 1000 ? 500 : t < Date.parse("2026-12-23T07:00Z") / 1000 ? 120 : 300, 100); });
  const D = 86400, d0 = Date.parse("2026-12-23T00:00Z") / 1000, d1 = Array.from({ length: 20 }, (_, i) => bar(d0 - (19 - i) * D, 200 + i, 50 + i)), l = Object.fromEntries(levelsOf(m15, d1, T, "BTC").map((x) => [x.name, x.price]));
  assert.equal(l["éjszakai csúcs"], 120); assert.equal(l["előző napi csúcs"], 218); assert.equal(l["múlt heti csúcs"], 216); assert.equal(l["múlt heti mélypont"], 60);
});
test("the inflation report pauses the 500 € accounts", () => {
  assert.ok(blackout("GOLD", Date.parse("2026-12-23T13:00Z"))); assert.ok(!blackout("GOLD", Date.parse("2026-12-23T09:00Z")));
});
