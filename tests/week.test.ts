import assert from "node:assert/strict";
import test from "node:test";
import { dailySwing, weekBand, weekDone, weekOf } from "../lib/elo/week";
import { cut, told } from "../lib/elo/replay";
import { clockTo, nextBig } from "../lib/elo/events";
import type { Bar } from "../lib/market";
import type { ShowTrade } from "../lib/elo/show";
const bar = (time: number, o: number, h: number, l: number, c: number): Bar => ({ time, open: o, high: h, low: l, close: c, volume: 1 });
const mon = Date.parse("2026-12-28T07:00:00Z") / 1000;
test("the band is 2.58 daily swings wide, from weekdays only", () => {
  const b: Bar[] = []; let p = 3600; for (let d = Math.floor(mon / 86400) - 40; d <= Math.floor(mon / 86400); d++) { const w = new Date(d * 864e5).getUTCDay(); if (w > 0 && w < 6 && d < Math.floor(mon / 86400)) p *= d % 2 ? 1.01 : 1 / 1.01; const x = w > 0 && w < 6 ? p : 9999; b.push(bar(d * 86400 + 72000, x, x, x, x)); }
  const s = dailySwing(b, mon)!; assert.ok(s > 0.007 && s <= 0.01, `${s}`); const w = weekBand(b, 3600, mon)!; assert.ok(Math.abs(Math.log(w.hi / 3600) - 2.58 * s) < 1e-4 && w.lo < 3600); assert.equal(weekBand(b.slice(-10), 3600, mon), null);
});
test("the record counts finished weeks", () => {
  const w = weekOf([{ id: "week-2026-12-28", data: { ref: 1, lo: 0, hi: 2 } }, { id: "weekend-2026-12-28", data: { close: 3, hit: false } }, { id: "week-2027-01-04", data: { ref: 5, lo: 4, hi: 6 } }])!; assert.deepEqual([w.from, w.close, w.hits, w.n], ["2027-01-04", null, 0, 1]); assert.match(weekDone({ lo: 1, hi: 2, close: 3, hit: false }, 0, 1), /above the band.*0 out of 1/s);
});
const t0 = mon, B = Array.from({ length: 80 }, (_, i) => bar(t0 + i * 900, 100, 101, 99, 100)), T = (o: Partial<ShowTrade>) => ({ id: "x", strategy: "day_range", symbol: "GOLD", timeframe: "15m", side: "buy", qty: 1, entry: 100, stop: 90, target: 120, opened_at: new Date((t0 + 50 * 900 - 20) * 1000).toISOString(), closed_at: new Date((t0 + 61 * 900 - 100) * 1000).toISOString(), exit: 90, pnl: -500, r: -1, exit_reason: "stop", upnl: null, ...o }) as ShowTrade;
test("a replay knows how far the trade went before it lost", () => { B[55].high = 114; const r = cut(T({ why: "Price is at 3,571.9 now. The trend is up." }), B)!; assert.equal(r.best, 0.7); assert.ok(r.bars[r.to].time <= t0 + 60 * 900); const s = told(r); assert.match(s, /70 percent of the way to the target/); assert.match(s, /a loss of €500/); assert.match(s, /3,571\.9 now\. The trend is up\./); assert.match(s, /2 hours and 44 minutes|2 hours and 45 minutes|2 hours and 4\d/); });
test("countdown", () => { assert.equal(clockTo(86400e3 + 3661e3), "1d 01:01:01"); const b = nextBig(Date.parse("2026-12-24T00:00Z"))!; assert.match(b.name, /Payroll/); });
