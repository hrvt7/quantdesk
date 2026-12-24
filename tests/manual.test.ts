import assert from "node:assert/strict";
import test from "node:test";
import { handTrades, type Fill } from "../lib/manual";
const f = (symbol: string, side: "buy" | "sell", qty: number, price: number, m: number, ours: string | null = null): Fill => ({ symbol, side, qty, price, at: new Date(Date.parse("2026-12-22T15:00Z") + m * 60e3).toISOString(), ours });
test("ours and hand trades on the same share are told apart, from flat to flat", () => {
  const v = handTrades([f("ANT", "buy", 58, 144, 0, "ALP-x"), f("ANT", "sell", 58, 143, 5), f("ANT", "sell", 1000, 138.45, 10), f("ANT", "sell", 200, 139, 12), f("ANT", "buy", 1200, 138, 20), f("ANT", "buy", 10, 100, 30), f("ANT", "sell", 10, 99, 31)]);
  assert.equal(v.open.length, 0); assert.equal(v.hand.length, 2); assert.equal(v.hand[1].side, "sell"); assert.equal(v.hand[1].pnl, 650); assert.equal(v.hand[0].pnl, -10);
});
test("open ones: whose it is, and whether the close is already waiting", () => {
  const v = handTrades([f("NVDA", "sell", 131, 136, 0, "ALP-n"), f("BTCUSD", "buy", 0.6227, 47252, 5)], [{ symbol: "NVDA", side: "buy", qty: 131 }]);
  assert.deepEqual(v.open.map((o) => [o.symbol, o.ours, o.closing]), [["NVDA", "ALP-n", true], ["BTCUSD", null, false]]);
});
test("a crypto trade is over although the fee was taken in coin", () => assert.equal(handTrades([f("BTCUSD", "buy", 0.622772738, 47252, 0), f("BTCUSD", "sell", 0.621215806, 48000, 9)]).hand.length, 1));
