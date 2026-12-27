// The list of every market the journal can show, out of the public lists of Binance and OKX. No prices, no account data.
import { catalogue } from "@/lib/piacok";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
const get = async (u: string) => { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`${new URL(u).hostname} ${r.status}`); return r.json(); };
export async function GET() {
  const B = "https://data-api.binance.vision/api/v3", O = "https://www.okx.com/api/v5", ok = <T,>(p: Promise<T>, d: T) => p.catch(() => d);
  const [b, bv, o, ov] = await Promise.all([ok(get(`${B}/exchangeInfo?permissions=SPOT`), null), ok(get(`${B}/ticker/24hr?type=MINI`), []), ok(get(`${O}/public/instruments?instType=SWAP`), null), ok(get(`${O}/market/tickers?instType=SWAP`), { data: [] })]);
  const vol = new Map<string, number>(); for (const x of bv as { symbol: string; quoteVolume: string }[]) vol.set(x.symbol, +x.quoteVolume); for (const x of (ov.data ?? []) as { instId: string; volCcy24h: string; last: string }[]) vol.set(x.instId, +x.volCcy24h * +x.last || 0);
  const list = catalogue(o?.data ?? [], b?.symbols ?? [], vol);
  return Response.json(list, { headers: { "cache-control": b && o ? "public, max-age=3600, s-maxage=43200, stale-while-revalidate=86400" : "no-store" } });
}
