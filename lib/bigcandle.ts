// "Nagy gyertya, négyórás" (Dec 27, found while measuring Ádám's CHoCH idea; he said: put it in): ten coins, LAB ONLY, a tenth of the usual lab risk.
// A 4h candle whose body is larger than 1.6 ATR14: trade its way at the close, stop 2 ATR, target twice that, at most 200 candles, one trade per coin.
// Test (research/2026-12-27/bos-szam/MIND.txt), 0.1 % a round trip (0.07 % on BTC and ETH since 2020): 2018 to 2026 +0.18R, 3167 trades, t 4.0, 10 of 10 coins and 9 of 9 years positive,
// +0.13 to +0.15R on candles shifted by 1 to 3 hours; it fades: +0.09R since 2023, zero in 2026. Found while looking for something else: NOT proven. Review after 60 closed trades.
import type { Bar } from "./market"; import { MX_ALL } from "./macross";

export const BIG = { key: "big_candle", risk: 0.1, body: 1.6, stop: 2, target: 2, maxBars: 201 };
export const BIG_EXTRA = [{ key: "LINK", bin: "LINKUSDT", d: 3 }, { key: "DOGE", bin: "DOGEUSDT", d: 5 }, { key: "AVAX", bin: "AVAXUSDT", d: 3 }];
export const BIG_ALL = [...MX_ALL, ...BIG_EXTRA];
/** Signal at the last closed candle. The average range is smoothed as in the test (1/14 of each new candle) and includes the signal candle, so give it a few hundred. */
export function bigEntry(b: Bar[]): { side: 1 | -1; entry: number; stop: number; target: number; body: number } | null {
  if (b.length < 200) return null; let a = b[0].high - b[0].low;
  for (let i = 1; i < b.length; i++) a += (Math.max(b[i].high - b[i].low, Math.abs(b[i].high - b[i - 1].close), Math.abs(b[i].low - b[i - 1].close)) - a) / 14;
  const x = b[b.length - 1], body = (x.close - x.open) / a; if (!(a > 0) || Math.abs(body) <= BIG.body) return null;
  const s = body > 0 ? 1 : -1; return { side: s, entry: x.close, stop: x.close - s * BIG.stop * a, target: x.close + s * BIG.stop * BIG.target * a, body: Math.abs(body) };
}
