import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { limitAt } from "../lib/hours";
import type { Bar } from "../lib/market";
import { TOLL, tollDay, tollSignal, tollSignals, tollTime } from "../lib/toll";
// three real days of 1m gold with the answer of the research code (research/2026-12-26/esteban/toll.py.txt); all 266 days were compared once, all the same
const D = JSON.parse(readFileSync(new URL("./data/toll.json", import.meta.url), "utf8")) as { d: string; b: number[][]; x: [number, number, number, number] | null }[];
const bars = (o: (typeof D)[0]): Bar[] => o.b.map((x) => ({ time: x[0], open: x[1], high: x[2], low: x[3], close: x[4], volume: 1 }));
test("the toll: same bar, side and level as the research code, on that very minute", () => {
  for (const o of D) { const b = bars(o), s = tollSignal(b); if (!o.x) { assert.equal(s, null); continue; }
    const [n, side, level, atr] = o.x; assert.ok(s); assert.equal(s.at, b[n].time); assert.equal(s.side, side); assert.equal(s.toll, level);
    const k = Math.max(1.2 * atr, 0.0003 * s.entry); assert.ok(Math.abs(s.side * (s.entry - s.stop) - k) < 1e-6); assert.ok(Math.abs(s.side * (s.targets[1] - s.entry) - 4 * k) < 1e-6);
    assert.equal(tollSignal(b.slice(0, n)), null, "nothing before"); assert.equal(tollSignal(b.slice(0, n + 1))?.at, b[n].time);
    assert.equal(new Date(limitAt("GOLD", 60, s.at, s.maxBars) * 1000).toLocaleTimeString("en-GB", { timeZone: "America/New_York" }), "12:00:00", "out at noon");
  }
});
test("the toll: 9 to 11 New York on weekdays only, summer and winter", () => {
  const t = (x: string) => tollTime(Date.parse(x) / 1000);
  assert.deepEqual(["2026-12-28T13:59:00Z", "2026-12-28T14:00:00Z", "2026-12-28T15:59:00Z", "2026-12-28T16:00:00Z", "2026-07-01T13:00:00Z", "2026-12-27T15:00:00Z"].map(t), [false, true, true, false, true, false]);
  assert.equal(tollDay(Date.parse("2026-12-29T03:00:00Z") / 1000), "2026-12-28"); assert.equal(TOLL.risk, 0.1);
});
test("the toll: later signals of the day come after the first one, in order, and never change it", () => {
  for (const o of D) { const b = bars(o), all = tollSignals(b); assert.deepEqual(all[0] ?? null, tollSignal(b)); for (let i = 1; i < all.length; i++) assert.ok(all[i].at >= all[i - 1].at); for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) assert.ok(all[i].at !== all[j].at || all[i].side !== all[j].side); }
});
