export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number };

export type Instrument = { key: string; label: string; sub: string; binance: string; digits: number };

// Free public feeds (Binance market data). Gold = PAXG, a token backed 1:1 by physical gold, trades 24/7.
export const INSTRUMENTS: Instrument[] = [
  { key: "GOLD", label: "Arany", sub: "PAXG/USDT · élő", binance: "PAXGUSDT", digits: 2 },
  { key: "BTC", label: "Bitcoin", sub: "BTC/USDT · élő", binance: "BTCUSDT", digits: 1 },
  { key: "ETH", label: "Ethereum", sub: "ETH/USDT · élő", binance: "ETHUSDT", digits: 2 },
];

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
