export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number; buy?: number }; // buy = taker-buy volume (Binance)

export type Instrument = { key: string; label: string; sub: string; binance: string; digits: number; stock?: string };

// Free public feeds (Binance market data). Gold = PAXG, a token backed 1:1 by physical gold, trades 24/7.
export const INSTRUMENTS: Instrument[] = [
  // Dec 21: gold moved from PAXG (Binance token, ran ~0.6% below spot) to the OKX gold perpetual, which tracks spot XAU/USD within ~0.1%
  { key: "GOLD", label: "Arany", sub: "XAU/USDT · OKX", binance: "OKX:XAU-USDT-SWAP", digits: 2 },
  { key: "BTC", label: "Bitcoin", sub: "BTC/USDT · élő", binance: "BTCUSDT", digits: 1 },
  { key: "ETH", label: "Ethereum", sub: "ETH/USDT · élő", binance: "ETHUSDT", digits: 2 },
  { key: "SILVER", label: "Ezüst", sub: "XAG/USDT · OKX", binance: "OKX:XAG-USDT-SWAP", digits: 3 },
  { key: "EURUSD", label: "Euró / dollár", sub: "EUR/USD · élő", binance: "EURUSDT", digits: 5 },
];

// US stocks via our own /api/stock route (Alpaca IEX feed, polled). Live only in US market hours.
export const STOCKS: Instrument[] = [
  { key: "NVDA", label: "Nvidia", sub: "NVDA · IEX", binance: "", stock: "NVDA", digits: 2 },
  { key: "V", label: "Visa", sub: "V · IEX", binance: "", stock: "V", digits: 2 },
  { key: "ANT", label: "Anthropic", sub: "ANT · IEX", binance: "", stock: "ANT", digits: 2 },
  { key: "QQQ", label: "Nasdaq-100 (QQQ)", sub: "QQQ · IEX", binance: "", stock: "QQQ", digits: 2 },
];
// Forex pairs via Twelve Data (free key): stored hourly / daily in Supabase fx_bars by the scalp cron, read from there.
// Intraday is hourly at best (free tier: 800 requests a day), so the shortest timeframe here is 1 hour.
export const FX_PAIRS: Instrument[] = [
  { key: "GBPUSD", label: "Font / dollár", sub: "GBP/USD · Twelve Data", binance: "FX:GBP/USD", digits: 5 },
  { key: "USDJPY", label: "Dollár / jen", sub: "USD/JPY · Twelve Data", binance: "FX:USD/JPY", digits: 3 },
  { key: "AUDUSD", label: "Ausztrál dollár", sub: "AUD/USD · Twelve Data", binance: "FX:AUD/USD", digits: 5 },
  { key: "USDCAD", label: "Dollár / kanadai", sub: "USD/CAD · Twelve Data", binance: "FX:USD/CAD", digits: 5 },
  { key: "USDCHF", label: "Dollár / frank", sub: "USD/CHF · Twelve Data", binance: "FX:USD/CHF", digits: 5 },
  { key: "NZDUSD", label: "Új-zélandi dollár", sub: "NZD/USD · Twelve Data", binance: "FX:NZD/USD", digits: 5 },
  { key: "USDMXN", label: "Dollár / peso", sub: "USD/MXN · Twelve Data", binance: "FX:USD/MXN", digits: 4 },
  { key: "EURJPY", label: "Euró / jen", sub: "EUR/JPY · Twelve Data", binance: "FX:EUR/JPY", digits: 3 },
  { key: "GBPJPY", label: "Font / jen", sub: "GBP/JPY · Twelve Data", binance: "FX:GBP/JPY", digits: 3 },
];
/** More pairs for the journal only: same table, collected separately, so the lab does not start measuring them. */
export const FX_MORE: Instrument[] = [
  { key: "EURGBP", label: "Euró / font", sub: "EUR/GBP · Twelve Data", binance: "FX:EUR/GBP", digits: 5 },
  { key: "EURCHF", label: "Euró / frank", sub: "EUR/CHF · Twelve Data", binance: "FX:EUR/CHF", digits: 5 },
  { key: "EURAUD", label: "Euró / ausztrál", sub: "EUR/AUD · Twelve Data", binance: "FX:EUR/AUD", digits: 5 },
  { key: "EURCAD", label: "Euró / kanadai", sub: "EUR/CAD · Twelve Data", binance: "FX:EUR/CAD", digits: 5 },
  { key: "EURNZD", label: "Euró / új-zélandi", sub: "EUR/NZD · Twelve Data", binance: "FX:EUR/NZD", digits: 5 },
  { key: "GBPCHF", label: "Font / frank", sub: "GBP/CHF · Twelve Data", binance: "FX:GBP/CHF", digits: 5 },
  { key: "GBPAUD", label: "Font / ausztrál", sub: "GBP/AUD · Twelve Data", binance: "FX:GBP/AUD", digits: 5 },
  { key: "GBPCAD", label: "Font / kanadai", sub: "GBP/CAD · Twelve Data", binance: "FX:GBP/CAD", digits: 5 },
  { key: "GBPNZD", label: "Font / új-zélandi", sub: "GBP/NZD · Twelve Data", binance: "FX:GBP/NZD", digits: 5 },
  { key: "AUDJPY", label: "Ausztrál / jen", sub: "AUD/JPY · Twelve Data", binance: "FX:AUD/JPY", digits: 3 },
  { key: "CADJPY", label: "Kanadai / jen", sub: "CAD/JPY · Twelve Data", binance: "FX:CAD/JPY", digits: 3 },
  { key: "CHFJPY", label: "Frank / jen", sub: "CHF/JPY · Twelve Data", binance: "FX:CHF/JPY", digits: 3 },
  { key: "NZDJPY", label: "Új-zélandi / jen", sub: "NZD/JPY · Twelve Data", binance: "FX:NZD/JPY", digits: 3 },
  { key: "AUDCAD", label: "Ausztrál / kanadai", sub: "AUD/CAD · Twelve Data", binance: "FX:AUD/CAD", digits: 5 },
  { key: "AUDCHF", label: "Ausztrál / frank", sub: "AUD/CHF · Twelve Data", binance: "FX:AUD/CHF", digits: 5 },
  { key: "AUDNZD", label: "Ausztrál / új-zélandi", sub: "AUD/NZD · Twelve Data", binance: "FX:AUD/NZD", digits: 5 },
  { key: "NZDCAD", label: "Új-zélandi / kanadai", sub: "NZD/CAD · Twelve Data", binance: "FX:NZD/CAD", digits: 5 },
  { key: "CADCHF", label: "Kanadai / frank", sub: "CAD/CHF · Twelve Data", binance: "FX:CAD/CHF", digits: 5 },
];
export const CHART_INSTRUMENTS: Instrument[] = [...INSTRUMENTS, ...STOCKS, ...FX_PAIRS];

const SB_URL = "https://oqozdfzwddkagwmfheww.supabase.co", SB_KEY = "sb_publishable_M05WpOrOgGyn971AzaMJWw_TXRbMKWt";
function aggregate(b: Bar[], sec: number): Bar[] {
  const out: Bar[] = [];
  for (const x of b) {
    const t = sec === 2592000 ? Date.UTC(new Date(x.time * 1000).getUTCFullYear(), new Date(x.time * 1000).getUTCMonth(), 1) / 1000
      : sec === 604800 ? (Math.floor((Math.floor(x.time / 86400) + 3) / 7) * 7 - 3) * 86400 : Math.floor(x.time / sec) * sec;
    const l = out[out.length - 1];
    if (!l || l.time !== t) out.push({ ...x, time: t }); else { l.high = Math.max(l.high, x.high); l.low = Math.min(l.low, x.low); l.close = x.close; }
  }
  return out;
}
/** Forex bars from our fx_bars table: 1h and 1d stored; 4h, week and month built from them; anything shorter falls back to 1h. */
async function fxBars(pair: string, tf: TF, limit: number): Promise<Bar[]> {
  const base = tf === "1d" || tf === "1w" || tf === "1M" ? "1d" : "1h";
  const per = tf === "4h" ? 4 : tf === "1w" ? 7 : tf === "1M" ? 31 : 1, want = Math.min(limit * per, 5000);
  const out: Bar[] = [];
  for (let off = 0; off < want; off += 1000) {
    const r = await fetch(`${SB_URL}/rest/v1/fx_bars?symbol=eq.${encodeURIComponent(pair)}&tf=eq.${base}&select=t,o,h,l,c&order=t.desc&offset=${off}&limit=${Math.min(1000, want - off)}`, { headers: { apikey: SB_KEY }, cache: "no-store" });
    if (!r.ok) throw new Error(`Devizaadat hiba (${r.status})`);
    const rows = (await r.json()) as { t: number; o: number; h: number; l: number; c: number }[];
    out.push(...rows.map((x) => ({ time: Number(x.t), open: +x.o, high: +x.h, low: +x.l, close: +x.c, volume: 0 })));
    if (rows.length < 1000) break;
  }
  out.reverse();
  return tf === "4h" ? aggregate(out, 14400) : tf === "1w" ? aggregate(out, 604800) : tf === "1M" ? aggregate(out, 2592000) : out;
}

export const TIMEFRAMES = [
  { key: "5m", label: "5p", title: "5 perces gyertyák" },
  { key: "15m", label: "15p", title: "15 perces gyertyák" },
  { key: "1h", label: "1ó", title: "1 órás gyertyák" },
  { key: "4h", label: "4ó", title: "4 órás gyertyák" },
  { key: "1d", label: "1N", title: "Napi gyertyák" },
  { key: "1w", label: "1H", title: "Heti gyertyák" },
  { key: "1M", label: "1Hó", title: "Havi gyertyák" },
] as const;
export type TF = (typeof TIMEFRAMES)[number]["key"];
export const TF_SEC: Record<TF, number> = { "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400, "1w": 604800, "1M": 2592000 };
// Visible-range presets (like pro terminals): each picks a candle size that fits the span.
export const RANGES: { key: string; label: string; tf: TF; days: number }[] = [
  { key: "1d", label: "Nap", tf: "5m", days: 1 },
  { key: "1w", label: "Hét", tf: "1h", days: 7 },
  { key: "1m", label: "Hónap", tf: "4h", days: 30 },
  { key: "3m", label: "3 hó", tf: "1d", days: 91 },
  { key: "1y", label: "Év", tf: "1d", days: 365 },
  { key: "5y", label: "5 év", tf: "1w", days: 1826 },
];

const REST = "https://data-api.binance.vision/api/v3/klines";
const WS = "wss://data-stream.binance.vision/ws";

export async function loadBars(symbol: string, tf: TF, limit = 600): Promise<Bar[]> {
  if (symbol.startsWith("OKXI:")) return okxBars(symbol.slice(5), tf, limit, true);
  if (symbol.startsWith("OKX:")) return okxBars(symbol.slice(4), tf, limit);
  if (symbol.startsWith("FX:")) return fxBars(symbol.slice(3), tf, limit);
  const r = await fetch(`${REST}?symbol=${symbol}&interval=${tf}&limit=${limit}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`Árfolyam-letöltés hiba (${r.status})`);
  const rows = (await r.json()) as unknown[][];
  return rows.map((k) => ({
    time: Math.floor(Number(k[0]) / 1000),
    open: +(k[1] as string), high: +(k[2] as string), low: +(k[3] as string), close: +(k[4] as string), volume: +(k[5] as string), buy: +(k[9] as string),
  }));
}

export function streamBars(symbol: string, tf: TF, onBar: (b: Bar, closed: boolean) => void): () => void {
  let ws: WebSocket | null = null;
  let stop = false;
  let retry: ReturnType<typeof setTimeout> | null = null;
  const open = () => {
    ws = new WebSocket(`${WS}/${symbol.toLowerCase()}@kline_${tf}`);
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      const k = m.k;
      if (!k) return;
      onBar({ time: Math.floor(k.t / 1000), open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v, buy: +k.V }, !!k.x);
    };
    ws.onclose = () => { if (!stop) retry = setTimeout(open, 3000); };
  };
  open();
  return () => { stop = true; if (retry) clearTimeout(retry); ws?.close(); };
}

export async function loadInst(inst: Instrument, tf: TF): Promise<Bar[]> {
  if (!inst.stock) return loadBars(inst.binance, tf);
  const r = await fetch(`/api/stock?symbol=${inst.stock}&tf=${tf}&limit=600`, { cache: "no-store" });
  if (!r.ok) throw new Error(`Részvényadat hiba (${r.status})`);
  return (await r.json()) as Bar[];
}

export function streamInst(inst: Instrument, tf: TF, onBar: (b: Bar, closed: boolean) => void): () => void {
  if (inst.binance.startsWith("FX:")) {
    // forex: the table is refreshed hourly; re-read it every minute
    let stop = false;
    const poll = async () => { try { const b = await loadBars(inst.binance, tf, 3); if (!stop && b.length) onBar(b[b.length - 1], false); } catch { /* keep polling */ } };
    const t = setInterval(poll, 60000);
    return () => { stop = true; clearInterval(t); };
  }
  if (inst.binance.startsWith("OKX:")) {
    // OKX: the quote is pushed several times a second (Dec 28, Ádám: "késik az ár": the last trade alone stands still when nobody trades), the bars themselves are asked for every second; nothing runs on a hidden page
    let stop = false, busy = false, seen = "", ws: WebSocket | null = null, again: ReturnType<typeof setTimeout> | null = null, cur: Bar | null = null, mid = 0, got = 0, told = 0, beat = 0;
    const id = inst.binance.slice(4), sec = (TF_SEC as Record<string, number>)[tf] ?? 60, hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
    const live = (b: Bar): Bar => (mid && Date.now() - got < 5000 ? { ...b, close: mid, high: Math.max(b.high, mid), low: Math.min(b.low, mid) } : b);
    const poll = async () => { if (busy || hidden()) return; busy = true; try { const b = await loadBars(inst.binance, tf, 2), key = JSON.stringify(b); if (!stop && b.length) { cur = b[b.length - 1]; if (key !== seen) b.slice(0, -1).forEach((x) => onBar(x, true)); onBar(live(cur), false); seen = key; } } catch { /* keep polling */ } finally { busy = false; } };
    const open = () => {
      if (stop || typeof WebSocket === "undefined") return; ws = new WebSocket("wss://ws.okx.com/ws/v5/public"); beat = Date.now();
      ws.onopen = () => ws?.send(JSON.stringify({ op: "subscribe", args: [{ channel: "tickers", instId: id }] }));
      ws.onmessage = (e) => {
        beat = Date.now(); if (typeof e.data !== "string" || e.data === "pong") return; let x: { bidPx?: string; askPx?: string } | undefined; try { x = JSON.parse(e.data).data?.[0]; } catch { return; }
        const m = (Number(x?.bidPx) + Number(x?.askPx)) / 2; if (!(m > 0)) return; mid = m; got = Date.now();
        if (stop || !cur || hidden() || got - told < 300 || got / 1000 >= cur.time + sec) return; told = got; onBar(live(cur), false);   // a new candle starts with the next question
      };
      ws.onclose = () => { if (!stop) again = setTimeout(open, 3000); };
    };
    const care = setInterval(() => { if (!ws || ws.readyState !== 1) return; if (Date.now() - beat > 40000) ws.close(); else if (Date.now() - beat > 15000) ws.send("ping"); }, 5000);
    open(); const t = setInterval(poll, 1000);
    return () => { stop = true; clearInterval(t); clearInterval(care); if (again) clearTimeout(again); ws?.close(); };
  }
  if (!inst.stock) return streamBars(inst.binance, tf, onBar);
  let stop = false;
  const poll = async () => {
    try {
      const r = await fetch(`/api/stock?symbol=${inst.stock}&tf=${tf}&limit=2`, { cache: "no-store" });
      if (r.ok) { const b = (await r.json()) as Bar[]; if (!stop && b.length) onBar(b[b.length - 1], false); }
    } catch { /* keep polling */ }
  };
  const t = setInterval(poll, 15000);
  return () => { stop = true; clearInterval(t); };
}

const OKX_TF: Record<string, string> = { "1m": "1m", "5m": "5m", "15m": "15m", "1h": "1H", "4h": "4H", "1d": "1D", "1w": "1W", "1M": "1M" };
/** Candles from OKX (for markets Binance does not list, e.g. silver XAG-USDT-SWAP). No taker split, so buy = half the volume. */
/** The dollar index of the exchange per market: the spot price that brokers quote (Dec 31, Ádám: "ne csak aranyon jöjjön azonnali ár, minden másra is"). Its candles have no volume. */
export const SPOT_IX: Record<string, string> = { GOLD: "OKXI:XAU-USD", SILVER: "OKXI:XAG-USD", BTC: "OKXI:BTC-USD", ETH: "OKXI:ETH-USD" };
/** Spot now for a market of SPOT_IX, or null when the index stands still (closed market). */
export async function spotNow(key: string): Promise<number | null> {
  const id = SPOT_IX[key]?.slice(5); if (!id) return null;
  const j = (await (await fetch(`https://www.okx.com/api/v5/market/index-tickers?instId=${id}`, { cache: "no-store" })).json()) as { data?: { idxPx: string; ts: string }[] }, d = j.data?.[0];
  return d && Date.now() - Number(d.ts) < 30000 && Number(d.idxPx) > 0 ? Number(d.idxPx) : null;
}
const kept = new Map<string, Bar[]>();   // OKX candles already loaded here (a server instance or a browser tab): history comes a hundred at a time, so afterwards only the newest ones are asked for (Dec 31 audit: the lab's run took 15 to 25 seconds at the top of the hour)
async function okxBars(inst: string, tf: TF, limit: number, index = false): Promise<Bar[]> {
  const out: Bar[] = [], ix = index ? "index-" : "";   // index: the spot price the exchange follows (XAU-USD), which is what brokers quote; it has no volume
  let after = "";
  const key = `${ix}${inst}|${tf}`, old = kept.get(key);
  if (old && old.length >= limit) try {   // only the newest candles are asked for; a gap since the last answer means the full load below
    const r = await fetch(`https://www.okx.com/api/v5/market/${ix}candles?instId=${inst}&bar=${OKX_TF[tf] ?? tf}&limit=${Math.min(100, Math.max(limit, 8))}`, { cache: "no-store" }), d = r.ok ? ((await r.json()) as { data?: string[][] }).data ?? [] : [];
    const fresh = d.map((k) => ({ time: Math.floor(+k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: index ? 0 : +k[5], buy: index ? 0 : +k[5] / 2 })).reverse();
    if (fresh.length > 1 && fresh[0].time <= old[old.length - 1].time) { const all = [...old.filter((x) => x.time < fresh[0].time), ...fresh].slice(-Math.min(5000, Math.max(limit, old.length))); kept.set(key, all); return all.slice(-limit); }
  } catch { /* the full load below */ }
  while (out.length < limit) {
    const page = () => fetch(`https://www.okx.com/api/v5/market/${after ? `history-${ix}candles` : `${ix}candles`}?instId=${inst}&bar=${OKX_TF[tf] ?? tf}&limit=${after ? 100 : Math.min(300, limit)}${after ? `&after=${after}` : ""}`, { cache: "no-store" });
    let r = await page(); for (let i = 0; r.status === 429 && i < 3; i++) { await new Promise((ok) => setTimeout(ok, 1200 + 900 * Math.random())); r = await page(); }   // too many requests in two seconds: wait, then ask again
    if (!r.ok) throw new Error(`OKX árfolyam-hiba (${r.status})`);
    const j = (await r.json()) as { data?: string[][] };
    if (!j.data?.length) break;
    for (const k of j.data) out.push({ time: Math.floor(+k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: index ? 0 : +k[5], buy: index ? 0 : +k[5] / 2 });
    after = j.data[j.data.length - 1][0];
  }
  const all = out.slice(0, limit).reverse(); if (all.length >= limit && all.length >= (kept.get(key)?.length ?? 0)) kept.set(key, all);
  return all;
}

/** Candles between two moments (seconds): 1 minute from Binance, 5 minutes from OKX, whose history comes a hundred at a time. */
export async function loadBetween(symbol: string, from: number, to: number): Promise<Bar[]> {
  const out = new Map<number, Bar>(), okx = symbol.startsWith("OKX:"), put = (k: unknown[]) => { const t = Math.floor(Number(k[0]) / 1000); if (t <= to) out.set(t, { time: t, open: Number(k[1]), high: Number(k[2]), low: Number(k[3]), close: Number(k[4]), volume: Number(k[5]) }); };
  if (okx) for (let end = (to + 300) * 1000, i = 0; i < 12 && end > from * 1000; i++) {
    const r = await fetch(`https://www.okx.com/api/v5/market/history-candles?instId=${symbol.slice(4)}&bar=5m&limit=100&after=${end}`, { cache: "no-store" }); if (!r.ok) throw new Error(`OKX ${r.status}`);
    const d = ((await r.json()) as { data?: string[][] }).data ?? []; if (!d.length) break; d.filter((k) => +k[0] >= from * 1000 - 300000).forEach(put); end = +d[d.length - 1][0];
  } else for (let a = Math.floor(from / 60) * 60, i = 0; i < 4 && a <= to; i++) {
    const r = await fetch(`${REST}?symbol=${symbol}&interval=1m&startTime=${a * 1000}&limit=1000`, { cache: "no-store" }); if (!r.ok) throw new Error(`Binance ${r.status}`);
    const d = (await r.json()) as unknown[][]; d.forEach(put); if (d.length < 1000) break; a = Math.floor(Number(d[d.length - 1][0]) / 1000) + 60;
  }
  return [...out.values()].sort((x, y) => x.time - y.time);
}

/** One-minute candles between two moments (seconds), oldest first; at most `most` questions, a hundred minutes (OKX) or a thousand (Binance) each. */
export async function loadMinutes(symbol: string, from: number, to: number, most = 30): Promise<Bar[]> {
  if (!symbol.startsWith("OKX:")) return loadBetween(symbol, from, to);
  const out = new Map<number, Bar>();
  for (let end = (Math.floor(to / 60) * 60 + 60) * 1000, i = 0; i < most && end > from * 1000; i++) {
    const r = await fetch(`https://www.okx.com/api/v5/market/history-candles?instId=${symbol.slice(4)}&bar=1m&limit=100&after=${end}`, { cache: "no-store" }); if (!r.ok) throw new Error(`OKX ${r.status}`);
    const d = ((await r.json()) as { data?: string[][] }).data ?? []; if (!d.length) break;
    for (const k of d) if (+k[0] >= from * 1000 - 60000) out.set(+k[0] / 1000, { time: +k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }); end = +d[d.length - 1][0];
    await new Promise((x) => setTimeout(x, 110));
  }
  return [...out.values()].sort((a, b) => a.time - b.time);
}
