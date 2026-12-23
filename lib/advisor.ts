// Position helper (Dec 23, Ádám): facts for a position that is already open. It never trades and gives no buy or sell advice.
// The chances come from 160 000 random stop/target pairs on gold, BTC, ETH and EUR/USD (15m). Fitted before 2025, checked on 2025–2026, which the
// formula had not seen: the stated and the real share of target-first and stop-first differ by 1 point on average and by at most 3.9 in any band;
// "neither within 24 h" is off by up to 6 points, so it is only shown rounded to 5
// (research/2026-12-23/position-advisor/RULES.md). The four trends did not make it more accurate everywhere, so they are shown but not used.
import { marketOpen } from "./hours";
import type { Bar } from "./market";
import { berlinMin } from "./scalp";

export const ADVISOR_MARKETS = ["GOLD", "BTC", "ETH", "EURUSD"];
/** Order: neither within 24 h, upper level first, lower level first. Inputs: ln a, ln b, ln²a, ln²b, ln a·ln b, a, b, a·b. */
const C = [[0.286413359, 0.236705294, -0.129524140, -0.105507371, -0.817644014, -0.468472244, -0.384565126, 1.074276723], [-0.327907597, 0.107993234, 0.103037321, 0.018240349, 0.390444750, -0.504542378, 0.780508152, -0.504338934], [0.041494238, -0.344698528, 0.026486822, 0.087267022, 0.427199264, 0.973014622, -0.395943026, -0.569937789]];
const B0 = [0.503209197, -0.115810112, -0.387399085];
export const RANGE = [0.12, 1.5];   // distances the check covered, in units of a day's movement

/** a, b: distance of the upper and lower level in units of a day's movement; null outside the checked range. */
export function chances(a: number, b: number) {
  if (![a, b].every((x) => x >= RANGE[0] && x <= RANGE[1])) return null;
  const u = Math.log(a), v = Math.log(b), x = [u, v, u * u, v * v, u * v, a, b, a * b], z = C.map((c, k) => Math.exp(B0[k] + c.reduce((s, q, i) => s + q * x[i], 0))), t = z[0] + z[1] + z[2];
  return { none: z[0] / t, up: z[1] / t, down: z[2] / t };
}
/** A day's typical movement: average true range of the last 96 15m bars × √96. */
export function dayScale(b: Bar[]) {
  const x = b.slice(-97); if (x.length < 97) return NaN;
  let s = 0; for (let i = 1; i < 97; i++) s += Math.max(x[i].high, x[i - 1].close) - Math.min(x[i].low, x[i - 1].close);
  return (s / 96) * Math.sqrt(96);
}
export type Level = { name: string; price: number };
/** Known levels: tonight's range (0–8 Berlin), yesterday's and last week's extremes (UTC days; Monday to Sunday). */
export function levelsOf(b15: Bar[], d1: Bar[], now: number, key: string): Level[] {
  const out: Level[] = [], add = (n: string, x: { high: number; low: number }[]) => { if (x.length) out.push({ name: `${n} csúcs`, price: Math.max(...x.map((q) => q.high)) }, { name: `${n} mélypont`, price: Math.min(...x.map((q) => q.low)) }); };
  const m = berlinMin(now), d0 = now - m * 60 - (now % 60); if (m >= 480) add("éjszakai", b15.filter((x) => x.time >= d0 && x.time < d0 + 480 * 60));
  const day = Math.floor(now / 86400) * 86400, d = d1.filter((x) => x.time < day && marketOpen(key, x.time + 43200)), wk = (t: number) => Math.floor((t - 4 * 86400) / 604800);
  add("előző napi", d.slice(-1)); add("múlt heti", d.filter((x) => wk(x.time) === wk(now) - 1));
  return out.sort((a, b) => b.price - a.price);
}
export type Position = { side: 1 | -1; entry: number; stop: number; target: number };
/** No expected value here: counting "neither" as zero would push every far target below zero, although holding is about neutral before costs.
 *  Everything the panel states about a position at the present price. */
export function assess(p: Position, price: number, scale: number) {
  const win = p.side * (p.target - price), lose = p.side * (price - p.stop); if (!(win > 0) || !(lose > 0) || !(scale > 0)) return null;
  const up = p.side > 0 ? win : lose, dn = p.side > 0 ? lose : win, c = chances(up / scale, dn / scale), risk = p.side * (p.entry - p.stop);
  const hit = c && (p.side > 0 ? c.up : c.down), out = c && (p.side > 0 ? c.down : c.up);
  return { win, lose, hit, out, none: c?.none ?? null, nowR: risk > 0 ? (p.side * (price - p.entry)) / risk : null, tooFar: Math.max(up, dn) / scale > RANGE[1], tooNear: Math.min(up, dn) / scale < RANGE[0] };
}
