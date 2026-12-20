// Market regime: is the market trending or ranging right now? ADX(14) measures trend strength,
// the EMA 50 slope gives the direction. Mean-reversion strategies only take trades in ranges,
// trend strategies only in trends (on the "as if live" accounts; the lab keeps trading everything and records the regime).
import type { Bar } from "./market";
import type { ScalpKey } from "./scalp";

export type Regime = "trend_fel" | "trend_le" | "oldalazás" | "átmeneti";
export const REGIME_HU: Record<Regime, string> = { trend_fel: "emelkedő trend", trend_le: "csökkenő trend", oldalazás: "oldalazás", átmeneti: "átmeneti" };

export const MEAN_REVERSION = new Set<ScalpKey>(["vwap_revert", "bb_fade", "rsi2"]);
export const TREND = new Set<ScalpKey>(["ema_cross", "momentum", "donchian", "fib_pullback", "ema_pullback", "turtle55", "macd_cross", "inside_bar"]);

/** ADX(14), Wilder smoothing, for every bar (NaN until warmed up). */
export function adxSeries(b: Bar[], n = 14) {
  const out = new Array(b.length).fill(NaN);
  let tr = 0, pdm = 0, mdm = 0, adx = 0;
  const dx: number[] = [];
  for (let i = 1; i < b.length; i++) {
    const up = b[i].high - b[i - 1].high, dn = b[i - 1].low - b[i].low;
    const t = Math.max(b[i].high - b[i].low, Math.abs(b[i].high - b[i - 1].close), Math.abs(b[i].low - b[i - 1].close));
    const p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0;
    if (i <= n) { tr += t; pdm += p; mdm += m; } else { tr = tr - tr / n + t; pdm = pdm - pdm / n + p; mdm = mdm - mdm / n + m; }
    if (i < n) continue;
    const pdi = tr ? (100 * pdm) / tr : 0, mdi = tr ? (100 * mdm) / tr : 0;
    const d = pdi + mdi ? (100 * Math.abs(pdi - mdi)) / (pdi + mdi) : 0;
    dx.push(d);
    if (dx.length === n) adx = dx.reduce((a, x) => a + x, 0) / n;
    else if (dx.length > n) adx = (adx * (n - 1) + d) / n;
    if (dx.length >= n) out[i] = adx;
  }
  return out;
}

export function regimeSeries(b: Bar[]): Regime[] {
  const a = adxSeries(b), k = 2 / 51;
  const ema: number[] = [];
  b.forEach((x, i) => ema.push(i ? ema[i - 1] + k * (x.close - ema[i - 1]) : x.close));
  return b.map((_, i) => {
    if (!Number.isFinite(a[i]) || i < 10) return "átmeneti";
    const slope = (ema[i] - ema[i - 10]) / ema[i - 10];
    if (a[i] >= 25) return slope >= 0 ? "trend_fel" : "trend_le";
    if (a[i] < 20) return "oldalazás";
    return "átmeneti";
  });
}

/** Does this strategy fit the regime? Transitional bars allow both. */
export function fits(k: ScalpKey, r: Regime) {
  if (r === "átmeneti") return true;
  if (MEAN_REVERSION.has(k)) return r === "oldalazás";
  return r !== "oldalazás";
}
