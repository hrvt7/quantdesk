// Research only (research/2026-12-29/dovy-wick-pdf): "Trade Into the Wick", a fresh 15/30m wick as the target, entry when a 1m gap is closed back through. It opens nothing.
import { mirror, type Side } from "./dovy";
import type { Bar } from "./market";

export type Clock = (t: number) => { day: string; min: number };
type W = { from: number; to: number; base: number; tip: number; dead: number };
const FILTERS = ["alap", "P", "E", "PE"], TARGETS = ["T", "M"];
/** [n, wins, sum R, sum R squared, sum before costs, sum of target in R] per cell; the magnet test gives [reached the tip first, the mirror first, neither]. */
export function intoWick(b: Bar[], clock: Clock, cost: number, from = 0, windows: Record<string, [number, number]> = { NY: [570, 660], DAY: [570, 900] }) {
  const n = b.length, N = b.map((x) => clock(x.time)), out: Record<string, number[]> = {}, magnet: Record<string, number[]> = {};
  const open = new Map<string, number>(); for (let i = 0; i < n; i++) if (N[i].min >= 570 && N[i].min < 575 && !open.has(N[i].day)) open.set(N[i].day, b[i].open);
  const trades: { t: number; side: Side; cell: string; r: number }[] = [];
  for (const side of [1, -1] as Side[]) {
    const m = mirror(b, side), wicks: W[] = [];
    for (const tf of [15, 30]) {
      const s = tf * 60, H: { t: number; o: number; h: number; l: number; c: number; a: number; e: number }[] = [];
      for (let i = 0; i < n; i++) { const t = Math.floor(b[i].time / s) * s, x = H[H.length - 1]; if (x?.t === t) { x.h = Math.max(x.h, m.h[i]); x.l = Math.min(x.l, m.l[i]); x.c = m.c[i]; x.e = i; } else H.push({ t, o: m.o[i], h: m.h[i], l: m.l[i], c: m.c[i], a: NaN, e: i }); }
      let sum = 0; const tr = H.map((x, i) => Math.max(x.h, H[Math.max(0, i - 1)].c) - Math.min(x.l, H[Math.max(0, i - 1)].c)); tr.forEach((x, i) => { sum += x - (i >= 14 ? tr[i - 14] : 0); H[i].a = i >= 13 ? sum / 14 : NaN; });
      H.forEach((x, j) => {
        const top = Math.max(x.o, x.c), w = x.h - top; if (!(w > Math.abs(x.c - x.o)) || !(w >= 0.3 * x.a)) return;
        const end = x.t + 4 * s; let dead = Infinity;
        for (let q = j + 1; q < H.length && H[q].t < end; q++) if (H[q].c > top) { dead = H[q].t + s; break; }   // a body closed inside: known when that candle closes
        for (let i = x.e + 1; i < n && b[i].time < Math.min(end, dead); i++) if (m.h[i] >= x.h) { dead = b[i].time; break; }
        wicks.push({ from: x.t + s, to: end, base: top, tip: x.h, dead });
        if (x.t < from || N[x.e].min < 570 || N[x.e].min >= 900) return;
        const d = x.h - x.c; if (!(d > 0)) return; const k = (magnet[`${tf}`] ??= [0, 0, 0]); let r = 2;
        for (let i = x.e + 1; i < n && b[i].time < end; i++) { const u = m.h[i] >= x.h, v = m.l[i] <= x.c - d; if (u && v) break; if (u) { r = 0; break; } if (v) { r = 1; break; } } k[r]++;
      });
    }
    wicks.sort((p, q) => p.from - q.from);
    for (const [wn, [w0, w1]] of Object.entries(windows)) for (const cell of [...FILTERS.flatMap((f) => TARGETS.map((t) => f + t)), "K"]) {
      const f = cell.slice(0, -1), used = new Set<W>(); let busy = 0, p = 0, gi = -1;
      for (let i = 20; i < n - 1; i++) {
        if (m.h[i] < m.l[i - 2] && b[i].time - b[i - 2].time === 120) gi = i;                  // a fresh gap down; the latest counts
        if (gi < 0 || i <= gi || !(m.c[i] > m.l[gi - 2])) continue;
        const g = gi; gi = -1; if (i < busy || b[i].time < from || N[i].min < w0 || N[i].min >= w1 || N[g].day !== N[i].day || i - g > 90) continue;
        const now = b[i].time + 60; while (p < wicks.length && wicks[p].to <= b[i].time - 7200) p++;
        const live: W[] = []; for (let q = p; q < wicks.length && wicks[q].from <= now; q++) { const w = wicks[q]; if (w.to > b[i].time && w.dead > b[i].time && w.tip > m.c[i]) live.push(w); }
        const e = i + 1, px = m.o[e], R = px - (m.h[g] - 0.05 * m.a[g]), co = cost * Math.abs(px); if (N[e].day !== N[i].day || !(R >= 3 * co)) continue;
        let goal = NaN;
        if (cell === "K") { if (live.length) continue; goal = px + 2 * R; }
        else {
          const w = live.filter((x) => !used.has(x) && b[g - 2].time >= x.from && m.l[g - 2] <= x.base && m.c[i] < x.base).sort((x, y) => x.tip - y.tip)[0]; if (!w) continue;
          goal = cell.endsWith("T") ? w.tip : (w.tip + w.base) / 2; if (!(goal - px >= R)) continue;
          if (f.includes("E")) { const o = open.get(N[i].day); if (o === undefined || !(side * o > px)) continue; }
          if (f.includes("P")) { let up = 0, dn = 0, last = -1; for (let x = i; x > 0 && b[x].time >= w.from; x--) { const t = Math.max(m.o[x], m.c[x]), l = Math.min(m.o[x], m.c[x]); up += m.h[x] - t; dn += l - m.l[x]; if (last < 0 && l - m.l[x] > t - l && l - m.l[x] >= 0.5 * m.a[x]) last = x; }
            if (!(up > dn)) continue; if (last >= 0) { const l = Math.min(m.o[last], m.c[last]); let ok = false; for (let x = last + 1; x <= i; x++) if (m.c[x] < l) ok = true; if (!ok) continue; } }
          used.add(w);
        }
        const stop = px - R; let v = NaN, x = e; for (; x < n && N[x].day === N[e].day && (w0 < 570 || N[x].min < 960); x++) { if (m.l[x] <= stop) { v = (x > e ? Math.min(stop, m.o[x]) : stop) - px; break; } if (m.h[x] >= goal) { v = goal - px; break; } }
        if (Number.isNaN(v)) v = m.c[x - 1] - px; busy = x + 1;
        const r = (v - co) / R, k = `${wn} ${cell}`, y = (out[k] ??= [0, 0, 0, 0, 0, 0]); y[0]++; if (r > 0) y[1]++; y[2] += r; y[3] += r * r; y[4] += v / R; y[5] += (goal - px) / R; trades.push({ t: b[e].time, side, cell: k, r });
      }
    }
  }
  return { v: out, magnet, trades };
}
