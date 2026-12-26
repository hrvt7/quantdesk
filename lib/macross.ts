// "Átlagkereszt, lassú vonallal" (Dec 25, Ádám's chart): 15m, bitcoin and six coins, LAB ONLY, a tenth of the usual lab risk.
// The 20-candle average crosses the 200-candle average AND the slow one already points that way over the last 20 candles: trade that way at the close.
// Stop 3 ATR14, no target; out at the next crossing. Test (research/2026-12-25/ma-cross-btc, K3): BTC 2018–2026 +0.29R, 945 trades, t 2.4 (needed 2.5); six coins
// +0.12R, 5563 trades; without the ten best trades BTC is negative, 20 losers in a row, 85R drawdown. NOT proven, never the robot. Review after 40 closed trades.
import type { Bar } from "./market";

export const MX = { key: "ma_cross", risk: 0.1, maxBars: 5000, exit: "az átlagok visszakereszteztek" };
/** The same crossing on 4h candles, EVERY one, whichever way the slow average points (Dec 25, Ádám's H4 chart). Test: BTC +1.77R, 158 trades, t 2.3; six coins +0.83R, 892 trades, t 3.3,
 *  6 of 6 positive, +0.46R since mid-2022, +0.09R without the twenty best. Lab only, a tenth of the risk. Review after 30 closed trades. */
export const MX4 = { key: "ma_cross_4h", risk: 0.1, maxBars: 1500, exit: MX.exit };
/** The 4h rule again, but no trade while the coin's market is nervous (Dec 26, Ádám: "nézzük meg a szűrőt a laborba"). Runs NEXT TO the unfiltered one, so the two can be compared.
 *  Test of eight filters on seven coins (research/2026-12-26/hamis-kereszt): kept +1.13R (782), thrown out -0.01R (204), t of the difference 3.0, 6 of 7 coins; found on the same data, so not proven. */
export const MX4C = { ...MX4, key: "ma_cross_4h_calm" };
/** The 15m rule that also waits (Dec 26, Ádám): when the slow average does not point that way at the crossing, it may still do so within three candles, if the price is
 *  no more than 1 ATR14 further by then. Runs NEXT TO the 15m rule. Test (research/2026-12-26/kereszt-idozites, D): BTC +0.30R against +0.22R, 1050 trades, t 2.6; the
 *  difference is 111 late trades and the six coins do not show it (+0.10R against +0.11R). Not proven. Review after 40 closed trades. */
export const MXL = { ...MX, key: "ma_cross_wait" };
/** The 15m rule without the nervous market (Dec 26), next to the unfiltered one. Test: BTC calm and middling days about +0.32R (597 trades), nervous -0.10R (271); not proven. Review after 40 closed trades. */
export const MXC = { ...MX, key: "ma_cross_calm" };
export const MX_RULES = [{ ...MX, tf: "15m", sec: 900, slow: true, calm: false, late: 0, id: "MX" }, { ...MXL, tf: "15m", sec: 900, slow: true, calm: false, late: 3, id: "MXL" }, { ...MXC, tf: "15m", sec: 900, slow: true, calm: true, late: 0, id: "MXC" }, { ...MX4, tf: "4h", sec: 14400, slow: false, calm: false, late: 0, id: "MX4" }, { ...MX4C, tf: "4h", sec: 14400, slow: false, calm: true, late: 0, id: "MX4C" }];
/** Is the market nervous? The daily ATR14 in per cent of price, at the last finished UTC day, sits in the top third of its last 365 days. null: too little history. */
export function mxNervous(day: Bar[], now: number): { nervous: boolean; pct: number; rank: number } | null {
  const d = day.filter((x) => x.time + 86400 <= now), v: number[] = [];
  for (let i = 14; i < d.length; i++) { let a = 0; for (let k = i - 13; k <= i; k++) a += Math.max(d[k].high, d[k - 1].close) - Math.min(d[k].low, d[k - 1].close); v.push(a / 14 / d[i].close); }
  const w = v.slice(-365); if (w.length < 250) return null;
  const x = w[w.length - 1], rank = w.filter((y) => y <= x).length / w.length;
  return { nervous: rank > 2 / 3, pct: 100 * x, rank };
}
/** The five coins that no other lab rule trades (the scalp route's own market list holds BTC and ETH). */
export const MX_COINS = [{ key: "BNB", bin: "BNBUSDT", d: 2 }, { key: "XRP", bin: "XRPUSDT", d: 4 }, { key: "LTC", bin: "LTCUSDT", d: 2 }, { key: "ADA", bin: "ADAUSDT", d: 5 }, { key: "SOL", bin: "SOLUSDT", d: 2 }];
export const MX_ALL = [{ key: "BTC", bin: "BTCUSDT", d: 1 }, { key: "ETH", bin: "ETHUSDT", d: 2 }, ...MX_COINS];

const avg = (b: Bar[], i: number, n: number) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += b[k].close; return s / n; };
const side = (b: Bar[], i: number) => Math.sign(avg(b, i, 20) - avg(b, i, 200));
/** Signal at the last closed candle; null without a fresh crossing or when the slow average points the other way. late: how many candles after the crossing the slow
 *  average may still turn that way (the first such candle only, and only while the price is within 1 ATR14 of the close at the crossing). waited: candles since the crossing. */
export function mxEntry(b: Bar[], slow = true, late = 0): { side: 1 | -1; entry: number; stop: number; waited: number } | null {
  const i = b.length - 1; if (i < 220 + late) return null;
  const s = side(b, i); if (!s) return null;
  let c = i; while (c > i - late && side(b, c - 1) === s) c--;
  if (side(b, c - 1) === s) return null;
  const with_ = (k: number) => (avg(b, k, 200) - avg(b, k - 20, 200)) * s > 0;
  if (slow) { if (!with_(i)) return null; for (let k = c; k < i; k++) if (with_(k)) return null; } else if (c < i) return null;
  let a = 0; for (let k = i - 13; k <= i; k++) a += Math.max(b[k].high, b[k - 1].close) - Math.min(b[k].low, b[k - 1].close);
  if (!(a > 0) || (b[i].close - b[c].close) * s > a / 14) return null;
  return { side: s as 1 | -1, entry: b[i].close, stop: b[i].close - (s * 3 * a) / 14, waited: i - c };
}
/** Have the averages crossed back on any candle after the entry candle? Looks back, so a missed run cannot lose the exit. */
export const mxExit = (b: Bar[], s: number, entryBar: number) => b.some((x, i) => i >= 199 && x.time > entryBar && side(b, i) === -s);
