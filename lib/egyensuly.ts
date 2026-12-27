// "Back to the equilibrium price" on 1m candles, the way one trader shows it. MEASUREMENT ONLY, nothing is traded.
// Rule, written before the run: research/2026-12-27/dovy-egyensuly-1p/RULES.md. Sells described, buys are the mirror.
import type { Bar } from "./market"; import { cell, type Cell, type Trade } from "./ketindex";

type Opt = { news: boolean; open: boolean; touch: boolean; max: number; fix: number; last: number; bias: 0 | 1 | -1; cost: number; three?: "G" | "Z" | "A"; against?: boolean; str?: boolean; pic?: boolean; flip?: "M" | "S" };
export type EqTrade = Trade & { side: 1 | -1; level: "H" | "NY"; px: number; stop: number; goal: number; rel: number; tg: number; min: number };
export type Clock = (t: number) => { day: string; min: number };
export const EQ: Opt = { news: true, open: true, touch: false, max: 1e9, fix: 0, last: 720, bias: 0, cost: 0.000041 };
export const EQ_IDEAS: [string, Partial<Opt>][] = [["fo", {}], ["csak hir", { open: false }], ["csak nyitas", { news: false }], ["nyitas, erintes utan", { news: false, touch: true }], ["cel 1.25-2R", { max: 2 }], ["fix 1.5R", { fix: 1.5 }], ["10:30-ig", { last: 630 }], ["irannyal", { bias: 1 }], ["irany ellen", { bias: -1 }]];
/** Second question (research/2026-12-27/dovy-harom-idosik/RULES.md): only when the 4h, 1h and 15m candles all point the way of the trade. */
export const EQ3: [string, Partial<Opt>][] = [["G", { three: "G" }], ["Z", { three: "Z" }], ["A", { three: "A" }], ["G+szerk", { three: "G", str: true }], ["Z+szerk", { three: "Z", str: true }], ["A+szerk", { three: "A", str: true }], ["szerk", { str: true }], ["G hir", { three: "G", open: false }], ["G nyitas", { three: "G", news: false }], ["G+szerk hir", { three: "G", str: true, open: false }], ["G ellen", { three: "G", against: true }], ["K", { pic: true, str: true }], ["K+G", { pic: true, str: true, three: "G" }], ["K+Z", { pic: true, str: true, three: "Z" }], ["K+A", { pic: true, str: true, three: "A" }], ["K+G nyitas", { pic: true, str: true, three: "G", news: false }], ["K+G hir", { pic: true, str: true, three: "G", open: false }], ["K+G fix 1.5R", { pic: true, str: true, three: "G", fix: 1.5 }]];

/** Last finished 4h and 1h candle on the same side of their own 20-candle average: 1, -1, or 0 when they disagree. */
export function lean(b: Bar[]): Int8Array {
  const out = new Int8Array(b.length), S = [3600, 14400].map((sec) => ({ sec, k: -1, c: 0, h: [] as number[], v: 0 }));
  for (let i = 0; i < b.length; i++) {
    for (const s of S) { const k = Math.floor(b[i].time / s.sec); if (k !== s.k) { if (s.k >= 0) { s.h.push(s.c); if (s.h.length > 20) s.h.shift(); if (s.h.length === 20) s.v = Math.sign(s.c - s.h.reduce((a, q) => a + q, 0) / 20); } s.k = k; } s.c = b[i].close; }
    out[i] = S[0].v === S[1].v ? S[0].v : 0; // candles up to i-1 only: the current hour is not finished
  }
  return out;
}
/** 1 / -1 when the 4h, 1h and 15m candles agree at the close of each minute, else 0. G: colour of the running candle, Z: colour of the last finished one, A: last finished close against its 20-candle average. 4h candles start at 18, 22, 2, 6, 10, 14 New York. */
export function three(b: Bar[], clock: Clock): Record<"G" | "Z" | "A", Int8Array> {
  const out = { G: new Int8Array(b.length), Z: new Int8Array(b.length), A: new Int8Array(b.length) }, S = [15, 60, 240].map((m) => ({ m, k: "", o: 0, c: 0, h: [] as number[], z: 0, a: 0 }));
  for (let i = 0; i < b.length; i++) { const ny = clock(b[i].time).min;
    for (const s of S) { const off = s.m === 240 ? (((ny - 120) % 240) + 240) % 240 : ((ny % s.m) + s.m) % s.m, k = String(Math.round(b[i].time / 60) - off);
      if (k !== s.k) { if (s.k) { s.z = Math.sign(s.c - s.o); s.h.push(s.c); if (s.h.length > 20) s.h.shift(); if (s.h.length === 20) s.a = Math.sign(s.c - s.h.reduce((q, w) => q + w, 0) / 20); } s.k = k; s.o = b[i].open; } s.c = b[i].close; }
    const all = (f: (s: (typeof S)[0]) => number) => { const v = f(S[0]); return v && S.every((s) => f(s) === v) ? v : 0; };
    out.G[i] = all((s) => Math.sign(s.c - s.o)); out.Z[i] = all((s) => s.z); out.A[i] = all((s) => s.a); }
  return out;
}
const exitAt = (h: (i: number) => number, l: (i: number) => number, o: (i: number) => number, c: (i: number) => number, e: number, end: number, px: number, st: number, tp: number) => { let i = e; for (; i < end; i++) { if (h(i) >= st) return { v: px - (i > e ? Math.max(st, o(i)) : st), i: i + 1 }; if (l(i) <= tp) return { v: px - tp, i: i + 1 }; } return { v: px - c(end - 1), i: end }; };
const view = (b: Bar[], s: 1 | -1) => ({ o: (i: number) => -s * b[i].open, h: (i: number) => (s < 0 ? b[i].high : -b[i].low), l: (i: number) => (s < 0 ? b[i].low : -b[i].high), c: (i: number) => -s * b[i].close });

/** The same signal the other way round (research/2026-12-27/dovy-forditva/RULES.md). M: stop and target change places, S: the same stop size and 1.5 times that as target. */
function flipped(b: Bar[], N: { min: number }[], x: EqTrade, i: number, first: number, end: number, how: "M" | "S", cost: number): EqTrade {
  const side = -x.side as 1 | -1, v = view(b, side), px = -side * x.px, R0 = x.rel * Math.abs(px), R = how === "M" ? x.tg * R0 : R0, T = how === "M" ? R0 : 1.5 * R0, y = exitAt(v.h, v.l, v.o, v.c, first, end, px, px + R, px - T);
  return { ...x, side, r: (y.v - cost * Math.abs(px)) / R, g: y.v / R, stop: -side * (px + R), goal: -side * (px - T), rel: R / Math.abs(px), tg: T / R, min: N[i].min };
}
export function eqReplay(b: Bar[], clock: Clock, L: Int8Array, opt: Partial<Opt> = {}, T3?: ReturnType<typeof three>): EqTrade[] {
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
        if (o.pic ? !(w.c(k) > E && w.c(k) < w.o(k)) : !(w.c(k - 1) > w.o(k - 1) && w.c(k) < w.o(k) && w.c(k) < w.o(k - 1) && w.c(k) > E)) continue;
        if (o.bias && L[k] * side * o.bias <= 0) continue;
        if (o.three && T3 && T3[o.three][k] * side * (o.against ? -1 : 1) <= 0) continue;
        if (o.str) { let p = -1; for (let i = k - 3; i > a + 1; i--) if (w.l(i) <= w.l(i - 1) && w.l(i) <= w.l(i - 2) && w.l(i) < w.l(i + 1) && w.l(i) < w.l(i + 2)) { p = i; break; } if (p < 0 || w.c(k) >= w.l(p)) continue; }
        let atr = 0, top = -Infinity; for (let i = k - 13; i <= k; i++) atr += tr[i] / 14; for (let i = k - 4; i <= k; i++) top = Math.max(top, w.h(i));
        if (o.pic) {   // a big candle through the structure, entered on its pullback (Ádám's picture of Dec 27, 17:35)
          const body = w.o(k) - w.c(k); if (body < 1.5 * atr) continue; const px0 = w.c(k) + 0.25 * body, st0 = w.c(k) + 0.75 * body; let f = -1; for (let i = e; i < Math.min(e + 5, end - 1); i++) { if (w.h(i) >= px0) { f = i; break; } if (w.l(i) <= E) break; }
          if (f < 0 || N[f].min >= o.last) continue; const pf = Math.max(px0, w.o(f)), Rf = st0 - pf, cf = o.cost * Math.abs(pf), go = (pf - E) / Rf; if (!(Rf > 0) || Rf < 3 * cf || go < Math.max(1.25, o.fix) || go > o.max) continue;
          const t2 = o.fix || go, y = w.h(f) >= st0 ? { v: pf - st0, i: f + 1 } : exitAt(w.h, w.l, w.o, w.c, f + 1, end, pf, st0, pf - t2 * Rf);
          out.push({ t: b[f].time, r: (y.v - cf) / Rf, g: y.v / Rf, div: true, side, level: v.k, px: -side * pf, stop: -side * st0, goal: v.p, rel: Rf / Math.abs(pf), tg: t2, min: N[f].min }); if (o.flip) out.push(flipped(b, N, out.pop()!, f, f + 1, end, o.flip, o.cost)); busy = y.i; cnt++; break;
        }
        const px = w.o(e), st = top + 0.05 * atr, R = st - px, co = o.cost * Math.abs(px), far = (px - E) / R; if (!(R > 0) || R < 3 * co || far < Math.max(1.25, o.fix) || far > o.max) continue;
        const tg = o.fix || far, x = exitAt(w.h, w.l, w.o, w.c, e, end, px, st, px - tg * R);
        out.push({ t: b[e].time, r: (x.v - co) / R, g: x.v / R, div: true, side, level: v.k, px: b[e].open, stop: -side * st, goal: v.p, rel: R / Math.abs(px), tg, min: N[e].min }); if (o.flip) out.push(flipped(b, N, out.pop()!, e, e, end, o.flip, o.cost)); busy = x.i; cnt++; break;
      }
    }
  }
  return out;
}
/** The same trades at a random minute of a random day, 9:35 to 12:00: same side, same stop and target in percent. */
export function eqRandom(b: Bar[], clock: Clock, z: EqTrade[], reps: number, cost = EQ.cost, way?: Int8Array): Trade[] {
  const N = b.map((x) => clock(x.time)), at: number[] = [], stopAt = new Int32Array(b.length); for (let i = b.length - 1, e = b.length; i >= 0; i--) { if (i === b.length - 1 || N[i].day !== N[i + 1].day || (N[i].min < 960 && N[i + 1].min >= 960)) e = i + 1; stopAt[i] = e; if (N[i].min >= 575 && N[i].min < 720) at.push(i); }
  let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, out: Trade[] = [];
  for (let q = 0; q < reps; q++) for (const x of z) { let e = at[Math.floor(rnd() * at.length)]; if (way) for (let t = 0; t < 400 && way[e - 1] !== x.side; t++) e = at[Math.floor(rnd() * at.length)]; const w = view(b, x.side), px = w.o(e), R = x.rel * Math.abs(px), v = exitAt(w.h, w.l, w.o, w.c, e, stopAt[e], px, px + R, px - x.tg * R).v; out.push({ t: b[e].time, r: (v - cost * Math.abs(px)) / R, g: v / R, div: false }); }
  return out;
}
export function eqTable(b: Bar[], clock: Clock, from: number): { v: Record<string, Cell>; rnd: Cell; all: EqTrade[] } {
  const L = lean(b), z = EQ_IDEAS.map(([n, o]) => [n, eqReplay(b, clock, L, o).filter((x) => x.t >= from)] as const);
  return { v: Object.fromEntries(z.map(([n, x]) => [n, cell(x)])), rnd: cell(eqRandom(b.filter((x) => x.time >= from), clock, z[0][1], 10)), all: z[0][1] };
}
export function eq3Table(b: Bar[], clock: Clock, from: number): { v: Record<string, Cell>; rnd: Cell; all: EqTrade[] } {
  const T = three(b, clock), L = new Int8Array(b.length), z = EQ3.map(([n, o]) => [n, eqReplay(b, clock, L, o, T).filter((x) => x.t >= from)] as const), k = b.findIndex((x) => x.time >= from);
  return { v: Object.fromEntries(z.map(([n, x]) => [n, cell(x)])), rnd: cell(eqRandom(b.slice(k), clock, z[0][1], 10, EQ.cost, T.G.slice(k))), all: z[0][1] };
}

/** Third question (research/2026-12-27/dovy-hir-tamasz/RULES.md): the news price as support, traded away from it towards the 9:30 open. */
type Sup = { goal?: boolean; pct?: number; three?: "G" | "A"; quiet?: boolean; flip?: "M" | "S" };
export const SUP: [string, Sup][] = [["fo", {}], ["cel a nyito", { goal: true }], ["fix stop", { pct: 0.00083 }], ["G", { three: "G" }], ["A", { three: "A" }], ["nem hirnap", { quiet: true }]];
export function supReplay(b: Bar[], clock: Clock, T3: ReturnType<typeof three>, opt: Sup = {}, random = 0): EqTrade[] {
  const out: EqTrade[] = [], N = b.map((x) => clock(x.time)); let s = 777; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let a = 0, z = 0; a < b.length; a = z) {
    z = a; while (z < b.length && N[z].day === N[a].day) z++;
    let i0 = -1, i8 = -1, end = z; for (let i = a; i < z; i++) { if (N[i].min === 510) i8 = i; if (N[i].min === 570) i0 = i; if (i0 >= 0 && N[i].min >= 960 && end === z) end = i; }
    if (i0 < a + 14 || i8 < 0) continue; let q = 0, n = 0; for (let i = a; i < i8; i++) if (N[i].min >= 450 && N[i].min < 510) { q += b[i].high - b[i].low; n++; }
    if (n < 20 || (b[i8].high - b[i8].low >= 5 * (q / n)) === !!opt.quiet) continue;
    const H = b[i8].open, O = b[i0].open, side: 1 | -1 = O > H ? 1 : -1, w = view(b, side === 1 ? -1 : 1), h = side * H, goal = side * O; if (H === O) continue; // w is written for sells: seen with the opposite side, prices rise the way of the trade
    let busy = 0, cnt = 0;
    for (let k = i0 + 1; k < end - 1; k++) { const e = k + 1; if (N[e].min < 575 || N[e].min >= 720 || e < busy || cnt >= 5) continue;
      if (!(w.c(k) > h && w.c(k) > w.o(k) && w.c(k - 1) <= h)) continue; if (opt.three && T3[opt.three][k] * side <= 0) continue;
      let lo = Infinity, atr = 0; for (let i = Math.max(i0, k - 9); i <= k; i++) lo = Math.min(lo, w.l(i)); if (!(lo < h)) continue; for (let i = k - 13; i <= k; i++) atr += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close);
      const px = w.o(e), R = opt.pct ? opt.pct * Math.abs(px) : px - (lo - 0.05 * (atr / 14)), co = EQ.cost * Math.abs(px), far = (goal - px) / R; if (!(R > 0) || R < 3 * co || far < (opt.goal ? 1.25 : 1)) continue; const tg = opt.goal ? far : 1.5;
      const go = (i: number, p: number, r: number) => { const v = view(b, side); return exitAt(v.h, v.l, v.o, v.c, i, end, -p, -(p - r), -(p + tg * r)); }, x = go(e, px, R); busy = x.i; cnt++;
      const row = (i: number, p: number, r: number, v: number): EqTrade => ({ t: b[i].time, r: (v - EQ.cost * Math.abs(p)) / r, g: v / r, div: true, side, level: "H", px: b[i].open, stop: side * (p - r), goal: O, rel: r / Math.abs(p), tg, min: N[i].min });
      if (!random) out.push(opt.flip ? flipped(b, N, row(e, px, R, x.v), e, e, end, opt.flip, EQ.cost) : row(e, px, R, x.v)); else { const pool: number[] = []; for (let i = i0; i < end - 1; i++) if (N[i].min >= 575 && N[i].min < 720) pool.push(i); for (let m = 0; m < random; m++) { const i = pool[Math.floor(rnd() * pool.length)], p = w.o(i), r = (R / Math.abs(px)) * Math.abs(p); out.push(row(i, p, r, go(i, p, r).v)); } } }
  }
  return out;
}
export function supTable(b: Bar[], clock: Clock, from: number): { v: Record<string, Cell>; rnd: Cell; all: EqTrade[] } {
  const T = three(b, clock), f = (x: EqTrade[]) => x.filter((q) => q.t >= from), z = SUP.map(([n, o]) => [n, f(supReplay(b, clock, T, o))] as const);
  return { v: Object.fromEntries(z.map(([n, x]) => [n, cell(x)])), rnd: cell(f(supReplay(b, clock, T, {}, 10))), all: [...z[0][1], ...z[2][1]] };
}
const FLIP: [string, Partial<Opt>][] = [["alap", {}], ["G", { three: "G" }], ["Z", { three: "Z" }], ["A", { three: "A" }], ["szerk", { str: true }], ["K", { pic: true, str: true }], ["K+G", { pic: true, str: true, three: "G" }]];
export function flipTable(b: Bar[], clock: Clock, from: number): { v: Record<string, Cell>; rnd: Cell; all: EqTrade[] } {
  const T = three(b, clock), L = new Int8Array(b.length), f = (x: EqTrade[]) => cell(x.filter((q) => q.t >= from)), v: Record<string, Cell> = {};
  for (const flip of ["M", "S"] as const) { for (const [n, o] of FLIP) v[`${n} ${flip}`] = f(eqReplay(b, clock, L, { ...o, flip }, T)); for (const [n, o] of SUP.filter((q) => ["fo", "fix stop", "nem hirnap"].includes(q[0]))) v[`tamasz ${n} ${flip}`] = f(supReplay(b, clock, T, { ...o, flip })); }
  return { v, rnd: cell([]), all: [] };
}
