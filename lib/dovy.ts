// "Dovy listája", Nasdaq (QQQ), 5m, LAB ONLY, a tenth of the usual lab risk (Dec 26, Ádám: "Tedd be a laborba").
// Built from what the trader says in 126 of his videos; the numbers below are ours. All four must be there, sells mirrored:
//   1 direction: last week's candle when its body is at least half of it, otherwise the daily structure (last broken swing)
//   2 range: the 24 candles before are at most 6 ATR14 tall, with at least two touches of both edges (within 0.25 ATR, 3 candles apart)
//   3 sweep, 9:30 to 12:00 New York: the price goes under the range and a candle closes back inside within 3 candles
//   4 gap: a new buying gap within 12 candles, or a close above the selling gap left by the push; limit at its edge, 24 candles, before 12:00
// Stop 0.05 ATR behind the sweep, target 4 times the risk, out at 16:00, at most two trades a day and side.
// research/2026-12-26/dovy-sajat, QQQ 2016–June 2025, all hours, 0.01 % costs: +0.41R, 117 trades, t 2.3, 9 of 10 years positive; against the direction −0.06R.
// This file = the research code: 117 of 117 trades the same. The best of 30 cells and below our bar of t 2.5: NOT proven. On gold it lost.
// Candles it had never seen, June 18, 2025 to Dec 26, 2026 (scan route, ?dovy=2025-06-18): −0.30R, 23 trades; all 140 together +0.29R. Review after 20 closed trades.
import type { Bar } from "./market";

export const DOVY = { key: "dovy_list", risk: 0.1, n: 24, from: 570, to: 720, out: 960, target: 4, cost: 0.0001 };
export type Side = 1 | -1;
export type Setup = { side: Side; k: number; ready: number; limit: number; stop: number; poc: number; overPoc: boolean };
type M = { o: number[]; h: number[]; l: number[]; c: number[]; v: number[]; a: number[] };

const F = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
const seen = new Map<number, { day: string; min: number }>();
/** New York minute of the day, and the trading day, which starts at 18:00 the evening before (as in the test). */
export function nyOf(t: number) {
  const hour = Math.floor(t / 3600); let x = seen.get(hour);
  if (!x) { const p = F.formatToParts(new Date(hour * 3600000)), g = (k: string) => +p.find((q) => q.type === k)!.value, d = new Date(Date.UTC(g("year"), g("month") - 1, g("day") + (g("hour") >= 18 ? 1 : 0)));
    if (seen.size > 200000) seen.clear(); seen.set(hour, (x = { day: d.toISOString().slice(0, 10), min: g("hour") * 60 })); }
  return { day: x.day, min: x.min + Math.floor((t % 3600) / 60) };
}
/** Direction for every trading day, from candles of any size up to one hour; the day itself is never used. */
export function directions(bars: Bar[], extra?: string): Map<string, number> {
  const D: { day: string; o: number; h: number; l: number; c: number }[] = [];
  for (const b of bars) { const day = nyOf(b.time).day, x = D[D.length - 1]; if (x?.day === day) { x.h = Math.max(x.h, b.high); x.l = Math.min(x.l, b.low); x.c = b.close; } else D.push({ day, o: b.open, h: b.high, l: b.low, c: b.close }); }
  const d = D.filter((x) => x.h > x.l), week = (day: string) => { const t = Date.parse(day) / 86400000; return Math.floor((t - 2) / 7); };   // weeks run Saturday to Friday
  const S: number[] = []; let sh = NaN, sl = NaN, s = 0;
  d.forEach((x, i) => { const k = i - 2;
    if (k >= 2) { const w = d.slice(k - 2, k + 3); if (d[k].h === Math.max(...w.map((q) => q.h))) sh = d[k].h; if (d[k].l === Math.min(...w.map((q) => q.l))) sl = d[k].l; }
    if (x.c > sh) s = 1; else if (x.c < sl) s = -1; S.push(s); });
  const W: { w: number; o: number; h: number; l: number; c: number }[] = [];
  for (const x of d) { const w = week(x.day), y = W[W.length - 1]; if (y?.w === w) { y.h = Math.max(y.h, x.h); y.l = Math.min(y.l, x.l); y.c = x.c; } else W.push({ w, o: x.o, h: x.h, l: x.l, c: x.c }); }
  const dir = (day: string, i: number) => { const w = week(day); let y: (typeof W)[0] | undefined; for (const q of W) { if (q.w >= w) break; y = q; }
    const body = y ? (y.c - y.o) / (y.h - y.l) : 0; return Math.abs(body) >= 0.5 ? Math.sign(body) : i > 0 ? S[i - 1] : 0; };
  const out = new Map(d.map((x, i) => [x.day, dir(x.day, i)] as [string, number]));
  if (extra && !out.has(extra)) out.set(extra, dir(extra, d.length));
  return out;
}
export function mirror(b: Bar[], side: Side): M {
  const u = side > 0, m: M = { o: b.map((x) => side * x.open), h: b.map((x) => (u ? x.high : -x.low)), l: b.map((x) => (u ? x.low : -x.high)), c: b.map((x) => side * x.close), v: b.map((x) => x.volume), a: [] };
  let sum = 0; const tr = m.h.map((h, i) => Math.max(h, m.c[Math.max(0, i - 1)]) - Math.min(m.l[i], m.c[Math.max(0, i - 1)]));
  tr.forEach((x, i) => { sum += x - (i >= 14 ? tr[i - 14] : 0); m.a.push(i >= 13 ? sum / 14 : NaN); });
  return m;
}
/** The order that a sweep at candle k leaves behind, or null; it only looks at candles up to `end` (exclusive). Prices are mirrored for sells. */
export function setupAt(m: M, k: number, side: Side, end = m.c.length): Setup | null {
  const N = DOVY.n; if (k < 60 || k >= end) return null;
  const a = m.a[k - 1]; if (!(a > 0)) return null;
  let lo = Infinity, hi = -Infinity; for (let x = k - N; x < k; x++) { lo = Math.min(lo, m.l[x]); hi = Math.max(hi, m.h[x]); }
  if (!(m.l[k] < lo) || hi - lo > 6 * a) return null;
  let tl = 0, th = 0, pl = -9, ph = -9;
  for (let x = k - N; x < k; x++) { if (m.l[x] <= lo + 0.25 * a && x - pl >= 3) { tl++; pl = x; } if (m.h[x] >= hi - 0.25 * a && x - ph >= 3) { th++; ph = x; } }
  if (tl < 2 || th < 2) return null;
  let r = -1, g = m.l[k]; for (let x = k; x < Math.min(k + 4, end); x++) { g = Math.min(g, m.l[x]); if (m.c[x] > lo && m.c[x] <= hi) { r = x; break; } }
  if (r < 0) return null;
  let bg = NaN; for (let x = k + 1; x > k - 8; x--) if (x <= r && m.h[x] < m.l[x - 2]) { bg = m.l[x - 2]; break; }
  for (let x = r; x < Math.min(r + 13, end); x++) {
    if (m.l[x] < g) return null;
    const fresh = x >= k + 2 && m.l[x] > m.h[x - 2]; if (!fresh && !(m.c[x] > bg)) continue;
    // the price where most was traded inside the range (volume profile of 40 steps): only noted, it is not a condition
    const bin = new Array(40).fill(0), h = hi - lo, at = (p: number) => Math.min(39, Math.max(0, Math.trunc(((p - lo) / h) * 40)));
    for (let j = k - N; j < k; j++) { const p = at(m.l[j]), q = at(m.h[j]); for (let y = p; y <= q; y++) bin[y] += m.v[j] / (q - p + 1); }
    const poc = lo + ((bin.indexOf(Math.max(...bin)) + 0.5) * h) / 40;
    return { side, k, ready: x, limit: fresh ? m.l[x] : bg, stop: g - 0.05 * a, poc, overPoc: m.c.slice(r, x + 1).some((c) => c > poc) };
  }
  return null;
}
/** Orders waiting in the market after the last closed candle: ready, not yet touched, not expired. Prices are real ones. */
export function waiting(b: Bar[], day: string, dir: number): (Setup & { id: number })[] {
  if (!dir) return [];
  const side = dir as Side, m = mirror(b, side), out: (Setup & { id: number })[] = [], last = b.length - 1;
  for (let k = last; k >= 60; k--) {
    const n = nyOf(b[k].time); if (n.day !== day || n.min < DOVY.from) break; if (n.min >= DOVY.to) continue;
    const s = setupAt(m, k, side); if (!s || last - s.ready >= 24) continue;
    if (m.l.slice(s.ready + 1).some((x) => x <= s.limit)) continue;
    const R = s.limit - s.stop; if (R <= 0 || R < 3 * DOVY.cost * Math.abs(s.limit)) continue;
    out.push({ ...s, limit: side * s.limit, stop: side * s.stop, poc: side * s.poc, id: b[k].time });
  }
  return out;
}
export type Past = { time: number; side: Side; r: number; poc: boolean; entry: number };
/** The whole past, candle by candle, exactly as in the research code: the stop first inside a candle, costs taken off. */
export function replay(b: Bar[], dirs: Map<string, number>): Past[] {
  const out: Past[] = [], N = b.map((x) => nyOf(x.time));
  for (const side of [1, -1] as Side[]) {
    const m = mirror(b, side); let next = 60, day = "", n = 0;
    for (let k = 60; k < b.length - 2; k++) {
      if (k < next || N[k].min < DOVY.from || N[k].min >= DOVY.to) continue;
      if (N[k].day !== day) { day = N[k].day; n = 0; }
      if (n >= 2 || (dirs.get(day) ?? 0) !== side) continue;
      const s = setupAt(m, k, side); if (!s) continue;
      let e = -1; for (let x = s.ready + 1; x < Math.min(s.ready + 25, b.length); x++) { if (N[x].min >= DOVY.to || N[x].day !== day) break; if (m.l[x] <= s.limit) { e = x; break; } }
      if (e < 0) continue;
      const px = Math.min(m.o[e], s.limit), R = px - s.stop, co = DOVY.cost * Math.abs(px); if (R <= 0 || R < 3 * co) continue;
      let v = NaN, x = e; for (; x < b.length && N[x].day === day && N[x].min < DOVY.out; x++) { if (m.l[x] <= s.stop) { v = (x > e ? Math.min(s.stop, m.o[x]) : s.stop) - px; break; } if (x > e && m.h[x] >= px + DOVY.target * R) { v = DOVY.target * R; break; } }
      if (Number.isNaN(v)) { if (x <= e) continue; v = m.c[x - 1] - px; }
      out.push({ time: b[e].time, side, r: (v - co) / R, poc: s.overPoc, entry: Math.abs(px) }); next = x + 1; n++;
    }
  }
  return out.sort((p, q) => p.time - q.time);
}
