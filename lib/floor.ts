// "Reggeli padlótörés" (the morning floor break), gold, 1-minute candles, LAB ONLY, a tenth of the usual lab risk (Dec 28, Ádám: read off a sell signal of a Telegram group at 8:08 that day).
// 8:00–11:00 Vienna. A floor that turned the price at least three times breaks on the close of a 1m candle: sell at once (a ceiling, mirrored: buy). Only when the last closed hour is below the hourly EMA50 and EMA200,
// the last high between the touches is lower than the one before, and the price is below the 1m EMA20, 50 and 200. Stop beyond that candle, at least 0.28 of the average 15m range; target 4 times the risk; out after four hours.
// Test 2009–2026 (research/2026-12-28/padlo-gyertyak), € a trade at 1000 € of risk, costs 0.35 USD an ounce:
//   floor_break    two hours of turns:  185 trades, 29 % reach the target, +481 before costs (t 2.9), +254 after (t 1.5), both halves above zero
//   floor_break60  one hour of turns, the floor of that morning: 279 trades, 24 %, +257 before (t 2.0), 0 after, halves +226 / −201
// NOT proven: few trades and many versions were tried. The lab shows whether the edge is there live. Review after 40 closed trades each.
import type { Bar } from "./market";

export const FLOOR = { risk: 0.1, from: 8, to: 11, need: 700, hours: 600, maxBars: 240, target: 4, kinds: [{ key: "floor_break", id: "FL", back: 7200, apart: 600, bounce: 0.5 }, { key: "floor_break60", id: "FL60", back: 3600, apart: 300, bounce: 0.3 }] } as const;
export type Kind = (typeof FLOOR.kinds)[number];
export type FloorBreak = { i: number; at: number; side: 1 | -1; level: number; unit: number; lower: boolean; entry: number; stop: number; target: number };
export const PIV = 5;
/** Average range of the 14 finished quarter hours before each bar. */
export function quarterRange(b: Bar[], size = 900): number[] {
  const q: { k: number; h: number; l: number }[] = [], at: number[] = [];
  for (const x of b) { const k = Math.floor(x.time / size), e = q[q.length - 1]; if (e?.k === k) { e.h = Math.max(e.h, x.high); e.l = Math.min(e.l, x.low); } else q.push({ k, h: x.high, l: x.low }); at.push(q.length - 1); }
  return at.map((n) => (n < 14 ? NaN : q.slice(n - 14, n).reduce((a, x) => a + x.h - x.l, 0) / 14));
}
/** Every break of a floor (sell) or a ceiling (buy) on closed 1m bars, oldest first, without the filters except the highs in between. */
export function floorBreaks(b: Bar[], kind: Kind): FloorBreak[] {
  const n = b.length, U = quarterRange(b), out: FloorBreak[] = [];
  for (const side of [-1, 1] as const) {
    const H = b.map((x) => (side < 0 ? x.high : -x.low)), L = b.map((x) => (side < 0 ? x.low : -x.high)), C = b.map((x) => (side < 0 ? x.close : -x.close)), T = b.map((x) => x.time); let last = -1;
    for (let i = 130; i < n; i++) {
      const u = U[i]; if (!(u > 0) || !(L[i] < Math.min(L[i - 1], L[i - 2], L[i - 3]))) continue;
      const p: number[] = [];
      for (let j = i - 1 - PIV; j > PIV && T[i] - T[j] <= kind.back && p.length < 64; j--) { let ok = true; for (let q = j - PIV; q <= j + PIV; q++) if (L[q] < L[j]) { ok = false; break; } if (ok) p.push(j); }
      if (p.length < 3) continue;
      const lv = Math.min(...p.map((j) => L[j])); if (L[i] >= lv) continue;
      let count = 0, prev = -1, first = -1; const tops: number[] = [];
      for (const j of p) {
        if (L[j] - lv > 0.2 * u) continue;
        if (prev >= 0) { if (T[prev] - T[j] < kind.apart) continue; const top = Math.max(...H.slice(j, prev + 1)); if (top - lv < kind.bounce * u) continue; tops.push(top); }
        count++; prev = j; first = j;
      }
      if (count < 3) continue;
      let whole = true; for (let j = first; j < i; j++) if (C[j] < lv || L[j] < lv) { whole = false; break; }
      if (!whole || (last >= 0 && T[i] - T[last] < 1800)) continue;
      last = i; if (C[i] >= lv) continue;   // only pierced: the level is used up, no trade
      const e = C[i], k = Math.max(H[i] - e + 0.05 * u, 0.28 * u), y = -side;   // y undoes the mirror
      out.push({ i, at: T[i], side, level: y * lv, unit: u, lower: tops[0] < tops[1], entry: b[i].close, stop: y * (e + k), target: y * (e - FLOOR.target * k) });
    }
  }
  return out.sort((x, y) => x.i - y.i);
}
const ema = (c: number[], n: number) => { const a = 2 / (n + 1); let e = c[0]; for (const x of c) e += a * (x - e); return e; };
/** The big direction from closed hourly candles: below both averages −1, above both +1, otherwise 0. */
export const hourTrend = (h1: Bar[]) => { const c = h1.map((x) => x.close), p = c[c.length - 1], a = ema(c, 50), z = ema(c, 200); return p < a && p < z ? -1 : p > a && p > z ? 1 : 0; };
/** The signal of the last closed 1m bar, with every filter; hours are checked by the caller. */
export function floorSignal(b: Bar[], h1: Bar[], kind: Kind): FloorBreak | null {
  const x = floorBreaks(b, kind).find((q) => q.i === b.length - 1); if (!x || !x.lower || h1.length < 250 || hourTrend(h1) !== x.side) return null;
  const c = b.map((q) => q.close); return [20, 50, 200].every((n) => x.side * (x.entry - ema(c, n)) > 0) ? x : null;
}

/** Where the floor and the ceiling are right now, for the chart on any candle length (Dec 28, Ádám: "folyamatosan behúzná mindig a padlót"). Closed candles, oldest first; sec: seconds in one.
 *  A level: at least three turns within the last 120 candles, close to each other, with a real move in between, and no close beyond it. A broken one stays for 30 candles, because the price often comes back to it. */
/*  When fewer than three turns are there, the nearest weaker level is shown instead (n = its turns), so there is always one under and one over the price unless the price is at its extreme (Dec 28, Ádám: "nem is mutatja a jelenlegi szintet"). */
export type Level = { side: "padló" | "tető"; price: number; n: number; broken: boolean };
export function levelsNow(b: Bar[], sec: number): Level[] {
  const n = b.length, out: Level[] = []; if (n < 60) return out;
  const u = quarterRange(b, sec * 15)[n - 1]; if (!(u > 0)) return out;
  for (const side of ["padló", "tető"] as const) {
    const y = side === "padló" ? 1 : -1, L = b.map((x) => (y > 0 ? x.low : -x.high)), H = b.map((x) => (y > 0 ? x.high : -x.low)), C = b.map((x) => y * x.close), p: number[] = [], found: { lv: number; n: number; at: number }[] = [];
    for (let j = Math.max(PIV, n - 151); j < n - PIV; j++) { let ok = true; for (let q = j - PIV; q <= j + PIV; q++) if (L[q] < L[j]) { ok = false; break; } if (ok) p.push(j); }
    for (const base of p) {
      const lv = L[base]; let count = 0, prev = -1, gone = -1;
      for (const j of p) {
        if (L[j] < lv || L[j] - lv > 0.2 * u) continue;
        if (prev >= 0) { if (C.slice(prev, j).some((c) => c < lv)) { if (count >= 3) break; count = 0; prev = -1; } else if (j - prev < 5 || Math.max(...H.slice(prev, j + 1)) - lv < 0.3 * u) continue; }
        count++; prev = j;
      }
      if (!count || (count === 1 && Math.max(...H.slice(prev)) - lv < 0.3 * u)) continue;
      for (let j = prev; j < n; j++) if (C[j] < lv) { gone = j; break; }
      if (gone < 0 ? n - prev <= 120 : n - gone <= 30) found.push({ lv, n: count, at: gone });
    }
    const pick = (l: typeof found, max: number) => { const kept: typeof found = []; for (const x of l) if (kept.length < max && !kept.some((k) => Math.abs(k.lv - x.lv) <= 0.3 * u)) kept.push(x); return kept; };
    const alive = found.filter((x) => x.at < 0).sort((a, z) => z.lv - a.lv || z.n - a.n), strong = pick(alive.filter((x) => x.n >= 3), 2), near = alive.filter((x) => x.n < 3 && (!strong.length || x.lv > strong[0].lv + 0.3 * u));
    const whole = [...(pick(near.filter((x) => x.n === 2), 1).length ? pick(near.filter((x) => x.n === 2), 1) : pick(near, 1)), ...strong].slice(0, 2), lost = pick(found.filter((x) => x.at >= 0 && x.n >= 3).sort((a, z) => z.at - a.at || z.n - a.n), 1);
    for (const x of [...whole, ...lost]) out.push({ side, price: y * x.lv, n: x.n, broken: x.at >= 0 });
  }
  return out;
}
