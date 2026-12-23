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

import { prevDayBreak } from "../lib/mined";
import { stateOf } from "../lib/elo/state";
test("yesterday's range on 4h: first close beyond it, once a day, Sunday evening belongs to Monday", () => {
  const b: Bar[] = []; for (let t = at("2026-12-07T00:00Z"); t < at("2026-12-23T12:00Z"); t += 14400) b.push({ time: t, open: 100, close: 100, high: 101, low: 99, volume: 1 });
  assert.deepEqual(prevDayBreak(b), []); const L = b[b.length - 1]; L.close = 103; L.high = 104; const s = prevDayBreak(b); assert.equal(s[0].side, 1); assert.ok(s[0].stop < 100 && Math.abs(s[0].targets[0] - 103 - 2 * (103 - s[0].stop)) < 1e-9);
  assert.deepEqual(prevDayBreak([...b, { ...L, time: L.time + 14400, close: 105, high: 106 }]), []);
});
test("market state: a straight climb is a trend, a zigzag is a range", () => {
  const mk = (f: (i: number) => number, sec: number, n: number): Bar[] => Array.from({ length: n }, (_, i) => ({ time: i * sec, open: f(i), close: f(i + 1), high: Math.max(f(i), f(i + 1)) + 1, low: Math.min(f(i), f(i + 1)) - 1, volume: 1 }));
  const up = (i: number) => 3000 + i, zig = (i: number) => 3000 + (i % 2) * 3; const a = stateOf(mk(up, 3600, 500), mk((i) => up(i * 4), 14400, 120))!, z = stateOf(mk(zig, 3600, 500), mk((i) => zig(i), 14400, 120))!;
  assert.equal(a.kind, "trend"); assert.equal(a.path, "one way"); assert.equal(a.five, 1); assert.equal(z.kind, "range"); assert.equal(z.path, "back and forth");
});
