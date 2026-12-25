import assert from "node:assert/strict";
import test from "node:test";
import { nr7Range, nr7Signal } from "../lib/nr7";
import { limitAt, marketOpen } from "../lib/hours";
import type { Bar } from "../lib/market";
const at = (s: string) => Date.parse(s) / 1000, bar = (time: number, high: number, low: number, open = 100, close = 100): Bar => ({ time, open, close, high, low, volume: 1 });
const T = at("2026-12-17T07:00Z");   // Thursday 8:00 Vienna; its trading day began on Wednesday 23:00 UTC
const h1 = (yest: number): Bar[] => { const b: Bar[] = []; for (let t = at("2026-12-04T00:00Z"); t < T; t += 3600) { const y = t >= at("2026-12-15T23:00Z") && t < at("2026-12-16T22:00Z"), w = y ? yest : 5; b.push(marketOpen("GOLD", t + 1800) ? bar(t, 100 + w, 100 - w) : bar(t, 900, 1)); } return b; };
test("NR7: only after the narrowest day of seven; weekend and break quotes are left out", () => {
  assert.deepEqual(nr7Range(h1(3), T), { hi: 103, lo: 97, day: "2026-12-17" }); assert.equal(nr7Range(h1(5), T), null); assert.equal(nr7Range(h1(6), T), null); assert.equal(nr7Range(h1(3).slice(-60), T), null);
});
test("NR7: first touch since 8:00, once, at the level, flat at 17:00 New York", () => {
  const S = T + 3600 + 300, q = (hi = 101) => [0, 1, 2, 3].map((k) => bar(T + k * 900, hi, 99)), m = (hi: number, lo: number, open = 100) => [...[0, 1, 2, 3, 4].map((k) => bar(T + 3600 + k * 60, 101, 99)), bar(S, hi, lo, open)];
  const x = nr7Signal(h1(3), q(), m(103.5, 100), S)!; assert.deepEqual([x.side, x.entry, x.stop, x.target], [1, 103, 97, 115]);
  assert.equal(limitAt("GOLD", 900, Math.floor(S / 900) * 900 - 900, x.maxBars), at("2026-12-17T22:00Z"));
  assert.equal(nr7Signal(h1(3), q(), m(101, 96.9), S)!.side, -1); assert.equal(nr7Signal(h1(3), q(), m(104, 103.2, 103.4), S)!.entry, 103.4, "a gap fills at the open");
  assert.equal(nr7Signal(h1(3), q(103), m(103.5, 100), S), null, "touched earlier"); assert.equal(nr7Signal(h1(3), q().slice(1), m(103.5, 100), S), null, "morning missing"); assert.equal(nr7Signal(h1(3), q(), m(102, 100), S), null); assert.equal(nr7Signal(h1(3), q(), m(103, 97), S), null, "both in one minute");
});
