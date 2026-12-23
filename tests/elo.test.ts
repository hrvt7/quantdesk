import { test } from "node:test";
import assert from "node:assert/strict";
import { newsEvents, newsFor, read, until } from "../lib/elo/events";
import { eur, level } from "../lib/elo/en";
import type { Bar } from "../lib/market";
test("reading the bars: breaks, levels and one message per candle and side", () => {
  const T = Date.parse("2026-12-23T12:00Z") / 1000, b: Bar[] = Array.from({ length: 400 }, (_, i) => { const c = 100 + 6 * Math.sin(i / 9) + i * 0.01; return { time: T - (400 - i) * 900, open: c - 0.2, high: c + 0.5, low: c - 0.6, close: c, volume: 5 }; });
  const d1: Bar[] = Array.from({ length: 20 }, (_, i) => ({ time: Math.floor(T / 86400) * 86400 - (20 - i) * 86400, open: 100, high: 105, low: 99, close: 101, volume: 1 })), s = read(b, 900, b.slice(-300), d1, "BTC", T);
  assert.ok(s.events.some((e) => e.kind === "szerkezet")); assert.ok(s.events.some((e) => e.kind === "szint")); assert.ok(s.draws.some((d) => d.kind === "shelf")); assert.equal(new Set(s.events.map((e) => e.id)).size, s.events.length);
  const k = s.events.filter((e) => e.kind === "szerkezet").map((e) => `${e.t}|${e.side}`); assert.equal(new Set(k).size, k.length); assert.ok(s.events.every((e) => e.t <= T)); assert.doesNotMatch(JSON.stringify([s.events.map((e) => e.title + e.text), s.draws.map((d) => ("label" in d ? d.label : "")), s.levels]), /csúcs|mélypont|zárt/);
});
test("news for the market, with a warning an hour ahead", () => {
  const at = Date.parse("2026-12-23T13:30Z"); assert.match(newsFor("GOLD", at - 4 * 3600e3)[0].name, /PCE/); assert.equal(newsEvents("GOLD", at - 2 * 3600e3).length, 0); assert.equal(newsEvents("GOLD", at - 1800e3).length, 1); assert.equal(newsEvents("GOLD", at + 60e3).length, 2);
  assert.equal(until(4 * 3600e3 + 12 * 60e3), "in 4h 12m"); assert.equal(until(0), "now"); assert.equal(eur(-1234.4), "−€1,234"); assert.equal(level("előző napi csúcs"), "Previous Day High");
});

import { ALL_RULES, SHOW_RULES, dayStopped, pickShow, stat, type ShowTrade } from "../lib/elo/show";
import { aiValue, chase, parseChoice, type Signal } from "../lib/elo/brain";
test("public account: listed rules only, one per market, daily stop", () => {
  const s = (strategy: string, symbol: string, timeframe: string) => ({ strategy, symbol, timeframe });
  assert.deepEqual(pickShow([s("orb", "GOLD", "15m"), s("flag", "GOLD", "1h"), s("orb_ny", "QQQ", "15m"), s("rsi2", "GOLD", "1h")], [], () => false).map((x) => x.strategy), ["flag", "orb_ny"]);
  assert.equal(pickShow([s("orb", "GOLD", "15m")], ["GOLD"], () => false).length, 0);
  assert.equal(pickShow([s("orb", "GOLD", "15m")], [], () => true).length, 0);
  assert.ok(dayStopped([-1, -1, -1])); assert.ok(dayStopped([1, -2, -2])); assert.ok(!dayStopped([-1, 1, -1]));
  assert.deepEqual(pickShow([s("donchian", "GOLD", "4h"), s("orb", "GOLD", "15m"), s("macd_cross", "GOLD", "1h")], [], () => false).map((x) => x.strategy), ["orb", "donchian"]);   // a proven and a test trade can stand side by side
  assert.equal(pickShow([s("donchian", "GOLD", "4h")], ["GOLD:test"], () => false).length, 0); assert.ok(!dayStopped([-1, -1, -1], true)); assert.ok(dayStopped([-1, -1, -1, -1], true)); assert.equal(new Set(ALL_RULES.map((r) => r.key)).size, 24);
  assert.equal(new Set(SHOW_RULES.map((r) => r.key)).size, 6);
  assert.deepEqual(stat([{ closed_at: "x", pnl: 100, r: 1 }, { closed_at: "x", pnl: -50, r: -0.5 }, { closed_at: null }] as ShowTrade[]), { n: 2, wins: 1, pnl: 50, avgR: 0.25 });
});
test("AI trader: late entries, invalid answers and its own value", () => {
  const g = { side: "buy", entry: 100, stop: 90, target: 130 } as Signal;
  assert.equal(chase(g, 101), "ok"); assert.equal(chase(g, 103), "elszaladt"); assert.equal(chase(g, 91), "érvénytelen"); assert.equal(chase({ ...g, side: "sell", stop: 110, target: 70 }, 99), "ok");
  assert.equal(parseChoice({ decision: "double", reason: "x" }), null); assert.equal(parseChoice(undefined), null); assert.equal(parseChoice({ decision: "half", reason: "ok", conviction: 9 })!.sure, 5);
  // skipping a loser earns, halving a winner costs, open signals do not count
  assert.deepEqual(aiValue([{ lab: "a", weight: 0, symbol: "GOLD" }, { lab: "b", weight: 0.5, symbol: "GOLD" }, { lab: "c", weight: 0, symbol: "GOLD" }, { lab: "d", weight: 1, symbol: "GOLD" }], { a: -1, b: 2, d: 1 }), { judged: 3, changed: 2, r: 0 });
});
import { dayRef } from "../lib/elo/events";
test("today's change starts where brokers start it", () => {
  const T = Date.parse("2026-12-23T10:00Z") / 1000, b: Bar[] = Array.from({ length: 300 }, (_, i) => { const t = T - (300 - i) * 900; return { time: t, open: t, high: t, low: t, close: t, volume: 1 }; });
  assert.equal(dayRef("GOLD", b, T), Date.parse("2026-12-22T21:45Z") / 1000, "17:00 New York is 22:00 UTC in winter"); assert.equal(dayRef("BTC", b, T), Date.parse("2026-12-22T23:45Z") / 1000);
  const q = b.filter((x) => { const h = (x.time % 86400) / 3600; return h >= 14.5 && h < 21; }); assert.equal(dayRef("QQQ", q, T), Date.parse("2026-12-21T20:45Z") / 1000);
});
import { fpx, setGap } from "../lib/elo/en";
import { saneGap } from "../lib/elo/spot";
test("gold is printed as spot, other markets untouched, and a broken quote is ignored", () => {
  setGap("GOLD", 6.2); setGap("GOLD", null); assert.equal(fpx("GOLD", 3611.6), "3,605.4"); assert.equal(fpx("BTC", 47000), "47,000"); setGap("GOLD", 0);
  assert.equal(saneGap(3611, 0), null); assert.equal(saneGap(3611, 3400), null); assert.equal(saneGap(3611, 3605), 6);
});
import { readCandle } from "../lib/elo/candle";
import { donchian } from "../lib/elo/tvchart";
test("candle reader names the classic shapes; Donchian matches its definition", () => {
  const flat = (n: number): Bar[] => Array.from({ length: n }, (_, i) => ({ time: i * 900, open: 100 + (i % 2 ? 1 : -1), close: 100 + (i % 2 ? -1 : 1), high: 102, low: 98, volume: 10 })), last = (o: number, h: number, l: number, c: number, prev?: number[]) => { const b = flat(30); if (prev) b.push({ time: 30 * 900, open: prev[0], high: prev[1], low: prev[2], close: prev[3], volume: 10 }); b.push({ time: 31 * 900, open: o, high: h, low: l, close: c, volume: 20 }); return readCandle(b)!; };
  assert.equal(last(100, 102, 98, 100.1).name, "Doji"); assert.equal(last(100.5, 101.6, 95, 101.4).name, "Hammer"); assert.equal(last(100, 105, 98.8, 99).name, "Shooting star"); assert.equal(last(98.5, 102, 98, 101.5, [101, 101.5, 98.5, 99]).name, "Bullish engulfing"); assert.equal(last(96, 104, 96, 104, [98, 105, 95, 97]).name, "Bullish engulfing"); assert.equal(last(98, 104, 98, 104, [99.9, 104.5, 97, 100]).name, "Bullish marubozu");
  assert.match(last(100, 102, 98, 100.1).facts, /volume 2\.0x average/); assert.equal(readCandle(flat(5)), null);
  const d = donchian(flat(60), 55); assert.equal(d.up[53], null); assert.deepEqual([d.up[54], d.dn[54], d.mid[54]], [102, 98, 100]);
});
import { rate } from "../lib/elo/rating";
test("technical gauge follows a clear trend and needs enough candles", () => {
  const t = (d: number): Bar[] => Array.from({ length: 260 }, (_, i) => { const c = 1000 + d * i * i * 0.01; return { time: i * 900, open: c - d, close: c, high: c + 1, low: c - 1, volume: 1 }; });
  const u = rate(t(1))!, dn = rate(t(-1))!; assert.equal(u.ma.up, 12); assert.equal(dn.ma.down, 12); assert.match(u.label, /bullish/i); assert.match(dn.label, /bearish/i); assert.equal(u.all.up + u.all.flat + u.all.down, 19); assert.equal(rate(t(1).slice(0, 100)), null);
});
