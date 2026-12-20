// TypeScript port of research/patterns/patterns.py (same definitions, no look-ahead) + chart drawings.
import type { Bar } from "./market";

const K = 3;
const WIN = 60;

export type PatternSignal = { pattern: "Trendvonal" | "CHoCH" | "BOS" | "Háromszög"; t: number; time: number; side: 1 | -1; price: number };
export type Seg = { kind: "trend" | "tri-up" | "tri-dn" | "level"; label: string; a: { time: number; value: number }; b: { time: number; value: number } };
export type Swing = { i: number; time: number; value: number; type: "H" | "L" };

export function sma(c: number[], n: number): (number | null)[] {
  const out: (number | null)[] = new Array(c.length).fill(null);
  let s = 0;
  for (let i = 0; i < c.length; i++) {
    s += c[i];
    if (i >= n) s -= c[i - n];
    if (i >= n - 1) out[i] = s / n;
  }
  return out;
}

// IBS rule (tested): buy when IBS < 0.20 at the close, exit when IBS > 0.50. Daily bars.
export function ibsSignals(bars: Bar[]) {
  const out: { time: number; kind: "buy" | "exit"; ibs: number }[] = [];
  let inPos = false;
  for (const b of bars) {
    const ibs = b.high !== b.low ? (b.close - b.low) / (b.high - b.low) : 0.5;
    if (!inPos && ibs < 0.2) { out.push({ time: b.time, kind: "buy", ibs }); inPos = true; }
    else if (inPos && ibs > 0.5) { out.push({ time: b.time, kind: "exit", ibs }); inPos = false; }
  }
  return { out, inPos };
}

function swings(bars: Bar[]) {
  const n = bars.length;
  const sh = new Array(n).fill(false), sl = new Array(n).fill(false);
  for (let p = K; p < n - K; p++) {
    let hi = true, lo = true;
    for (let j = 1; j <= K; j++) {
      if (!(bars[p].high > bars[p - j].high && bars[p].high > bars[p + j].high)) hi = false;
      if (!(bars[p].low < bars[p - j].low && bars[p].low < bars[p + j].low)) lo = false;
    }
    sh[p] = hi; sl[p] = lo;
  }
  return { sh, sl };
}

const line = (p1: number, v1: number, p2: number, v2: number, t: number) => v1 + ((v2 - v1) * (t - p1)) / (p2 - p1);

export function detect(bars: Bar[]) {
  const { sh, sl } = swings(bars);
  const highs: number[] = [], lows: number[] = [];
  const used = new Set<string>();
  const sigs: PatternSignal[] = [];
  const c = bars.map((b) => b.close), h = bars.map((b) => b.high), l = bars.map((b) => b.low);
  const add = (pattern: PatternSignal["pattern"], t: number, side: 1 | -1, ref: string) => {
    if (used.has(ref)) return; used.add(ref);
    sigs.push({ pattern, t, time: bars[t].time, side, price: c[t] });
  };
  for (let t = K + 1; t < bars.length; t++) {
    const p = t - K;
    if (sh[p]) highs.push(p);
    if (sl[p]) lows.push(p);
    if (highs.length < 2 || lows.length < 2) continue;
    const h1 = highs[highs.length - 2], h2 = highs[highs.length - 1];
    const l1 = lows[lows.length - 2], l2 = lows[lows.length - 1];
    const up = (a: number, b: number) => c[t] > a && c[t - 1] <= b;
    const dn = (a: number, b: number) => c[t] < a && c[t - 1] >= b;
    if (h[h2] < h[h1] && t <= h2 + WIN && t - 1 > h2 && up(line(h1, h[h1], h2, h[h2], t), line(h1, h[h1], h2, h[h2], t - 1))) add("Trendvonal", t, 1, `P1L${h1}-${h2}`);
    if (l[l2] > l[l1] && t <= l2 + WIN && t - 1 > l2 && dn(line(l1, l[l1], l2, l[l2], t), line(l1, l[l1], l2, l[l2], t - 1))) add("Trendvonal", t, -1, `P1S${l1}-${l2}`);
    const bear = h[h2] < h[h1] && l[l2] < l[l1];
    const bull = h[h2] > h[h1] && l[l2] > l[l1];
    if (up(h[h2], h[h2])) { if (bear) add("CHoCH", t, 1, `P2L${h2}`); else if (bull) add("BOS", t, 1, `P3L${h2}`); }
    if (dn(l[l2], l[l2])) { if (bull) add("CHoCH", t, -1, `P2S${l2}`); else if (bear) add("BOS", t, -1, `P3S${l2}`); }
    if (h[h2] < h[h1] && l[l2] > l[l1] && Math.min(h1, l1) >= t - WIN && t - 1 > Math.max(h2, l2)) {
      const key = `P4${h1}-${h2}-${l1}-${l2}`;
      if (up(line(h1, h[h1], h2, h[h2], t), line(h1, h[h1], h2, h[h2], t - 1))) add("Háromszög", t, 1, key);
      else if (dn(line(l1, l[l1], l2, l[l2], t), line(l1, l[l1], l2, l[l2], t - 1))) add("Háromszög", t, -1, key);
    }
  }

  // Current drawings from the latest confirmed swings (what the system "sees" right now).
  const segs: Seg[] = [];
  const last = bars.length - 1;
  const known = (arr: number[]) => arr.filter((i) => i <= last - K);
  const H = known(highs), L = known(lows);
  const swingList: Swing[] = [
    ...H.slice(-6).map((i) => ({ i, time: bars[i].time, value: h[i], type: "H" as const })),
    ...L.slice(-6).map((i) => ({ i, time: bars[i].time, value: l[i], type: "L" as const })),
  ].sort((a, b) => a.time - b.time);
  if (H.length >= 2 && L.length >= 2) {
    const [h1, h2] = H.slice(-2), [l1, l2] = L.slice(-2);
    const ext = (p1: number, v1: number, p2: number, v2: number) => ({ a: { time: bars[p1].time, value: v1 }, b: { time: bars[last].time, value: line(p1, v1, p2, v2, last) } });
    const tri = h[h2] < h[h1] && l[l2] > l[l1] && Math.min(h1, l1) >= last - WIN;
    if (tri) {
      segs.push({ kind: "tri-up", label: "Háromszög felső", ...ext(h1, h[h1], h2, h[h2]) });
      segs.push({ kind: "tri-dn", label: "Háromszög alsó", ...ext(l1, l[l1], l2, l[l2]) });
    } else {
      if (h[h2] < h[h1] && last <= h2 + WIN) segs.push({ kind: "trend", label: "Ellenállási trendvonal", ...ext(h1, h[h1], h2, h[h2]) });
      if (l[l2] > l[l1] && last <= l2 + WIN) segs.push({ kind: "trend", label: "Támasz trendvonal", ...ext(l1, l[l1], l2, l[l2]) });
    }
    segs.push({ kind: "level", label: "Utolsó csúcs", a: { time: bars[h2].time, value: h[h2] }, b: { time: bars[last].time, value: h[h2] } });
    segs.push({ kind: "level", label: "Utolsó mélypont", a: { time: bars[l2].time, value: l[l2] }, b: { time: bars[last].time, value: l[l2] } });
  }
  const structure = H.length >= 2 && L.length >= 2
    ? (h[H[H.length - 1]] > h[H[H.length - 2]] && l[L[L.length - 1]] > l[L[L.length - 2]] ? "Emelkedő" : h[H[H.length - 1]] < h[H[H.length - 2]] && l[L[L.length - 1]] < l[L[L.length - 2]] ? "Csökkenő" : "Oldalazó")
    : "—";
  return { sigs, segs, swings: swingList, structure };
}
