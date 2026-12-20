// Orderflow from candle data: volume profile (HVN), delta / CVD from taker-buy volume, and absorption at HVNs.
// Binance klines carry the taker-buy volume, so delta = buy − sell aggressor volume per bar (no tick data needed).
import type { Bar } from "./market";

export type Node = { price: number; lo: number; hi: number; vol: number; hvn: boolean };
export type Profile = { nodes: Node[]; poc: number; hvns: Node[]; step: number };

/** Volume-by-price over the given bars; each bar's volume is spread evenly across its high–low range. */
export function volumeProfile(bars: Bar[], bins = 48): Profile | null {
  if (bars.length < 10) return null;
  let lo = Infinity, hi = -Infinity;
  for (const b of bars) { lo = Math.min(lo, b.low); hi = Math.max(hi, b.high); }
  if (!(hi > lo)) return null;
  const step = (hi - lo) / bins;
  const vol = new Array(bins).fill(0);
  for (const b of bars) {
    const a = Math.max(0, Math.floor((b.low - lo) / step)), z = Math.min(bins - 1, Math.floor((b.high - lo) / step));
    const per = b.volume / (z - a + 1);
    for (let k = a; k <= z; k++) vol[k] += per;
  }
  const mean = vol.reduce((p, c) => p + c, 0) / bins;
  const nodes: Node[] = vol.map((v, k) => ({ price: lo + (k + 0.5) * step, lo: lo + k * step, hi: lo + (k + 1) * step, vol: v, hvn: false }));
  // HVN = local peak (vs. 2 neighbours each side) clearly above average volume
  const peaks = nodes.filter((n, k) => n.vol > 1.25 * mean && [-2, -1, 1, 2].every((d) => !nodes[k + d] || nodes[k + d].vol <= n.vol));
  const hvns = peaks.sort((a, b) => b.vol - a.vol).slice(0, 5);
  hvns.forEach((n) => (n.hvn = true));
  const poc = nodes.reduce((m, n) => (n.vol > m.vol ? n : m), nodes[0]).price;
  return { nodes, poc, hvns: [...hvns].sort((a, b) => a.price - b.price), step };
}

export function delta(b: Bar) { return b.buy === undefined ? 0 : 2 * b.buy - b.volume; }

export function deltaSeries(bars: Bar[]) {
  let cum = 0;
  return bars.map((b) => { const d = delta(b); cum += d; return { d, cvd: cum }; });
}

function atrAt(bars: Bar[], i: number, n = 14) {
  let s = 0;
  for (let k = Math.max(1, i - n + 1); k <= i; k++) { const pc = bars[k - 1].close; s += Math.max(bars[k].high - bars[k].low, Math.abs(bars[k].high - pc), Math.abs(bars[k].low - pc)); }
  return s / Math.min(n, i);
}

export type AbsSignal = { i: number; time: number; side: 1 | -1; z: number; level: number; close: number; stop: number };

/**
 * Heavy absorption at a high-volume node:
 *  - the bar's delta is extreme (|z| ≥ Z vs. the previous 50 bars),
 *  - the bar touches an HVN of the previous `look` bars,
 *  - and price did NOT follow the aggressors (heavy buying but close in the lower half → short; heavy selling but close in the upper half → long).
 */
export function absorptionSignals(bars: Bar[], opts: { look?: number; z?: number } = {}): AbsSignal[] {
  const look = opts.look ?? 200, Z = opts.z ?? 2;
  if (!bars.length || bars[0].buy === undefined) return [];
  const ds = bars.map(delta);
  const out: AbsSignal[] = [];
  for (let i = Math.max(60, 20); i < bars.length; i++) {
    const w = ds.slice(i - 50, i);
    const m = w.reduce((p, c) => p + c, 0) / w.length;
    const sd = Math.sqrt(w.reduce((p, c) => p + (c - m) ** 2, 0) / w.length) || 1;
    const z = (ds[i] - m) / sd;
    if (Math.abs(z) < Z) continue;
    const b = bars[i], rng = b.high - b.low;
    if (!(rng > 0)) continue;
    const pos = (b.close - b.low) / rng;
    const side: 1 | -1 | 0 = z > 0 && pos < 0.5 ? -1 : z < 0 && pos > 0.5 ? 1 : 0;
    if (!side) continue;
    const prof = volumeProfile(bars.slice(Math.max(0, i - look), i));
    if (!prof) continue;
    const a = atrAt(bars, i);
    // the absorbed extreme must sit on an HVN: buying absorbed at/near the high (short), selling absorbed at/near the low (long)
    const edge = side < 0 ? b.high : b.low;
    const node = prof.hvns.find((n) => edge >= n.lo - 0.25 * a && edge <= n.hi + 0.25 * a);
    if (!node) continue;
    const stop = side < 0 ? b.high + 0.25 * a : b.low - 0.25 * a;
    out.push({ i, time: b.time, side, z: +z.toFixed(2), level: node.price, close: b.close, stop });
  }
  return out;
}
