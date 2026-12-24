import test from "node:test";
import assert from "node:assert/strict";
import { endings, excursion, judge, spreadLimit, wayOf } from "../lib/elo/desk";
import { spreadOf } from "../lib/elo/spot";
import { SHOW_RULES } from "../lib/elo/show";

const base = { symbol: "GOLD", entry: 3650, stop: 3610, bt: [525, 0.093] as [number, number], block: "", spread: { v: 0.5, limit: 1.5 }, risk: 1000 };
test("a clean signal of a proven rule is a TRADE with its past average in euros", () => { const v = judge(base); assert.equal(v.call, "TRADE"); assert.equal(v.ev, 93); });
test("every reason to reject, in order", () => {
  assert.match(judge({ ...base, block: "Outside my trading hours." }).why, /Outside/);
  assert.match(judge({ ...base, spread: { v: null, limit: 1.5 } }).why, /no fresh/);
  const wide = judge({ ...base, spread: { v: 16, limit: 1.5 } }); assert.equal(wide.call, "REJECT"); assert.match(wide.why, /\$16\.00.*\$1\.50/); assert.equal(wide.ev, null);
  assert.match(judge({ ...base, stop: 3648 }).why, /Costs/);
  assert.match(judge({ ...base, bt: [99, 0.3] }).why, /not proven/); assert.match(judge({ ...base, bt: [600, -0.01] }).why, /not proven/);
});
test("the limit is fixed until 600 minutes are measured, then three times the usual, never under a dollar", () => { assert.equal(spreadLimit(0.5, 599), 1.5); assert.equal(spreadLimit(0.6, 600), 1.8); assert.equal(spreadLimit(0.1, 5000), 1); assert.equal(spreadLimit(null, 0), 1.5); });
test("endings add up to 100 for every public rule", () => { for (const r of SHOW_RULES) { const e = endings(r.strategy)!; assert.ok(e, r.strategy); assert.equal(e.target + e.stop + e.time, 100); assert.ok(e.time >= 0); } });
test("the way of a minute, long and short, and the opening minute counts with its close", () => {
  const b = { time: 1000, high: 110, low: 95, close: 104 }, before = new Date(900e3).toISOString(), inside = new Date(1030e3).toISOString();
  assert.deepEqual(wayOf(b, 1, 100, 10, before), { fav: 1, adv: -0.5 }); assert.deepEqual(wayOf(b, -1, 100, 10, before), { fav: 0.5, adv: -1 }); assert.deepEqual(wayOf(b, 1, 100, 10, inside), { fav: 0.4, adv: 0.4 });
});
test("best and worst in money; nothing for trades without the measure", () => { assert.deepEqual(excursion({ qty: 2, entry: 100, stop: 90, mfe: 1.5, mae: -0.5 }, 1), { best: 30, worst: -10 }); assert.equal(excursion({ qty: 2, entry: 100, stop: 90 }, 1), null); });
test("the tightest fresh bank spread; an old quote is no quote", () => { const q = (ts: number) => [{ ts, spreadProfilePrices: [{ bid: 3636.05, ask: 3636.74 }, { bid: 3636.143, ask: 3636.647 }] }]; assert.equal(spreadOf(q(1e6), 1e6 + 5000), 0.504); assert.equal(spreadOf(q(1e6), 1e6 + 91000), null); });
