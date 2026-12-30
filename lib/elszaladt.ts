// "Elszaladt ár": after a fresh cross of the 20 and 50 EMA, the first candle that closes more than four ATR away from the 20 EMA, in the direction of the cross. Gold, 15m and 1h.
// Found as the "mistake" of an Instagram pullback system (research/2026-12-30/ema-20-50-balra): 15m +0.16R / 540 trades (t 2.5), 1h +0.23R / 215 (t 2.8), 2009–2026, both halves positive.
// Under the bar of t 3 and only a comparison cell there: a candidate, NOT proven. Lab only, a tenth of the risk, 8:00–22:00 Vienna.
import type { Bar } from "./market";

export const CHASE = { key: "ema_chase", name: "Elszaladt ár (20/50)", risk: 0.1, atr: 4, need: 900, hours: 72 };
const ema = (c: number[], n: number) => { const o: number[] = []; for (let i = 0; i < c.length; i++) o.push(i ? o[i - 1] + ((c[i] - o[i - 1]) * 2) / (n + 1) : c[0]); return o; };
export type Chase = { side: 1 | -1; entry: number; stop: number; target: number; cross: number };
/** The signal of the last closed candle, or null. One per cross. Oldest first, weekend quotes left out. */
export function emaChase(b: Bar[]): Chase | null {
  const n = b.length; if (n < 300) return null;
  const c = b.map((x) => x.close), f = ema(c, 20), g = ema(c, 50), tr = b.map((x, i) => { const p = i ? c[i - 1] : c[0]; return Math.max(x.high, p) - Math.min(x.low, p); });
  const last = n - 1, side = f[last] > g[last] ? 1 : f[last] < g[last] ? -1 : 0; if (!side) return null;
  let x = last; while (x > 0 && (f[x] - g[x]) * side > 0) x--; x++;                       // the candle of the cross
  if (x < 100) return null;                                                                 // the cross is older than the data
  const atr = (i: number) => { let s = 0; for (let k = i - 13; k <= i; k++) s += tr[k]; return s / 14; };
  for (let i = x + 1; i <= last; i++) if ((c[i] - f[i]) * side > CHASE.atr * atr(i)) {
    if (i < last) return null;                                                              // this cross has had its signal
    const k = CHASE.atr * atr(i); return { side: side as 1 | -1, entry: c[i], stop: c[i] - side * k, target: c[i] + side * 3 * k, cross: b[x].time };
  }
  return null;
}
