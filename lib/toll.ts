// "Vám" (the toll), gold, 1-minute candles, LAB ONLY, a tenth of the usual lab risk (Dec 26, Ádám: read off the charts of a gold trader he follows).
// New York 9:00–11:00, the first signal of the day (account lab) and, kept apart, the later ones (account labx): a strong leg (6 ATR14 or more within two hours), a pullback that takes back 30–85 % of it, a small swing against the pullback
// inside it. The first candle through that swing closes back behind it: the toll. Within 15 minutes the price goes beyond the end of that wick: enter there, with the leg.
// Stop 1.2 ATR14 (at least 0.03 %), half off at 2.5 times the risk, then the stop at the entry, the rest at 4 times; out at noon New York.
// Test on 15 years never used before (research/2026-12-26/esteban, round 8, 2002 trades): before costs +0.15R to +0.26R, at Raw Spread prices without slippage about 0 to +0.11R
// with this exit, at FTMO prices nothing. All costs together may be 0.30–0.51 USD an ounce, no more. NOT proven: the lab shows the real spread of outcomes. Review after 60 closed trades.
// Later signals of the day, same test (round 9, 897 trades): before costs +0.15R, Raw Spread about -0.06R to +0.04R; the third one of a day lost. Other hours: nothing left after costs.
import type { Bar } from "./market";
import { nyOffset } from "./hours";

export const TOLL = { key: "toll_break", risk: 0.1, from: 540, to: 660, end: 720, need: 300 };
const nyMin = (t: number) => { const d = new Date((t + nyOffset(t) * 3600) * 1000); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const tollDay = (t: number) => new Date((t + nyOffset(t) * 3600) * 1000).toISOString().slice(0, 10);
/** Is this minute inside the entry window, on a weekday? */
export const tollTime = (t: number) => { const m = nyMin(t), w = new Date((t + nyOffset(t) * 3600) * 1000).getUTCDay(); return w >= 1 && w <= 5 && m >= TOLL.from && m < TOLL.to; };

export type TollSignal = { side: 1 | -1; at: number; entry: number; stop: number; targets: [number, number]; maxBars: number; toll: number; doubtful: boolean };
/** The first signal of the New York day: the rule as it was tested. */
export const tollSignal = (b: Bar[]): TollSignal | null => tollSignals(b)[0] ?? null;
/** Every signal of the New York day that the last bar belongs to, in order (Dec 26, Ádám: the lab counts them all); closed 1m bars, oldest first, from two and a half hours before nine. */
export function tollSignals(b: Bar[]): TollSignal[] {
  const n = b.length; if (n < 150) return [];
  const day = tollDay(b[n - 1].time), atr: number[] = Array(n).fill(NaN);
  let sum = 0; const tr = b.map((x, i) => Math.max(x.high, b[Math.max(0, i - 1)].close) - Math.min(x.low, b[Math.max(0, i - 1)].close));
  for (let i = 0; i < n; i++) { sum += tr[i]; if (i >= 14) sum -= tr[i - 14]; if (i >= 13) atr[i] = sum / 14; }
  const all: { i: number; s: 1 | -1; level: number }[] = [];
  for (const s of [-1, 1] as const) {
    // mirrored, so that the setup is always a sale after a fall
    const H = b.map((x) => (s < 0 ? x.high : -x.low)), L = b.map((x) => (s < 0 ? x.low : -x.high)), C = b.map((x) => (s < 0 ? x.close : -x.close)), used = new Set<number>();
    const ok = (i: number) => i < n && tollDay(b[i].time) === day && tollTime(b[i].time);
    for (let i = 134; i < n; i++) {
      if (!ok(i)) continue;
      const a = i - 120; let p1 = a; for (let j = a; j < i; j++) if (L[j] < L[p1]) p1 = j;
      if (p1 <= a + 5 || i - p1 < 8) continue;
      let p0 = a; for (let j = a; j <= p1; j++) if (H[j] > H[p0]) p0 = j;
      const leg = H[p0] - L[p1]; if (!(leg >= 6 * atr[p1])) continue;
      let top = -Infinity; for (let j = p1 + 1; j < i; j++) top = Math.max(top, H[j]);
      const back = (top - L[p1]) / leg; if (back < 0.3 || back > 0.85) continue;
      let m = -1; for (let j = i - 4; j > p1 + 2 && m < 0; j--) if (L[j] > L[p1] && L[j] === Math.min(...L.slice(j - 3, j + 4))) m = j;
      if (m < 0 || used.has(m) || L[i] >= L[m]) continue;
      let untouched = true; for (let j = m + 1; j < i; j++) if (L[j] <= L[m]) { untouched = false; break; }
      if (!untouched) continue;
      used.add(m); if (C[i] <= L[m]) continue;                       // broken on the close at once: no toll was paid
      for (let j = i + 1; j < i + 16 && ok(j); j++) if (L[j] < L[i]) { all.push({ i: j, s, level: s < 0 ? L[i] : -L[i] }); i = j; break; }   // the next setup starts after this entry
    }
  }
  return all.sort((x, y) => x.i - y.i).map(({ i, s, level }) => {
  const x = b[i], entry = s < 0 ? Math.min(level, x.open) : Math.max(level, x.open), k = Math.max(1.2 * atr[i - 1], 0.0003 * entry), stop = entry - s * k;
  return { side: s, at: x.time, entry, stop, targets: [entry + s * 2.5 * k, entry + s * 4 * k], maxBars: TOLL.end - nyMin(x.time) - 1, toll: level, doubtful: s > 0 ? x.low <= stop : x.high >= stop };
  });
}
