// Gold on the public page is shown as spot, like brokers and TradingView show it. Our bars and trades come from the OKX gold contract, which stands
// a few dollars away from spot; this measures the gap. Signals and the lab stay on the contract; the public accounts' gold trades leave at the announced spot prices since Dec 29 (SPOT_FROM in lib/elo/en.ts).
export type Q = { ts: number; spreadProfilePrices: { bid: number; ask: number }[] };
const BANK = "https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD";
const get = async (u: string) => { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
let last: { at: number; v: number } | null = null;
/** The contract's price a second quote source would call spot: the middle of a bank's live quote. */
async function spot(): Promise<{ p: number; ts: number }> {
  try { const q = ((await get(BANK)) as Q[]).sort((a, b) => b.ts - a.ts)[0], x = q.spreadProfilePrices[0]; if (x.bid > 0 && x.ask >= x.bid) return { p: (x.bid + x.ask) / 2, ts: q.ts }; } catch { /* second source */ }
  const g = await get("https://api.gold-api.com/price/XAU") as { price: number; updatedAt: string }; return { p: Number(g.price), ts: Date.parse(g.updatedAt) };
}
/** The middle of a bank's newest quote for a pair such as EUR/USD, with its time (ms): the bank stops quoting before holidays while exchanges go on. */
export async function bankQuote(a: string, b: string): Promise<{ p: number; ts: number } | null> {
  const q = ((await get(`https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/${a}/${b}`)) as Q[]).sort((x, y) => y.ts - x.ts)[0], x = q?.spreadProfilePrices[0];
  return q && x.bid > 0 && x.ask >= x.bid ? { p: (x.bid + x.ask) / 2, ts: q.ts } : null;
}
/** How far Binance's EUR/USDT stands above the bank's EUR/USD: now, or at the minute of the bank's newest quote when it has stopped (it stops before holidays, the exchange goes on). null: unknown. */
export async function eurGap(now = Date.now()): Promise<number | null> {
  const q = await bankQuote("EUR", "USD"); if (!q) return null; const age = now - q.ts; if (age > 16 * 3600e3) return null;
  const B = "https://data-api.binance.vision/api/v3", p = age < 90e3 ? Number(((await get(`${B}/ticker/price?symbol=EURUSDT`)) as { price: string }).price) : Number(((await get(`${B}/klines?symbol=EURUSDT&interval=1m&startTime=${Math.floor(q.ts / 60000) * 60000}&limit=1`)) as string[][])[0]?.[4]);
  return p > 0 && Math.abs(p / q.p - 1) < 0.01 ? p - q.p : null;
}
export const saneGap = (contract: number, spotP: number) => { const g = contract - spotP; return spotP > 0 && contract > 0 && Math.abs(g) < spotP * 0.012 ? g : null; };
/** Contract minus spot in dollars, or null when it cannot be measured. While spot is closed, its last quote is compared with the contract at that minute. */
export async function goldGap(): Promise<number | null> {
  if (last && Date.now() - last.at < 10000) return last.v;
  try {
    const s = await spot(), old = Date.now() - s.ts > 90000;
    const c = old ? await get(`https://www.okx.com/api/v5/market/history-candles?instId=XAU-USDT-SWAP&bar=1m&limit=1&after=${s.ts + 1}`) : await get("https://www.okx.com/api/v5/market/ticker?instId=XAU-USDT-SWAP");
    const k = old ? Number(c.data[0][4]) : (Number(c.data[0].bidPx) + Number(c.data[0].askPx)) / 2, g = saneGap(k, s.p); if (g == null) return last?.v ?? null;
    last = { at: Date.now(), v: last && !old ? last.v * 0.6 + g * 0.4 : g }; return +last.v.toFixed(2);
  } catch { return last?.v ?? null; }
}
/** The tightest spread among the newest quotes, or null when they are older than 90 seconds or make no sense. */
export function spreadOf(q: Q[], now = Date.now()): number | null {
  const x = q.filter((a) => Math.abs(now - a.ts) <= 90000).flatMap((a) => a.spreadProfilePrices).map((a) => (a.bid > 0 ? a.ask - a.bid : NaN)).filter((a) => a >= 0 && a < 200);
  return x.length ? +Math.min(...x).toFixed(3) : null;
}
/** Gold's spread at a bank right now. Not our broker's: there it can be wider, above all before a close. */
export const goldSpread = async () => { try { return spreadOf((await get(BANK)) as Q[]); } catch { return null; } };
