import test from "node:test";
import assert from "node:assert/strict";
import { about, perf, ranks, THEMES, themesText, type Temak } from "../lib/temak";
const line = (g: number, n = 300): [number, number][] => Array.from({ length: n }, (_, i) => [1_700_000_000 + i * 86400, 100 * (1 + g) ** i]);
test("returns over sessions, short history gives nothing", () => { const p = perf(line(0.001))!; assert.ok(Math.abs(p.m6 - (1.001 ** 126 - 1) * 100) < 1e-9); assert.equal(p.high, 0); assert.equal(p.up, true); assert.equal(perf(line(0.001, 100)), null); });
test("ranks now and a month ago", () => { const late = line(0).map(([t, c], i) => [t, i > 285 ? c * 1.5 : c] as [number, number]), m = new Map([["A", line(0.001)], ["B", late]]); assert.deepEqual(ranks(m), ["B", "A"]); assert.deepEqual(ranks(m, 21), ["A", "B"]); });
test("headlines: theme word and market word", () => { assert.equal(about("Now they're 2026's top AI trade: cybersecurity stocks", "cybersecurity stocks"), true); assert.equal(about("Will Driving Software Upgrade Change NIO Narrative", "software stocks"), false); });
test("no fund twice; the message marks the new one and is no buy call", () => {
  assert.equal(new Set(THEMES.map((t) => t.s)).size, THEMES.length); const p = perf(line(0.001))!, r = (s: string, rank: number, was: number | null) => ({ s, name: s, rank, was, p, co: [], news: [] });
  const x = themesText({ at: 0, day: "2026-12-31", spy: p, top: [r("A", 1, 1), r("B", 2, 9), r("C", 3, 3), r("D", 4, 4)], rest: [], failed: [] } as Temak); assert.equal(x.match(/ÚJ/g)?.length, 1); assert.match(x, /nem vételi jel/); assert.ok(!x.includes("<b>D"));
});
