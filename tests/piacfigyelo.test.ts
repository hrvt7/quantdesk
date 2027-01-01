import test from "node:test";
import assert from "node:assert/strict";
import type { Bar } from "../lib/market";
import { WATCH } from "../lib/figyelolista";
import { noteOf, toCash } from "../lib/figyelo-piac";
import { kindOf } from "../lib/hours";
import { digitsOf } from "../lib/szam";

const bar = (time: number, c: number, r = 1): Bar => ({ time, open: c, high: c + r, low: c - r, close: c, volume: 0 }), H = 3600, T = Date.UTC(2026, 10, 2) / 1000;
test("every watched market has one source, its own key and hours of its kind", () => {
  assert.equal(new Set(WATCH.map((w) => w.k)).size, WATCH.length);
  for (const w of WATCH) { assert.ok(w.ix || w.y || w.g === "deviza", w.k); assert.equal(kindOf(w.k), w.g === "kripto" ? "crypto" : w.g === "deviza" ? "fx" : "metal", w.k); assert.ok(digitsOf(w.k)); }
});
test("a future is moved onto the index by the distance of the session before, also over a change of contract", () => {
  const cash = [bar(T + 20.5 * H, 100), bar(T + 86400 + 20.5 * H, 100)], fut = [bar(T + 20 * H, 101), bar(T + 86400 + 2 * H, 102), bar(T + 86400 + 20 * H, 102.5), bar(T + 86400 + 21 * H, 102.5)];
  assert.deepEqual(toCash(fut, cash).map((x) => x.close), [100, 101, 101.5, 100]);
});
test("an hourly close through the nearest level is found, and a quiet market has none", () => {
  const now = T + 40 * 86400, days = Array.from({ length: 90 }, (_, i) => bar(now - (90 - i) * 86400, 100, 5)), h4 = Array.from({ length: 120 }, (_, i) => bar(now - (120 - i) * 4 * H, 100 + (i % 6 === 3 ? 2 : 0), 1)), h1 = Array.from({ length: 300 }, (_, i) => bar(now - (300 - i) * H, 100 + (i % 12 === 6 ? 2 : 0), 1));
  const up = noteOf("BTC", { h1: [...h1.slice(0, -1), bar(now - H, 130)], h4, d1: days }, now)!; assert.equal(up.brk?.s, 1); assert.equal(up.brk?.ago, 0); assert.ok(up.brk!.held); assert.equal(up.shut, false);
  assert.equal(noteOf("BTC", { h1: h1.slice(-50), h4, d1: days }, now), null);
});
