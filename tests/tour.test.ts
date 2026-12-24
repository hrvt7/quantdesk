import assert from "node:assert/strict";
import test from "node:test";
import { measured, tour, valsOf } from "../lib/elo/tour";
import { pick, sayings, spoken, type Seen } from "../lib/elo/talk";
const bars = Array.from({ length: 300 }, (_, i) => ({ time: 1782000000 + i * 900, open: 3600 + Math.sin(i / 9) * 8, close: 3600 + Math.sin((i + 1) / 9) * 8, high: 3610, low: 3590, volume: 100 + (i % 7) })), v = valsOf(bars), lv = [{ name: "Overnight High", price: 3612 }, { name: "Previous Day Low", price: 3580 }];
test("every line has its own stop, and the text names only what is there", () => {
  for (const turn of [0, 1]) for (const px of [3570, 3600, 3650]) { const t = tour(v, { key: "GOLD", tf: "15m", px, levels: lv, turn }); assert.deepEqual(t.map((x) => x.k), ["ema20", "sma200", "dc55", "bb20", "vwap", "levels", "vol"]); for (const x of t) { assert.ok(!/NaN|undefined|null|[—–]/.test(x.text), x.text); assert.ok(x.text.length < 640); assert.ok(spoken(x.text).length > 100); } }
  assert.ok(!tour(v, { key: "GOLD", tf: "1h", px: 3600, levels: [], turn: 0 }).some((x) => x.k === "vwap" || x.k === "levels"));
});
test("numbers of a candle in words", () => assert.equal(measured({ ch: -0.06, size: 0.7, vol: 0.5 }), "From open to close it fell 0.06 percent. Its range was 0.7 times the average of the last twenty candles, and its volume 0.5 times the average."));
const s: Seen = { key: "GOLD", tf: "15m", grid: null, px: 3600, chg: 0.2, shut: false, regime: "oldalazás", read: null, levels: lv, lines: null, vals: v, rating: null, news: [], now: Date.parse("2026-12-23T12:00:00Z"), d: { started: "", fx: 1, balance: 1e5, trades: [], notes: [], ai: { judged: 0, changed: 0, r: 0 }, lessons: [], gap: 0 }, equity: 1e5, pop: null };
test("in half an hour every line was shown, one at a time, and a fresh candle comes first", () => {
  const said = new Map<string, number>(), seen: string[] = []; let run = 0; for (let t = s.now; t < s.now + 1800e3; ) { const x = pick(sayings({ ...s, now: t }), said, t, run); if (!x) { t += 2e3; continue; } said.set(x.id, t); run = /^(les|tip|rule)-/.test(x.id) ? 0 : run + 1; if (x.id.startsWith("line-")) { assert.equal(`line-${x.ind}`, x.id); seen.push(x.id); } t += x.text.length * 65 + 1100; }
  assert.equal(new Set(seen).size, 7); assert.ok(seen.length <= 12); for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  const bar = bars[299], c = pick(sayings({ ...s, read: { t: s.now / 1000 - 910, name: "Bearish candle", tone: -1, text: "Sellers finished the candle in control.", facts: "", bar, ch: -0.06, size: 0.7, vol: 0.5 } }), new Map([["a", 1], ["b", 1]]), s.now, 1)!; assert.ok(c.id.startsWith("candle-")); assert.match(c.text, /0\.06 percent/);
});
