// The watch over some thirty markets (lib/figyelolista.ts): candles, the plan (lib/terv.ts), and whether an hourly candle has closed through a deciding level in the last hours.
// The dollar index of the exchange for metals, energy, US100, US500 and coins; our forex table; Yahoo for US30, DAX, Nikkei and EUR/USD. Only closed candles of open hours.
import { fourTrends } from "./earlyrange";
import type { Watch } from "./figyelolista";
import { barOpen, marketOpen } from "./hours";
import { inst } from "./piacok";
import { loadBars, type Bar, type TF } from "./market";
import { tervOf, type Terv } from "./terv";

export type Break = { s: 1 | -1; p: number; t: number; ago: number; held: boolean };   // t: when the candle closed; ago: open hours since; held: the last close is still beyond the level
export type Note = { k: string; px: number; at: number; ch: number; shut: boolean; plan: Terv; brk: Break | null };   // at: close of the last candle; ch: change since the close of the day before, in %
const sum = (b: Bar[], sec: number) => { const o: Bar[] = []; for (const x of b) { const t = Math.floor(x.time / sec) * sec, l = o[o.length - 1]; if (!l || l.time !== t) o.push({ ...x, time: t }); else { l.high = Math.max(l.high, x.high); l.low = Math.min(l.low, x.low); l.close = x.close; } } return o; };
async function yahoo(q: string): Promise<Bar[]> {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(q)}?interval=1h&range=6mo`, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store", signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`Yahoo ${r.status}`);
  const d = ((await r.json()) as { chart: { result?: { timestamp?: number[]; indicators: { quote: { open: (number | null)[]; high: (number | null)[]; low: (number | null)[]; close: (number | null)[] }[] } }[] } }).chart.result?.[0], z = d?.indicators.quote[0], out: Bar[] = [];
  d?.timestamp?.forEach((time, i) => { const [open, high, low, close] = [z!.open[i], z!.high[i], z!.low[i], z!.close[i]]; if (open && high && low && close) out.push({ time, open, high, low, close, volume: 0 }); }); return out;
}
/** The future trades day and night but stands above the index by a few hundred points, and jumps when the contract changes. Every candle is moved by the distance measured at the last close of the New York session before it. */
export function toCash(fut: Bar[], cash: Bar[]): Bar[] {
  const end = new Map<number, Bar>(); for (const x of cash) { const day = Math.floor(x.time / 86400), l = end.get(day); if (!l || x.time > l.time) end.set(day, x); }
  const at = new Map(fut.map((x) => [x.time + 3600, x.close])), gaps: [number, number][] = [];
  for (const x of [...end.values()].sort((a, b) => a.time - b.time)) { const t = Math.ceil(x.time / 3600) * 3600, f = at.get(t); if (f != null && Math.abs(f / x.close - 1) < 0.03) gaps.push([t, f - x.close]); }
  if (!gaps.length) return []; let i = 0; return fut.map((x) => { while (i + 1 < gaps.length && gaps[i + 1][0] <= x.time) i++; const g = gaps[i][1]; return { ...x, open: x.open - g, high: x.high - g, low: x.low - g, close: x.close - g }; });
}
async function bars(w: Watch, nowS: number): Promise<{ h1: Bar[]; h4: Bar[]; d1: Bar[] }> {
  if (w.y) {
    const raw = await yahoo(w.y), own = raw.filter((x) => x.time % 3600 === 0), h = w.k === "i:US30" ? toCash(own, await yahoo("^DJI")) : own, done = h.filter((x) => x.time + 3600 <= nowS);
    return { h1: done, h4: sum(done, 14400), d1: sum(done, 86400) };
  }
  if (w.ix) {
    const s = `OKXI:${w.ix}`, [h1, h4, d] = await Promise.all([loadBars(s, "1h", 500), loadBars(s, "4h", 300), loadBars(s, "1Dutc" as TF, 300)]); let d1 = d;
    if (d1.length < 100) { const c = await loadBars(`OKX:${w.k.slice(2)}-USDT-SWAP`, "1Dutc" as TF, 300).catch(() => [] as Bar[]), a = c[c.length - 1], b = d1[d1.length - 1]; if (c.length > d1.length && a && b) { const first = d1[0].time, g = (c.find((x) => x.time === first)?.close ?? a.close) - d1[0].close; d1 = [...c.filter((x) => x.time < first).map((x) => ({ ...x, open: x.open - g, high: x.high - g, low: x.low - g, close: x.close - g })), ...d1]; } }   // the index is younger than the contract
    return { h1, h4, d1 };
  }
  const src = inst(w.k)!.binance, [h, d1] = await Promise.all([loadBars(src, "1h", 1000), loadBars(src, "1d", 300)]), h1 = h.slice(0, -1);   // the newest row may still be the running hour
  return { h1, h4: sum(h1, 14400), d1 };
}
const LAST = 6;
/** The note of one market out of its candles; null when they are too few. */
export function noteOf(k: string, b: { h1: Bar[]; h4: Bar[]; d1: Bar[] }, nowS: number): Note | null {
  const shut = (x: Bar[], sec: number) => x.filter((q) => q.time + sec <= nowS && barOpen(k, q.time, sec)), h1 = shut(b.h1, 3600), h4 = shut(b.h4, 14400), d1 = shut(b.d1, 86400), last = h1[h1.length - 1]; if (!last) return null;
  const px = last.close, at = last.time + 3600, plan = tervOf(h1, h4, d1, px, fourTrends(h1, h4, d1, nowS, k), nowS); if (!plan) return null;
  let brk: Break | null = null;
  for (let i = Math.min(LAST, h1.length - 211); i >= 1; i--) {   // each of the last hours against the plan that stood before it
    const c = h1[h1.length - i], t = c.time, past = h1.slice(0, -i), p = tervOf(past, h4.filter((x) => x.time + 14400 <= t), d1.filter((x) => x.time + 86400 <= t), past[past.length - 1].close, plan.trends, t); if (!p) continue;
    if (p.up && c.close > p.up.hi) brk = { s: 1, p: p.up.hi, t: t + 3600, ago: i - 1, held: px > p.up.hi }; else if (p.dn && c.close < p.dn.lo) brk = { s: -1, p: p.dn.lo, t: t + 3600, ago: i - 1, held: px < p.dn.lo };
  }
  const day0 = Math.floor(last.time / 86400) * 86400, was = h1.filter((x) => x.time < day0).at(-1)?.close ?? px;
  return { k, px, at, ch: (px / was - 1) * 100, shut: !marketOpen(k, nowS) || nowS - at > 2.5 * 3600, plan, brk };
}
/** All of them, a few at a time so that the exchange does not turn us away. */
export async function readMarkets(list: Watch[], nowS: number): Promise<{ notes: Note[]; failed: string[] }> {
  const notes: Note[] = [], failed: string[] = [], q = [...list];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let w = q.shift(); w; w = q.shift()) { try { const n = noteOf(w.k, await bars(w, nowS), nowS); if (n) notes.push(n); else failed.push(`${w.t}: kevés gyertya`); } catch (e) { failed.push(`${w.t}: ${String(e).slice(0, 80)}`); } } }));
  return { notes, failed };
}
