// "Szint előtti belépés" (Dec 23, Ádám's own strategy): gold only, lab only. It does not wait for the candle to close beyond a level:
// it buys (sells) a quarter of an ATR14(15m) BEFORE the level of four breakout rules, half out at 3R, half at 5R, stop to the entry after the first.
// Backtest (research/2026-12-23/front-run): 2022–2026 +0.14 … +0.18R, 2015–2022 −0.04 … +0.08R depending on how a candle's inside is read: NOT proven.
import type { Bar } from "./market";
import { berlinMin } from "./scalp";

export const FRONT = { key: "front_run", name: "Szint előtti belépés" };
/** The same trades of the five gold rules with half out at 3R and half at 5R, measured next to the originals. */
export const FAR = "_35";
export type Front = { id: string; rule: string; side: 1 | -1; level: number; trigger: number; stop: number; tf: "15m" | "1h"; maxBars: number };
const atr = (b: Bar[], n = 14) => { let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close); return s / n; };
const trend = (b: Bar[]) => { const e = [b[0].close], k = 2 / 201; for (let i = 1; i < b.length; i++) e.push(e[i - 1] + (b[i].close - e[i - 1]) * k); return Math.sign(e[e.length - 1] - e[e.length - 11]); };
const ends = (b: Bar[]) => [Math.max(...b.map((x) => x.high)), Math.min(...b.map((x) => x.low))] as const;

/** Orders standing during the 15-minute candle that starts at `slot` (unix s). Only closed candles are used. */
export function frontOrders(b15: Bar[], h1: Bar[], slot: number, offset = 0.25): Front[] {
  if (b15.length < 220 || h1.length < 80) return [];
  const out: Front[] = [], a = atr(b15), A = atr(h1), add = (rule: string, id: string, side: 1 | -1, level: number, stop: number | null, tf: "15m" | "1h", maxBars: number) => {
    const trigger = level - side * offset * a, st = stop ?? trigger - side * 2 * A; if (Math.abs(trigger - st) > 0.0003 * trigger && side * (trigger - st) > 0) out.push({ id: `FRT-${rule}-${id}`, rule, side, level, trigger, stop: st, tf, maxBars });
  };
  const [h, l] = ends(h1.slice(-55)); add("turtle55", `1-${h}`, 1, h, null, "1h", 100); add("turtle55", `-1-${l}`, -1, l, null, "1h", 100);
  for (let n = 4; n <= 12; n++) { const s0 = h1.length - n, [fh, fl] = ends(h1.slice(s0)), pole = h1[s0 - 1].close - h1[s0 - 9].close; if (Math.abs(pole) < 3 * A || fh - fl > 0.5 * Math.abs(pole)) continue; const s = pole > 0 ? 1 : -1; add("flag", `${s}-${s > 0 ? fh : fl}`, s, s > 0 ? fh : fl, s > 0 ? fl : fh, "1h", 40); break; }
  const tr = trend(b15) as 1 | -1 | 0; if (!tr) return out;
  const m = berlinMin(slot), d0 = slot - m * 60, o = Math.floor(slot / 86400) * 86400 + 13.5 * 3600;
  const range = (rule: string, id: string, w: Bar[], after: Bar[], min: number, maxBars: number) => { if (w.length < min) return; const [hi, lo] = ends(w); if (after.some((x) => x.close > hi || x.close < lo)) return; add(rule, id, tr as 1 | -1, tr > 0 ? hi : lo, tr > 0 ? lo : hi, "15m", maxBars); };
  if (m >= 480 && m < 960) range("day_range", String(d0), b15.filter((x) => x.time >= d0 && x.time < d0 + 28800), b15.filter((x) => x.time >= d0 + 28800), 30, Math.round((1260 - m) / 15) - 1);
  if (slot >= o + 1800 && slot < o + 3.5 * 3600) range("orb", String(o), b15.filter((x) => x.time >= o && x.time < o + 1800), b15.filter((x) => x.time >= o + 1800), 2, 24);
  return out;
}
/** Did the last minute run into the order? It has to come from this side of it, as a stop order would. */
export const filled = (f: Front, b: Bar) => f.side * (b.open - f.trigger) < 0 && (f.side > 0 ? b.high >= f.trigger : b.low <= f.trigger);
