import test from "node:test";
import assert from "node:assert/strict";
import { announced, morningText, review, type Lab } from "../lib/attekinto";

const now = Date.parse("2027-01-01T11:00:00Z"), t = (o: Partial<Lab>): Lab => ({ symbol: "GOLD", strategy: "turtle55", timeframe: "1h", side: "buy", entry: 100, stop: 98, init_stop: 98, target: 104, exit: 104, r: 2, opened_at: "2026-12-31T08:00:00Z", closed_at: "2026-12-31T12:00:00Z", exit_reason: "cél", ...o });
test("only announced rules are counted", () => { assert.ok(announced("turtle55", "GOLD", "1h")); assert.ok(!announced("liq_cascade", "GOLD", "15m")); assert.ok(announced("donchian", "BTC", "4h")); assert.ok(!announced("turtle55_35", "GOLD", "1h")); });
test("yesterday is the Vienna day before today; week and month look back from now", () => {
  const r = review([t({}), t({ r: -1, exit: 98, closed_at: "2026-12-30T22:30:00Z" }), t({ r: -1, closed_at: "2026-12-30T23:30:00Z" }), t({ r: 0.5, closed_at: "2026-12-20T10:00:00Z" }), t({ strategy: "liq_cascade", timeframe: "15m" }), t({ closed_at: null, r: null, exit: null })], now, 0);
  assert.equal(r.day, "2026-12-31"); assert.deepEqual(r.sums.yest, { n: 2, win: 1, eur: 100 }); assert.deepEqual(r.sums.week, { n: 3, win: 1, eur: 0 }); assert.deepEqual(r.sums.month, { n: 4, win: 2, eur: 50 }); assert.equal(r.open, 1);
  assert.equal(r.rules.length, 1); assert.equal(r.rules[0].month.n, 4); assert.equal(r.yest[0].side, 1); assert.equal(r.since, "1970-01-01"); assert.equal(review([t({})], now).sums.month.n, 0);
  const m = morningText(r); assert.match(m, /Tegnap 2 bejelentett jel zárult, 1 nyerő, együtt \+100 €/); assert.match(m, /Leggyengébb: Arany, .* −100 €/); assert.ok(!/http|vercel/.test(m));
});
test("an empty day says so", () => { assert.match(morningText(review([], now)), /Tegnap nem zárult bejelentett jel/); });
