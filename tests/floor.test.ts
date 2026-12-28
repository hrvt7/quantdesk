import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { FLOOR, floorBreaks, floorSignal, hourTrend, levelsNow } from "../lib/floor";
import type { Bar } from "../lib/market";
// gold on the morning of Dec 28, 2026; the answers come from the research code, which was compared on five months once (362 signals, all the same)
const b: Bar[] = (JSON.parse(readFileSync(new URL("./data/floor.json", import.meta.url), "utf8")) as number[][]).map((x) => ({ time: x[0], open: x[1], high: x[2], low: x[3], close: x[4], volume: 1 })), at = (h: string) => Date.parse(`2026-12-28T${h}:00Z`) / 1000, upTo = (h: string) => b.filter((x) => x.time <= at(h));
const down: Bar[] = Array.from({ length: 300 }, (_, i) => ({ time: i * 3600, open: 4000 - i, high: 4000 - i, low: 4000 - i, close: 4000 - i, volume: 1 })), up = down.map((x) => ({ ...x, close: 8000 - x.close }));
test("floor break: that morning the wide window finds 8:36, the narrow one 8:06 as well", () => {
  const sells = (k: 0 | 1) => floorBreaks(b, FLOOR.kinds[k]).filter((x) => x.side < 0 && x.at >= at("07:00")).map((x) => new Date(x.at * 1000).toISOString().slice(11, 16));
  assert.deepEqual(sells(0), ["07:36"]); assert.deepEqual(sells(1), ["07:06", "07:36"]);
});
test("floor break: every filter must agree, and only the last candle signals", () => {
  assert.equal(hourTrend(down), -1); assert.equal(hourTrend(up), 1);
  const x = floorSignal(upTo("07:36"), down, FLOOR.kinds[0]); assert.ok(x); assert.equal(x.side, -1); assert.ok(x.stop > x.entry && x.target < x.entry); assert.ok(Math.abs((x.entry - x.target) / (x.stop - x.entry) - 4) < 1e-9); assert.ok(x.stop - x.entry >= 0.28 * x.unit - 1e-9);
  assert.equal(floorSignal(upTo("07:36"), up, FLOOR.kinds[0]), null, "against the hour"); assert.equal(floorSignal(upTo("07:37"), down, FLOOR.kinds[0]), null, "one candle later");
  assert.equal(floorSignal(upTo("07:06"), down, FLOOR.kinds[1]), null, "the highs were not falling yet");
});
test("levels for the chart: the floor stands before the break and is a broken floor after it", () => {
  const before = levelsNow(upTo("07:05"), 60).filter((x) => x.side === "padló"), after = levelsNow(upTo("07:08"), 60).filter((x) => x.side === "padló");
  assert.ok(before.some((x) => !x.broken && Math.abs(x.price - 3609.4) < 0.5 && x.n >= 3), JSON.stringify(before)); assert.ok(after.some((x) => x.broken && Math.abs(x.price - 3609.4) < 0.5), JSON.stringify(after));
  const mirror = upTo("07:05").map((x) => ({ ...x, open: 9000 - x.open, high: 9000 - x.low, low: 9000 - x.high, close: 9000 - x.close })); assert.deepEqual(levelsNow(mirror, 60).filter((x) => x.side === "tető").map((x) => +(9000 - x.price).toFixed(2)), before.map((x) => +x.price.toFixed(2)));
  assert.deepEqual(levelsNow(b.slice(0, 40), 60), []);
});
test("levels for the chart: with fewer than three turns the nearest weaker one is shown, never a closed-through one", () => {
  for (const h of ["07:20", "07:50", "08:05"]) { const x = upTo(h), p = x[x.length - 1].close, l = levelsNow(x, 60); for (const q of l) if (!q.broken) assert.ok(q.side === "padló" ? q.price <= p : q.price >= p, `${h} ${JSON.stringify(q)}`); assert.ok(l.some((q) => q.side === "tető" && !q.broken), `${h} ${JSON.stringify(l)}`); }
});
test("chart price: moved by the median distance of the fills, nothing with too few of them", async () => {
  const { brokerGap } = await import("../lib/naplo"); const m = [0, 1, 2, 3].map((i) => ({ time: 1798444800 + i * 60, high: 3611 + i, low: 3609 + i })), f = (i: number, p: number) => ({ open: new Date((1798444800 + i * 60 + 20) * 1000).toISOString(), in: p, close: null, out: null }) as never;
  assert.ok(Math.abs(brokerGap([f(0, 3604.5), f(1, 3605.4), f(2, 3606.6)], m)! + 5.5) < 1e-6); assert.equal(brokerGap([f(0, 3604)], m), null);
});
