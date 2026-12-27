// "Órás sávkitörés, három zárással" (Dec 27, Ádám: the break has to hold for three closes and the bigger trend has to point the same way): gold 1h, LAB ONLY, a tenth of the usual lab risk.
// The level is the high of the last 120 hours when it is a finished swing; price pokes through it and three hours in a row close beyond; the 20-candle average is on the same side of the
// 50-candle one on both the hourly and the 4h chart. Entry at the third close, 8-22 Vienna, stop one ATR behind the level, target twice the risk, at most 48 hours. Sells mirrored.
// Test (research/2026-12-27/kitores-vonalak/live.txt), 0.40 dollars a round trip, 2009 to 2026: +0.09R, 401 trades, t 1.4, first half -0.05R, second +0.23R: NOT proven. About two a month; review after 20 closed trades.
import type { Bar } from "./market";

export const BK3 = { key: "break_three", risk: 0.1, look: 120, target: 2, maxBars: 48 };
const mean = (c: number[], n: number) => { let s = 0; for (let i = c.length - n; i < c.length; i++) s += c[i]; return s / n; }, dir = (c: number[]) => (c.length < 50 ? 0 : Math.sign(mean(c, 20) - mean(c, 50)));
/** 1 when the fast average is above the slow one on both the hourly and the 4h chart, -1 when below on both, else 0. h1: closed hourly candles; only finished 4h candles count. */
export function bigTwo(h1: Bar[]): number {
  const end = h1[h1.length - 1].time + 3600, fm = new Map<number, number>(); for (const x of h1) { const t = Math.floor(x.time / 14400) * 14400; if (t + 14400 <= end) fm.set(t, x.close); }
  const a = dir(h1.map((x) => x.close)), b = dir([...fm.values()]); return a === b ? a : 0;
}
/** Signal at the last closed candle: it is the third close in a row beyond the level. Give it closed candles without weekend quotes, 500 or more. */
export function breakThree(h1: Bar[]): { side: 1 | -1; entry: number; stop: number; target: number; level: number } | null {
  const N = BK3.look, n = h1.length, e = n - 3; if (n < N + 250) return null; const s = bigTwo(h1) as 1 | -1 | 0; if (!s) return null;
  const h = h1.map((x) => (s > 0 ? x.high : -x.low)), l = h1.map((x) => (s > 0 ? x.low : -x.high)), c = h1.map((x) => x.close * s), atr = [h[0] - l[0]];
  for (let i = 1; i < n; i++) atr.push(atr[i - 1] + (Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])) - atr[i - 1]) / 14);
  let last = -99, lv = 0, ok = false;
  for (let i = N + 20; i <= e; i++) {   // a poke within ten candles of the previous one belongs to it
    let j = i - N; for (let q = j + 1; q < i; q++) if (h[q] > h[j]) j = q;
    ok = false; if (h[i] <= h[j] || i - last < 10) continue; last = i; lv = h[j];
    ok = j <= i - 4 && j >= 3 && h[j] >= h[j - 1] && h[j] >= h[j - 2] && h[j] >= h[j - 3] && h[j] > h[j + 1] && h[j] > h[j + 2] && h[j] > h[j + 3];
  }
  if (!ok || !(c[e] > lv && c[e + 1] > lv && c[e + 2] > lv)) return null;
  const x = c[n - 1], st = lv - atr[e - 1], k = x - st; return { side: s, entry: x * s, stop: st * s, target: (x + BK3.target * k) * s, level: lv * s };
}
