import assert from "node:assert/strict"; import { test } from "node:test";
import { follow, live, reached } from "../lib/ote"; import { setups } from "../lib/kisopres"; import { jelText, pays } from "../lib/jelzes"; import type { Bar } from "../lib/market";
const mk = (p: number[]): Bar[] => p.map((c, i) => { const o = i ? p[i - 1] : c; return { time: i * 3600, open: o, high: Math.max(o, c) + 0.2, low: Math.min(o, c) - 0.2, close: c, volume: 1 }; });
const ln = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / n);
const path = [...ln(100, 101, 80), ...ln(101, 90, 11), ...ln(90, 110, 20), ...ln(110, 92, 12), ...ln(92, 95, 4), ...ln(95, 88, 5), 91, 94, 97, 99], h = mk([...path, 98.8]);
const after = (p: number[]): Bar[] => p.map((c, i) => { const o = i ? p[i - 1] : 98.8, t = h[h.length - 1].time + 3600 + i * 300; return { time: t, open: o, high: Math.max(o, c), low: Math.min(o, c), close: c, volume: 1 }; });
test("the order waits in the gap at 62–79 % of the leg, stop close under it, target the top of the leg", () => {
  const s = setups(h).at(-1)!; assert.ok(s); const x = follow(h, s, after([98, 95, 93, 92, 91, 90.5]))!; assert.ok(x);
  const leg = x.target - s.low; assert.ok(Math.abs(x.entry - Math.min(s.hi, x.target - 0.62 * leg)) < 1e-9 && Math.abs(x.entry - x.stop - 0.15 * leg) < 1e-9 && x.entry > x.target - 0.79 * leg);
  assert.equal(follow(h, s, after([98, 95, 94.5])), null);                 // not deep enough yet
  assert.equal(follow(h, s, after([98, 93.3, 97, 101, 90])), null);          // a new high after the half: cancelled
});
test("sells are the mirror", () => {
  const f = (b: Bar[]) => b.map((x) => ({ ...x, open: 200 - x.open, high: 200 - x.low, low: 200 - x.high, close: 200 - x.close })), [x] = reached(live(f(h)), f(after([98, 95, 93, 92, 91, 90.5])));
  assert.equal(x.side, -1); assert.ok(x.stop > x.entry && x.target < x.entry);
});
test("the notice is marked as new", () => { assert.ok(pays("ote_gap", "1h")); const t = jelText([{ rule: "ote_gap", tf: "1h", side: 1, entry: 100, stop: 97, targets: [113], live: [0, 0] }], 0, 0); assert.match(t, /Új szabály/); assert.match(t, /Mély visszahúzás a résbe/); assert.match(t, /26 %/); });
test("the waiting entry is announced as a new rule too", () => { assert.ok(pays("ote_gap_q", "1h")); const t = jelText([{ rule: "ote_gap_q", tf: "1h", side: -1, entry: 100, stop: 104, targets: [88], live: [0, 0] }], 0, 0); assert.match(t, /Új szabály/); assert.match(t, /negyedórás/); });
