import { test } from "node:test";
import assert from "node:assert/strict";
import { sizePosition } from "../lib/broker";
import { quoteUsd } from "../lib/fx";
import { usedMargin } from "../lib/costs";
const NOW = 1_800_000_000, rates = { USDJPY: { rate: 160, t: NOW - 600 } }, b = { equity: 98_000, riskPct: 0.005, usedMargin: 0, rates, nowS: NOW };
const vol = (x: Partial<Parameters<typeof sizePosition>[0]>) => { const z = sizePosition({ ...b, symbol: "BTC", entry: 45_000, stop: 44_870, ...x }); return z.ok ? z : z.reason; };
test("30% margin cap: 0.3 × 98 000 × 2 / 45 000 = 1.30 BTC", () => { const z = vol({}); assert.ok(typeof z !== "string"); assert.equal(z.volume, 1.3); });
test("the Dec 22 case: margin used up → no crumb", () => { assert.equal(vol({ usedMargin: 97_700 }), "insufficient_margin"); assert.equal(vol({ usedMargin: 120_000 }), "insufficient_margin"); });
test("half fits → opens smaller; less → refused", () => { assert.ok(typeof vol({ usedMargin: 98_000 * 0.84 }) !== "string"); assert.equal(vol({ usedMargin: 98_000 * 0.86 }), "insufficient_margin"); });
test("500 € account: gold minimum is 1 oz", () => {
  assert.equal(vol({ symbol: "GOLD", equity: 475, riskPct: 0.02, entry: 3600, stop: 3580 }), "below_min_volume");
  const z = vol({ symbol: "GOLD", equity: 475, riskPct: 0.02, entry: 3600, stop: 3591 }); assert.ok(typeof z !== "string"); assert.equal(z.volume, 1); assert.ok(z.riskUsd <= 9.5); });
test("yen pair: risk in dollars, valid lots; missing rate → refused", () => {
  const z = vol({ symbol: "EURJPY", entry: 172, stop: 171.2, riskPct: 0.0025 }); assert.ok(typeof z !== "string"); assert.equal(z.volume, 49_000); assert.ok(Math.abs(z.riskUsd - 245) < 1e-6);
  assert.equal(vol({ symbol: "EURJPY", entry: 172, stop: 171.2, rates: {} }), "no_fx_rate"); });
test("never more risk than planned", () => { for (const s of ["GOLD", "BTC", "EURUSD", "NVDA"]) for (const d of [0.002, 0.01, 0.03]) { const e = { GOLD: 3600, BTC: 45_000, EURUSD: 1.07, NVDA: 136 }[s]!; const z = vol({ symbol: s, entry: e, stop: e * (1 - d) }); if (typeof z !== "string") assert.ok(z.riskUsd <= 490 * 1.0001); } });
test("margin of yen pairs counts the base currency", () => assert.equal(usedMargin([{ symbol: "USDJPY", qty: 3000, entry: 160 }]), 100));
test("own price is the rate", () => assert.equal(quoteUsd("USDJPY", 160, {}, NOW), 1 / 160));
