// Our own two gold rules, lab only (Dec 24, Ádám: "egy teljesen sajátot"). Six ideas were written down first and measured on 2015–2026 (research/2026-12-24/own-rule).
// None passed the strict bar, these two were the most stable: "Lépcső" +0.15R over 526 trades (t 1.8), "Második esély" +0.14R over 593 (t 1.8). NOT proven.
import { marketOpen } from "./hours";
import type { Bar } from "./market";
import type { Mined } from "./mined";
import { berlinMin } from "./scalp";

export const OWN_NAMES: Record<string, string> = { stairs: "HRVT Lépcső", second_chance: "HRVT Második esély" };
type Hit = { i: number; s: 1 | -1 };
export function atrs(b: Bar[]) { const o = Array(b.length).fill(NaN) as number[]; let a = 0; for (let i = 1; i < b.length; i++) { const tr = Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close); a = i < 15 ? a + tr / 14 : (a * 13 + tr) / 14; o[i] = a; } return o; }
/** Lépcső: a smooth move over 24 hours (net move at least 40% of the way walked), a rest of 0.5–1.5 ATR in the last three closes, then a close beyond the previous candle in the direction of the move. */
export function stairs(b: Bar[], A: number[], from: number): Hit[] {
  const out: Hit[] = [], n = 24;
  for (let i = Math.max(from, n + 1); i < b.length; i++) {
    const m = b[i].close - b[i - n].close, s = m > 0 ? 1 : -1; let path = 0; for (let j = i - n + 1; j <= i; j++) path += Math.abs(b[j].close - b[j - 1].close); if (!(path > 0) || Math.abs(m) / path < 0.4) continue;
    let ex = -Infinity, back = Infinity; for (let j = i - n; j <= i; j++) ex = Math.max(ex, s * b[j].close); for (let j = i - 3; j < i; j++) back = Math.min(back, s * b[j].close);
    const d = (ex - back) / A[i]; if (d >= 0.5 && d <= 1.5 && (s > 0 ? b[i].close > b[i - 1].high : b[i].close < b[i - 1].low)) out.push({ i, s });
  }
  return out;
}
/** Második esély: after a close beyond the 55-hour range price comes back to the broken level within 24 hours, then closes at least 0.5 ATR beyond it again. */
export function secondChance(b: Bar[], A: number[], from: number): Hit[] {
  const out: Hit[] = []; let q: { s: 1 | -1; l: number; i: number; hit: boolean }[] = [];
  for (let i = Math.max(from, 56); i < b.length; i++) {
    q = q.filter((x) => i - x.i <= 24);
    for (const x of q) { if (!x.hit) { if (x.s * ((x.s > 0 ? b[i].low : b[i].high) - x.l) <= 0.25 * A[i]) x.hit = true; } else if (x.s * (b[i].close - x.l) >= 0.5 * A[i]) { out.push({ i, s: x.s }); x.i = -1e9; } }
    let hi = -Infinity, lo = Infinity; for (let j = i - 55; j < i; j++) { hi = Math.max(hi, b[j].high); lo = Math.min(lo, b[j].low); }
    const s = b[i].close > hi ? 1 : b[i].close < lo ? -1 : 0; if (s && !q.some((x) => x.s === s)) q.push({ s, l: s > 0 ? hi : lo, i, hit: false });
  }
  return out;
}
/** Signals at the close of the last hourly candle; h: closed hourly candles, a few hundred of them. Stop 2 ATR, half at 3R, half at 5R, at most 96 hours. */
export function ownHourly(h: Bar[]): Mined[] {
  const b = h.filter((x) => marketOpen("GOLD", x.time + 1800)), i = b.length - 1; if (i < 400) return []; const m = berlinMin(b[i].time + 3600); if (m < 480 || m >= 1320) return [];
  const A = atrs(b), e = b[i].close, d = 2 * A[i], mk = (key: string, x: Hit | undefined, note: string): Mined[] => (x && x.i === i ? [{ key, side: x.s, entry: e, stop: e - x.s * d, targets: [e + x.s * 3 * d, e + x.s * 5 * d], maxBars: 96, note }] : []);
  return [...mk("stairs", stairs(b, A, i).at(-1), "24 órás sima mozgás, pihenő, majd folytatás"), ...mk("second_chance", secondChance(b, A, i - 200).at(-1), "kitörés után visszatért a szintre, és újra elindult")];
}

export type OwnSignal = { rule: string; side: 1 | -1; bar: number; entry: number; stop: number; targets: number[] };
/** Signals of the last `hours` hourly candles, newest last (for the AI analyst; one per rule, the freshest). */
export function ownRecent(h: Bar[], hours = 24): OwnSignal[] {
  const out: OwnSignal[] = [];
  for (let k = Math.min(hours, h.length) - 1; k >= 0; k--) {
    const b = k ? h.slice(0, -k) : h, t = b.at(-1)!.time;
    if (!marketOpen("GOLD", t + 1800)) continue;   // a closed hour would repeat the signal before it
    for (const x of ownHourly(b)) { const i = out.findIndex((o) => o.rule === OWN_NAMES[x.key]); if (i >= 0) out.splice(i, 1); out.push({ rule: OWN_NAMES[x.key], side: x.side as 1 | -1, bar: t, entry: x.entry, stop: x.stop, targets: x.targets }); }
  }
  return out;
}
/** The rule an AI idea names, or null. */
export const ownRule = (setup: string): string | null => Object.values(OWN_NAMES).find((n) => setup.toLowerCase().includes(n.replace("HRVT ", "").toLowerCase())) ?? null;
export const OWN_HOLD = 96 * 3600;
