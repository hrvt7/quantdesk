// Gold on the public page is shown as spot, like brokers and TradingView show it. Our bars and trades come from the OKX gold contract, which stands
// a few dollars away from spot; this measures the gap. Trading, stops and results stay on the contract, only the printed prices move.
type Q = { ts: number; spreadProfilePrices: { bid: number; ask: number }[] };
const get = async (u: string) => { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
let last: { at: number; v: number } | null = null;
/** The contract's price a second quote source would call spot: the middle of a bank's live quote. */
async function spot(): Promise<{ p: number; ts: number }> {
  try { const q = ((await get("https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD")) as Q[]).sort((a, b) => b.ts - a.ts)[0], x = q.spreadProfilePrices[0]; if (x.bid > 0 && x.ask >= x.bid) return { p: (x.bid + x.ask) / 2, ts: q.ts }; } catch { /* second source */ }
  const g = await get("https://api.gold-api.com/price/XAU") as { price: number; updatedAt: string }; return { p: Number(g.price), ts: Date.parse(g.updatedAt) };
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
