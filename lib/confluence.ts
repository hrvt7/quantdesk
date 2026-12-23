// Combined decision on 4h bars (Dec 23, Ádám: decide on many signals at once). Lab only, measured live: the backtest (1687 trades, 13 markets,
// research/2026-12-23/confluence/RULES2.md, W1) gave +0.038R after costs, t 0.85, first half negative: NOT proven.
// Seven groups give at most one point each; entry when one side reaches 5 (forex, without volume: 4) and had not on the bar before.
// Stop 3 ATR(14), trailed 3 ATR behind the best close, no target, at most 120 bars.
import type { Bar } from "./market";
import { CANDLES, candleSignal } from "./candles";
import { SCALPS, prepare, signal, type ScalpKey } from "./scalp";

export const CONF = { key: "confluence", name: "Közös döntés (4ó)", idea: "7 jelcsoport szavaz: gyertyák, EMA200, nagyobb idősík, szint, MACD, forgalom, a többi stratégia; belépés 5 egyező pontnál (devizánál 4), 3 ATR követő stop, célár nincs (teszt: +0,04R, nem bizonyított)" };
export const CONF_MARKETS = new Set(["GOLD", "BTC", "ETH", "EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD", "USDMXN", "EURJPY", "GBPJPY"]);
export const CONF_GROUPS = ["gyertyák", "EMA200", "nagyobb idősík", "szint", "MACD", "forgalom", "stratégiák"];
const SKIP = new Set(["weekly_zone", "vwap_revert", "asian_sweep", "orb", "day_range", "pd_sweep"]);
export const CONF_KEYS = SCALPS.map((s) => s.key).filter((k) => !SKIP.has(k) && !k.startsWith("c_")) as ScalpKey[];
const sgn = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);

/** Votes of the seven groups on closed bar i (−1, 0, 1 each) and the ATR used for the stop. Needs about 300 bars before i. */
export function votes(b: Bar[], sec: number, volume: boolean, upTo = b.length - 1) {
  const n = upTo + 1, A: number[] = [0], E: number[] = [b[0].close], M1 = [b[0].close], M2 = [b[0].close], H: number[] = [0]; let sig = 0;
  for (let i = 1; i < n; i++) {
    const c = b[i].close, tr = Math.max(b[i].high - b[i].low, Math.abs(b[i].high - b[i - 1].close), Math.abs(b[i].low - b[i - 1].close));
    A.push(i < 14 ? tr : (A[i - 1] * 13 + tr) / 14); E.push(E[i - 1] + ((c - E[i - 1]) * 2) / 201);
    M1.push(M1[i - 1] + ((c - M1[i - 1]) * 2) / 13); M2.push(M2[i - 1] + ((c - M2[i - 1]) * 2) / 27); const m = M1[i] - M2[i]; sig += (m - sig) * 0.2; H.push(m - sig);
  }
  const p = prepare(b.slice(0, n)), big: { time: number; close: number }[] = [];
  for (let i = 0; i < n; i++) { const t = Math.floor(b[i].time / (sec * 4)) * sec * 4, z = big[big.length - 1]; if (z?.time === t) z.close = b[i].close; else big.push({ time: t, close: b[i].close }); }
  const bigE: number[] = []; big.forEach((x, i) => bigE.push(i ? bigE[i - 1] + ((x.close - bigE[i - 1]) * 2) / 51 : x.close));
  const recent = (f: (i: number) => number, i: number) => f(i) || f(i - 1) || f(i - 2);
  return (i: number) => {
    const x = b[i], a = A[i];
    const cand = CANDLES.reduce((s, k) => s + recent((j) => candleSignal(k.key, b, A, j)?.side ?? 0, i), 0);
    const strat = CONF_KEYS.reduce((s, k) => s + recent((j) => signal(k, p, j)?.side ?? 0, i), 0);
    let h = big.length - 1; while (h >= 0 && big[h].time + sec * 4 > x.time + sec) h--;   // the last closed bar of the 4× timeframe
    const htf = h >= 55 ? sgn(bigE[h] - bigE[h - 5]) : 0;
    // support or resistance within half an ATR: confirmed 5-bar pivots of the last 100 bars and the previous UTC day's extremes
    const near = (d: number) => d > 0 && d <= 0.5 * a; let sup = false, res = false;
    const day = Math.floor(x.time / 86400); let k = i; while (k >= 0 && Math.floor(b[k].time / 86400) === day) k--;
    if (k >= 0) { const pd = Math.floor(b[k].time / 86400); let hi = -Infinity, lo = Infinity; for (; k >= 0 && Math.floor(b[k].time / 86400) === pd; k--) { hi = Math.max(hi, b[k].high); lo = Math.min(lo, b[k].low); } sup = near(x.close - lo); res = near(hi - x.close); }
    for (let j = Math.max(5, i - 100); j <= i - 5; j++) {
      let top = true, bot = true; for (let q = j - 5; q <= j + 5; q++) if (q !== j) { if (b[q].high >= b[j].high) top = false; if (b[q].low <= b[j].low) bot = false; }
      if (bot && near(x.close - b[j].low)) sup = true; if (top && near(b[j].high - x.close)) res = true;
    }
    let vs = 0; for (let j = i - 19; j <= i; j++) vs += b[j].volume;
    return { v: [sgn(cand), sgn(E[i] - E[i - 20]), htf, (sup ? 1 : 0) - (res ? 1 : 0), sgn(H[i]), volume && x.volume > (1.5 * vs) / 20 ? sgn(x.close - x.open) : 0, sgn(strat)], atr: a };
  };
}

/** Entry on the last closed bar, or null. */
export function confluence(b: Bar[], sec: number, sym: string) {
  if (b.length < 280) return null;
  const fx = /^[A-Z]{6}$/.test(sym) && sym !== "SILVER", need = fx ? 4 : 5, f = votes(b, sec, !fx), i = b.length - 1, now = f(i), was = f(i - 1);
  const cnt = (v: number[], s: number) => v.filter((x) => x === s).length;
  for (const s of [1, -1] as const) if (cnt(now.v, s) >= need && cnt(was.v, s) < need) {
    const e = b[i].close, dist = 3 * now.atr; if (!(dist > 0)) return null;
    // the table needs a target: 20R away, practically never reached, the trailing stop closes the trade
    return { side: s, stop: e - s * dist, target: Math.max(e + s * 20 * dist, e * 0.05), maxBars: 120, note: `${cnt(now.v, s)} pont: ${CONF_GROUPS.filter((_, k) => now.v[k] === s).join(", ")}` };
  }
  return null;
}

/** Stop 3 ATR (the first risk) behind the best close since the entry; never moves back. */
export function trailStop(side: number, entry: number, initStop: number, stop: number, closes: number[]) {
  const dist = Math.abs(entry - initStop), best = closes.reduce((m, c) => (side > 0 ? Math.max(m, c) : Math.min(m, c)), entry);
  return side > 0 ? Math.max(stop, best - dist) : Math.min(stop, best + dist);
}
