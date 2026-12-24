// The decision desk (Dec 24, Ádám): TRADE, WAIT or REJECT for every signal, with the reason, how such trades ended before, and what they made on average.
// SHADOW ONLY: it writes down what it would have done and never opens, blocks or sizes a trade. Rules: research/2026-12-24/shadow-desk/RULES.md
import { COST_MAX, costShare, SPEC } from "../costs";
import { ODDS } from "../odds";

export type Call = "TRADE" | "WAIT" | "REJECT";
export type Spread = { v: number | null; limit: number };                                  // v: null when there is no fresh quote
export type Verdict = { call: Call; why: string; ev: number | null; spread: number | null; limit: number };
/** What the panel gets with the levels: the spread, the money at risk per trade, and the last decision while it is fresh. */
export type Desk = { spread: number | null; limit: number; risk: number; last: { call: Call; side: 1 | -1; at: number; why: string; shadow: Verdict | null } | null };

export const FIXED_LIMIT = 1.5, MIN_SAMPLES = 600, MIN_LIMIT = 1, MIN_BT = 100;
/** Widest spread still accepted: three times the usual one, once enough minutes are measured. */
export const spreadLimit = (median: number | null, n: number) => (median != null && median > 0 && n >= MIN_SAMPLES ? Math.max(MIN_LIMIT, +(3 * median).toFixed(2)) : FIXED_LIMIT);
/** Costs as a share of the risk, with the measured spread where it is wider than the usual one. */
export const costNow = (symbol: string, entry: number, stop: number, spread: number) => costShare(symbol, entry, stop) + Math.max(0, spread - (SPEC[symbol]?.spread ?? 0)) / (Math.abs(entry - stop) || 1);
const d2 = (x: number) => `$${x.toFixed(2)}`;

export function judge(o: { symbol: string; entry: number; stop: number; bt: [number, number]; block: string; spread: Spread; risk: number }): Verdict {
  const { v, limit } = o.spread, no = (why: string): Verdict => ({ call: "REJECT", why, ev: null, spread: v, limit });
  if (o.block) return no(o.block);
  if (v == null) return no("There is no fresh bank quote for gold.");
  if (v > limit) return no(`The spread is ${d2(v)}. My limit is ${d2(limit)}.`);
  const c = costNow(o.symbol, o.entry, o.stop, v); if (c > COST_MAX) return no(`Costs would take ${Math.round(c * 100)}% of the risk.`);
  if (o.bt[0] < MIN_BT || o.bt[1] <= 0) return no("This rule is not proven after costs.");
  return { call: "TRADE", why: "Spread, costs and the rule's record all pass.", ev: +(o.bt[1] * o.risk).toFixed(2), spread: v, limit };
}
/** How past trades of a rule ended, adding up to 100. */
export function endings(strategy: string) { const o = ODDS[strategy]; return o ? { target: o.target, stop: o.stop, time: 100 - o.target - o.stop, n: o.n } : null; }
/** Best and worst point of an open trade in the account's money, before costs. */
export const excursion = (t: { qty: number; entry: number; stop: number; mfe?: number | null; mae?: number | null }, fx: number) => (t.mfe == null || t.mae == null ? null : { best: (Math.max(0, t.mfe) * Math.abs(t.entry - t.stop) * t.qty) / fx, worst: (Math.min(0, t.mae) * Math.abs(t.entry - t.stop) * t.qty) / fx });
/** Best and worst point of one closed 1-minute candle for a trade, in units of its opening risk. The minute in which it opened counts with its close only. */
export function wayOf(b: { time: number; high: number; low: number; close: number }, side: number, entry: number, risk: number, openedAt: unknown) {
  const whole = b.time * 1000 >= Date.parse(String(openedAt)), hi = whole ? b.high : b.close, lo = whole ? b.low : b.close, r = (p: number) => +((side * (p - entry)) / risk).toFixed(3);
  return { fav: r(side > 0 ? hi : lo), adv: r(side > 0 ? lo : hi) };
}
