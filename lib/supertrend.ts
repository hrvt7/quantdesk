// Supertrend on gold 1h, long only, above the 200-day average (Dec 25, Ádám): lab only, a tenth of the usual lab risk.
// Backtest (research/2026-12-25/new-signals): 2022–2026 +0.25R (216), 2015–2022 +0.06R (269). Found afterwards and mostly gold's own rise: NOT proven. Review after 40 closed trades.
// As tested there is no stop inside a candle: the way out is the hourly close that turns the line down.
import { marketOpen } from "./hours";
import type { Bar } from "./market";
import { berlinMin } from "./scalp";

export const ST = { key: "supertrend", risk: 0.1, maxBars: 1500, exit: "Supertrend-fordulat" };
export const goldBars = (b: Bar[]) => b.filter((x) => marketOpen("GOLD", x.time + 1800));
/** Direction and line at every closed candle: Supertrend(10, 3) with a simple average of the true range. */
export function supertrend(b: Bar[], n = 10, k = 3): { dir: number; line: number }[] {
  const tr = b.map((x, i) => (i ? Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)) : x.high - x.low)), out: { dir: number; line: number }[] = []; let up = NaN, lo = NaN, d = 1, sum = 0;
  for (let i = 0; i < b.length; i++) {
    sum += tr[i] - (i >= n ? tr[i - n] : 0); if (i < n - 1) { out.push({ dir: 0, line: NaN }); continue; }
    const mid = (b[i].high + b[i].low) / 2, bu = mid + (k * sum) / n, bl = mid - (k * sum) / n;
    if (Number.isNaN(up)) { up = bu; lo = bl; } else { const c1 = b[i - 1].close; up = bu < up || c1 > up ? bu : up; lo = bl > lo || c1 < lo ? bl : lo; if (d > 0 && b[i].close < lo) d = -1; else if (d < 0 && b[i].close > up) d = 1; }
    out.push({ dir: d, line: d > 0 ? lo : up });
  }
  return out;
}
/** Did the last finished day (UTC, no Saturdays) before unix second t close above its 200-day average? null: not enough history. */
export function above200(days: Bar[], t: number): boolean | null {
  const today = Math.floor(t / 86400) * 86400, c = days.filter((x) => x.time < today && new Date(x.time * 1000).getUTCDay() !== 6).slice(-200).map((x) => x.close);
  return c.length < 200 ? null : c[199] > c.reduce((a, x) => a + x, 0) / 200;
}
/** h1: closed hourly candles without weekend quotes. The state at the last close, and the entry if the line has just turned up. */
export function stNow(h1: Bar[]): { dir: number; line: number; entry: { price: number; stop: number } | null } | null {
  if (h1.length < 300) return null; const s = supertrend(h1), i = s.length - 1, m = berlinMin(h1[i].time + 3600), p = h1[i].close, ok = s[i].dir > 0 && s[i - 1].dir < 0 && m >= 480 && m < 1320 && p - s[i].line > 0.0003 * p;
  return { ...s[i], entry: ok ? { price: p, stop: s[i].line } : null };
}
