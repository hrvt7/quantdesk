import { test } from "node:test";
import assert from "node:assert/strict";
import { limitAt, marketOpen, stopFill, tradeLimit } from "../lib/hours";
const T = (s: string) => Date.parse(s) / 1000, iso = (t: number) => new Date(t * 1000).toISOString().slice(0, 16);
test("crypto = clock", () => assert.equal(limitAt("BTC", 900, T("2026-12-22T16:00Z"), 30), T("2026-12-22T16:00Z") + 31 * 900));
test("shares: 30 hourly bars = more than 4 sessions, Christmas skipped, Dec 24 short", () => assert.equal(iso(limitAt("NVDA", 3600, T("2026-12-22T15:00Z"), 30)), "2026-12-29T21:00"));
test("shares: 15m limit that would fall in the night goes to the next session", () => assert.equal(iso(limitAt("ANT", 900, T("2026-12-22T16:15Z"), 30)), "2026-12-23T17:30"));
test("QQQ opening range ends at the session close", () => assert.equal(iso(limitAt("QQQ", 900, T("2026-12-22T14:45Z"), 24)), "2026-12-22T21:00"));
test("gold: weekend and daily break do not count", () => { assert.equal(iso(limitAt("GOLD", 3600, T("2026-12-18T20:00Z"), 3)), "2026-12-21T01:00"); assert.equal(marketOpen("GOLD", T("2026-12-22T22:30Z")), false); assert.equal(marketOpen("GOLD", T("2026-12-22T23:00Z")), true); });
test("forex: weekend, summer time", () => { assert.equal(marketOpen("EURUSD", T("2026-12-20T21:59Z")), false); assert.equal(marketOpen("EURUSD", T("2026-12-20T22:00Z")), true); assert.equal(marketOpen("NVDA", T("2026-07-01T13:30Z")), true); assert.equal(marketOpen("NVDA", T("2026-12-22T13:30Z")), false); });
test("trades opened earlier keep the clock", () => assert.equal(tradeLimit({ symbol: "NVDA", strategy: "flag", entry_bar: 0, max_bars: 40, opened_at: "2026-12-22T15:00:00Z" }, 3600), 41 * 3600));
test("gap fills", () => { assert.equal(stopFill(1, 100, 97), 97); assert.equal(stopFill(1, 100, 101), 100); assert.equal(stopFill(-1, 100, 103), 103); });
import { slipCost } from "../lib/costs";
test("slippage: per market fill, at least one spread; crypto 0.01 % of the price", () => { assert.ok(Math.abs(slipCost("GOLD", 3600, 1, 2) - 0.216) < 1e-9); assert.ok(Math.abs(slipCost("BTC", 45000, 1, 1) - 4.5) < 1e-9); assert.ok(Math.abs(slipCost("SILVER", 42, 1, 1) - 0.0114) < 1e-9); });
import { closingSoon } from "../lib/hours";
import { offHours } from "../lib/macro";
test("gold at Christmas and New Year: early close, no evening session before the holiday, open again on Sunday", () => {
  const o = (s: string) => marketOpen("GOLD", T(s));
  assert.equal(o("2026-12-24T18:44Z"), true); assert.equal(o("2026-12-24T18:45Z"), false); assert.equal(o("2026-12-24T23:30Z"), false); assert.equal(o("2026-12-25T03:00Z"), false); assert.equal(o("2026-12-25T15:00Z"), false); assert.equal(o("2026-12-27T22:59Z"), false); assert.equal(o("2026-12-27T23:00Z"), true);
  assert.equal(o("2026-12-31T21:59Z"), true); assert.equal(o("2026-12-31T23:30Z"), false); assert.equal(o("2027-01-01T12:00Z"), false); assert.equal(o("2027-01-03T23:00Z"), true);
  assert.equal(o("2027-01-18T19:29Z"), true); assert.equal(o("2027-01-18T19:30Z"), false); assert.equal(o("2027-01-18T23:00Z"), true); assert.equal(o("2027-03-25T22:30Z"), false); assert.equal(marketOpen("EURUSD", T("2026-12-24T23:00Z")), false);
});
test("nothing new on gold in the last hour before a close or on a closed market; bitcoin is not touched", () => {
  assert.equal(closingSoon("GOLD", T("2026-12-24T17:30Z")), false); assert.equal(closingSoon("GOLD", T("2026-12-24T17:50Z")), true); assert.equal(offHours("GOLD", new Date("2026-12-24T18:30Z")), true); assert.equal(offHours("GOLD", new Date("2026-12-24T19:30Z")), true); assert.equal(offHours("BTC", new Date("2026-12-25T19:30Z")), false); assert.equal(offHours("GOLD", new Date("2026-12-28T10:00Z")), false); assert.equal(offHours("GOLD", new Date("2026-12-23T19:59Z")), false);
});
