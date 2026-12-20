export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number };

export type Instrument = { key: string; label: string; sub: string; binance: string; digits: number; stock?: string };

// Free public feeds (Binance market data). Gold = PAXG, a token backed 1:1 by physical gold, trades 24/7.
export const INSTRUMENTS: Instrument[] = [
  { key: "GOLD", label: "Arany", sub: "PAXG/USDT · élő", binance: "PAXGUSDT", digits: 2 },
  { key: "BTC", label: "Bitcoin", sub: "BTC/USDT · élő", binance: "BTCUSDT", digits: 1 },
  { key: "ETH", label: "Ethereum", sub: "ETH/USDT · élő", binance: "ETHUSDT", digits: 2 },
];

// US stocks via our own /api/stock route (Alpaca IEX feed, polled). Live only in US market hours.
export const STOCKS: Instrument[] = [
  { key: "NVDA", label: "Nvidia", sub: "NVDA · IEX", binance: "", stock: "NVDA", digits: 2 },
  { key: "V", label: "Visa", sub: "V · IEX", binance: "", stock: "V", digits: 2 },
  { key: "ANT", label: "Anthropic", sub: "ANT · IEX", binance: "", stock: "ANT", digits: 2 },
];
export const CHART_INSTRUMENTS: Instrument[] = [...INSTRUMENTS, ...STOCKS];

export const TIMEFRAMES = [
  { key: "15m", label: "15p" },
  { key: "1h", label: "1ó" },
  { key: "4h", label: "4ó" },
  { key: "1d", label: "1N" },
] as const;
export type TF = (typeof TIMEFRAMES)[number]["key"];

const REST = "https://data-api.binance.vision/api/v3/klines";
const WS = "wss://data-stream.binance.vision/ws";

export async function loadBars(symbol: string, tf: TF, limit = 600): Promise<Bar[]> {
  const r = await fetch(`${REST}?symbol=${symbol}&interval=${tf}&limit=${limit}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`Árfolyam-letöltés hiba (${r.status})`);
  const rows = (await r.json()) as unknown[][];
  return rows.map((k) => ({
    time: Math.floor(Number(k[0]) / 1000),
    open: +(k[1] as string), high: +(k[2] as string), low: +(k[3] as string), close: +(k[4] as string), volume: +(k[5] as string),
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
      onBar({ time: Math.floor(k.t / 1000), open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }, !!k.x);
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
