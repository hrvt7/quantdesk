// Trading costs as on the planned live account: IC Markets (EU entity, Raw Spread, MT5), retail client under ESMA rules.
// Source: IC Markets spreads page (avg Raw spread; commission 3.5 USD per lot per side, forex and metals only).
// Swap rates are estimates until read from the MT5 symbol specification; update SWAP_YR when known.

export const BROKER = "IC Markets (Raw Spread, EU)";

type Spec = { spread: number; commSide: number; swapYr: number; maxLev: number };
export const SPEC: Record<string, Spec> = {
  //            spread in USD per unit · commission USD per unit per side · overnight financing per year (est.) · ESMA retail leverage
  BTC:  { spread: 12.0, commSide: 0,     swapYr: 0.20, maxLev: 2 },
  ETH:  { spread: 2.9,  commSide: 0,     swapYr: 0.20, maxLev: 2 },
  GOLD: { spread: 0.09, commSide: 0.035, swapYr: 0.05, maxLev: 20 },   // 1 lot = 100 oz → 3.5 USD / 100
  SILVER: { spread: 0.03, commSide: 0.0007, swapYr: 0.05, maxLev: 10 }, // XAGUSD, 1 lot = 5000 oz; ESMA 10× for commodities other than gold
  // forex (IC Raw: 3.5 USD per 100 000 per side; spreads are typical averages). JPY / CAD / CHF / MXN quotes: costs in quote currency
  GBPUSD: { spread: 0.00003, commSide: 0.000035, swapYr: 0.02, maxLev: 30 },
  USDJPY: { spread: 0.003, commSide: 0.0053, swapYr: 0.02, maxLev: 30 },
  AUDUSD: { spread: 0.00003, commSide: 0.000035, swapYr: 0.02, maxLev: 20 },
  USDCAD: { spread: 0.00004, commSide: 0.000048, swapYr: 0.02, maxLev: 30 },
  USDCHF: { spread: 0.00004, commSide: 0.000031, swapYr: 0.02, maxLev: 30 },
  NZDUSD: { spread: 0.00005, commSide: 0.000035, swapYr: 0.02, maxLev: 20 },
  USDMXN: { spread: 0.003, commSide: 0.0007, swapYr: 0.04, maxLev: 20 },
  EURJPY: { spread: 0.006, commSide: 0.0057, swapYr: 0.02, maxLev: 30 },
  GBPJPY: { spread: 0.012, commSide: 0.0068, swapYr: 0.02, maxLev: 30 },
  // US share CFDs: 0.02 USD per share per side commission, ~2 cent spread (estimate), ESMA 5×
  NVDA: { spread: 0.02, commSide: 0.02, swapYr: 0.06, maxLev: 5 },
  QQQ: { spread: 0.02, commSide: 0.02, swapYr: 0.06, maxLev: 5 },
  V:    { spread: 0.03, commSide: 0.02, swapYr: 0.06, maxLev: 5 },
  ANT:  { spread: 0.05, commSide: 0.02, swapYr: 0.06, maxLev: 5 },
  EURUSD: { spread: 0.00002, commSide: 0.000035, swapYr: 0.02, maxLev: 30 }, // 1 lot = 100 000 EUR → 3.5 USD / 100 000; ESMA 30× on major pairs
};
const DEF: Spec = { spread: 0, commSide: 0, swapYr: 0.05, maxLev: 5 };

/** Number of daily rollovers (22:00 UTC) between two times. */
export function rollovers(openS: number, closeS: number) {
  const roll = (t: number) => Math.floor((t - 22 * 3600) / 86400);
  return Math.max(0, roll(closeS) - roll(openS));
}

/** Round-trip cost in USD: spread + commission both sides + overnight financing for each rollover held. */
export function tradeCost(symbol: string, entry: number, qty: number, openS: number, closeS: number) {
  const s = SPEC[symbol] ?? DEF;
  const spread = s.spread * qty, comm = 2 * s.commSide * qty;
  const swap = (s.swapYr / 365) * entry * qty * rollovers(openS, closeS);
  return { total: spread + comm + swap, spread, comm, swap };
}

/** Max position size allowed by the broker's leverage for a given balance. */
export const maxQty = (symbol: string, balance: number, price: number) => (balance * (SPEC[symbol] ?? DEF).maxLev) / price;

/** Margin already tied up by open positions (notional / allowed leverage), as a broker counts it. */
export function usedMargin(open: { symbol: string; qty: number | string; entry: number | string; remaining?: number | string | null }[]) {
  return open.reduce((a, o) => a + (Number(o.qty) * Number(o.entry) * Number(o.remaining ?? 1)) / ((SPEC[o.symbol] ?? DEF).maxLev), 0);
}

/** Largest size the broker would still accept: the free margin (equity minus margin in use) times the leverage. */
export const freeQty = (symbol: string, balance: number, price: number, used: number) =>
  Math.max(0, ((balance - used) * (SPEC[symbol] ?? DEF).maxLev) / price);

/** Highest per-trade risk that still pays at this broker's leverage. With 2× on crypto, a tight-stop strategy
 *  above ~0.5 % runs out of margin and skips later signals (lab replay, Dec 20: 0.5 % +2 064 $, 1 % −222 $, 2 % −1 292 $);
 *  gold at 20× has room for the full risk. */
export const RISK_CAP: Record<string, number> = { BTC: 0.005, ETH: 0.005, GOLD: 0.02, SILVER: 0.02, EURUSD: 0.02, GBPUSD: 0.02, USDJPY: 0.02, AUDUSD: 0.02, USDCAD: 0.02, USDCHF: 0.02, NZDUSD: 0.02, USDMXN: 0.02, EURJPY: 0.02, GBPJPY: 0.02, NVDA: 0.01, V: 0.01, ANT: 0.01, QQQ: 0.01 };
export const riskFor = (symbol: string, wanted: number) => Math.min(wanted, RISK_CAP[symbol] ?? wanted);
