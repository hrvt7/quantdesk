import test from "node:test"; import assert from "node:assert/strict";
import { align, cell, ketReplay } from "../lib/ketindex"; import type { Bar } from "../lib/market";
const mk = (hs: number[]): Bar[] => hs.map((h, i) => ({ time: i * 300, open: h - 0.5, high: h, low: h - 1, close: h - 0.5, volume: 1 }));
const up = [...Array(16)].map((_, i) => 100 + i * 0.1); // rises to the first top, falls, sweeps the top at the end
const X = mk([...up, 104, 102, 101.5, 101, 100.8, 100.6, 100.5, 101, 102, 104.3, 103, 101, 98, 92, 85, 80]); X[25].close = 103; X[26].open = 103;
const o = { costX: 0, costY: 0, tg: 3, weak: false, last: 900, day: false };
test("a new high the other market does not make is a divergence, sold at the next open", () => {
  const Y = mk([...up, 104, 102, 101.5, 101, 100.8, 100.6, 100.5, 101, 102, 103.2, 103, 101, 98, 92, 85, 80]);
  const z = ketReplay(align(X, Y, null), o).filter((q) => q.t === 26 * 300); assert.equal(z.length, 1); assert.equal(z[0].div, true); assert.ok(Math.abs(z[0].g - 3) < 1e-9);
});
test("when both make it, it is not", () => { const z = ketReplay(align(X, X, null), o).filter((q) => q.t === 26 * 300); assert.equal(z.length, 1); assert.equal(z[0].div, false); });
test("nothing after the entry candle changes whether there is a trade", () => { const cut = (b: Bar[]) => b.slice(0, 27); assert.equal(ketReplay(align(cut(X), cut(X), null), o).filter((q) => q.t === 26 * 300).length, 1); });
test("cells add up", () => { const c = cell([{ t: 0, r: 1, g: 1, div: true }, { t: 10, r: -2, g: -1, div: true }]); assert.deepEqual([c.n, c.w, c.r, c.s2, c.sn, c.n2], [2, 1, -1, 1, -2, 4]); });
