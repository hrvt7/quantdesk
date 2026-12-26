// Server-side US stock bars (Alpaca IEX). Same source as /api/stock.
import type { Bar } from "./market";

const FR: Record<string, [string, number]> = { "1m": ["1Min", 60], "5m": ["5Min", 300], "15m": ["15Min", 900], "1h": ["1Hour", 3600], "4h": ["4Hour", 14400] };

export async function stockBars(symbol: string, tf: "1m" | "5m" | "15m" | "1h" | "4h", limit: number): Promise<Bar[]> {
  const key = process.env.ALPACA_API_KEY_ID, secret = process.env.ALPACA_API_SECRET_KEY;
  if (!key || !secret) throw new Error("no market data key");
  const [frame, sec] = FR[tf];
  const start = new Date(Date.now() - Math.max(limit * sec * (tf === "4h" ? 7 : 5.5), tf === "1m" ? 4 * 86400 : 6 * 86400) * 1000).toISOString();
  const out: Bar[] = [];
  let pt: string | null = null;
  do {
    const q = new URLSearchParams({ timeframe: frame, start, limit: "10000", feed: "iex", adjustment: "split", sort: "asc" });
    if (pt) q.set("page_token", pt);
    const r = await fetch(`https://data.alpaca.markets/v2/stocks/${symbol}/bars?${q}`, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
    if (!r.ok) throw new Error(`alpaca ${r.status}`);
    const j = (await r.json()) as { bars: { t: string; o: number; h: number; l: number; c: number; v: number }[] | null; next_page_token: string | null };
    for (const b of j.bars ?? []) out.push({ time: Math.floor(Date.parse(b.t) / 1000), open: b.o, high: b.h, low: b.l, close: b.c, volume: b.v });
    pt = j.next_page_token;
  } while (pt && out.length < 20000);
  return out.slice(-limit);
}

/** Every candle between two times, also before and after the regular session. "sip" = all US exchanges, only older than 15 minutes on the free plan; "iex" = one exchange, live. */
export async function stockRange(symbol: string, tf: "1m" | "5m" | "15m" | "1h" | "4h", from: number, to: number, feed: "sip" | "iex"): Promise<Bar[]> {
  const key = process.env.ALPACA_API_KEY_ID, secret = process.env.ALPACA_API_SECRET_KEY; if (!key || !secret) throw new Error("no market data key");
  const out: Bar[] = []; let pt: string | null = null;
  do {
    const q = new URLSearchParams({ timeframe: FR[tf][0], start: new Date(from * 1000).toISOString(), end: new Date(to * 1000 - 1).toISOString(), limit: "10000", feed, adjustment: "split", sort: "asc" }); if (pt) q.set("page_token", pt);
    const r = await fetch(`https://data.alpaca.markets/v2/stocks/${symbol}/bars?${q}`, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
    if (!r.ok) throw new Error(`alpaca ${feed} ${r.status}`);
    const j = (await r.json()) as { bars: { t: string; o: number; h: number; l: number; c: number; v: number }[] | null; next_page_token: string | null };
    for (const b of j.bars ?? []) out.push({ time: Math.floor(Date.parse(b.t) / 1000), open: b.o, high: b.h, low: b.l, close: b.c, volume: b.v });
    pt = j.next_page_token;
  } while (pt && out.length < 200000);
  return out;
}
