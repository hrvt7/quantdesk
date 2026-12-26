// Research only (research/2026-12-26/wick-pontos): the "wick theory" as its author says it in his videos, replayed on past candles. It opens nothing.
// Equilibrium = the price New York opens at (9:30). Trade only when the opening price and an unfilled long wick (30m, wick longer than the body) lie on the same side,
// after a sweep of an earlier low that leaves a gap which the price closes back through; target = the opening price, stop behind the sweep.
import { mirror, nyOf, type Side } from "./dovy";
import type { Bar } from "./market";

export type Opt = { retest?: boolean; be?: boolean; wick?: boolean; fixed?: number; against?: boolean; cost: number };
export type T = { time: number; side: Side; r: number; g: number };
function prep(b: Bar[]) {
  const N = b.map((x) => nyOf(x.time)), n = b.length;
  // 30m candles
  const hs: { t: number; o: number; h: number; l: number; c: number }[] = [], at = new Int32Array(n);
  for (let i = 0; i < n; i++) { const t = Math.floor(b[i].time / 1800); const x = hs[hs.length - 1]; if (x?.t === t) { x.h = Math.max(x.h, b[i].high); x.l = Math.min(x.l, b[i].low); x.c = b[i].close; } else hs.push({ t, o: b[i].open, h: b[i].high, l: b[i].low, c: b[i].close }); at[i] = hs.length - 1; }
  const atr: number[] = []; { let s = 0; const tr = hs.map((x, i) => Math.max(x.h, hs[Math.max(0, i - 1)].c) - Math.min(x.l, hs[Math.max(0, i - 1)].c)); tr.forEach((x, i) => { s += x - (i >= 14 ? tr[i - 14] : 0); atr.push(i >= 13 ? s / 14 : NaN); }); }
  const wicks = (i: number, up: boolean) => { const now = at[i], r: number[] = []; let reach = up ? -Infinity : Infinity;   // middle prices of the long wicks no later body has reached
    for (let j = now - 1; j >= Math.max(14, now - 48); j--) { const x = hs[j], body = Math.abs(x.c - x.o), top = Math.max(x.o, x.c), bot = Math.min(x.o, x.c), w = up ? x.h - top : bot - x.l;
      if (w > body && w >= 0.3 * atr[j]) { const mid = up ? top + w / 2 : bot - w / 2; if (up ? reach < mid : reach > mid) r.push(mid); } reach = up ? Math.max(reach, top) : Math.min(reach, bot); } return r; };
  const open = new Map<string, number>(); for (let i = 0; i < n; i++) if (N[i].min >= 570 && N[i].min < 575 && !open.has(N[i].day)) open.set(N[i].day, b[i].open);
  return { N, n, wicks, open };
}
export function wickReplay(b: Bar[], q: Opt): T[] {
  const { N, n, wicks, open } = prep(b), out: T[] = [];
  for (const side of [1, -1] as Side[]) {
    const m = mirror(b, side); let next = 100, day = "", cnt = 0;
    for (let k = 100; k < n - 12; k++) {
      if (k < next || N[k].min < 571 || N[k].min >= 660) continue; if (N[k].day !== day) { day = N[k].day; cnt = 0; } if (cnt >= 2) continue;
      const eq0 = open.get(day); if (eq0 === undefined) continue; const eq = side * eq0, a = m.a[k - 1]; if (!(a > 0)) continue;
      let lowest = Infinity, swept = false; for (let x = k - 1; x >= k - 60; x--) { if (x <= k - 3 && m.l[x] <= m.l[x - 1] && m.l[x] <= m.l[x - 2] && m.l[x] <= m.l[x + 1] && m.l[x] <= m.l[x + 2] && m.l[x] < lowest) { swept = m.l[k] < m.l[x]; if (swept) break; } lowest = Math.min(lowest, m.l[x]); if (lowest <= m.l[k]) break; }
      if (!swept) continue;
      let f = -1, top = NaN, g = m.l[k]; for (let x = k; x <= k + 13; x++) { if (x >= n || N[x].day !== day) break; g = Math.min(g, m.l[x]); if (x <= k + 3) for (let y = x; y >= k - 5; y--) if (m.h[y] < m.l[y - 2]) { top = m.l[y - 2]; break; } if (x > k && m.c[x] > top) { f = x; break; } }
      if (f < 0 || N[f].min >= 660) continue;
      let e = f + 1, px = m.o[e]; if (q.retest) { e = -1; for (let x = f + 1; x <= f + 10 && x < n; x++) if (m.l[x] <= top) { e = x; px = Math.min(m.o[x], top); break; } if (e < 0) continue; }
      if (N[e].day !== day) continue;
      const stop = g - 0.05 * a, R = px - stop, co = q.cost * Math.abs(px); if (R <= 0 || R < 3 * co) continue;
      if (q.against ? px <= eq : px >= eq) continue;
      if (q.wick !== false && !q.against) { const up = side > 0, p = side * px, W = wicks(f, up), L = wicks(f, !up); if (!W.some((w) => side * w > px)) continue; if (L.some((w) => side * w < px && px - side * w < eq - px)) continue; void p; }
      const goal = q.fixed ? px + q.fixed * R : q.against ? px + 2 * R : eq; if (goal - px < 1.5 * R) continue;
      let st = stop, v = NaN, x = e; for (; x < n && N[x].day === day && N[x].min < 960; x++) { if (m.l[x] <= st) { v = (x > e ? Math.min(st, m.o[x]) : st) - px; break; } if ((x > e || !q.retest) && m.h[x] >= goal) { v = goal - px; break; } if (q.be && x > e && m.h[x] >= px + R) st = Math.max(st, px); }
      if (Number.isNaN(v)) { if (x <= e) continue; v = m.c[x - 1] - px; }
      out.push({ time: b[e].time, side, r: (v - co) / R, g: v / R }); next = x + 1; cnt++;
    }
  }
  return out.sort((p, z) => p.time - z.time);
}
export const VARIANTS: [string, Omit<Opt, "cost">][] = [["A nyiton", {}], ["B visszateszt", { retest: true }], ["A, 1R utan nullara", { be: true }], ["B, 1R utan nullara", { retest: true, be: true }], ["A kanoc nelkul", { wick: false }], ["B kanoc nelkul", { wick: false, retest: true }], ["A fix 2R", { fixed: 2 }], ["B fix 2R", { fixed: 2, retest: true }], ["KONTROLL A ellen 2R", { against: true }], ["KONTROLL B ellen 2R", { against: true, retest: true }]];

// research/2026-12-26/szoros-stop: the same signal, but the stop is a fraction of the average 1m range and the target is far away; blind entries as the control.
export const STOPS = [0.25, 0.5, 0.75, 1], EXITS = ["2x", "4x", "10x", "20x", "zarasig", "90/10", "50/50"];
export type Cell = { set: string; calm: boolean; stop: number; exit: string; time: number; g: number; c: number };   // g = result before costs, c = cost, both in units of the risk
export function tightStops(b: Bar[], cost: number, add: (x: Cell) => void) {
  const { N, n, wicks, open } = prep(b), days = new Map<number, { day: string; a: number }[]>();   // 5-minute slot -> its volatility on earlier days
  const base = mirror(b, 1).a, med = new Float64Array(n);
  for (let i = 1; i < n; i++) { if (N[i].min < 570 || N[i].min >= 675 || N[i].min % 5 !== 0) { med[i] = N[i].min >= 570 && N[i].min < 675 ? med[i - 1] : 0; continue; }
    const q = days.get(N[i].min) ?? []; days.set(N[i].min, q); const l = q.slice(-20).map((x) => x.a).sort((p, z) => p - z); med[i] = l.length >= 15 ? l[l.length >> 1] : 0; q.push({ day: N[i].day, a: base[i - 1] }); }
  for (const side of [1, -1] as Side[]) {
    const m = mirror(b, side);
    const run = (sets: string[], f: number) => { const e = f + 1, a = m.a[f]; if (e >= n || N[e].day !== N[f].day || !(a > 0) || !med[f]) return; const px = m.o[e], calm = a < med[f];
      for (const k of STOPS) { const R = k * a, c = (cost * Math.abs(px)) / R; let st = px - R, x = e, stopAt = NaN, peak = -Infinity, half = false, tailStop = NaN; const hit: number[] = [NaN, NaN, NaN, NaN];
        for (; x < n && N[x].day === N[e].day && N[x].min < 960; x++) {
          if (Number.isNaN(stopAt) && m.l[x] <= st) stopAt = ((x > e ? Math.min(st, m.o[x]) : st) - px) / R;
          if (half && Number.isNaN(tailStop) && m.l[x] <= px) tailStop = (Math.min(px, m.o[x]) - px) / R;
          if (!Number.isNaN(stopAt) && (!half || !Number.isNaN(tailStop))) break;
          if (Number.isNaN(stopAt)) { peak = Math.max(peak, m.h[x]); [2, 4, 10, 20].forEach((t, i) => { if (Number.isNaN(hit[i]) && m.h[x] >= px + t * R) hit[i] = t; }); if (!half && m.h[x] >= px + 2 * a) half = true; } }
        if (x <= e && Number.isNaN(stopAt)) continue; const end = (m.c[Math.min(x, n) - 1] - px) / R, full = Number.isNaN(stopAt) ? end : stopAt, tail = Number.isNaN(tailStop) ? end : tailStop;
        const res = [...hit.map((t) => (Number.isNaN(t) ? full : t)), full, half ? 0.9 * (2 / k) + 0.1 * tail : full, half ? 0.5 * (2 / k) + 0.5 * tail : full];
        res.forEach((g, i) => { for (const set of sets) add({ set, calm, stop: k, exit: EXITS[i], time: b[e].time, g, c }); }); } };
    let day = "", cL = 0, cT = 0, next = 0;
    for (let k = 100; k < n - 14; k++) {
      if (N[k].min < 571 || N[k].min >= 660) continue; if (N[k].day !== day) { day = N[k].day; cL = cT = 0; next = 0; }
      if (N[k].min >= 584 && N[k].min % 15 === 14) run(["VAK"], k);
      if (k < next || (cL >= 2 && cT >= 2)) continue; const eq0 = open.get(day); if (eq0 === undefined) continue; const eq = side * eq0;
      let lowest = Infinity, swept = false; for (let x = k - 1; x >= k - 60; x--) { if (x <= k - 3 && m.l[x] <= m.l[x - 1] && m.l[x] <= m.l[x - 2] && m.l[x] <= m.l[x + 1] && m.l[x] <= m.l[x + 2] && m.l[x] < lowest) { swept = m.l[k] < m.l[x]; if (swept) break; } lowest = Math.min(lowest, m.l[x]); if (lowest <= m.l[k]) break; }
      if (!swept) continue; let f = -1, top = NaN; for (let x = k; x <= k + 13; x++) { if (x >= n || N[x].day !== day) break; if (x <= k + 3) for (let y = x; y >= k - 5; y--) if (m.h[y] < m.l[y - 2]) { top = m.l[y - 2]; break; } if (x > k && m.c[x] > top) { f = x; break; } }
      if (f < 0 || N[f].min >= 660 || f + 1 >= n) continue; const px = m.o[f + 1]; if (px >= eq) continue; next = f + 1;
      const up = side > 0, ok = wicks(f, up).some((w) => side * w > px) && !wicks(f, !up).some((w) => side * w < px && px - side * w < eq - px), sets: string[] = [];
      if (cL < 2) { sets.push("LAZA"); cL++; } if (ok && cT < 2) { sets.push("TELJES"); cT++; } if (sets.length) run(sets, f);
    }
  }
}
// sums per cell: [n, wins after costs, sum of g, sum of c, sum of g², sum of g·c, sum of c²]
export function tightTable(b: Bar[], cost: number, from = 0) { const o: Record<string, number[]> = {}; tightStops(b, cost, (x) => { if (x.time < from) return; for (const w of x.calm ? ["mind", "nyugodt"] : ["mind"]) { const k = `${x.set}|${w}|${x.stop}|${x.exit}`, v = (o[k] ??= [0, 0, 0, 0, 0, 0, 0]); v[0]++; if (x.g > x.c) v[1]++; v[2] += x.g; v[3] += x.c; v[4] += x.g * x.g; v[5] += x.g * x.c; v[6] += x.c * x.c; } }); return o; }
