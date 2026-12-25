import assert from "node:assert/strict";
import test from "node:test";
import { robotMsg } from "../lib/robotmsg";
test("FTMO robot messages: opening, closing, guard, no link", () => {
  const o = robotMsg({ kind: "open", rule: "flag", sym: "XAUUSD", cur: "EUR", side: -1, lots: 0.25, price: 3601.5, sl: 3625, tp: 0, risk: 598, balance: 80000, start: 80000 }); assert.match(o, /ARANY ELADÁS/); assert.match(o, /Zászló/); assert.match(o, /cél: nincs/);
  const c = robotMsg({ kind: "close", rule: "btc_break20", sym: "BTCUSD", cur: "EUR", profit: -201.4, price: 49000, balance: 79799, start: 80000 }); assert.match(c, /BITCOIN lezárva: −201 €/); assert.match(robotMsg({ kind: "guard", state: 1, cur: "EUR" }), /mára megállt/);
  const b = robotMsg({ kind: "open", rule: "rebound", sym: "XRPUSD", cur: "EUR", side: 1, lots: 5, price: 0.82345, sl: 0.494, tp: 0, risk: 160 }); assert.match(b, /XRP VÉTEL/); assert.match(b, /0,82345 \$/); assert.match(b, /24 óra múlva/); assert.match(b, /Visszapattanás/);
  for (const m of [o, c, b]) assert.doesNotMatch(m, /http|\.app/);
});
