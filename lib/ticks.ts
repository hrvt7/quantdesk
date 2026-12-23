// Live prices in the browser, several times a second: Binance and OKX directly, shares through /api/live. Runs only while the page is visible.
import { useEffect, useState } from "react";
import { marketOpen } from "./hours";

export type LivePos = { symbol: string; qty: number; entry: number; price: number; pnl: number };
const BIN: Record<string, string> = { btcusdt: "BTC", ethusdt: "ETH", eurusdt: "EURUSD" };
const OKX: Record<string, string> = { "XAU-USDT-SWAP": "GOLD", "XAG-USDT-SWAP": "SILVER" };

const last: Record<string, { p: number; t: number }> = {};
let pos: LivePos[] | null = null, dirty = new Set<string>(), timer: ReturnType<typeof setInterval> | null = null, off: (() => void)[] = [];
const priceSubs = new Set<(p: Record<string, number>) => void>(), posSubs = new Set<(p: LivePos[] | null) => void>();
const put = (k: string, p: number) => { if (!(p > 0)) return; if (last[k]?.p !== p) dirty.add(k); last[k] = { p, t: Date.now() }; };

/** Newest streamed price, or null when nothing came in the last 20 s. */
export const freshTick = (k: string) => (last[k] && Date.now() - last[k].t < 20000 ? last[k].p : null);

function socket(url: string, hello: string | null, ping: string | null, on: (d: string) => void) {
  let ws: WebSocket | null = null, dead = false, wait = 1000, again: ReturnType<typeof setTimeout> | null = null, beat: ReturnType<typeof setInterval> | null = null;
  const open = () => {
    ws = new WebSocket(url);
    ws.onopen = () => { wait = 1000; if (hello) ws?.send(hello); if (ping) beat = setInterval(() => ws?.readyState === 1 && ws.send(ping), 20000); };
    ws.onmessage = (e) => { try { on(String(e.data)); } catch { /* not a price message */ } };
    ws.onclose = () => { if (beat) clearInterval(beat); if (!dead) { again = setTimeout(open, wait); wait = Math.min(wait * 2, 30000); } };
  };
  open();
  return () => { dead = true; if (again) clearTimeout(again); if (beat) clearInterval(beat); ws?.close(); };
}
type Live = { p?: Record<string, number>; pos?: LivePos[] };
const take = (m: Live) => { for (const [k, v] of Object.entries(m.p ?? {})) put(k, v); if (m.pos) { pos = m.pos; posSubs.forEach((f) => f(pos)); } };
function shares() {
  let es: EventSource | null = null, dead = false;
  const once = () => fetch("/api/live?once=1").then((r) => r.json()).then((m: Live) => { if (!dead) take(m); }).catch(() => null);
  // the stream only runs during the session; outside it one look a minute is enough
  const check = () => { const o = marketOpen("NVDA", Date.now() / 1000);
    if (o && (!es || es.readyState === 2)) { es?.close(); es = new EventSource("/api/live"); es.onmessage = (e) => { try { take(JSON.parse(e.data)); } catch { /* ignore */ } }; }
    else if (!o) { es?.close(); es = null; once(); } };
  check(); const iv = setInterval(check, 60000);
  return () => { dead = true; clearInterval(iv); es?.close(); };
}
function run() {
  if (off.length || (document.hidden && !always) || !(priceSubs.size || posSubs.size)) return;
  off = [
    socket(`wss://data-stream.binance.vision/stream?streams=${Object.keys(BIN).map((s) => `${s}@aggTrade`).join("/")}`, null, null, (d) => { const m = JSON.parse(d).data; if (m?.p) put(BIN[m.s.toLowerCase()], +m.p); }),
    socket("wss://ws.okx.com:8443/ws/v5/public", JSON.stringify({ op: "subscribe", args: Object.keys(OKX).map((instId) => ({ channel: "tickers", instId })) }), "ping",
      (d) => { if (d === "pong") return; for (const x of JSON.parse(d).data ?? []) put(OKX[x.instId], +x.last); }),
    shares(),
  ];
  timer = setInterval(() => { if (!dirty.size) return; const o = Object.fromEntries([...dirty].map((k) => [k, last[k].p])); dirty = new Set(); priceSubs.forEach((f) => f(o)); }, 250);
}
function halt() { off.forEach((f) => f()); off = []; if (timer) clearInterval(timer); timer = null; }
let always = false;
/** The stream page keeps running when its window is covered. */
export const keepAwake = () => { always = true; };
const vis = () => (document.hidden && !always ? halt() : run());
let hooked = false;
function add<T>(set: Set<T>, f: T) {
  set.add(f); if (!hooked) { hooked = true; document.addEventListener("visibilitychange", vis); } run();
  return () => { set.delete(f); setTimeout(() => { if (!priceSubs.size && !posSubs.size) halt(); }, 500); };
}
/** Changed prices, at most four times a second. */
export const onTicks = (f: (p: Record<string, number>) => void) => add(priceSubs, f);
/** Positions open at Alpaca right now (own trades and the ones opened by hand). */
export function useLivePositions(on: boolean) {
  const [p, set] = useState<LivePos[] | null>(pos);
  useEffect(() => (on ? add(posSubs, set as (p: LivePos[] | null) => void) : undefined), [on]);
  return on ? p : null;
}
