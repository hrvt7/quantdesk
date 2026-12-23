import { test } from "node:test";
import assert from "node:assert/strict";
import { confluence, trailStop, votes } from "../lib/confluence";
test("trailing stop follows the best close and never moves back", () => {
  assert.equal(trailStop(1, 100, 94, 94, [101, 99]), 95); assert.equal(trailStop(1, 100, 94, 95, [101, 99]), 95); assert.equal(trailStop(1, 100, 94, 97, [101]), 97); assert.equal(trailStop(1, 100, 94, 94, [98]), 94);
  assert.equal(trailStop(-1, 100, 106, 106, [92, 97]), 98); assert.equal(trailStop(-1, 100, 106, 98, [97]), 98);
});
const bars = (m: number) => { let p = 1000, z = 7; return Array.from({ length: 700 }, (_, i) => { z = (z * 16807) % 2147483647; const o = p, c = o + m * (Math.sin(i / 25) * 3 + (z / 2147483647 - 0.5) * 8), w = 1.5; p = c; return { time: i * 14400, open: o, high: Math.max(o, c) + w, low: Math.min(o, c) - w, close: c, volume: 100 + (z % 200) }; }); };
test("combined decision: mirrored prices give mirrored signals, stop 3 ATR away, forex has no volume vote", () => {
  let n = 0; const a = bars(1), b = bars(-1);
  for (let i = 299; i < 700; i += 1) { const x = confluence(a.slice(i - 299, i + 1), 14400, "BTC"), y = confluence(b.slice(i - 299, i + 1), 14400, "BTC"); assert.equal(x?.side ?? 0, -(y?.side ?? 0) + 0);
    if (x) { n++; const v = votes(a.slice(i - 299, i + 1), 14400, true)(299); assert.ok(Math.abs(Math.abs(a[i].close - x.stop) - 3 * v.atr) < 1e-6); assert.ok(v.v.filter((q) => q === x.side).length >= 5); } }
  assert.ok(n > 3); assert.equal(votes(a.slice(0, 300), 14400, false)(299).v[5], 0); assert.equal(confluence(a.slice(0, 200), 14400, "BTC"), null);
});
