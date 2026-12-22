// Live share prices for the page: one Alpaca stream (IEX trades) per server, passed on to every open page as server-sent events.
// The key stays on the server. The free data plan allows a single stream connection, so when it is refused the last trades are polled instead.
// Every 4 s the Alpaca paper positions go along, so trades opened by hand show up too. Read only.
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const SYMS = ["NVDA", "V", "ANT", "QQQ"];
type Pos = { symbol: string; qty: number; entry: number; price: number; pnl: number };
type Msg = { p?: Record<string, number>; pos?: Pos[] };
const H = () => ({ "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "", "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "" });

async function lastTrades(): Promise<Record<string, number>> {
  const r = await fetch(`https://data.alpaca.markets/v2/stocks/trades/latest?symbols=${SYMS.join(",")}&feed=iex`, { headers: H(), cache: "no-store" });
  if (!r.ok) return {};
  const j = (await r.json()) as { trades?: Record<string, { p: number }> };
  return Object.fromEntries(Object.entries(j.trades ?? {}).map(([k, v]) => [k, v.p]));
}
async function positions(): Promise<Pos[] | null> {
  const r = await fetch("https://paper-api.alpaca.markets/v2/positions", { headers: H(), cache: "no-store" });
  if (!r.ok) return null;
  return ((await r.json()) as { symbol: string; qty: string; avg_entry_price: string; current_price: string; unrealized_pl: string }[])
    .map((x) => ({ symbol: x.symbol, qty: Number(x.qty), entry: Number(x.avg_entry_price), price: Number(x.current_price), pnl: Number(x.unrealized_pl) }));
}

// shared by all pages served by this instance
const subs = new Set<(m: Msg) => void>();
let stop: (() => void) | null = null;
const send = (m: Msg) => subs.forEach((f) => f(m));

function start() {
  let ws: WebSocket | null = null, dead = false, buf: Record<string, number> = {}, poll: ReturnType<typeof setInterval> | null = null, again: ReturnType<typeof setTimeout> | null = null;
  const usePoll = () => { if (!poll && !dead) poll = setInterval(() => { lastTrades().then((p) => send({ p })).catch(() => null); }, 1200); };
  const endPoll = () => { if (poll) clearInterval(poll); poll = null; };
  const open = () => {
    if (dead) return;
    if (typeof WebSocket === "undefined") return usePoll();
    ws = new WebSocket("wss://stream.data.alpaca.markets/v2/iex");
    ws.onmessage = (ev) => {
      let a: { T: string; msg?: string; S?: string; p?: number }[]; try { a = JSON.parse(String(ev.data)); } catch { return; }
      for (const m of a) {
        if (m.T === "success" && m.msg === "connected") { const h = H(); ws?.send(JSON.stringify({ action: "auth", key: h["APCA-API-KEY-ID"], secret: h["APCA-API-SECRET-KEY"] })); }
        else if (m.T === "success" && m.msg === "authenticated") ws?.send(JSON.stringify({ action: "subscribe", trades: SYMS }));
        else if (m.T === "subscription") endPoll();
        else if (m.T === "error") { usePoll(); ws?.close(); }
        else if (m.T === "t" && m.S && m.p) buf[m.S] = m.p;
      }
    };
    ws.onerror = () => usePoll();
    ws.onclose = () => { if (dead) return; usePoll(); again = setTimeout(open, 20000); };
  };
  const flush = setInterval(() => { if (Object.keys(buf).length) { send({ p: buf }); buf = {}; } }, 200);
  const pos = setInterval(() => { positions().then((p) => p && send({ pos: p })).catch(() => null); }, 4000);
  open();
  return () => { dead = true; endPoll(); if (again) clearTimeout(again); clearInterval(flush); clearInterval(pos); ws?.close(); };
}

export async function GET(req: Request) {
  if (!process.env.ALPACA_API_KEY_ID) return new Response("no market data key", { status: 503 });
  const first = async (): Promise<Msg> => { const [p, pos] = await Promise.all([lastTrades().catch(() => ({})), positions().catch(() => null)]); return { p, ...(pos ? { pos } : {}) }; };
  if (new URL(req.url).searchParams.get("once")) return Response.json(await first(), { headers: { "cache-control": "no-store" } });
  if (subs.size >= 20) return new Response("busy", { status: 503 });
  const enc = new TextEncoder();
  let close = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      let ended = false;
      const put = (s: string) => { if (!ended) try { c.enqueue(enc.encode(s)); } catch { close(); } };
      const sub = (m: Msg) => put(`data: ${JSON.stringify(m)}\n\n`);
      const beat = setInterval(() => put(": \n\n"), 15000), end = setTimeout(() => close(), 285000);
      close = () => { if (ended) return; ended = true; clearInterval(beat); clearTimeout(end); subs.delete(sub); if (!subs.size) { stop?.(); stop = null; } try { c.close(); } catch { /* already closed */ } };
      put("retry: 1000\n\n");
      subs.add(sub); if (!stop) stop = start();
      first().then(sub).catch(() => null);
      req.signal.addEventListener("abort", () => close());
    },
    cancel() { close(); },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
}
