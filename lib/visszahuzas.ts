import type { Bar } from "./market";
// Gold: hourly trend, a turn on 5m candles, a waiting order half way back (research/2027-01-01/arany-visszahuzas; Jan 1, Ádám: "igen" to running it silently in the lab).
// FAILED its strict test: −0.02R at a 0.30 $ spread over 4222 trades, +0.08R at 0.12 $. The plus comes mostly from 2025–26, so the lab only collects what it does on the market of today. No message, no account.
// Long side, sells are the mirror. Trend: the last two breaks of a 3-3 swing on closed hourly candles went up. Turn: P is the lowest of the last 25 5m candles; a close over the last 3-3 high before P; one signal per P.
// Order at the middle of P and that close for two hours, cancelled when price first runs 1R on; stop 0.1 ATR under P, at least 0.5 ATR; target 3R; 24 hours at most.
export const VH = { key: "shift_pull", name: "Arany visszahúzás 5 perces váltás után", tf: "1h", risk: 0.1, maxBars: 24, wait: 7200 };
export type Order = { side: 1 | -1; at: number; entry: number; stop: number; target: number; run: number };   // at: close of the signal candle; run: reaching it first cancels the order
const flip = (b: Bar[]): Bar[] => b.map((x) => ({ ...x, open: -x.open, high: -x.low, low: -x.high, close: -x.close }));
/** From when on the last two breaks went up (on) or not any more. */
function trend(b: Bar[]): { t: number; on: boolean }[] {
  const out: { t: number; on: boolean }[] = []; let sh = -1, sl = -1, last = 0;
  for (let i = 7; i < b.length; i++) {
    const k = i - 4; let hi = true, lo = true; for (let j = k - 3; j <= k + 3; j++) if (j !== k) { if (b[j].high >= b[k].high) hi = false; if (b[j].low <= b[k].low) lo = false; }
    if (hi) sh = k; if (lo) sl = k;
    if (sh >= 0 && b[i].close > b[sh].high) { out.push({ t: b[i].time + 3600, on: last === 1 }); last = 1; sh = -1; }
    else if (sl >= 0 && b[i].close < b[sl].low) { out.push({ t: b[i].time + 3600, on: false }); last = -1; sl = -1; }
  }
  return out;
}
function long(h1: Bar[], m5: Bar[]): Omit<Order, "side">[] {
  const T = trend(h1), out: Omit<Order, "side">[] = [], pv: number[] = [], n = m5.length, tr = m5.map((x, i) => (i ? Math.max(x.high, m5[i - 1].close) - Math.min(x.low, m5[i - 1].close) : 0)); let b = 0, on = false, kd = -1;
  for (let i = 60; i < n; i++) {
    const k = i - 3; let top = true; for (let j = k - 3; j <= i; j++) if (j !== k && m5[j].high >= m5[k].high) top = false; if (top) pv.push(k);
    while (b < T.length && T[b].t <= m5[i].time) on = T[b++].on;
    if (!on) continue; let P = i - 24; for (let j = P + 1; j <= i; j++) if (m5[j].low < m5[P].low) P = j; if (P === kd || P === i) continue;
    let z = pv.length - 1; while (z >= 0 && pv[z] >= P) z--; if (z < 0 || i - pv[z] > 300 || !(m5[i].close > m5[pv[z]].high)) continue;
    kd = P; let atr = 0; for (let j = i - 13; j <= i; j++) atr += tr[j]; atr /= 14;
    const c = m5[i].close, entry = (m5[P].low + c) / 2, R = Math.max(entry - m5[P].low + 0.1 * atr, 0.5 * atr); if (!(R > 0)) continue;
    out.push({ at: m5[i].time + 300, entry, stop: entry - R, target: entry + 3 * R, run: c + R });
  }
  return out;
}
/** Every order of these candles, closed ones only, both sides, oldest first. */
export function orders(h1: Bar[], m5: Bar[]): Order[] {
  return [...long(h1, m5).map((x) => ({ side: 1 as const, ...x })), ...long(flip(h1), flip(m5)).map((x) => ({ side: -1 as const, at: x.at, entry: -x.entry, stop: -x.stop, target: -x.target, run: -x.run }))].sort((a, b) => a.at - b.at);
}
/** The minute that reached the order, null when it is cancelled, out of time or still waiting. m1: closed minutes from the signal on. */
export function fill(o: Order, m1: Bar[]): Bar | null {
  for (const x of m1) { if (x.time < o.at) continue; if (x.time >= o.at + VH.wait) return null; if (o.side > 0 ? x.low <= o.entry : x.high >= o.entry) return x; if (o.side > 0 ? x.high >= o.run : x.low <= o.run) return null; }
  return null;
}
