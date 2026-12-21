// Bybit public derivatives data (no key): open interest and the share of accounts net long, 1h buckets.
// Bybit blocks US addresses; the app runs in Frankfurt (fra1), where it is reachable.
const BASE = "https://api.bybit.com/v5/market";
export type BybitRow = { symbol: string; t: number; oi?: number; buy_ratio?: number };

async function get(path: string) {
  const r = await fetch(`${BASE}/${path}`, { cache: "no-store", headers: { "user-agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`Bybit ${r.status}`);
  const j = (await r.json()) as { retCode: number; retMsg: string; result: { list?: Record<string, string>[]; nextPageCursor?: string } };
  if (j.retCode !== 0) throw new Error(`Bybit ${j.retMsg}`);
  return j.result;
}

/** Open interest, newest first; pass the returned cursor to page back in time. */
export async function bybitOI(sym: string, cursor?: string, end?: number) {
  const res = await get(`open-interest?category=linear&symbol=${sym}USDT&intervalTime=1h&limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}${end ? `&endTime=${end}` : ""}`);
  const rows: BybitRow[] = (res.list ?? []).map((x) => ({ symbol: sym, t: Math.floor(+x.timestamp / 1000), oi: +x.openInterest }));
  return { rows, cursor: res.nextPageCursor || undefined };
}

/** Share of Bybit accounts net long (buyRatio), newest first. */
export async function bybitRatio(sym: string, cursor?: string) {
  const res = await get(`account-ratio?category=linear&symbol=${sym}USDT&period=1h&limit=500${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
  const rows: BybitRow[] = (res.list ?? []).map((x) => ({ symbol: sym, t: Math.floor(+x.timestamp / 1000), buy_ratio: +x.buyRatio }));
  return { rows, cursor: res.nextPageCursor || undefined };
}
