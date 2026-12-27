// Quote-currency → USD conversion. A price move of 1.0 on USDJPY is one yen per unit, not one dollar: results, risk and notional
// of pairs not quoted in USD must be multiplied by this factor. Returns null when the rate is missing or stale; callers refuse
// to size or book with it instead of guessing.
export type Rates = Record<string, { rate: number; t: number }>;   // key "USDJPY": price of the pair, t: unix seconds of the bar
export const FX_MAX_AGE_S = (() => { const n = Number(process.env.FX_MAX_AGE_S); return Number.isFinite(n) && n > 0 ? n : 3 * 3600; })();
const USD_QUOTED = new Set(["GOLD", "SILVER", "BTC", "ETH", "XAUUSD", "XAGUSD", "BTCUSD", "ETHUSD", "BNB", "XRP", "LTC", "ADA", "SOL", "LINK", "DOGE", "AVAX", "NVDA", "V", "ANT", "QQQ"]);

/** Quote currency of a symbol, or null when it cannot be told. */
export function quoteCcy(symbol: string): string | null {
  if (USD_QUOTED.has(symbol)) return "USD";
  return /^[A-Z]{6}$/.test(symbol) ? symbol.slice(3) : null;
}

/** USD value of one unit of the symbol's quote currency. `price` is the symbol's own current price. */
export function quoteUsd(symbol: string, price: number, rates: Rates, nowS: number, maxAgeS: number = FX_MAX_AGE_S, quote: string | null = quoteCcy(symbol)): number | null {
  if (!quote) return null;
  if (quote === "USD") return 1;
  if (symbol === `USD${quote}`) return price > 0 ? 1 / price : null;       // the pair's own price is the rate
  const fresh = (k: string) => { const r = rates[k]; return r && r.rate > 0 && nowS - r.t <= maxAgeS && r.t <= nowS + 300 ? r.rate : null; };
  const direct = fresh(`USD${quote}`); if (direct) return 1 / direct;      // USDJPY known → 1 JPY = 1 / USDJPY dollars
  const inverse = fresh(`${quote}USD`); if (inverse) return inverse;       // GBPUSD known → 1 GBP = GBPUSD dollars
  return null;
}

/** Conversion switch. Trades opened before this moment were sized and booked without conversion and keep that booking until they
 *  close; trades opened from this moment are sized AND booked with it. Went live Dec 22, 2026, 17:45 Vienna.
 *  Trades opened earlier keep their old booking until they close, so nothing is ever half-converted. */
export const FX_CONV_FROM = Date.parse("2026-12-22T16:45:00Z");
export const convActive = (atMs: number = Date.now()) => atMs >= FX_CONV_FROM;
