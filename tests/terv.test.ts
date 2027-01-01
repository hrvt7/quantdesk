import test from "node:test";
import assert from "node:assert/strict";
import type { Bar } from "../lib/market";
import { fits, tervOf, type Terv, WORD, findPlan } from "../lib/terv";

const bar = (time: number, o: number, h: number, l: number, c: number): Bar => ({ time, open: o, high: h, low: l, close: c, volume: 1 });
/** A steady fall of 2 a day for 60 days with a 10-wide daily range, then flat hours around 100. */
const D = 86400, T0 = 1_700_000_000 - (1_700_000_000 % D), days = Array.from({ length: 60 }, (_, i) => { const c = 220 - 2 * i; return bar(T0 + i * D, c + 2, c + 6, c - 4, c); }), now = T0 + 60 * D + 3600;
const flat = (n: number, sec: number, p: number) => Array.from({ length: n }, (_, i) => bar(now - (n - i) * sec, p, p + 1, p - 1, p));

test("the plan is empty without enough candles", () => { assert.equal(tervOf(flat(50, 3600, 100), flat(80, 14400, 100), days, 100, [0, 0, 0, 0], now), null); });
test("daily and weekly trend together give the side, apart they give none", () => {
  const h1 = flat(300, 3600, 100), h4 = flat(100, 14400, 100);
  assert.equal(tervOf(h1, h4, days, 100, [1, -1, -1, -1], now)!.bias, -1); assert.equal(tervOf(h1, h4, days, 100, [1, 1, 1, 1], now)!.bias, 1); assert.equal(tervOf(h1, h4, days, 100, [1, 1, 1, -1], now)!.bias, 0);
});
test("walls stand on their own side of the price, and targets lie beyond them", () => {
  const t = tervOf(flat(300, 3600, 100), flat(100, 14400, 100), days, 100, [0, -1, -1, -1], now)!;
  assert.ok(t.adr > 9.9 && t.adr < 10.1);
  if (t.up) { assert.ok(t.up.lo > 100 && t.up.hi >= t.up.lo && t.up.hi - t.up.lo <= 0.4 * t.adr + 1e-9); for (const g of t.upGoals) assert.ok(g > t.up.hi); }
  if (t.dn) { assert.ok(t.dn.hi < 100 && t.dn.lo <= t.dn.hi); for (const g of t.dnGoals) assert.ok(g < t.dn.lo); }
  assert.ok(t.up || t.dn);
});
test("what speaks for and against a signal", () => {
  const t: Terv = { bias: -1, trends: [1, -1, -1, -1], up: { lo: 3582, hi: 3602, what: ["előző napi csúcs"] }, dn: { lo: 3566, hi: 3573, what: ["fordulósáv (4 fordulat)"] }, upGoals: [3617], dnGoals: [3549, 3510], flip: 3637, adr: 64 };
  const buy = fits(t, "Teknős 55 (1 órás)", 1, 3592.4); assert.equal(buy.pro.length, 0); assert.match(buy.con[0], /ellen megy/); assert.match(buy.con[1], /Ellenállásba lép bele: 3582–3602/);
  const sell = fits(t, "x", -1, 3560); assert.match(sell.pro[0], /nagy irányba/); assert.match(sell.pro[1], /túloldalán/); assert.equal(sell.con.length, 0);
  const far = fits({ ...t, dn: { lo: 3500, hi: 3510, what: ["a"] } }, "x", -1, 3570); assert.match(far.pro[1], /Van hely: 60,0 \$/);
  const tight = fits({ ...t, dn: { lo: 3550, hi: 3560, what: ["a"] } }, "x", -1, 3570); assert.match(tight.con[0], /Kevés a hely: 10,0 \$/);
});

test("findPlan: the Coach's fresh picture first, the market watch's note otherwise", () => {
  const plan = (bias: 1 | -1 | 0) => ({ bias, trends: [0, 0, 0, 0], up: null, dn: null, upGoals: [], dnGoals: [], flip: null, adr: 1 }), now = 1_000_000, notes = [{ k: "GOLD", px: 10, shut: false, plan: plan(1) }];
  assert.equal(findPlan("GOLD", { GOLD: { at: now - 60, px: 11, plan: plan(-1) } }, notes, now)?.plan.bias, -1);          // a minute old: the Coach's
  assert.equal(findPlan("GOLD", { GOLD: { at: now - 901, px: 11, plan: plan(-1) } }, notes, now)?.plan.bias, 1);          // stale: the hourly note
  assert.equal(findPlan("GOLD", { GOLD: { at: now - 3 * 86400, px: 11, shut: true, plan: plan(-1) } }, notes, now)?.px, 11);   // a closed market keeps its closing picture over a weekend
  assert.equal(findPlan("GOLD", { GOLD: { at: now - 60, px: 11, plan: null } }, notes, now)?.px, 10);                     // a picture without a plan
  assert.equal(findPlan("s:NVDA", {}, notes, now), null);                                                               // a stock has neither
  assert.equal(findPlan("GOLD", {}, null, now), null);
});
test("WORD: one set of words for the verdict", () => { assert.deepEqual([1, -1, 0].map(WORD), ["Inkább vétel", "Inkább eladás", "Kivárás"]); });
