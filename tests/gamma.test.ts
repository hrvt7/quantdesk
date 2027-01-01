import test from "node:test";
import assert from "node:assert/strict";
import { gammaOf, gexAt, options, parseName, type Opt } from "../lib/gamma";
const at = Date.UTC(2027, 0, 1, 14) / 1000, e = Date.UTC(2027, 0, 29, 8) / 1000;
test("names, expiry at 8:00 UTC, expired and empty rows left out", () => {
  assert.deepEqual(parseName("BTC-29JAN27-90000-C"), { k: 90000, e, c: 1 }); assert.equal(parseName("BTC-2JAN27-40000-P")?.c, -1); assert.equal(parseName("ETH-29JAN27-1-C"), null);
  assert.equal(options([{ instrument_name: "BTC-1JAN27-50000-C", open_interest: 5, mark_iv: 50 }, { instrument_name: "BTC-29JAN27-50000-C", open_interest: 0, mark_iv: 50 }, { instrument_name: "BTC-29JAN27-50000-P", open_interest: 5, mark_iv: 50 }], at).length, 1);
});
test("gamma by finite difference, and zero between put and call strikes", () => {
  const o: Opt = { k: 50000, e, iv: 0.5, oi: 1, c: 1 }, T = (e - at) / 31557600, v = 0.5 * Math.sqrt(T);
  const N = (x: number) => { let s = 0; for (let i = 0; i < 20000; i++) { const y = -8 + ((x + 8) * (i + 0.5)) / 20000; s += Math.exp((-y * y) / 2); } return (s * (x + 8)) / 20000 / Math.sqrt(2 * Math.PI); }, delta = (s: number) => N((Math.log(s / 50000) + (0.25 * T) / 2) / v);
  const s = 49000, num = ((delta(s + 50) - delta(s - 50)) / 100) * s * s * 0.01; assert.ok(Math.abs(gexAt([o], s, at) / num - 1) < 1e-3);
  const g = gammaOf([{ ...o, k: 55000 }, { ...o, k: 45000, c: -1 }], 50000, at); assert.ok(g.zero! > 46000 && g.zero! < 54000); assert.deepEqual([g.call, g.put], [[55000], [45000]]);
});
