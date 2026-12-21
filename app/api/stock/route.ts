// US stock bars for the charts (Alpaca market data, IEX feed). Read-only market data.
export const runtime = "nodejs";
export const preferredRegion = "fra1";

const ALLOWED = new Set(["NVDA", "V", "ANT", "QQQ"]);
const TF: Record<string, [string, number]> = { "5m": ["5Min", 300], "15m": ["15Min", 900], "1h": ["1Hour", 3600], "4h": ["4Hour", 14400], "1d": ["1Day", 86400], "1w": ["1Week", 604800], "1M": ["1Month", 2592000] };

export async function GET(req: Request) {
  const u = new URL(req.url);
  const symbol = (u.searchParams.get("symbol") || "").toUpperCase();
  const tf = u.searchParams.get("tf") || "1h";
  const limit = Math.min(Math.max(Number(u.searchParams.get("limit")) || 500, 1), 1000);
  if (!ALLOWED.has(symbol) || !TF[tf]) return new Response("bad request", { status: 400 });
  const key = process.env.ALPACA_API_KEY_ID, secret = process.env.ALPACA_API_SECRET_KEY;
  if (!key || !secret) return new Response("no market data key", { status: 503 });
  const [frame, sec] = TF[tf];
  // markets trade ~6.5 h/day, 5 days a week: look back far enough to collect `limit` bars
  const span = tf === "1w" || tf === "1M" ? limit * sec * 1.1 : tf === "1d" ? limit * 86400 * 1.6 : limit * sec * (tf === "4h" ? 7 : 5.5);
  const start = new Date(Date.now() - Math.max(span, 6 * 86400) * 1000).toISOString();
  type Raw = { t: string; o: number; h: number; l: number; c: number; v: number };
  const bars: Raw[] = [];
  let pageToken: string | null = null;
  do {
    const q = new URLSearchParams({ timeframe: frame, start, limit: "10000", feed: "iex", adjustment: "split", sort: "asc" });
    if (pageToken) q.set("page_token", pageToken);
    const r = await fetch(`https://data.alpaca.markets/v2/stocks/${symbol}/bars?${q}`, {
      headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
    if (!r.ok) return new Response(`alpaca ${r.status}`, { status: 502 });
    const j = (await r.json()) as { bars: Raw[] | null; next_page_token: string | null };
    bars.push(...(j.bars ?? []));
    pageToken = j.next_page_token;
  } while (pageToken && bars.length < 20000);
  const out = bars.slice(-limit).map((b) => ({ time: Math.floor(new Date(b.t).getTime() / 1000), open: b.o, high: b.h, low: b.l, close: b.c, volume: b.v }));
  return Response.json(out, { headers: { "cache-control": "no-store" } });
}
