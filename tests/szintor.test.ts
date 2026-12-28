import assert from "node:assert/strict";
import test from "node:test";
import { around, events, nowLine, ORZO, say } from "../lib/szintor";
import type { Bar } from "../lib/market";
// a price that swings between 100 and 110, then leaves
const bar = (i: number, o: number, c: number, h = Math.max(o, c) + 0.1, l = Math.min(o, c) - 0.1): Bar => ({ time: 1798000200 + i * 300, open: o, high: h, low: l, close: c, volume: 1 });
const swing = (n: number) => Array.from({ length: n }, (_, i) => { const p = (k: number) => 105 + 5 * Math.sin((k * Math.PI) / 15); return bar(i, p(i), p(i + 1)); });
const f = (x: number) => x.toFixed(1), b = swing(318), at = b[b.length - 1].time;
test("szintőr: a swing has a ceiling and a floor on the two sides", () => { const m = around(b, 104); assert.ok(m.up && Math.abs(m.up.price - 110.1) < 0.3); assert.ok(m.dn && Math.abs(m.dn.price - 99.9) < 0.3); });
test("szintőr: a close beyond the ceiling is a break, a wick that comes back is a turn, and one level speaks once an hour", () => {
  const n = b.length, last = b[n - 1].close, brk = [...b, bar(n, last, 112)], e = events(brk, at + 1); assert.equal(e.length, 1); assert.equal(e[0].kind, "tores"); assert.equal(e[0].side, "tető");
  const w = events([...b, bar(n, last, 107, 110.6)], at + 1); assert.equal(w.length, 1); assert.equal(w[0].kind, "vissza"); assert.equal(events([...b, bar(n, last, 107, 110.6), bar(n + 1, 107, 107, 110.7)], at + 1).length, 1);
  assert.match(say(e[0], f, []).head, /Áttörte a 110\.\d szintet fölfelé/); assert.match(say(w[0], f, []).head, /Visszafordult .* lefelé/);
});
test("szintőr: only closed candles from the asked time, nothing on a short history", () => { assert.deepEqual(events(b.slice(0, 100), 0), []); assert.deepEqual(events(b, at + 1), []); });
test("szintőr: the sentence follows the price", () => {
  const m = around(b, 105), say1 = (p: number, l: Bar | null = null) => nowLine(m, p, 10, f, "2:00", l); assert.equal(say1(105).tone, "csend"); assert.equal(say1(109.5).tone, "kozel"); assert.equal(say1(111).tone, "folotte"); assert.match(say1(108, bar(0, 108, 108, 111)).text, /Megszúrta/); assert.ok(ORZO.back < b.length);
});

test("a level stays the same number until a candle closes beyond it", async () => {
  const { held } = await import("../lib/szintor"), { steady } = await import("../app/naplo/gap");
  // a slow wave between 100 and 110: the ceiling and the floor must not move while no candle closes outside
  const t0 = Date.parse("2026-12-26T00:00:00Z") / 1000, b = Array.from({ length: 700 }, (_, i) => { const m = 105 + 4.6 * Math.sin(i / 9) + 0.15 * Math.sin(i * 1.7), c = m + 0.1; return { time: t0 + i * 300, open: m, high: c + 0.25, low: m - 0.25, close: c, volume: 1 }; });
  let up: number | null = null, dn: number | null = null, moved = 0;
  for (let i = 560; i < 700; i += 7) { const m = held(b.slice(0, i)), px = b[i - 1].close; assert.ok(m.up && m.dn && m.up.price >= px && m.dn.price <= px); if (up != null && m.up!.price !== up) moved++; if (dn != null && m.dn!.price !== dn) moved++; up = m.up!.price; dn = m.dn!.price; }
  assert.ok(moved <= 2, `moved ${moved} times`);
  // the wobble between the two price sources must not move it either
  assert.equal(steady(-1, Array.from({ length: 60 }, (_, i) => -1 + 0.12 * (i % 5)), 3590), -1); assert.equal(steady(-1, Array(20).fill(-3), 3590), -1); assert.equal(steady(-1, Array(60).fill(-3), 3590), -3);
});
