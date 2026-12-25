// "Bitcoin 20 napos kitörés" (Dec 25, Ádám): BTC 4h, lab only, a tenth of the usual lab risk. A close beyond the 20-day high (low), in the direction of the
// 200-day average; stop 3 ATR14; out at the first 4h close beyond the opposite 10-day extreme. No target: winners run.
// Backtest (research/2026-12-25/btc-strategy): 2017–2026 +1.22R, 69 trades, t 2.65; 69 instead of 100 trades, so a candidate, NOT proven. Review after 20 closed trades and once a year.
import type { Bar } from "./market";

/** Same rule, only the buys the filter leaves out: a new 20-day high while the price is still BELOW the 200-day average (research/2026-12-25/btc-no-filter: +1.87R, 31 trades, t 1.5,
 *  three trades carry it all). Lab only, a tenth of the risk; not in the FTMO robot. Review after 20 closed trades. */
export const B20LOW = { key: "btc_break20_low", risk: 0.1 };
export const B20 = { key: "btc_break20", risk: 0.1, maxBars: 1500, exit: "10 napos szélső átlépve" };
const hi = (b: Bar[], a: number, z: number) => { let v = -Infinity; for (let i = a; i < z; i++) v = Math.max(v, b[i].high); return v; }, lo = (b: Bar[], a: number, z: number) => { let v = Infinity; for (let i = a; i < z; i++) v = Math.min(v, b[i].low); return v; };
/** Side of the 200-day average at the last finished UTC day before t: 1, -1 or 0; null when there is not enough history. */
export function side200(days: Bar[], t: number): number | null {
  const today = Math.floor(t / 86400) * 86400, c = days.filter((x) => x.time < today).slice(-200).map((x) => x.close);
  return c.length < 200 ? null : Math.sign(c[199] - c.reduce((a, x) => a + x, 0) / 200);
}
/** Signal at the last closed 4h candle. below: only buys, only under the 200-day average. */
export function b20Entry(b: Bar[], days: Bar[], below = false): { side: 1 | -1; entry: number; stop: number; level: number } | null {
  const i = b.length - 1; if (i < 122) return null; const c = b[i].close, p = b[i - 1].close, H = hi(b, i - 120, i), L = lo(b, i - 120, i), t = side200(days, b[i].time);
  const s = c > H && p <= hi(b, i - 121, i - 1) && t === (below ? -1 : 1) ? 1 : !below && c < L && p >= lo(b, i - 121, i - 1) && t === -1 ? -1 : 0; if (!s) return null;
  let A = 0; for (let k = i - 13; k <= i; k++) A += Math.max(b[k].high, b[k - 1].close) - Math.min(b[k].low, b[k - 1].close);
  const d = (3 * A) / 14; return d > 0.003 * c ? { side: s, entry: c, stop: c - s * d, level: s > 0 ? H : L } : null;
}
/** Has any 4h candle after the entry candle closed beyond the opposite 10-day extreme? Looks back, so a missed run cannot lose the exit. */
export function b20Exit(b: Bar[], side: number, entryBar: number): boolean {
  return b.some((x, j) => x.time > entryBar && j >= 60 && (side > 0 ? x.close < lo(b, j - 60, j) : x.close > hi(b, j - 60, j)));
}
