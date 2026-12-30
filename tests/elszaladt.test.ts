import assert from "node:assert/strict"; import { test } from "node:test"; import { emaChase } from "../lib/elszaladt"; import type { Bar } from "../lib/market";
const mk = (c: number[]): Bar[] => c.map((v, i) => { const o = i ? c[i - 1] : v; return { time: i * 900, open: o, high: Math.max(o, v) + 0.5, low: Math.min(o, v) - 0.5, close: v, volume: 1 }; });
const flat = Array.from({ length: 400 }, (_, i) => 3600 - i * 0.02 + Math.sin(i / 3)), run = [...flat, ...[2, 4, 7, 12, 20].map((x) => flat[399] + x)];
test("one signal per fresh cross, with the cross, stop 4 ATR, target three times that", () => {
  const hits = Array.from({ length: 12 }, (_, i) => 398 + i).filter((n) => n <= run.length).map((n) => emaChase(mk(run.slice(0, n)))).filter(Boolean); assert.equal(hits.length, 1);
  const x = hits[0]!; assert.equal(x.side, 1); assert.ok(Math.abs(x.target - x.entry - 3 * (x.entry - x.stop)) < 1e-6);
  const y = Array.from({ length: 7 }, (_, i) => emaChase(mk(run.map((v) => 7200 - v).slice(0, 399 + i)))).find(Boolean)!; assert.equal(y.side, -1);
  assert.equal(emaChase(mk(flat)), null);
});
