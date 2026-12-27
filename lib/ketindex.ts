// Two markets that usually move together: one makes a new extreme, the other does not ("SMT divergence"). MEASUREMENT ONLY, nothing is traded.
// Rule, written before the run: research/2026-12-27/ket-index/RULES.md. Sells described, buys are the mirror.
import type { Bar } from "./market";

export type Cell = { n: number; w: number; r: number; g: number; s2: number; sn: number; n2: number };
type Opt = { costX: number; costY: number; tg: number; weak: boolean; last: number; day: boolean };
type M = { o: Float64Array; h: Float64Array; l: Float64Array; c: Float64Array; a: Float64Array };
export type Trade = { t: number; r: number; g: number; div: boolean };

/** The candles both markets have, in order. `day` numbers the New York day (or stays 0 for markets that never close), `min` is the New York minute. */
export type Pair = { t: number[]; x: Bar[]; y: Bar[]; day: number[]; min: number[] };
export function align(x: Bar[], y: Bar[], clock: ((t: number) => { day: number; min: number } | null) | null): Pair {
  const by = new Map(y.map((b) => [b.time, b])), out: Pair = { t: [], x: [], y: [], day: [], min: [] };
  for (const b of x) { const q = by.get(b.time); if (!q) continue; const k = clock ? clock(b.time) : { day: 0, min: 0 }; if (!k) continue; out.t.push(b.time); out.x.push(b); out.y.push(q); out.day.push(k.day); out.min.push(k.min); }
  return out;
}
function mk(b: Bar[], s: 1 | -1): M { // s = 1: as it is (sells at highs); -1: upside down (buys at lows)
  const n = b.length, m: M = { o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), a: new Float64Array(n) }; let sum = 0; const tr = new Float64Array(n);
  for (let i = 0; i < n; i++) { const q = b[i], pc = i ? b[i - 1].close : q.close; m.o[i] = s * q.open; m.c[i] = s * q.close; m.h[i] = s > 0 ? q.high : -q.low; m.l[i] = s > 0 ? q.low : -q.high; tr[i] = Math.max(q.high, pc) - Math.min(q.low, pc); sum += tr[i] - (i >= 14 ? tr[i - 14] : 0); m.a[i] = i >= 13 ? sum / 14 : NaN; }
  return m;
}
const top = (v: Float64Array, a: number, b: number) => { let m = -Infinity; for (let i = a; i <= b; i++) if (v[i] > m) m = v[i]; return m; };

export function ketReplay(p: Pair, o: Opt): Trade[] {
  const out: Trade[] = [], n = p.t.length;
  for (const s of [1, -1] as const) {
    const X = mk(p.x, s), Y = mk(p.y, s), busy = [0, 0]; let P = -1;
    for (let k = 12; k < n - 1; k++) {
      const q = k - 5; if (o.day && P >= 0 && p.day[P] !== p.day[k]) P = -1;
      if ((!o.day || p.day[q - 5] === p.day[k]) && X.h[q] >= top(X.h, q - 5, k)) P = q;
      if (P < 0) continue; if (k - P > 60) { P = -1; continue; }
      if (!(X.h[k] > X.h[P])) continue;
      const sp = P; P = -1; let r = -1, hi = X.h[k];
      for (let i = k; i < Math.min(k + 4, n - 1); i++) { if (o.day && p.day[i] !== p.day[k]) break; hi = Math.max(hi, X.h[i]); if (X.c[i] < X.h[sp]) { r = i; break; } }
      if (r < 0) { k += 3; continue; }
      const e = r + 1; k = r;
      if (o.day && (p.day[e] !== p.day[r] || p.min[e] >= o.last)) continue;
      const div = !(top(Y.h, sp + 6, r) > top(Y.h, Math.max(0, sp - 5), sp + 5)), T = o.weak ? Y : X, cost = o.weak ? o.costY : o.costX;
      const px = T.o[e], st = (o.weak ? top(Y.h, Math.max(0, r - 11), r) : hi) + 0.05 * T.a[r], R = st - px, co = cost * Math.abs(px), slot = div ? 1 : 0;
      if (!(R > 0) || R < 3 * co || e < busy[slot]) continue;
      const tp = px - o.tg * R; let v = NaN, i = e;
      for (; i < n && (o.day ? p.day[i] === p.day[e] : i < e + 96); i++) { if (T.h[i] >= st) { v = px - (i > e ? Math.max(st, T.o[i]) : st); break; } if (T.l[i] <= tp) { v = px - tp; break; } }
      if (Number.isNaN(v)) v = px - T.c[i - 1];
      busy[slot] = i; out.push({ t: p.t[e], r: (v - co) / R, g: v / R, div });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
/** Sums that can be added up across periods; s2, sn and n2 are over days, for a t that counts one day once. */
export function cell(z: Trade[]): Cell {
  const d = new Map<number, [number, number]>(), c: Cell = { n: 0, w: 0, r: 0, g: 0, s2: 0, sn: 0, n2: 0 };
  for (const x of z) { c.n++; if (x.r > 0) c.w++; c.r += x.r; c.g += x.g; const k = Math.floor(x.t / 86400), q = d.get(k) ?? [0, 0]; q[0] += x.r; q[1]++; d.set(k, q); }
  for (const [a, b] of d.values()) { c.s2 += a * a; c.sn += a * b; c.n2 += b * b; } return c;
}
export function to15(b: Bar[]): Bar[] {
  const out: Bar[] = []; for (const q of b) { const t = Math.floor(q.time / 900) * 900, l = out.at(-1); if (l && l.time === t) { l.high = Math.max(l.high, q.high); l.low = Math.min(l.low, q.low); l.close = q.close; l.volume += q.volume; } else out.push({ ...q, time: t }); } return out;
}
export const KET: [string, Partial<Opt> & { m15?: boolean }][] = [["fo 3R", {}], ["gyengebbik", { weak: true }], ["2R", { tg: 2 }], ["12:00-ig", { last: 720 }], ["15 perc", { m15: true }]];
/** Every variant, both markets in both roles. */
export function ketTable(x: Bar[], y: Bar[], clock: Parameters<typeof align>[2], cx: number, cy: number, from = 0): Record<string, Cell[]> {
  const a: Pair[][] = [[align(x, y, clock), align(y, x, clock)], []]; a[1] = [align(to15(x), to15(y), clock), align(to15(y), to15(x), clock)];
  return Object.fromEntries(KET.map(([n, v]) => { const { m15, ...o } = v, z = a[m15 ? 1 : 0].flatMap((p, i) => ketReplay(p, { costX: i ? cy : cx, costY: i ? cx : cy, tg: 3, weak: false, last: 900, day: !!clock, ...o })).filter((q) => q.t >= from); return [n, [cell(z.filter((q) => q.div)), cell(z.filter((q) => !q.div))]]; }));
}
