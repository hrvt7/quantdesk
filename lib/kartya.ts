// Share cards of the journal's own trades (Dec 28, Ádám: "Közösségi média fül, galéria az FTMO-n készült kötésekből"). Pure part: which fills make one position, which candles the picture needs.
// The numbers of a card always come from the stored trades, never from the browser, so a card cannot be made of a trade that did not happen.
import type { Bar } from "./market";
import * as J from "./naplo";

export type Pos = { id: string; key: string; side: J.Trade["side"]; lots: number; n: number; open: string; close: string; in: number; out: number; net: number; fills: J.Trade[] };
const keyOf = (t: J.Trade) => J.marketOf(t.sym) ?? t.sym;
export const JOIN = { close: 3, open: 300 } as const;
/** Fills opened within five minutes of each other on one market and side and closed together are one position: ten clicks of one lot are one trade to the eye. Newest first. */
export function positions(ts: J.Trade[]): Pos[] {
  const g: J.Trade[][] = [], s = (x: string) => Date.parse(x) / 1000;
  for (const t of ts.filter((x) => x.close && x.out != null && x.lots > 0).sort((a, b) => a.open.localeCompare(b.open) || a.id.localeCompare(b.id))) {
    const k = g.find((q) => keyOf(q[0]) === keyOf(t) && q[0].side === t.side && Math.abs(s(q[0].close!) - s(t.close!)) <= JOIN.close && s(t.open) - s(q[0].open) <= JOIN.open);
    if (k) k.push(t); else g.push([t]);
  }
  return g.map((q) => { const lots = q.reduce((a, t) => a + t.lots, 0), avg = (f: (t: J.Trade) => number) => q.reduce((a, t) => a + f(t) * t.lots, 0) / lots;
    return { id: `${q[0].id}x${q.length}`, key: keyOf(q[0]), side: q[0].side, lots, n: q.length, open: q[0].open, close: q.map((t) => t.close!).sort().pop()!, in: avg((t) => t.in), out: avg((t) => t.out!), net: q.reduce((a, t) => a + J.net(t), 0), fills: q }; }).sort((a, b) => b.close.localeCompare(a.close));
}
/** Candle length and the stretch of time on the picture: a short trade on minutes, a long one on bigger candles, always with what came before it. */
export function frame(p: Pick<Pos, "open" | "close">): { sec: number; from: number; to: number } {
  const o = Date.parse(p.open) / 1000, c = Date.parse(p.close) / 1000, d = Math.max(60, c - o), sec = d <= 45 * 60 ? 60 : d <= 4 * 3600 ? 300 : d <= 16 * 3600 ? 900 : 3600, n = Math.ceil(d / sec), before = Math.min(80, Math.max(26, Math.round(n * 1.1)));
  return { sec, from: (Math.floor(o / sec) - before) * sec, to: (Math.floor(c / sec) + 5) * sec };
}
/** Smaller candles put together into bigger ones. */
export function group(b: Bar[], sec: number): Bar[] {
  const out: Bar[] = []; for (const x of b) { const t = Math.floor(x.time / sec) * sec, l = out[out.length - 1]; if (l?.time === t) { l.high = Math.max(l.high, x.high); l.low = Math.min(l.low, x.low); l.close = x.close; l.volume += x.volume; } else out.push({ ...x, time: t }); }
  return out;
}
/** Moves the candles to the broker's prices by the fills, and makes sure the candle of the entry and of the exit holds the price paid. */
export function fit(p: Pos, raw: Bar[], sec: number, now = Date.now() / 1000): Bar[] {
  const at = (iso: string) => { const t = Math.floor(Date.parse(iso) / 1000 / sec) * sec; return raw.find((x) => x.time === t); }, d: number[] = [];
  for (const t of p.fills) for (const [iso, px] of [[t.open, t.in], [t.close!, t.out!]] as const) { const b = at(iso); if (b) d.push(px - (b.high + b.low) / 2); }
  const gap = d.length ? d.sort((a, z) => a - z)[d.length >> 1] : 0, b = raw.filter((x) => x.time + sec <= now).map((x) => ({ ...x, open: x.open + gap, high: x.high + gap, low: x.low + gap, close: x.close + gap }));
  for (const [iso, px] of [[p.open, p.in], [p.close, p.out]] as const) { const t = Math.floor(Date.parse(iso) / 1000 / sec) * sec, x = b.find((q) => q.time === t); if (x) { x.high = Math.max(x.high, px); x.low = Math.min(x.low, px); } }
  return b;
}
export const SIGN: Record<string, string> = { EUR: "€", USD: "$", GBP: "£", CHF: "CHF ", CZK: "CZK " };
/** The big number: whole money, cents only when it would round to nothing. */
export const amount = (x: number, cur: string) => { const a = Math.abs(x), r = Math.round(a); return `${x < 0 ? "−" : "+"}${SIGN[cur] ?? `${cur} `}${r >= 1 ? r.toLocaleString("en-US") : a.toFixed(2)}`; };
