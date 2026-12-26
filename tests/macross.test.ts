import assert from "node:assert/strict";
import test from "node:test";
import { MX_RULES, mxEntry, mxExit, mxNervous } from "../lib/macross";
import { slipCost, tradeCost } from "../lib/costs";
import { kindOf } from "../lib/hours";
import { quoteUsd } from "../lib/fx";
import type { Bar } from "../lib/market";
const mk = (c: number[]): Bar[] => c.map((x, i) => ({ time: 900 * (i + 1), open: x, close: x, high: x + 1, low: x - 1, volume: 1 }));
const firstCross = (c: number[]) => { for (let n = 222; n <= c.length; n++) { const x = mxEntry(mk(c.slice(0, n))); if (x) return { n, x }; } return null; };
test("average cross: only when the slow average points the same way, once, stop three ATR away", () => {
  const up = [...Array.from({ length: 260 }, (_, i) => 100 + i * 0.1), ...Array.from({ length: 40 }, (_, i) => 126 - i), ...Array.from({ length: 80 }, (_, i) => 87 + i)];   // rising, a dip, rising again
  const hit = firstCross(up)!; assert.ok(hit); const b = mk(up.slice(0, hit.n)), e = b[b.length - 1]; assert.equal(hit.x.entry, e.close); assert.ok(hit.x.side * (e.close - hit.x.stop) > 0);
  assert.equal(mxEntry(mk(up.slice(0, hit.n + 1))), null, "the next candle is no new signal"); assert.equal(mxEntry(mk(up.slice(0, 200))), null, "too short");
  const v = [...Array.from({ length: 300 }, (_, i) => 400 - i), ...Array.from({ length: 60 }, (_, i) => 101 + i * 4)];   // the fast one turns up through a still falling slow one
  const any = v.map((_, i) => (i > 221 ? mxEntry(mk(v.slice(0, i)), false) : null)).find((x) => x); assert.equal(any?.side, 1, "the 4h rule takes every crossing");
  assert.equal(firstCross(v)?.x.side === 1 && firstCross(v)!.n < 330, false, "against a falling slow average there is no buy");
});
test("average cross: leaves on the crossing back, also when a run was missed", () => {
  const b = mk([...Array.from({ length: 260 }, (_, i) => 100 + i), ...Array.from({ length: 120 }, (_, i) => 360 - 3 * i)]);
  assert.equal(mxExit(b.slice(0, 262), 1, b[250].time), false); assert.equal(mxExit(b, 1, b[250].time), true); assert.equal(mxExit(b, 1, b[b.length - 1].time), false);
});
test("the five extra coins are crypto in dollars and cost 0.1 % a round trip", () => {
  for (const k of ["BNB", "XRP", "LTC", "ADA", "SOL"]) { assert.equal(kindOf(k), "crypto"); assert.equal(quoteUsd(k, 10, {}, 0), 1); const c = tradeCost(k, 100, 1, 0, 60, 1).total + slipCost(k, 100, 1, 2); assert.ok(Math.abs(c - 0.1) < 0.001, `${k} ${c}`); }
});

test("nervous market: the last finished day against its own year, never the running day", () => {
  const day = (n: number, r: (i: number) => number): Bar[] => Array.from({ length: n }, (_, i) => ({ time: 86400 * i, open: 100, close: 100, high: 100 + r(i), low: 100 - r(i), volume: 1 }));
  const n = 400, now = 86400 * n; assert.equal(mxNervous(day(n, (i) => (i > 380 ? 5 : 1)), now)?.nervous, true); assert.equal(mxNervous(day(n, (i) => (i > 380 ? 0.5 : 1 + (i % 7) / 10)), now)?.nervous, false);
  assert.equal(mxNervous(day(200, () => 1), now), null); const run = [...day(n, (i) => 2 - i / 400), { time: now, open: 100, close: 100, high: 200, low: 50, volume: 1 }]; assert.equal(mxNervous(run, now + 3600)?.nervous, false, "today's candle does not count");
  assert.deepEqual(MX_RULES.map((m) => [m.key, m.calm]), [["ma_cross", false], ["ma_cross_wait", false], ["ma_cross_calm", true], ["ma_cross_4h", false], ["ma_cross_4h_calm", true]]);
});

test("the waiting cross: same as the old rule at the crossing, else the first turn within three candles", () => {
  let x = 7; const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647 - 0.5), c = [1000]; for (let i = 0; i < 9000; i++) c.push(c[i] + 6 * rnd());
  const b = mk(c), L = 3, A = (i: number, n: number) => c.slice(i - n + 1, i + 1).reduce((p, q) => p + q, 0) / n, z = (i: number) => Math.sign(A(i, 20) - A(i, 200)), w = (i: number, s: number) => (A(i, 200) - A(i - 20, 200)) * s > 0;
  let cross = -1, pend = false, late = 0, now = 0;   // straight from the research code, bar by bar
  for (let i = 225; i < c.length; i++) {
    if (z(i) !== z(i - 1)) { cross = i; pend = true; }
    const got = mxEntry(b.slice(i - 400 < 0 ? 0 : i - 400, i + 1), true, L), s = z(i); let want = false;
    if (pend && cross >= 0 && i - cross <= L && w(i, s)) { pend = false; const t = b.slice(i - 13, i + 1).reduce((p, q, k) => p + Math.max(q.high, c[i - 14 + k]) - Math.min(q.low, c[i - 14 + k]), 0) / 14; want = i === cross || (c[i] - c[cross]) * s <= t; }
    assert.equal(!!got, want, `bar ${i}`); if (got) { assert.equal(got.waited, i - cross); got.waited ? late++ : now++; }
    if (got && !got.waited) assert.ok(mxEntry(b.slice(Math.max(0, i - 400), i + 1)));
  }
  assert.ok(late > 0 && now > 5, `${late} ${now}`);
});
