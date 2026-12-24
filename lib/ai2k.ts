// The AI analyst's own small account (Dec 24, Ádám): 2 000 € virtual, gold only. Coded rules give the signals, the AI decides on each one after its fixed routine (lib/mind.ts).
// Written down before the first trade: research/2026-12-24/ai-2000/RULES.md
import { sizePosition } from "./broker";
import { costShare } from "./costs";
import { SHOW_RULES, type ShowRule } from "./elo/show";

export const AI2K = "ai2k", AI2K_EUR = 2000, AI2K_USD = 2143.2, MAX_RISK = 0.02;
export const AI2K_RULES: ShowRule[] = SHOW_RULES;
type S = { strategy: unknown; symbol: unknown; timeframe: unknown };
export const ai2kRule = (s: S) => AI2K_RULES.find((r) => r.strategy === s.strategy && r.symbol === s.symbol && r.tf === s.timeframe);
/** The signals of this minute that go to the AI, the most trusted rule first. Our own two rules (lib/own.ts) are not proven: the AI sees their signals as a second opinion, they do not open anything here. */
export const ai2kSignals = <T extends S>(opens: T[]): T[] => AI2K_RULES.flatMap((r) => opens.filter((o) => ai2kRule(o) === r));
/** Full: at most 2% of the account, half: 1%. The smallest lot may stand in for a half that would be smaller, as long as it stays within 2%. */
export function ai2kSize(equity: number, entry: number, stop: number, weight: number, usedMargin = 0): { qty: number; risk: number } | null {
  const d = Math.abs(entry - stop); if (!(d > 0) || !(equity > 0) || !(weight > 0)) return null;
  const at = (riskPct: number) => sizePosition({ symbol: "GOLD", equity, riskPct, entry, stop, usedMargin });
  let z = at(MAX_RISK * weight); if (!z.ok && z.reason === "below_min_volume" && d <= equity * MAX_RISK) z = at(MAX_RISK);
  return z.ok ? { qty: z.volume, risk: (z.volume * d) / equity } : null;
}
const day = (t: number | string) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Vienna" });
const monday = (t: number | string) => { const d = new Date(`${day(t)}T12:00Z`); return new Date(+d - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
/** Why no new trade may be opened now, or null. Trades with their result in dollars. */
export function ai2kStopped(closed: { closed_at: string; pnl: number }[], balance: number, now: number): string | null {
  if (balance <= AI2K_USD * 0.75) return "The account has lost a quarter of its start. It stands still until we have reviewed it.";
  const sum = (a: { pnl: number }[]) => a.reduce((q, x) => q + x.pnl, 0), d = closed.filter((t) => day(t.closed_at) === day(now)), w = closed.filter((t) => monday(t.closed_at) === monday(now)), was = (a: { pnl: number }[]) => balance - sum(a);
  if (d.filter((t) => t.pnl < 0).length >= 2 || sum(d) <= -0.04 * was(d)) return "I hit my daily loss limit. No new trades today.";
  if (sum(w) <= -0.08 * was(w)) return "I hit my weekly loss limit. No new trades until Monday.";
  return null;
}
export const tooDear = (entry: number, stop: number) => costShare("GOLD", entry, stop) > 0.2;
