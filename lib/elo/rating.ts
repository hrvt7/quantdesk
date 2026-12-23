// A technical gauge like the well-known ones: how many common indicators point up, down or nowhere on this timeframe. It describes the chart; it is not a signal of ours.
import { emaLine, macd, rsi } from "../indicators";
import type { Bar } from "../market";
import { sma } from "../patterns";
export type Count = { up: number; flat: number; down: number; score: number };
export type Rating = { all: Count; ma: Count; osc: Count; label: string };
const count = (v: number[]): Count => ({ up: v.filter((x) => x > 0).length, flat: v.filter((x) => !x).length, down: v.filter((x) => x < 0).length, score: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 });
export const labelOf = (s: number) => (s > 0.5 ? "Strong bullish" : s > 0.1 ? "Bullish" : s >= -0.1 ? "Neutral" : s >= -0.5 ? "Bearish" : "Strong bearish");
/** b: closed candles, oldest first. */
export function rate(b: Bar[]): Rating | null {
  const i = b.length - 1; if (i < 210) return null; const c = b.map((x) => x.close), px = c[i], side = (a: number | null | undefined, z: number) => (a == null ? 0 : Math.sign(z - a));
  const ma = [10, 20, 30, 50, 100, 200].flatMap((n) => [side(emaLine(c, n)[i], px), side(sma(c, n)[i], px)]);
  const hl = (e: number, n: number) => { const w = b.slice(e - n + 1, e + 1); return [Math.max(...w.map((x) => x.high)), Math.min(...w.map((x) => x.low))]; }, k = (e: number, n: number) => { const [h, l] = hl(e, n); return h > l ? ((c[e] - l) / (h - l)) * 100 : 50; };
  const R = rsi(c), r = R[i] ?? 50, r1 = R[i - 1] ?? 50, M = macd(c), st = (k(i, 14) + k(i - 1, 14) + k(i - 2, 14)) / 3, st1 = (k(i - 1, 14) + k(i - 2, 14) + k(i - 3, 14)) / 3;
  const cci = (e: number) => { const t = b.slice(e - 19, e + 1).map((x) => (x.high + x.low + x.close) / 3), m = t.reduce((a, q) => a + q, 0) / 20, d = t.reduce((a, q) => a + Math.abs(q - m), 0) / 20; return d ? (t[19] - m) / (0.015 * d) : 0; }, mid = b.map((x) => (x.high + x.low) / 2), S5 = sma(mid, 5), S34 = sma(mid, 34), ao = (e: number) => (S5[e] ?? 0) - (S34[e] ?? 0), mom = (e: number) => c[e] - c[e - 10];
  const edge = (v: number, v1: number, lo: number, hi: number) => (v < lo && v > v1 ? 1 : v > hi && v < v1 ? -1 : 0);
  const osc = [edge(r, r1, 30, 70), edge(st, st1, 20, 80), edge(cci(i), cci(i - 1), -100, 100), edge(k(i, 14), k(i - 1, 14), 20, 80), Math.sign((M.line[i] ?? 0) - (M.signal[i] ?? 0)), Math.sign(mom(i) - mom(i - 1)), ao(i) > 0 && ao(i) > ao(i - 1) ? 1 : ao(i) < 0 && ao(i) < ao(i - 1) ? -1 : 0];
  const A = count(ma), O = count(osc), all = { up: A.up + O.up, flat: A.flat + O.flat, down: A.down + O.down, score: (A.score + O.score) / 2 }; return { all, ma: A, osc: O, label: labelOf(all.score) };
}
