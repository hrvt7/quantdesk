import test from "node:test";
import assert from "node:assert/strict";
import { holdView, withPosition } from "../lib/elo/brain";
const f = (_: string, x: number) => x.toFixed(1), t = { symbol: "GOLD", side: "sell", entry: 3582.3, stop: 3615.6, target: 3517.8, qty: 32 };
test("an open short: losing, a quarter of the way to the stop", () => {
  const h = holdView(t, 3591.2, 1.07, f);
  assert.equal(h.direction, "short"); assert.equal(h["open result"], "-€266"); assert.equal(h.standing, "losing, about a quarter of the way to the stop");
});
test("an open short in profit measures the way to the target", () => assert.equal(holdView(t, 3550, 1.07, f).standing, "in profit, about half of the way to the target"));
test("a comment that forgets the open trade gets the fact in front", () => {
  const h = { direction: "short", entry: "3,575.4" };
  assert.equal(withPosition("I am waiting.", h), "I am short from 3,575.4. I am waiting."); assert.equal(withPosition("My short is losing.", h), "My short is losing."); assert.match(withPosition("A short bounce.", h), /^I am short/); assert.equal(withPosition("I am waiting.", null), "I am waiting.");
});
