// Forced closings of leveraged Bitcoin positions, as Binance and OKX publish them. Counted from the moment the page was opened.
export type Liq = { t: number; long: boolean; px: number; usd: number };
const all: Liq[] = [], subs = new Set<(l: Liq) => void>(); let stop: (() => void) | null = null;
const put = (l: Liq) => { if (!(l.px > 0 && l.usd > 0)) return; all.push(l); if (all.length > 4000) all.shift(); subs.forEach((f) => f(l)); };
/** Binance: a SELL order closes a long. */
export function fromBinance(d: string) { const o = JSON.parse(d).o; if (o?.s === "BTCUSDT") put({ t: Date.now(), long: o.S === "SELL", px: +(o.ap || o.p), usd: +(o.ap || o.p) * +o.q }); }
/** OKX: one contract is 0.01 BTC. */
export function fromOkx(d: string) { if (d === "pong") return; for (const x of JSON.parse(d).data ?? []) if (x.instId === "BTC-USDT-SWAP") for (const q of x.details ?? []) put({ t: Date.now(), long: q.side === "sell", px: +q.bkPx, usd: +q.bkPx * +q.sz * 0.01 }); }
function sock(url: string, hello: string | null, on: (d: string) => void) {
  let ws: WebSocket | null = null, dead = false, wait = 2000, beat: ReturnType<typeof setInterval> | null = null;
  const open = () => { if (dead) return; ws = new WebSocket(url); ws.onopen = () => { wait = 2000; if (hello) { ws!.send(hello); beat = setInterval(() => ws?.readyState === 1 && ws.send("ping"), 20000); } }; ws.onmessage = (e) => { try { on(String(e.data)); } catch { /* not a liquidation */ } }; ws.onclose = () => { if (beat) clearInterval(beat); if (!dead) setTimeout(open, (wait = Math.min(wait * 2, 60000))); }; };
  open(); return () => { dead = true; ws?.close(); };
}
export function onLiq(f: (l: Liq) => void) {
  subs.add(f); if (!stop) { const a = sock("wss://fstream.binance.com/ws/btcusdt@forceOrder", null, fromBinance), b = sock("wss://ws.okx.com:8443/ws/v5/public", JSON.stringify({ op: "subscribe", args: [{ channel: "liquidation-orders", instType: "SWAP" }] }), fromOkx); stop = () => { a(); b(); }; }
  return () => { subs.delete(f); setTimeout(() => { if (!subs.size) { stop?.(); stop = null; } }, 1000); };
}
export const usd = (x: number) => (x >= 1e6 ? `$${(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `$${Math.round(x / 1e3)}K` : `$${Math.round(x)}`);
/** The last hour (or less, if the page is younger). */
export function liqSum(now = Date.now()) { const r = all.filter((l) => now - l.t < 36e5), s = (f: (l: Liq) => boolean) => r.filter(f).reduce((a, l) => a + l.usd, 0); return { n: r.length, long: s((l) => l.long), short: s((l) => !l.long), top: r.reduce<Liq | null>((a, l) => (!a || l.usd > a.usd ? l : a), null), min: r.length ? Math.max(1, Math.round((now - r[0].t) / 6e4)) : 0 }; }
