// "Back to the equilibrium price" on 1m candles, the way one trader shows it. MEASUREMENT ONLY, nothing is traded.
// Rule, written before the run: research/2026-12-27/dovy-egyensuly-1p/RULES.md. Sells described, buys are the mirror.
import type { Bar } from "./market"; import { cell, type Cell, type Trade } from "./ketindex";

type Opt = { news: boolean; open: boolean; touch: boolean; max: number; fix: number; last: number; bias: 0 | 1 | -1; cost: number };
export type EqTrade = Trade & { side: 1 | -1; level: "H" | "NY"; px: number; stop: number; goal: number; rel: number; tg: number; min: number };
export type Clock = (t: number) => { day: string; min: number };
export const EQ: Opt = { news: true, open: true, touch: false, max: 1e9, fix: 0, last: 720, bias: 0, cost: 0.000041 };
export const EQ_IDEAS: [string, Partial<Opt>][] = [["fo", {}], ["csak hir", { open: false }], ["csak nyitas", { news: false }], ["nyitas, erintes utan", { news: false, touch: true }], ["cel 1.25-2R", { max: 2 }], ["fix 1.5R", { fix: 1.5 }], ["10:30-ig", { last: 630 }], ["irannyal", { bias: 1 }], ["irany ellen", { bias: -1 }]];

/** Last finished 4h and 1h candle on the same side of their own 20-candle average: 1, -1, or 0 when they disagree. */
export function lean(b: Bar[]): Int8Array {
  const out = new Int8Array(b.length), S = [3600, 14400].map((sec) => ({ sec, k: -1, c: 0, h: [] as number[], v: 0 }));
  for (let i = 0; i < b.length; i++) {
    for (const s of S) { const k = Math.floor(b[i].time / s.sec); if (k !== s.k) { if (s.k >= 0) { s.h.push(s.c); if (s.h.length > 20) s.h.shift(); if (s.h.length === 20) s.v = Math.sign(s.c - s.h.reduce((a, q) => a + q, 0) / 20); } s.k = k; } s.c = b[i].close; }
    out[i] = S[0].v === S[1].v ? S[0].v : 0; // candles up to i-1 only: the current hour is not finished
  }
  return out;
}
const exitAt = (h: (i: number) => number, l: (i: number) => number, o: (i: number) => number, c: (i: number) => number, e: number, end: number, px: number, st: number, tp: number) => { let i = e; for (; i < end; i++) { if (h(i) >= st) return { v: px - (i > e ? Math.max(st, o(i)) : st), i: i + 1 }; if (l(i) <= tp) return { v: px - tp, i: i + 1 }; } return { v: px - c(end - 1), i: end }; };
const view = (b: Bar[], s: 1 | -1) => ({ o: (i: number) => -s * b[i].open, h: (i: number) => (s < 0 ? b[i].high : -b[i].low), l: (i: number) => (s < 0 ? b[i].low : -b[i].high), c: (i: number) => -s * b[i].close });

export function eqReplay(b: Bar[], clock: Clock, L: Int8Array, opt: Partial<Opt> = {}): EqTrade[] {
  const o = { ...EQ, ...opt }, out: EqTrade[] = [], N = b.map((x) => clock(x.time)), tr = b.map((x, i) => Math.max(x.high, i ? b[i - 1].close : x.high) - Math.min(x.low, i ? b[i - 1].close : x.low));
  for (let a = 0, z = 0; a < b.length; a = z) {
    z = a; while (z < b.length && N[z].day === N[a].day) z++;
    let i0 = -1, i8 = -1, end = z; for (let i = a; i < z; i++) { if (N[i].min === 510) i8 = i; if (N[i].min === 570) i0 = i; if (i0 >= 0 && N[i].min >= 960 && end === z) end = i; }
    if (i0 < a + 14) continue; let busy = 0, cnt = 0, news = NaN;
    if (i8 >= 0) { let s = 0, n = 0; for (let i = a; i < i8; i++) if (N[i].min >= 450 && N[i].min < 510) { s += b[i].high - b[i].low; n++; } if (n >= 20 && b[i8].high - b[i8].low >= 5 * (s / n)) news = b[i8].open; }
    const levels = [...(o.news && !Number.isNaN(news) ? [{ k: "H" as const, p: news, need: true }] : []), ...(o.open ? [{ k: "NY" as const, p: b[i0].open, need: o.touch }] : [])], hit = levels.map(() => false);
    for (let k = i0 + 1; k < end - 1; k++) {
      levels.forEach((v, q) => { if (!hit[q] && b[k - 1].low <= v.p && b[k - 1].high >= v.p && (v.k === "H" || k - 1 > i0)) hit[q] = true; });
      const e = k + 1; if (N[e].min < 575 || N[e].min >= o.last || cnt >= 5 || e < busy) continue;
      for (let q = 0; q < levels.length; q++) {
        const v = levels[q]; if (v.need && !hit[q]) continue; const side: 1 | -1 = b[k].close > v.p ? -1 : 1, w = view(b, side), E = -side * v.p;
        if (!(w.c(k - 1) > w.o(k - 1) && w.c(k) < w.o(k) && w.c(k) < w.o(k - 1) && w.c(k) > E)) continue;
        if (o.bias && L[k] * side * o.bias <= 0) continue;
        let atr = 0, top = -Infinity; for (let i = k - 13; i <= k; i++) atr += tr[i] / 14; for (let i = k - 4; i <= k; i++) top = Math.max(top, w.h(i));
        const px = w.o(e), st = top + 0.05 * atr, R = st - px, co = o.cost * Math.abs(px), far = (px - E) / R; if (!(R > 0) || R < 3 * co || far < Math.max(1.25, o.fix) || far > o.max) continue;
        const tg = o.fix || far, x = exitAt(w.h, w.l, w.o, w.c, e, end, px, st, px - tg * R);
        out.push({ t: b[e].time, r: (x.v - co) / R, g: x.v / R, div: true, side, level: v.k, px: b[e].open, stop: -side * st, goal: v.p, rel: R / Math.abs(px), tg, min: N[e].min }); busy = x.i; cnt++; break;
      }
    }
  }
  return out;
}
/** The same trades at a random minute of a random day, 9:35 to 12:00: same side, same stop and target in percent. */
export function eqRandom(b: Bar[], clock: Clock, z: EqTrade[], reps: number, cost = EQ.cost): Trade[] {
  const N = b.map((x) => clock(x.time)), at: number[] = [], stopAt = new Int32Array(b.length); for (let i = b.length - 1, e = b.length; i >= 0; i--) { if (i === b.length - 1 || N[i].day !== N[i + 1].day || (N[i].min < 960 && N[i + 1].min >= 960)) e = i + 1; stopAt[i] = e; if (N[i].min >= 575 && N[i].min < 720) at.push(i); }
  let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, out: Trade[] = [];
  for (let q = 0; q < reps; q++) for (const x of z) { const e = at[Math.floor(rnd() * at.length)], w = view(b, x.side), px = w.o(e), R = x.rel * Math.abs(px), v = exitAt(w.h, w.l, w.o, w.c, e, stopAt[e], px, px + R, px - x.tg * R).v; out.push({ t: b[e].time, r: (v - cost * Math.abs(px)) / R, g: v / R, div: false }); }
  return out;
}
export function eqTable(b: Bar[], clock: Clock, from: number): { v: Record<string, Cell>; rnd: Cell; all: EqTrade[] } {
  const L = lean(b), z = EQ_IDEAS.map(([n, o]) => [n, eqReplay(b, clock, L, o).filter((x) => x.t >= from)] as const);
  return { v: Object.fromEntries(z.map(([n, x]) => [n, cell(x)])), rnd: cell(eqRandom(b.filter((x) => x.time >= from), clock, z[0][1], 10)), all: z[0][1] };
}
