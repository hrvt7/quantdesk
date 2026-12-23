import { test } from "node:test";
import assert from "node:assert/strict";
import { candidate, newsEvents, newsFor, read, record, recordText, ruleEvents, until, type Rule } from "../lib/elo/events";
import type { Bar } from "../lib/market";
const R = (o: Partial<Rule>): Rule => ({ id: "x", strategy: "flag", timeframe: "1h", side: "buy", entry: 100, stop: 95, init_stop: 95, target: 110, status: "nyitott", opened_at: "2026-12-23T08:00:00Z", closed_at: null, exit_reason: null, r: null, ...o });
test("an entry says why, where, and how the rule did so far", () => {
  const [e] = ruleEvents([R({})], "GOLD"); assert.equal(e.kind, "belépő"); assert.equal(e.good, true); assert.deepEqual([e.entry!.entry, e.entry!.stop, e.entry!.target], [100, 95, 110]); assert.match(e.note!, /145 kötés, átlag \+0,32R.*nem bizonyított/); assert.doesNotMatch(e.text, /teszt:/);
  const l = ruleEvents([R({ strategy: "c_hammer" })], "GOLD")[0]; assert.equal(l.good, false); assert.match(l.note!, /veszteséges/);
  assert.equal(ruleEvents([R({ target: 900 })], "GOLD")[0].entry!.target, null, "placeholder target is not shown");
  assert.equal(ruleEvents([R({ stop: 100, init_stop: 95 })], "GOLD")[0].entry!.stop, 95, "the stop at entry, not the moved one");
  const c = ruleEvents([R({ closed_at: "2026-12-23T09:00:00Z", exit_reason: "stop", r: -1.04 })], "GOLD")[1]; assert.equal(c.side, -1); assert.match(c.text, /stopot.*−1,04R/);
});
test("only a positive backtest with enough trades counts as a candidate", () => {
  assert.ok(candidate(record("orb", "GOLD", "15m"))); assert.ok(!candidate(record("head_shoulders", "GOLD", "4h")), "37 trades are too few"); assert.ok(!candidate(record("bb_fade", "GOLD", "15m"))); assert.ok(!candidate(null)); assert.match(recordText(null), /nincs visszateszt/);
});
test("reading the bars: breaks, levels and one message per candle and side", () => {
  const T = Date.parse("2026-12-23T12:00Z") / 1000, b: Bar[] = Array.from({ length: 400 }, (_, i) => { const c = 100 + 6 * Math.sin(i / 9) + i * 0.01; return { time: T - (400 - i) * 900, open: c - 0.2, high: c + 0.5, low: c - 0.6, close: c, volume: 5 }; });
  const d1: Bar[] = Array.from({ length: 20 }, (_, i) => ({ time: Math.floor(T / 86400) * 86400 - (20 - i) * 86400, open: 100, high: 105, low: 99, close: 101, volume: 1 })), s = read(b, 900, b.slice(-300), d1, "BTC", T);
  assert.ok(s.events.some((e) => e.kind === "szerkezet")); assert.ok(s.events.some((e) => e.kind === "szint")); assert.ok(s.draws.some((d) => d.kind === "shelf")); assert.equal(new Set(s.events.map((e) => e.id)).size, s.events.length);
  const k = s.events.filter((e) => e.kind === "szerkezet").map((e) => `${e.t}|${e.side}`); assert.equal(new Set(k).size, k.length); assert.ok(s.events.every((e) => e.t <= T));
});
test("news for the market, with a warning an hour ahead", () => {
  const at = Date.parse("2026-12-23T13:30Z"); assert.match(newsFor("GOLD", at - 4 * 3600e3)[0].name, /PCE/); assert.equal(newsEvents("GOLD", at - 2 * 3600e3).length, 0); assert.equal(newsEvents("GOLD", at - 1800e3).length, 1); assert.equal(newsEvents("GOLD", at + 60e3).length, 2);
  assert.equal(until(4 * 3600e3 + 12 * 60e3), "4 óra 12 perc múlva"); assert.equal(until(0), "most");
});

import { SHOW_RULES, dayStopped, pickShow, stat, type ShowTrade } from "../lib/elo/show";
import { aiValue, chase, parseChoice, type Signal } from "../lib/elo/brain";
test("public account: listed rules only, one per market, daily stop", () => {
  const s = (strategy: string, symbol: string, timeframe: string) => ({ strategy, symbol, timeframe });
  assert.deepEqual(pickShow([s("orb", "GOLD", "15m"), s("flag", "GOLD", "1h"), s("orb_ny", "QQQ", "15m"), s("rsi2", "GOLD", "1h")], [], () => false).map((x) => x.strategy), ["flag", "orb_ny"]);
  assert.equal(pickShow([s("orb", "GOLD", "15m")], ["GOLD"], () => false).length, 0);
  assert.equal(pickShow([s("orb", "GOLD", "15m")], [], () => true).length, 0);
  assert.ok(dayStopped([-1, -1, -1])); assert.ok(dayStopped([1, -2, -2])); assert.ok(!dayStopped([-1, 1, -1]));
  assert.equal(new Set(SHOW_RULES.map((r) => r.key)).size, 6);
  assert.deepEqual(stat([{ closed_at: "x", pnl: 100, r: 1 }, { closed_at: "x", pnl: -50, r: -0.5 }, { closed_at: null }] as ShowTrade[]), { n: 2, wins: 1, pnl: 50, avgR: 0.25 });
});
test("AI trader: late entries, invalid answers and its own value", () => {
  const g = { side: "buy", entry: 100, stop: 90, target: 130 } as Signal;
  assert.equal(chase(g, 101), "ok"); assert.equal(chase(g, 103), "elszaladt"); assert.equal(chase(g, 91), "érvénytelen"); assert.equal(chase({ ...g, side: "sell", stop: 110, target: 70 }, 99), "ok");
  assert.equal(parseChoice({ dontes: "dupla", indoklas: "x" }), null); assert.equal(parseChoice(undefined), null); assert.equal(parseChoice({ dontes: "fél", indoklas: "ok", biztossag: 9 })!.sure, 5);
  // skipping a loser earns, halving a winner costs, open signals do not count
  assert.deepEqual(aiValue([{ lab: "a", weight: 0, symbol: "GOLD" }, { lab: "b", weight: 0.5, symbol: "GOLD" }, { lab: "c", weight: 0, symbol: "GOLD" }, { lab: "d", weight: 1, symbol: "GOLD" }], { a: -1, b: 2, d: 1 }), { judged: 3, changed: 2, r: 0 });
});
