// Entering a little before the breakout candle closes (Dec 30, Ádám: "lehet, hogy pont azért esik 10 dollárt a szabályig"). Gold only, lab only, a tenth of the risk, 8:00–22:00 Vienna.
// research/2026-12-30/elore-belepes: 2009–2026 on minutes, filled at the close of the touching minute: 20-candle 4h +0.049R / 2417 (waiting for the close: −0.007R), Turtle 55 1h +0.060R / 2930 (+0.007R). t under 2, gone at double cost: a candidate, NOT proven.
// Level = the highest high / lowest low of the last n closed candles. Entry when the price comes within d ATR of it inside the candle; stop and target stay where the level puts them.
import type { Bar } from "./market";

export type Early = { key: string; name: string; tf: "1h" | "4h"; sec: number; n: number; d: number; stop: number; target: number; maxBars: number };
export const EARLY2: Early[] = [
  { key: "donchian_early", name: "20 gyertyás kitörés, előbb", tf: "4h", sec: 14400, n: 20, d: 0.1, stop: 1, target: 1.5, maxBars: 30 },
  { key: "turtle55_early", name: "Teknős 55, előbb", tf: "1h", sec: 3600, n: 55, d: 0.25, stop: 2, target: 4, maxBars: 100 },
];
export const EARLY2_RISK = 0.1;
export type EarlyLevels = { up: number | null; dn: number | null; atr: number };
/** Levels for the candle that is forming; b holds closed candles only. A side is null when the last close is already beyond it (the breakout is over). */
export function levels(r: Early, b: Bar[]): EarlyLevels | null {
  if (b.length < r.n + 15) return null; const w = b.slice(-r.n), hh = Math.max(...w.map((x) => x.high)), ll = Math.min(...w.map((x) => x.low)), c = b[b.length - 1].close; let s = 0;
  for (let i = b.length - 14; i < b.length; i++) s += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close);
  return { up: c <= hh ? hh : null, dn: c >= ll ? ll : null, atr: s / 14 };
}
/** One closed minute inside the candle: the entry at its close, or null. */
export function touch(r: Early, l: EarlyLevels, m: Bar): { side: 1 | -1; entry: number; stop: number; target: number; level: number } | null {
  const side = l.up != null && m.high >= l.up - r.d * l.atr ? 1 : l.dn != null && m.low <= l.dn + r.d * l.atr ? -1 : 0; if (!side) return null;
  const level = side > 0 ? l.up! : l.dn!, stop = level - side * r.stop * l.atr, target = level + side * r.target * l.atr;
  return (m.close - stop) * side > 0.05 * l.atr && (target - m.close) * side > 0 ? { side: side as 1 | -1, entry: m.close, stop, target, level } : null;
}
