import type { Bar } from "./market";
// A swept low, the turn, then the gap (research/2026-12-31/kisopres-choch-fvg; Ádám's pictures "Liquidity + Imbalance", Dec 31: "Igen és igen").
// Long side, sells are the mirror: price goes under an important low, an hourly candle closes back above the last small high before the bottom, price comes back
// into the LOWEST gap of that move, and a rising candle closes above the high before it. Stop under the gap, target twice the stop.
// 2009–2026 gold 1h: 441 trades, 40 % winners, +0.11R after costs, both halves positive, but t = 1.6 and the best of 32 cells: not proven. Lab only, a tenth of the risk.
export const KG = { key: "sweep_gap", name: "Kisöprés és rés", tf: "1h", risk: 0.1, maxBars: 96, W: 12, back: 480, life: 48 };
export type Setup = { at: number; lo: number; hi: number; low: number; level: number; atr: number };   // the gap (lo to hi), the bottom of the sweep, the swept level
const max = (b: Bar[], f: number, t: number) => { let m = -Infinity; for (let i = f; i <= t; i++) if (b[i].high > m) m = b[i].high; return m; };
const min = (b: Bar[], f: number, t: number) => { let m = Infinity; for (let i = f; i <= t; i++) if (b[i].low < m) m = b[i].low; return m; };
/** 14-candle mean of the true range */
export const atr14 = (b: Bar[]) => { const tr = b.map((x, i) => { const p = i ? b[i - 1].close : x.close; return Math.max(x.high - x.low, Math.abs(x.high - p), Math.abs(x.low - p)); }); let s = 0; return tr.map((v, i) => { s += v - (i >= 14 ? tr[i - 14] : 0); return i >= 13 ? s / 14 : NaN; }); };
export function setups(b: Bar[]): Setup[] {
  const out: Setup[] = [], A = atr14(b), { W, back, life } = KG; let big: number[] = []; const ph: number[] = [];
  let act = false, st = 0, lo = 0, lb = 0, lv = 0;
  for (let i = 60; i < b.length - 1; i++) {
    let k = i - 3; if (b[k].high >= max(b, k - 3, i) && b[k].high > max(b, k - 3, k - 1)) ph.push(k);
    let hit = -1; big = big.filter((p) => { if (b[i].low < b[p].low) { hit = Math.max(hit, p); return false; } return i - p <= back; });
    k = i - W; if (k >= W && b[k].low < min(b, k - W, k - 1) && b[k].low <= min(b, k + 1, i)) big.push(k);
    if (hit >= 0) { act = true; st = i; lv = b[hit].low; lo = b[i].low; lb = i; }
    if (!act) continue;
    if (b[i].low < lo) { lo = b[i].low; lb = i; }
    if (i - st > life) { act = false; continue; }
    let q = ph.length - 1; while (q >= 0 && ph[q] >= lb) q--;
    if (q < 0 || i <= lb || !(b[i].close > b[ph[q]].high && b[i].close > lv)) continue;
    act = false;
    for (let z = Math.max(lb + 1, 2); z <= i + 1; z++) if (b[z].low - b[z - 2].high >= 0.1 * A[i]) { out.push({ at: i + 1, lo: b[z - 2].high, hi: b[z].low, low: lo, level: lv, atr: A[i] }); break; }
  }
  return out;
}
/** The candle on which a setup is confirmed, or -1; it dies after 48 candles or when a candle closes under the stop. */
export function confirm(b: Bar[], s: Setup): number {
  const stop = s.lo - 0.1 * s.atr; let touched = false;
  for (let j = s.at + 1; j <= Math.min(s.at + KG.life + 1, b.length - 1); j++) {
    if (b[j].low <= s.hi) touched = true;
    if (b[j].close < stop) return -1;
    if (touched && b[j].close > b[j].open && b[j].close > b[j - 1].high) return j;
  }
  return -1;
}
const flip = (b: Bar[]): Bar[] => b.map((x) => ({ ...x, open: -x.open, high: -x.low, low: -x.high, close: -x.close }));
export type Sweep = { side: 1 | -1; entry: number; stop: number; target: number; level: number };
/** The signal of the last closed candle. */
export function sweepGap(b: Bar[]): Sweep | null {
  const n = b.length - 1; if (n < 100) return null;
  for (const side of [1, -1] as const) {
    const x = side > 0 ? b : flip(b);
    for (const s of setups(x)) if (confirm(x, s) === n) {
      const e = x[n].close, stop = s.lo - 0.1 * s.atr, R = e - stop; if (R < 0.25 * s.atr) continue;
      return { side, entry: side * e, stop: side * stop, target: side * (e + 2 * R), level: side * s.level };
    }
  }
  return null;
}

// The same setup with an earlier entry (research/2026-12-31/negyedoras-elutasitas; Ádám, Dec 31: "Tedd be, de ezekről is legyen jelzés és figyelje a coach is"): after price first comes back
// to the top of the gap, the first rising quarter-hour candle that closes above it. Stop and target as in the rule above. 2009–2026, 8–22 Vienna: 353 trades, 44 % winners, +0.25R after costs,
// both halves positive; per setup only +0.04R better than the hourly confirmation (t 1.7): not proven. Runs beside it in the lab, a tenth of the risk.
export const KQ = { key: "sweep_gap_q", name: "Kisöprés és rés, negyedórás belépő", tf: "1h", risk: 0.1, maxBars: 96 };
/** The moment (close of a quarter-hour candle) at which a setup lets in, or -1. b: hourly candles the setup was found on, q: closed 15-minute candles. */
export function quarter(b: Bar[], s: Setup, q: Bar[]): number {
  const from = b[s.at].time + 3600, end = b[s.at + KG.life + 2]?.time ?? Infinity, stop = s.lo - 0.1 * s.atr; let touched = false, lo = Infinity;
  for (const x of q) {
    if (x.time < from) continue; if (x.time + 900 > end) return -1;
    if (x.low <= s.hi) touched = true; if (!touched) continue;
    lo = Math.min(lo, x.low); if (lo <= stop) return -1;
    if (x.close > x.open && x.close > s.hi) return x.time + 900;
  }
  return -1;
}
/** The signal of the quarter-hour candle that has just closed (the last one of q). */
export function sweepQuarter(b: Bar[], q: Bar[]): Sweep | null {
  const c = q[q.length - 1]; if (!c || b.length < 100) return null;
  for (const side of [1, -1] as const) {
    const x = side > 0 ? b : flip(b), y = side > 0 ? q : flip(q);
    for (const s of setups(x)) if (s.at >= x.length - KG.life - 3 && quarter(x, s, y) === c.time + 900) {
      const e = y[y.length - 1].close, stop = s.lo - 0.1 * s.atr, R = e - stop; if (R < 0.25 * s.atr) continue;
      return { side, entry: side * e, stop: side * stop, target: side * (e + 2 * R), level: side * s.level };
    }
  }
  return null;
}
