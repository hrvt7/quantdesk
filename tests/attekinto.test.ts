import test from "node:test";
import assert from "node:assert/strict";
import { announced, morningText, review, weekly, weekOf, weekText, type Lab } from "../lib/attekinto";

const now = Date.parse("2027-01-01T11:00:00Z"), t = (o: Partial<Lab>): Lab => ({ symbol: "GOLD", strategy: "turtle55", timeframe: "1h", side: "buy", entry: 100, stop: 98, init_stop: 98, target: 104, exit: 104, r: 2, opened_at: "2026-12-31T08:00:00Z", closed_at: "2026-12-31T12:00:00Z", exit_reason: "cél", ...o });
test("only announced rules are counted", () => { assert.ok(announced("turtle55", "GOLD", "1h")); assert.ok(!announced("liq_cascade", "GOLD", "15m")); assert.ok(announced("donchian", "BTC", "4h")); assert.ok(!announced("turtle55_35", "GOLD", "1h")); });
test("yesterday is the Vienna day before today; week and month look back from now", () => {
  const r = review([t({}), t({ r: -1, exit: 98, closed_at: "2026-12-30T22:30:00Z" }), t({ r: -1, closed_at: "2026-12-30T23:30:00Z" }), t({ r: 0.5, closed_at: "2026-12-20T10:00:00Z" }), t({ strategy: "liq_cascade", timeframe: "15m" }), t({ closed_at: null, r: null, exit: null })], now, 0);
  assert.equal(r.day, "2026-12-31"); assert.deepEqual(r.sums.yest, { n: 2, win: 1, eur: 100 }); assert.deepEqual(r.sums.week, { n: 3, win: 1, eur: 0 }); assert.deepEqual(r.sums.month, { n: 4, win: 2, eur: 50 }); assert.equal(r.open, 1);
  assert.equal(r.rules.length, 1); assert.equal(r.rules[0].month.n, 4); assert.equal(r.yest[0].side, 1); assert.equal(r.since, "1970-01-01"); assert.equal(review([t({})], now).sums.month.n, 0);
  const m = morningText(r); assert.match(m, /Tegnap 2 bejelentett jel zárult, 1 nyerő, együtt \+100 €/); assert.match(m, /Leggyengébb: Arany, .* −100 €/); assert.ok(!/http|vercel/.test(m));
});
test("an empty day says so", () => { assert.match(morningText(review([], now)), /Tegnap nem zárult bejelentett jel/); });

test("last week: only signals closed Monday to Sunday (Vienna) of the week before, beside what their long tests would have brought", () => {
  const mon = Date.parse("2027-01-11T08:00:00Z"), from = Date.parse("2026-12-01T00:00:00Z");   // a Monday; last week is Jan 4–10
  assert.equal(weekOf(mon), "2027-01-11"); assert.equal(weekOf(Date.parse("2027-01-10T22:30:00Z")), "2027-01-04"); assert.equal(weekOf(Date.parse("2027-01-10T23:30:00Z")), "2027-01-11");   // Sunday 23:30 UTC is already Monday in Vienna
  const l = [t({ opened_at: "2027-01-05T08:00:00Z", closed_at: "2027-01-05T12:00:00Z", r: 2 }), t({ opened_at: "2027-01-06T08:00:00Z", closed_at: "2027-01-06T12:00:00Z", r: -1, strategy: "flag" }),
    t({ opened_at: "2027-01-02T08:00:00Z", closed_at: "2027-01-03T12:00:00Z", r: 5 }), t({ opened_at: "2027-01-08T08:00:00Z", closed_at: "2027-01-11T06:00:00Z", r: 5 }), t({ opened_at: "2027-01-08T08:00:00Z", closed_at: null, r: null }),
    t({ opened_at: "2027-01-07T08:00:00Z", closed_at: "2027-01-07T12:00:00Z", r: 9, strategy: "liq_cascade", timeframe: "15m" })];
  const w = weekly(l, mon, from); assert.equal(w.from, "2027-01-04"); assert.equal(w.to, "2027-01-10"); assert.deepEqual(w.all, { n: 2, win: 1, eur: 100 }); assert.deepEqual(w.markets, [{ m: "GOLD", sum: { n: 2, win: 1, eur: 100 } }]);
  assert.equal(w.best!.rule, "turtle55"); assert.equal(w.worst!.rule, "flag"); assert.equal(w.known, 2); assert.equal(typeof w.hoped, "number");
  const x = weekText(w); assert.match(x, /Múlt hét · január 4\. – január 10\./); assert.match(x, /2 bejelentett jel zárult, 1 nyerő, együtt \+100 €/); assert.match(x, /volt várható/); assert.match(x, /Egy hét kevés jel/); assert.ok(!/http|netlify/.test(x));
  const e = weekly([], mon, from); assert.equal(e.all.n, 0); assert.equal(e.hoped, null); assert.match(weekText(e), /nem zárult bejelentett jel/);
});

test("per market over seven days: summed from the trades, so the five add up to the total", () => {
  const n = Date.parse("2027-01-08T10:00:00Z"), from = Date.parse("2027-01-01T00:00:00Z"), c = (r: number, o: Partial<Lab> = {}) => t({ opened_at: "2027-01-06T08:00:00Z", closed_at: "2027-01-06T12:00:00Z", r, ...o });
  const v = review([c(-0.334), c(-0.334, { strategy: "flag" }), c(-0.334, { timeframe: "4h" })], n, from);
  assert.equal(v.markets.length, 5); assert.equal(v.markets[0].sum.eur, v.sums.week.eur); assert.equal(v.markets.reduce((a, x) => a + x.sum.eur, 0), v.sums.week.eur); assert.equal(v.markets[1].sum.n, 0);
});
