import assert from "node:assert/strict";
import test from "node:test";
import { bigMove, isNyOpen, minedHourly } from "../lib/mined";
import type { Bar } from "../lib/market";
const at = (s: string) => Date.parse(s) / 1000;
test("afternoon move: only a day that moves twice as far as usual, both exits, New York time", () => {
  assert.ok(isNyOpen(at("2026-12-23T14:30Z"))); assert.ok(isNyOpen(at("2026-07-01T13:30Z"))); assert.ok(!isNyOpen(at("2026-12-26T14:30Z")));
  const T = at("2026-12-23T14:30Z"), mk = (last: number): Bar[] => Array.from({ length: 3300 }, (_, i) => { const t = T - (3300 - i) * 900, on = i >= 3296, o = 3600 + (on ? (i - 3296) * last : 0); return { time: t, open: o, close: o + (on ? last : 0), high: o + 2 + (on ? last : 0), low: o - 2, volume: 1 }; });
  assert.equal(bigMove(mk(0.5), T).length, 0); const s = bigMove(mk(5), T); assert.deepEqual(s.map((x) => [x.key, x.side]), [["big_move", 1], ["big_move_eod", 1]]);
  assert.equal(s[0].stop, 3598); assert.equal(s[0].targets[0], 3620 + 2 * 22); assert.equal(s[0].maxBars, 25);
  assert.deepEqual(minedHourly(mk(1).slice(0, 500)), [], "too little history");
});
