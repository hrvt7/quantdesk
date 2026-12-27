import assert from "node:assert/strict";
import test from "node:test";
import { best, chance, history, spread } from "../lib/esely";
import type { Trade } from "../lib/naplo";
const E = { goal: 10, day: 100, max: 10 }, near = (a: number, b: number, t = 0.03) => assert.ok(Math.abs(a - b) < t, `${a} helyett ${b}`);
test("exam chance: a fair coin with equal distances is a half, unequal ones follow the ruin formula", () => {
  const coin = [[1], [-1]]; near(chance(coin, E, 2).pass, 0.5); near(chance(coin, { ...E, goal: 4, max: 12 }, 2).pass, 12 / 16); near(chance(coin, E, 2, 4).pass, 14 / 20);
  const p = 0.6, q = 0.4, h = [[1], [1], [1], [-1], [-1]], a = 5, b = 5; near(chance(h, E, 2).pass, (1 - (q / p) ** b) / (1 - (q / p) ** (a + b)));
});
test("exam chance: the daily limit counts within a day, a year is the end", () => {
  assert.equal(chance([[-1, -1, 9]], { goal: 5, day: 2, max: 10 }, 1).fail, 1); assert.equal(chance([[-1, 9]], { goal: 5, day: 2, max: 10 }, 1).pass, 1); assert.equal(chance([[0.001]], E, 1).open, 1); const w = chance([[1]], E, 1); assert.deepEqual([w.pass, w.days], [1, 10]);
});
test("exam chance: trades become days in units of the average loss, fees included; same answer every time", () => {
  const t = (id: string, d: number, pnl: number, fee = 0): Trade => ({ id, sym: "X", side: "buy", lots: 1, open: `2026-01-0${d}T10:00:00Z`, close: `2026-01-0${d}T11:00:00Z`, in: 1, out: 1, pnl, fee, swap: 0 });
  const h = history([t("1", 5, 300), t("2", 5, -90, -10), t("3", 6, -300)]); assert.equal(h.unit, 200); assert.deepEqual(h.days, [[1.5, -0.5], [-1.5]]); assert.equal(history([t("1", 5, 5)]).days.length, 0);
  const d = [[1], [-1], [2], [-1]]; assert.deepEqual(chance(d, E, 1), chance(d, E, 1)); const [lo, hi] = spread(d, E, 1); assert.ok(lo <= hi && lo >= 0 && hi <= 1);
  assert.equal(best([{ risk: 0.5, c: { pass: 0.695, fail: 0, open: 0, days: 1 } }, { risk: 1, c: { pass: 0.7, fail: 0, open: 0, days: 1 } }]).risk, 0.5);
});
