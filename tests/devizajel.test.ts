import test from "node:test";
import assert from "node:assert/strict";
import { BT_REF } from "../lib/btref";
import { FX_TOLD, fxDue, fxTold, type FxTrade } from "../lib/devizajel";

test("only cells with +5 € on 100 trades are announced, and only on the listed pairs", () => {
  assert.equal(fxTold("head_shoulders", "USDJPY", "1h"), true);      // 119 trades, +18 €
  assert.equal(fxTold("head_shoulders", "USDJPY", "4h"), false);
  assert.equal(fxTold("fib_pullback", "EURUSD", "1h"), false);       // EUR/USD belongs to the Coach's own five
  assert.equal(fxTold("squeeze", "USDMXN", "1h"), false);
  const cells = Object.keys(BT_REF).filter((k) => { const [r, m, tf] = k.split("|"); return fxTold(r, m, tf); });
  assert.equal(cells.length, 10); assert.ok(!cells.some((k) => k.includes("|GBPUSD|") || k.includes("|EURJPY|")));
  for (const k of cells) assert.ok(BT_REF[k][0] >= 100 && BT_REF[k][1] >= 0.05);
  assert.equal(FX_TOLD.length, 8);
});
test("fresh openings and endings are due once, stale ones never", () => {
  const now = Date.parse("2027-01-04T14:20:00Z"), t = (o: Partial<FxTrade>): FxTrade => ({ id: "1", symbol: "USDJPY", strategy: "head_shoulders", timeframe: "1h", side: "sell", entry: 162.99, stop: 163.4, init_stop: 163.4, target: 162.2, opened_at: "2027-01-04T14:15:10Z", ...o });
  const a = fxDue([t({})], now); assert.equal(a.length, 1); assert.equal(a[0].id, "USDJPY~fx-o-1"); assert.equal(a[0].side, -1);
  assert.match(a[0].text, /USD\/JPY ELADÁS<\/b> · 15:15/); assert.match(a[0].text, /Belépő 162,990 · stop 163,400 · cél 162,200/); assert.match(a[0].text, /119 kötés, átlag \+18 €/); assert.match(a[0].text, /Nem bizonyított/);
  assert.equal(fxDue([t({ opened_at: "2027-01-04T13:00:00Z" })], now).length, 0);                       // an hour old: too late to act on
  assert.equal(fxDue([t({ strategy: "bb_fade" })], now).length, 0);                                      // not an announced cell
  const c = fxDue([t({ id: "2", opened_at: "2027-01-04T09:00:00Z", closed_at: "2027-01-04T14:05:00Z", r: -1.08, exit_reason: "stop" })], now);
  assert.equal(c.length, 1); assert.equal(c[0].kind, "end"); assert.match(c[0].text, /❌ USD\/JPY, lezárult: .*eladás/); assert.match(c[0].text, /Stop\. 100 € kockázatra, költséggel együtt −108 €/);
  assert.equal(fxDue([t({ closed_at: "2027-01-04T11:00:00Z", r: 1, opened_at: "2027-01-04T09:00:00Z" })], now).length, 0);
});
