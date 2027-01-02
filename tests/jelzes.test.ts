import assert from "node:assert/strict"; import { test } from "node:test";
import { isNight, nightRule, BTC_SET, btcText, dayRange, endText, fastDouble, jelText, leftover, past, pays, twin } from "../lib/jelzes"; import type { Bar } from "../lib/market";
const T0 = Date.parse("2026-12-29T23:00:00Z") / 1000 + 9 * 3600;   // 9:00 Vienna
const path = (p: number[]): Bar[] => p.map((c, i) => { const o = i ? p[i - 1] : c; return { time: T0 + i * 60, open: o, high: Math.max(o, c) + 0.1, low: Math.min(o, c) - 0.1, close: c, volume: 1 }; });
const line = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 1)) / n);
const drop = [...Array(245).fill(3600), ...line(3600, 3560, 40), ...line(3560, 3572, 10), ...line(3572, 3561, 10), ...line(3561, 3571, 8)];
test("double bottom after a big fall: only on the candle that closes above the neck", () => {
  assert.equal(fastDouble(path(drop), 60), null);
  const x = fastDouble(path([...drop, 3573]), 60)!; assert.equal(x.side, 1); assert.equal(x.entry, 3573); assert.ok(x.stop < 3560 && x.stop > 3557); assert.ok(Math.abs(x.targets[0] - x.entry - 2 * (x.entry - x.stop)) < 1e-6);
  assert.equal(fastDouble(path([...drop, 3573, 3574]), 60), null);                       // once
});
test("the mirror gives a sell; a small move gives nothing", () => {
  const m = [...drop, 3573].map((v) => 7200 - v), x = fastDouble(path(m), 60)!; assert.equal(x.side, -1); assert.ok(x.stop > x.entry && x.targets[0] < x.entry);
  assert.equal(fastDouble(path([...drop, 3573]), 200), null);
  assert.equal(fastDouble(path([...drop, 3573]), 60, { low: 3500, high: 3650 }), null);  // not the day's low
});
test("message: broker prices, stop, target and the honest test line", () => {
  const t = jelText([{ rule: "flag", tf: "5m", side: -1, entry: 3550, stop: 3560, targets: [3530] }, { rule: "day_range", tf: "15m", side: -1, entry: 3550, stop: 3580, targets: [3490] }], T0, 7);
  assert.ok(t.indexOf("Napi sávkitörés") < t.indexOf("Zászló")); assert.match(t, /ELADÁS/); assert.match(t, /3\s543,0/); assert.match(t, /3\s573,0/); assert.match(t, /🟢/); assert.match(t, /🔴/); assert.match(t, /Nem befektetési tanács/); assert.ok(!/https?:/.test(t));
  assert.match(past("c_tweezer", "15m"), /🔴.*−40 €/); assert.match(jelText([{ rule: "c_piercing", tf: "15m", side: -1, entry: 3550, stop: 3560, targets: [3530] }], T0, 7), /Gyertyaminta/);
  assert.match(past("nincs_ilyen", "1h"), /nincs elég adat/); assert.ok(twin("turtle55_trend") && twin("orb_35") && !twin("turtle55"));
  assert.match(jelText([{ rule: "supertrend", tf: "1h", side: 1, entry: 3550, stop: 3500, targets: [6050] }], T0, null), /nincs fix cél/);
  assert.match(endText([{ rule: "turtle55", tf: "1h", side: -1, entry: 3582.1, exit: 3529.2, why: "cél" }], T0), /\+52,9 \$ mozgás, 0,10 lottal kb. \+529 \$/);
});
test("average day range", () => { const h: Bar[] = []; for (let d = 0; d < 20; d++) for (let k = 0; k < 24; k++) h.push({ time: T0 - 9 * 3600 + (d - 20) * 86400 + k * 3600, open: 1, high: 50, low: 10, close: 1, volume: 1 }); assert.equal(dayRange(h, T0), 40); });
test("only the six robot rules and the marked new ones send a notice", () => { assert.ok(pays("orb_ny", "15m", "QQQ") && !pays("flag", "1h", "BTC") && !pays("macd_cross", "1h") && !pays("double_top", "1h")); assert.match(jelText([{ rule: "donchian_early", tf: "4h", side: -1, entry: 100, stop: 110, targets: [80], live: [3, 1] }], 1.8e9, 0), /🆕[\s\S]*teszten 42 %, laborban élőben 3-ből 1 nyert \(33 %\)/); assert.ok(!jelText([{ rule: "flag", tf: "1h", side: 1, entry: 100, stop: 90, targets: [120] }], 1.8e9, 0).includes("🆕")); for (const [r, t] of [["day_range", "15m"], ["flag", "1h"], ["early_range", "15m"], ["turtle55", "1h"], ["ema_chase", "15m"], ["orb", "15m"]]) assert.ok(pays(r, t), r); for (const [r, t] of [["c_tweezer", "15m"], ["fvg", "15m"], ["flag", "5m"], ["fast_double", "1m"], ["ema_cross", "15m"], ["nincs", "1h"]]) assert.ok(!pays(r, t), r); });
test("bitcoin: marked as not proven, dollars for 0,10 BTC, nothing cut off in the dedup key", () => {
  const t = btcText([{ rule: "donchian", tf: "4h", side: 1, entry: 51128, stop: 50274, targets: [52409], live: [2, 0] }], T0);
  assert.match(t, /Bitcoin VÉTEL/); assert.match(t, /nem bizonyított/); assert.match(t, /51\s128/); assert.match(t, /stop −85 \$, cél \+128 \$/); assert.match(t, /2-ből 0 nyert/); assert.ok(!/https?:|undefined|NaN/.test(t));
  for (const k of BTC_SET) { const [r, f] = k.split("|"); assert.ok(`btc_${f}_${r}`.length <= 20); }
  assert.match(endText([{ rule: "donchian", tf: "4h", side: 1, entry: 51128, exit: 52409, why: "cél" }], T0, true), /Bitcoin, lezárult.*\n\n.*\n.*\+1\s281 \$ mozgás, 0,10 BTC-vel kb. \+128 \$/);
});
test("night: only the two tested gold rules, only in the lab, with their night test", () => {
  assert.ok(nightRule("lab", "GOLD", "ema_pullback", "4h") && nightRule("lab", "GOLD", "turtle55", "4h") && !nightRule("lab", "GOLD", "turtle55", "1h") && !nightRule("eur500", "GOLD", "turtle55", "4h") && !nightRule("lab", "SILVER", "turtle55", "4h"));
  assert.ok(isNight(Date.parse("2026-12-31T04:00:00Z")) && isNight(Date.parse("2026-12-31T21:00:00Z")) && !isNight(Date.parse("2026-12-31T07:00:00Z")) && !isNight(Date.parse("2026-12-31T20:59:00Z")));
  const t = jelText([{ rule: "ema_pullback", tf: "4h", side: -1, entry: 3576, stop: 3618, targets: [3519], night: true }], T0, 6); assert.match(t, /Éjszakai jel/); assert.match(t, /418 kötés/); assert.match(t, /éjjel 49 %/); assert.ok(!/undefined|NaN/.test(t));
});
test("one signal, one ending: left out only when the Coach is sure to report it", () => {
  const now = 1.8e12, x = (id: string, why = "cél", h = 5, symbol = "BTC") => ({ id, symbol, why, opened: now - h * 3600e3 }), ids = (r: { show: { id: string }[] }) => r.show.map((y) => y.id);
  const c = { seen: ["BTC~a", "BTC~b", "BTC~run", "BTC~old", "BTC~fin", "end-BTC~fin", "g"], running: [{ id: "BTC~a", data: {} }, { id: "BTC~run", data: { run: true } }, { id: "BTC~old", data: {} }, { id: "g", data: {} }] };
  assert.deepEqual(ids(leftover([x("a"), x("a", "stop"), x("a", "mind a 2 cél"), x("a", "stop belépőn (1/2 cél után)"), x("run"), x("b"), x("fin"), x("fin", "cél", 99)], c, now)), []);          // followed, a runner, part of another's message, already reported
  assert.deepEqual(ids(leftover([x("new"), x("old", "cél", 96)], c, now)), ["new", "old"]);                                         // never seen, or let go after four days
  assert.deepEqual(ids(leftover([x("a"), x("b")], null, now)), ["a", "b"]);                                                        // the Coach cannot be read: nothing is lost
  const t = leftover([x("g", "időkorlát (0/2 cél)", 6, "GOLD"), x("run", "időkorlát"), x("b", "időkorlát")], c, now); assert.deepEqual(ids(t), ["g"]); assert.deepEqual(t.finish.map((f) => f.id), ["g"]);   // the rule's own ending closes it at the Coach too
  assert.deepEqual(ids(leftover([x("g")], c, now)), ["g"]);                                                                         // a bitcoin id is not taken for a gold one
});
