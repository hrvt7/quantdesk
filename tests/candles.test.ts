import { test } from "node:test";
import assert from "node:assert/strict";
import { CANDLES, candleSignal, type CandleKey } from "../lib/candles";
import { SCALPS } from "../lib/scalp";
type B = [number, number, number, number];
// 25 falling bars (1 point each, ATR 2), then the pattern; mirrored for the sell side
const mk = (tail: B[], m = 1) => { const r: B[] = []; let p = 200; for (let i = 0; i < 25; i++) { r.push([p, p + 0.5, p - 1.5, p - 1]); p -= 1; } return [...r, ...tail].map(([o, h, l, c], i) => m > 0 ? { time: i * 900, open: o, high: h, low: l, close: c } : { time: i * 900, open: 400 - o, high: 400 - l, low: 400 - h, close: 400 - c }); };
const CASES: Record<CandleKey, B[]> = {
  c_engulf: [[175, 175.2, 173.8, 174], [173.9, 176.2, 173.6, 176]],
  c_hammer: [[174.6, 175.05, 172.5, 175]],
  c_doji: [[175, 176, 174, 175.1], [175.1, 177, 175, 176.5]],
  c_star: [[175, 175.2, 172.8, 173], [173, 173.4, 172.6, 173.2], [173.2, 175, 173, 174.8]],
  c_harami: [[175, 175.2, 172.8, 173], [173.3, 174.1, 173.2, 174]],
  c_tweezer: [[175, 175.2, 173.5, 174], [174, 175.3, 173.52, 174.8]],
  c_piercing: [[175, 175.2, 172.8, 173], [173, 174.6, 172.7, 174.4]],
  c_three: [[175, 176.3, 174.9, 176.2], [176.2, 177.5, 176, 177.4], [177.4, 178.7, 177.2, 178.6]],
  c_marubozu: [[175, 177.6, 174.95, 177.5]],
};
test("every candle pattern is found on both sides, with the stop behind it and a 2R target", () => {
  for (const { key } of CANDLES) for (const m of [1, -1]) {
    const b = mk(CASES[key], m), a = b.map(() => 2), s = candleSignal(key, b, a, b.length - 1); assert.ok(s, `${key} ${m}`);
    const e = b[b.length - 1].close; assert.equal(s!.side, m); assert.ok(m * (e - s!.stop) > 0); assert.ok(Math.abs((s!.target - e) - 2 * (e - s!.stop)) < 1e-9);
    assert.equal(candleSignal(key, mk([]), mk([]).map(() => 4), 24), null, `${key} on a quiet fall`);
  }
  assert.ok(CANDLES.every((c) => SCALPS.some((s) => s.key === c.key)));
});
