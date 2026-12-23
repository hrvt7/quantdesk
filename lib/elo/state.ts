// What kind of market is it? (Dec 23, Ádám). Fixed limits, written down before the test: research/2026-12-23/gold-regime. Closed candles only.
// The test: a state can be measured (a trend by ADX is still one a day later in 80 % of cases, a range in 70 %), but it does not tell what the next 24 hours do,
// and no state made our five rules lose. So this informs the AI trader and is logged with each decision; it is not a filter.
import type { Bar } from "../market";
import { adxSeries } from "../regime";
export type State = { kind: "trend" | "range" | "between"; adx: number; path: "one way" | "back and forth" | "mixed"; nerves: "nervous" | "calm" | "usual"; five: 1 | -1 | 0 };
/** h1: at least 460 closed hourly candles; h4: at least 60 closed 4-hour candles. */
export function stateOf(h1: Bar[], h4: Bar[]): State | null {
  const n = h1.length - 1; if (n < 440 || h4.length < 60) return null;
  const a = adxSeries(h4)[h4.length - 1], c = h1.map((x) => x.close); let way = 0; for (let i = n - 119; i <= n; i++) way += Math.abs(c[i] - c[i - 1]);
  const net = c[n] - c[n - 120], er = way ? Math.abs(net) / way : 0, tr = (i: number) => (Math.max(h1[i].high, c[i - 1]) - Math.min(h1[i].low, c[i - 1])) / c[i], avg = (k: number) => { let s = 0; for (let i = n - k + 1; i <= n; i++) s += tr(i); return s / k; }, m = Math.min(460, n), v = avg(24) / avg(m);
  return { kind: a >= 25 ? "trend" : a < 20 ? "range" : "between", adx: +a.toFixed(1), path: er >= 0.135 ? "one way" : er <= 0.062 ? "back and forth" : "mixed", nerves: v > 1.25 ? "nervous" : v < 0.8 ? "calm" : "usual", five: Math.sign(net) as 1 | -1 | 0 };
}
/** The state in words, with what we measured about it, for the decision on a signal of the given side. */
export const stateView = (s: State, side: 1 | -1) => ({ "4H trend strength": `ADX ${s.adx}, ${s.kind === "between" ? "between trend and range" : s.kind}`, "last five days": `${s.path}, net ${s.five > 0 ? "up" : s.five < 0 ? "down" : "flat"}`, movement: s.nerves, "signal against the last five days": s.five !== 0 && s.five !== side,
  "what we measured": "On 2076 trades of these rules none of these states had a negative average, a range included (+0.08R, trend +0.15R). So a range alone is no reason to skip. Signals against the last five days were weaker in both periods we tested (+0.08R against +0.12R since 2022, and -0.13R against +0.07R in 2015 to 2022). That may tip the balance towards half size only when something else speaks against the trade as well." });
