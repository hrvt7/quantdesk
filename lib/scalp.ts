// Micro-trading lab: short scalping strategies on 1m / 5m crypto bars, run side by side on a separate demo account.
// Every strategy uses only closed bars; entry at the signal bar's close; stop and target are fixed prices.
import type { Bar } from "./market";
import { bollinger, emaLine, macd, rsi, vwap } from "./indicators";

export type ScalpKey = "ema_cross" | "vwap_revert" | "rsi2" | "bb_fade" | "momentum" | "donchian" | "fib_pullback" | "ema_pullback" | "turtle55" | "macd_cross" | "inside_bar";
export const SCALPS: { key: ScalpKey; name: string; idea: string }[] = [
  { key: "ema_cross", name: "EMA 9/21 keresztezés", idea: "rövid trendkövetés az EMA 50 irányába, cél = 1 ATR" },
  { key: "vwap_revert", name: "VWAP-visszatérés", idea: "2 szórásnyi eltávolodás után vissza a napi VWAP-hoz" },
  { key: "rsi2", name: "RSI(2) túlfeszítés", idea: "extrém RSI(2) a 200-as EMA irányában, kilépés RSI 50-nél" },
  { key: "bb_fade", name: "Bollinger-visszahúzás", idea: "sávon kívüli zárás után vissza a középvonalig" },
  { key: "momentum", name: "Delta-lendület", idea: "extrém vevői/eladói delta és erős zárás: menj vele 1 ATR-t" },
  { key: "donchian", name: "20 gyertyás kitörés", idea: "új 20 gyertyás csúcs/mély: kitörés 1,5 ATR célig" },
  { key: "fib_pullback", name: "Fibonacci-visszateszt", idea: "trendben visszahúzás az 50–61,8%-os zónába, cél az előző csúcs" },
  { key: "ema_pullback", name: "EMA 20 visszahúzás", idea: "erős trendben az EMA 20 érintése után vissza a trend irányába, 2 ATR cél" },
  { key: "turtle55", name: "Teknős 55 kitörés", idea: "klasszikus 55 gyertyás kitörés, 2 ATR stop, 4 ATR cél" },
  { key: "macd_cross", name: "MACD-keresztezés", idea: "MACD jelvonal-keresztezés az EMA 200 irányába" },
  { key: "inside_bar", name: "Belső gyertya kitörés", idea: "anyagyertya kitörése záróáron, stop a másik végén, 2R cél" },
];

export type Plan = { side: 1 | -1; stop: number; target: number; maxBars: number };

function atr(b: Bar[], n = 14) {
  const out: number[] = new Array(b.length).fill(NaN);
  for (let i = n; i < b.length; i++) {
    let s = 0;
    for (let k = i - n + 1; k <= i; k++) s += Math.max(b[k].high - b[k].low, Math.abs(b[k].high - b[k - 1].close), Math.abs(b[k].low - b[k - 1].close));
    out[i] = s / n;
  }
  return out;
}

export type Prep = ReturnType<typeof prepare>;
export function prepare(b: Bar[]) {
  const c = b.map((x) => x.close);
  const d = b.map((x) => (x.buy === undefined ? 0 : 2 * x.buy - x.volume));
  return { b, c, a: atr(b), e9: emaLine(c, 9), e20: emaLine(c, 20), e21: emaLine(c, 21), e50: emaLine(c, 50), e200: emaLine(c, 200), r2: rsi(c, 2), bb: bollinger(c), vw: vwap(b), d, m: macd(c) };
}

/** Signal on closed bar i, or null. */
export function signal(k: ScalpKey, p: Prep, i: number): Plan | null {
  const { b, c, a } = p, A = a[i];
  if (!(A > 0) || i < 60) return null;
  const px = c[i];
  switch (k) {
    case "ema_cross": {
      const e9 = p.e9[i], e21 = p.e21[i], e9p = p.e9[i - 1], e21p = p.e21[i - 1], e50 = p.e50[i];
      if ([e9, e21, e9p, e21p, e50].some((x) => x == null)) return null;
      if (e9p! <= e21p! && e9! > e21! && px > e50!) return { side: 1, stop: px - A, target: px + A, maxBars: 30 };
      if (e9p! >= e21p! && e9! < e21! && px < e50!) return { side: -1, stop: px + A, target: px - A, maxBars: 30 };
      return null;
    }
    case "vwap_revert": {
      const v = p.vw[i]; if (v == null) return null;
      const devs: number[] = [];
      for (let j = i - 59; j <= i; j++) if (p.vw[j] != null) devs.push(c[j] - (p.vw[j] as number));
      const sd = Math.sqrt(devs.reduce((s, x) => s + x * x, 0) / devs.length);
      if (!(sd > 0)) return null;
      const z = (px - v) / sd;
      if (z < -2 && v - px > 0.5 * A) return { side: 1, stop: px - 1.2 * A, target: v, maxBars: 40 };
      if (z > 2 && px - v > 0.5 * A) return { side: -1, stop: px + 1.2 * A, target: v, maxBars: 40 };
      return null;
    }
    case "rsi2": {
      const r = p.r2[i], e = p.e200[i]; if (r == null || e == null) return null;
      if (r < 5 && px > e) return { side: 1, stop: px - 1.5 * A, target: px + A, maxBars: 20 };
      if (r > 95 && px < e) return { side: -1, stop: px + 1.5 * A, target: px - A, maxBars: 20 };
      return null;
    }
    case "bb_fade": {
      const up = p.bb.up[i - 1], dn = p.bb.dn[i - 1], mid = p.bb.mid[i], up2 = p.bb.up[i], dn2 = p.bb.dn[i];
      if ([up, dn, mid, up2, dn2].some((x) => x == null)) return null;
      if (c[i - 1] < dn! && px > dn2! && mid! - px > 0.5 * A) return { side: 1, stop: Math.min(b[i - 1].low, b[i].low) - 0.2 * A, target: mid!, maxBars: 30 };
      if (c[i - 1] > up! && px < up2! && px - mid! > 0.5 * A) return { side: -1, stop: Math.max(b[i - 1].high, b[i].high) + 0.2 * A, target: mid!, maxBars: 30 };
      return null;
    }
    case "momentum": {
      if (b[i].buy === undefined) return null;
      const w = p.d.slice(i - 50, i), m = w.reduce((s, x) => s + x, 0) / 50;
      const sd = Math.sqrt(w.reduce((s, x) => s + (x - m) ** 2, 0) / 50) || 1;
      const z = (p.d[i] - m) / sd, rng = b[i].high - b[i].low; if (!(rng > 0)) return null;
      const pos = (px - b[i].low) / rng;
      if (z > 2.5 && pos > 0.8) return { side: 1, stop: px - A, target: px + A, maxBars: 15 };
      if (z < -2.5 && pos < 0.2) return { side: -1, stop: px + A, target: px - A, maxBars: 15 };
      return null;
    }
    case "fib_pullback": {
      const e50 = p.e50[i], e200 = p.e200[i]; if (e50 == null || e200 == null) return null;
      let hh = -Infinity, ll = Infinity, ih = 0, il = 0;
      for (let j = i - 50; j < i; j++) { if (b[j].high > hh) { hh = b[j].high; ih = j; } if (b[j].low < ll) { ll = b[j].low; il = j; } }
      const rg = hh - ll; if (!(rg > 2 * A)) return null;
      if (e50 > e200 && il < ih) {                       // up-leg: low first, then high → buy the pullback
        const f50 = hh - 0.5 * rg, f618 = hh - 0.618 * rg, f786 = hh - 0.786 * rg;
        if (b[i].low <= f50 && b[i].low >= f786 && px > f618 && px < f50 + 0.3 * A && hh - px > A) return { side: 1, stop: f786 - 0.2 * A, target: hh, maxBars: 40 };
      }
      if (e50 < e200 && ih < il) {
        const f50 = ll + 0.5 * rg, f618 = ll + 0.618 * rg, f786 = ll + 0.786 * rg;
        if (b[i].high >= f50 && b[i].high <= f786 && px < f618 && px > f50 - 0.3 * A && px - ll > A) return { side: -1, stop: f786 + 0.2 * A, target: ll, maxBars: 40 };
      }
      return null;
    }
    case "ema_pullback": {
      const e20 = p.e20[i], e50 = p.e50[i], e200 = p.e200[i]; if (e20 == null || e50 == null || e200 == null) return null;
      if (px > e200 && e20 > e50 && b[i].low <= e20 && px > e20 && c[i - 1] > (p.e20[i - 1] ?? Infinity)) return { side: 1, stop: px - 1.5 * A, target: px + 2 * A, maxBars: 40 };
      if (px < e200 && e20 < e50 && b[i].high >= e20 && px < e20 && c[i - 1] < (p.e20[i - 1] ?? -Infinity)) return { side: -1, stop: px + 1.5 * A, target: px - 2 * A, maxBars: 40 };
      return null;
    }
    case "turtle55": {
      if (i < 56) return null;
      let hh = -Infinity, ll = Infinity;
      for (let j = i - 55; j < i; j++) { hh = Math.max(hh, b[j].high); ll = Math.min(ll, b[j].low); }
      if (px > hh && c[i - 1] <= hh) return { side: 1, stop: px - 2 * A, target: px + 4 * A, maxBars: 100 };
      if (px < ll && c[i - 1] >= ll) return { side: -1, stop: px + 2 * A, target: px - 4 * A, maxBars: 100 };
      return null;
    }
    case "macd_cross": {
      const l = p.m.line[i], sg = p.m.signal[i], lp = p.m.line[i - 1], sp = p.m.signal[i - 1], e = p.e200[i];
      if ([l, sg, lp, sp, e].some((x) => x == null)) return null;
      if (lp! <= sp! && l! > sg! && px > e!) return { side: 1, stop: px - 1.5 * A, target: px + 2.5 * A, maxBars: 50 };
      if (lp! >= sp! && l! < sg! && px < e!) return { side: -1, stop: px + 1.5 * A, target: px - 2.5 * A, maxBars: 50 };
      return null;
    }
    case "inside_bar": {
      const mo = b[i - 2], ins = b[i - 1];
      if (!(ins.high <= mo.high && ins.low >= mo.low)) return null;
      const rg = mo.high - mo.low; if (!(rg > 0.5 * A && rg < 3 * A)) return null;
      if (px > mo.high) return { side: 1, stop: mo.low, target: px + 2 * (px - mo.low), maxBars: 30 };
      if (px < mo.low) return { side: -1, stop: mo.high, target: px - 2 * (mo.high - px), maxBars: 30 };
      return null;
    }
    case "donchian": {
      let hh = -Infinity, ll = Infinity;
      for (let j = i - 20; j < i; j++) { hh = Math.max(hh, b[j].high); ll = Math.min(ll, b[j].low); }
      if (px > hh && c[i - 1] <= hh) return { side: 1, stop: px - A, target: px + 1.5 * A, maxBars: 30 };
      if (px < ll && c[i - 1] >= ll) return { side: -1, stop: px + A, target: px - 1.5 * A, maxBars: 30 };
      return null;
    }
  }
}

/** Strategy-specific early exit on a closed bar (beyond stop/target/time). */
export function earlyExit(k: ScalpKey, p: Prep, i: number, side: 1 | -1) {
  if (k === "rsi2") { const r = p.r2[i]; return r != null && (side > 0 ? r > 50 : r < 50); }
  return false;
}

export const FEE = 0.0004; // per side, Binance USDⓈ-M futures taker; spot taker would be 0.001

/** Backtest one strategy: one position at a time, stop checked before target inside a bar (conservative). */
export function backtestScalp(k: ScalpKey, bars: Bar[], fee = FEE) {
  const p = prepare(bars);
  const trades: { t: number; side: number; r: number; gross: number; feeR: number }[] = [];
  for (let i = 60; i < bars.length - 1; i++) {
    const s = signal(k, p, i); if (!s) continue;
    const e = p.c[i], risk = Math.abs(e - s.stop); if (!(risk > 0)) continue;
    let exit = p.c[Math.min(i + s.maxBars, bars.length - 1)], j = i + 1, end = Math.min(i + s.maxBars, bars.length - 1);
    for (; j <= end; j++) {
      const x = bars[j];
      if (s.side > 0 ? x.low <= s.stop : x.high >= s.stop) { exit = s.stop; break; }
      if (s.side > 0 ? x.high >= s.target : x.low <= s.target) { exit = s.target; break; }
      if (earlyExit(k, p, j, s.side)) { exit = x.close; break; }
    }
    const gross = (s.side * (exit - e)) / risk, feeR = (fee * (e + exit)) / risk;
    trades.push({ t: bars[i].time, side: s.side, r: gross - feeR, gross, feeR });
    i = Math.min(j, end);
  }
  const n = trades.length, sum = (f: (t: (typeof trades)[number]) => number) => trades.reduce((s, t) => s + f(t), 0);
  return {
    n, win: n ? trades.filter((t) => t.r > 0).length / n : 0,
    gross_r: n ? sum((t) => t.gross) / n : 0, fee_r: n ? sum((t) => t.feeR) / n : 0, net_r: n ? sum((t) => t.r) / n : 0,
    total_r: sum((t) => t.r),
  };
}
