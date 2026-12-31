import type { Bar } from "./market";
// Five signs of a turn on closed 15m candles (Dec 31, Ádám: "több mindent nézzen útközben"), used twice:
// - the early entry of the two-shift rule (lib/ketvaltas.ts): four of the five together; research/2026-12-31/korai-fordulo, +0.11R, 614 trades, t 1.8, not proven
// - a warning on an open signal that turns back after half of the way to the target; research/2026-12-31/fordulo-figyelmeztetes: all five together, on 559 warned trades
//   leaving there was worth the same as holding (41–42 % still reached the target), so it is a warning, not an order to close.
export const ema20 = (c: number[]) => { const k = 2 / 21; let e = c[0]; return c.map((x) => (e = e + k * (x - e))); };
/** Index of the last swing high (2 candles each side) that is confirmed at each candle, or -1. h: highs, or negated lows. */
export const swings = (h: number[]) => { let c = -1; return h.map((_, j) => { const p = j - 2; if (p >= 2 && h[p] >= Math.max(h[p - 2], h[p - 1], h[p + 1], h[p + 2])) c = p; return c; }); };
/** How many signs of a turn UP stand at candle i. b: 15m candles (negate the prices for a turn down), e: ema20 of the closes, sw: swings of the highs, quarter: the price of a quarter retraced. */
export function signs(b: Bar[], i: number, e: number[], sw: number[], quarter: number): number {
  if (i < 8) return 0; const c = b[i].close, top = (f: number, t: number) => { let m = -Infinity; for (let k = f; k <= t; k++) m = Math.max(m, b[k].high); return m; }, q = Math.round(b[i].time / 900) % 4 === 3;
  return Number(sw[i] >= 0 && c > b[sw[i]].high) + Number(c > top(i - 4, i - 1)) + Number(q && c > top(i - 7, i - 4)) + Number(c > e[i]) + Number(c >= quarter);
}
export const flip = <T extends Bar>(b: T[]): T[] => b.map((x) => ({ ...x, open: -x.open, high: -x.low, low: -x.high, close: -x.close }));
/** The last closed candle turned against an open trade that had made at least half of the way to its target. Gives the best price, else null. */
export function turnedBack(b: Bar[], t: { side: 1 | -1; entry: number; stop: number; target: number; from: number }): { best: number; close: number } | null {
  const n = b.length - 1, a = b.findIndex((x) => x.time >= t.from); if (a < 0 || n - a < 4 || n < 60) return null;
  const x = t.side > 0 ? flip(b) : b, s = -t.side; let best = Infinity; for (let i = a; i <= n; i++) best = Math.min(best, x[i].low);   // seen as a turn up against us
  const en = s * t.entry, st = s * t.stop, tg = s * t.target; if (!(st > en && tg < en) || en - best < 0.5 * (en - tg)) return null;
  return signs(x, n, ema20(x.map((q) => q.close)), swings(x.map((q) => q.high)), best + 0.25 * (st - best)) === 5 ? { best: s * best, close: b[n].close } : null;
}
