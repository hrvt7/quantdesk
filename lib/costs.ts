// Trading costs as on the planned live account: IC Markets (EU entity, Raw Spread, MT5), retail client under ESMA rules.
// Commission 3.5 USD per lot per side, forex and metals only. Slippage: slipCost, on trades opened from Dec 22, 2026, 18:15 Vienna.

export const BROKER = "IC Markets (Raw Spread, EU)";

type Spec = { spread: number; commSide: number; swapL: number; swapS: number; maxLev: number; fx?: boolean };
// spread: USD per unit · commSide: USD per unit per side · swapL / swapS: financing per night as a fraction of the position value
// (negative = charged, positive = credited) for long / short · maxLev: ESMA retail leverage · fx: triple swap on Wednesday (others: Friday).
// Dec 22: measured values instead of estimates. Spreads: icmarkets.eu Raw averages, EUR/USD and gold from compareforexbrokers' live
// recording (Nov 30 – Dec 11, 2026), crypto and silver 24 h averages from ibfxw.com (Dec 21). Swaps: USD per lot per night on the same
// page (Dec 21), agreeing with the points on icmarkets.eu, divided by the lot's value that day. Crypto: −20 % a year long, 0 short.
const lot = (usd: number, value: number) => usd / value;
export const SPEC: Record<string, Spec> = {
  BTC:    { spread: 12.05,   commSide: 0,        swapL: -0.2 / 360, swapS: 0, maxLev: 2 },
  ETH:    { spread: 2.9,     commSide: 0,        swapL: -0.2 / 360, swapS: 0, maxLev: 2 },
  GOLD:   { spread: 0.085,   commSide: 0.035,    swapL: lot(-52, 363070), swapS: lot(35.69, 363070), maxLev: 20, fx: true },     // 1 lot = 100 oz
  SILVER: { spread: 0.0114,  commSide: 0.0007,   swapL: lot(-6, 208250), swapS: lot(3.73, 208250), maxLev: 10, fx: true },       // 1 lot = 5000 oz
  // forex: 3.5 USD per 100 000 per side; JPY / CAD / CHF / MXN quotes: costs in quote currency
  EURUSD: { spread: 0.000012, commSide: 0.000035, swapL: lot(-7.39, 106960), swapS: lot(0.81, 106960), maxLev: 30, fx: true },
  GBPUSD: { spread: 0.000026, commSide: 0.000035, swapL: lot(-4.82, 127609), swapS: lot(-3.22, 127609), maxLev: 30, fx: true },
  USDJPY: { spread: 0.0022,   commSide: 0.0053,   swapL: lot(5.28, 100000), swapS: lot(-10.77, 100000), maxLev: 30, fx: true },
  AUDUSD: { spread: 0.00001,  commSide: 0.000035, swapL: lot(0.58, 64850), swapS: lot(-1.73, 64850), maxLev: 20, fx: true },
  USDCAD: { spread: 0.000023, commSide: 0.000048, swapL: lot(2.4, 100000), swapS: lot(-7.79, 100000), maxLev: 30, fx: true },
  USDCHF: { spread: 0.000034, commSide: 0.000031, swapL: lot(8.32, 100000), swapS: lot(-16.6, 100000), maxLev: 30, fx: true },
  NZDUSD: { spread: 0.000045, commSide: 0.000035, swapL: lot(-4.08, 53586), swapS: lot(0.15, 53586), maxLev: 20, fx: true },
  USDMXN: { spread: 0.0023,   commSide: 0.0007,   swapL: lot(-10.48, 100000), swapS: lot(1.2, 100000), maxLev: 20, fx: true },
  EURJPY: { spread: 0.0031,   commSide: 0.0057,   swapL: lot(2.86, 106960), swapS: lot(-6.56, 106960), maxLev: 30, fx: true },
  GBPJPY: { spread: 0.0065,   commSide: 0.0068,   swapL: lot(6.06, 127609), swapS: lot(-12.99, 127609), maxLev: 30, fx: true },
  // US share CFDs: 0.02 USD per share per side; spread and financing are still estimates (no published figures), charged on both sides
  NVDA: { spread: 0.02, commSide: 0.02, swapL: -0.06 / 360, swapS: -0.06 / 360, maxLev: 5 },
  QQQ:  { spread: 0.02, commSide: 0.02, swapL: -0.06 / 360, swapS: -0.06 / 360, maxLev: 5 },
  V:    { spread: 0.03, commSide: 0.02, swapL: -0.06 / 360, swapS: -0.06 / 360, maxLev: 5 },
  ANT:  { spread: 0.05, commSide: 0.02, swapL: -0.06 / 360, swapS: -0.06 / 360, maxLev: 5 },
};
// lab-only coins (Dec 25): priced as on an exchange, 0.1 % a round trip (a third as spread, the rest as slippage), as in the test; NOT the CFD broker's price
const COIN = new Set(["BNB", "XRP", "LTC", "ADA", "SOL", "LINK", "DOGE", "AVAX"]);
const specAt = (symbol: string, price: number): Spec => (COIN.has(symbol) ? { spread: price / 3000, commSide: 0, swapL: 0, swapS: 0, maxLev: 2 } : SPEC[symbol] ?? DEF);
const DEF: Spec = { spread: 0, commSide: 0, swapL: -0.05 / 360, swapS: -0.05 / 360, maxLev: 5 };

const NYF = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", hourCycle: "h23" });
/** Nights charged between two times: one per 17:00 New York rollover, three on Wednesday (forex, metals) or Friday (crypto, shares), none at weekends. */
export function rollovers(openS: number, closeS: number, fx = true) {
  let n = 0;
  for (let t = Math.floor(openS / 3600) * 3600 + 3600; t <= closeS; t += 3600) {
    const h = (t / 3600) % 24; if (h !== 21 && h !== 22) continue;            // 17:00 New York is 21:00 or 22:00 UTC
    const p = NYF.formatToParts(new Date(t * 1000)), g = (k: string) => p.find((x) => x.type === k)?.value ?? "";
    if (g("hour") !== "17") continue;
    const d = g("weekday"); n += d === "Sat" || d === "Sun" ? 0 : d === (fx ? "Wed" : "Fri") ? 3 : 1;
  }
  return n;
}

/** Round-trip cost in USD: spread + commission both sides + overnight financing by direction (a credit lowers the cost). openS is the real opening time. */
export function tradeCost(symbol: string, entry: number, qty: number, openS: number, closeS: number, side: number, venue: "ic" | "alpaca" = "ic") {
  const s = specAt(symbol, entry);
  if (venue === "alpaca") {   // no commission on shares, 0.25 % taker fee per side on crypto; the fill price already holds the entry half of the spread
    const comm = symbol === "BTC" || symbol === "ETH" ? 2 * 0.0025 * entry * qty : 0, spread = comm ? 0 : (s.spread / 2) * qty;
    return { total: spread + comm, spread, comm, swap: 0 };
  }
  const spread = s.spread * qty, comm = 2 * s.commSide * qty;
  const swap = -(side > 0 ? s.swapL : s.swapS) * entry * qty * rollovers(openS, closeS, !!s.fx);
  return { total: spread + comm + swap, spread, comm, swap };
}

/** Slippage per market fill (entry, stop, time or rule exit) as a share of the price. ESTIMATES until the live account gives real fills:
 *  0.003 % on metals and forex, 0.02 % on shares, 0.05 % on ANT (8 Alpaca demo entries on Dec 21: V ~0.01 %, NVDA 0.02 %, ANT ~0.15 %),
 *  and never less than one average spread. A target is a limit order, so it does not slip. */
const SLIP: Record<string, number> = { NVDA: 0.0002, QQQ: 0.0002, V: 0.0002, ANT: 0.0005 };
/** fills: market fills counted by size, 1 = entry only, 2 = entry and the whole exit. In the quote currency, like tradeCost. */
// Crypto (Jan 1, 2027 audit): 0.01 % per fill and no spread floor. A whole extra spread per fill made an Ethereum trade cost 0.49 % of the price, three times its measured spread,
// and 216 lab trades lost 0.97R on average with it against 0.04R without any cost. Still an estimate.
const CRYPTO_SLIP = new Set(["BTC", "ETH"]);
export const slipCost = (symbol: string, entry: number, qty: number, fills: number) => (CRYPTO_SLIP.has(symbol) ? 0.0001 * entry : Math.max(specAt(symbol, entry).spread, (SLIP[symbol] ?? 0.00003) * entry)) * qty * fills;

/** What a trade is expected to cost (spread, commission, slippage in and out) as a share of what it risks, known before it opens. */
export const costShare = (symbol: string, entry: number, stop: number) => { const s = specAt(symbol, entry), d = Math.abs(entry - stop); return d > 0 ? (s.spread + 2 * s.commSide + slipCost(symbol, entry, 1, 2)) / d : 1; };
/** The lab's cost filter (research/2026-12-24/cost-filter/RULES.md): counted beside the lab, which keeps taking every signal. */
export const COST_MAX = 0.2, COST_FROM = Date.parse("2026-12-24T09:30:00Z");
export function costSplit(rows: { symbol: string; entry: number | string; stop: number | string; init_stop?: number | string | null; opened_at: string; closed_at: string | null; r: number | string | null }[]) {
  const side = (skip: boolean) => { const a = rows.filter((t) => Date.parse(t.opened_at) >= COST_FROM && costShare(t.symbol, Number(t.entry), Number(t.init_stop ?? t.stop)) > COST_MAX === skip), c = a.filter((t) => t.closed_at && t.r != null), eur = c.reduce((q, t) => q + Number(t.r), 0) * 1000; return { n: c.length, open: a.length - c.length, eur, avg: c.length ? eur / c.length : 0 }; };
  return { keep: side(false), skip: side(true) };
}

/** Max position size allowed by the broker's leverage for a given balance. */
export const maxQty = (symbol: string, balance: number, price: number) => (balance * specAt(symbol, price).maxLev) / price;

/** Margin already tied up by open positions (notional / allowed leverage), as a broker counts it. */
/** Position value in USD. Pairs not quoted in USD are worth their base currency: 1000 USDJPY is 1000 dollars, not 160 000. */
export function notionalUsd(symbol: string, qty: number, entry: number) {
  if (!/^[A-Z]{6}$/.test(symbol) || symbol.endsWith("USD")) return qty * entry;
  const BASE: Record<string, number> = { USD: 1, EUR: 1.07, GBP: 1.28, AUD: 0.65, NZD: 0.54 };   // Dec 2026, close enough for margin
  return qty * (BASE[symbol.slice(0, 3)] ?? 1);
}
export function usedMargin(open: { symbol: string; qty: number | string; entry: number | string; remaining?: number | string | null }[]) {
  return open.reduce((a, o) => a + (notionalUsd(o.symbol, Number(o.qty), Number(o.entry)) * Number(o.remaining ?? 1)) / specAt(o.symbol, Number(o.entry)).maxLev, 0);
}

/** Largest size the broker would still accept: the free margin (equity minus margin in use) times the leverage. */
export const freeQty = (symbol: string, balance: number, price: number, used: number) =>
  Math.max(0, ((balance - used) * specAt(symbol, price).maxLev) / price);

/** Highest per-trade risk that still pays at this broker's leverage. With 2× on crypto, a tight-stop strategy
 *  above ~0.5 % runs out of margin and skips later signals (lab replay, Dec 20: 0.5 % +2 064 $, 1 % −222 $, 2 % −1 292 $);
 *  gold at 20× has room for the full risk. */
export const RISK_CAP: Record<string, number> = { BTC: 0.005, ETH: 0.005, GOLD: 0.02, SILVER: 0.02, EURUSD: 0.02, GBPUSD: 0.02, USDJPY: 0.02, AUDUSD: 0.02, USDCAD: 0.02, USDCHF: 0.02, NZDUSD: 0.02, USDMXN: 0.02, EURJPY: 0.02, GBPJPY: 0.02, NVDA: 0.01, V: 0.01, ANT: 0.01, QQQ: 0.01 };
export const riskFor = (symbol: string, wanted: number) => Math.min(wanted, RISK_CAP[symbol] ?? wanted);
