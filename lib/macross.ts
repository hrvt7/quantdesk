// "Átlagkereszt, lassú vonallal" (Dec 25, Ádám's chart): 15m, bitcoin and six coins, LAB ONLY, a tenth of the usual lab risk.
// The 20-candle average crosses the 200-candle average AND the slow one already points that way over the last 20 candles: trade that way at the close.
// Stop 3 ATR14, no target; out at the next crossing. Test (research/2026-12-25/ma-cross-btc, K3): BTC 2018–2026 +0.29R, 945 trades, t 2.4 (needed 2.5); six coins
// +0.12R, 5563 trades; without the ten best trades BTC is negative, 20 losers in a row, 85R drawdown. NOT proven, never the robot. Review after 40 closed trades.
import type { Bar } from "./market";

export const MX = { key: "ma_cross", risk: 0.1, maxBars: 5000, exit: "az átlagok visszakereszteztek" };
/** The same crossing on 4h candles, EVERY one, whichever way the slow average points (Dec 25, Ádám's H4 chart). Test: BTC +1.77R, 158 trades, t 2.3; six coins +0.83R, 892 trades, t 3.3,
 *  6 of 6 positive, +0.46R since mid-2022, +0.09R without the twenty best. Lab only, a tenth of the risk. Review after 30 closed trades. */
export const MX4 = { key: "ma_cross_4h", risk: 0.1, maxBars: 1500, exit: MX.exit };
export const MX_RULES = [{ ...MX, tf: "15m", sec: 900, slow: true, id: "MX" }, { ...MX4, tf: "4h", sec: 14400, slow: false, id: "MX4" }];
/** The five coins that no other lab rule trades (the scalp route's own market list holds BTC and ETH). */
export const MX_COINS = [{ key: "BNB", bin: "BNBUSDT", d: 2 }, { key: "XRP", bin: "XRPUSDT", d: 4 }, { key: "LTC", bin: "LTCUSDT", d: 2 }, { key: "ADA", bin: "ADAUSDT", d: 5 }, { key: "SOL", bin: "SOLUSDT", d: 2 }];
export const MX_ALL = [{ key: "BTC", bin: "BTCUSDT", d: 1 }, { key: "ETH", bin: "ETHUSDT", d: 2 }, ...MX_COINS];

const avg = (b: Bar[], i: number, n: number) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += b[k].close; return s / n; };
const side = (b: Bar[], i: number) => Math.sign(avg(b, i, 20) - avg(b, i, 200));
/** Signal at the last closed candle; null without a fresh crossing or when the slow average points the other way. */
export function mxEntry(b: Bar[], slow = true): { side: 1 | -1; entry: number; stop: number } | null {
  const i = b.length - 1; if (i < 220) return null;
  const s = side(b, i); if (!s || s === side(b, i - 1) || (slow && (avg(b, i, 200) - avg(b, i - 20, 200)) * s <= 0)) return null;
  let a = 0; for (let k = i - 13; k <= i; k++) a += Math.max(b[k].high, b[k - 1].close) - Math.min(b[k].low, b[k - 1].close);
  return a > 0 ? { side: s as 1 | -1, entry: b[i].close, stop: b[i].close - (s * 3 * a) / 14 } : null;
}
/** Have the averages crossed back on any candle after the entry candle? Looks back, so a missed run cannot lose the exit. */
export const mxExit = (b: Bar[], s: number, entryBar: number) => b.some((x, i) => i >= 199 && x.time > entryBar && side(b, i) === -s);
