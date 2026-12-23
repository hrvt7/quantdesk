// A closed trade of the public account played again on the quiet stream (Dec 23, Ádám: only our own closed trades, winners and losers, never a backtest).
import type { Bar } from "../market";
import { eur, fpx, mkt } from "./en";
import { reason, ruleOf, type ShowTrade } from "./show";
/** best: how far it got towards the target; worst: how far towards the stop; both 0 to 1, up to the exit. */
export type Replay = { t: ShowTrade; bars: Bar[]; from: number; to: number; best: number; worst: number };
export const TF_S: Record<string, number> = { "15m": 900, "1h": 3600, "4h": 14400 };
/** Cuts the bars around the trade: 45 before the entry, 3 after the exit. from/to: first bar after the entry, bar of the exit. */
export function cut(t: ShowTrade, all: Bar[]): Replay | null {
  const s = TF_S[t.timeframe], a = Date.parse(t.opened_at) / 1000, z = Date.parse(t.closed_at ?? "") / 1000; if (!s || !(z > a) || t.exit == null) return null;
  const i = all.findIndex((b) => b.time + s > a), j = all.findIndex((b) => b.time + s > z); if (i < 20 || j < i) return null;
  const k = Math.max(0, i - 45), bars = all.slice(k, j + 4), up = t.side === "buy" ? 1 : -1; let best = 0, worst = 0;
  for (const b of all.slice(i + 1, j)) { const hi = up > 0 ? b.high : b.low, lo = up > 0 ? b.low : b.high; best = Math.max(best, (hi - t.entry) / (t.target - t.entry)); worst = Math.max(worst, (t.entry - lo) / (t.entry - t.stop)); }
  const w = (x: number) => Math.max(0, Math.min(1, x)); return { t, bars, from: i - k, to: j - k, best: w(best), worst: w(worst) };
}
export const lasted = (t: ShowTrade) => { const m = Math.round((Date.parse(t.closed_at!) - Date.parse(t.opened_at)) / 60e3), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} day${h >= 48 ? "s" : ""} and ${h % 24} hours` : h ? `${h} hour${h > 1 ? "s" : ""}${m % 60 ? ` and ${m % 60} minutes` : ""}` : `${m} minutes`; };
export const dayName = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Europe/Vienna", day: "numeric", month: "long" });
const first = (s: string, n: number) => { let o = ""; for (const x of s.match(/[^.!?]+(?:\.\d[^.!?]*)*[.!?]+(?=\s|$)/g) ?? []) { if ((o + x).trim().length > n) break; o += x; } return o.trim(); };
/** What happened, for the voice. Everything comes from the trade and its bars. */
export function told({ t, best, worst }: Replay): string {
  const r = ruleOf(t), pnl = Number(t.pnl), pc = (x: number) => `${Math.round((x * 100) / 5) * 5} percent`, why = first(t.why ?? "", 260), stop = String(t.exit_reason).startsWith("stop"), goal = String(t.exit_reason).startsWith("cél");
  const way = goal ? (worst > 0.5 ? `It was not a straight line. At one point price had gone ${pc(worst)} of the way to my stop.` : "It never came close to my stop.") : best > 0.5 ? `For a while it looked good. Price had covered ${pc(best)} of the way to the target, and then it turned.` : best > 0.15 ? `It got ${pc(best)} of the way to the target, and no further.` : "It never really got going in my direction.";
  const end = pnl > 0 ? "The target and the stop were fixed before I entered, so there was nothing to decide on the way." : stop ? "The stop was fixed before I entered, so I knew from the start roughly what I could lose. Losing trades are part of every method." : "Not every trade reaches its target or its stop.";
  return `It is quiet, so let me replay one of our own trades. On ${dayName(t.opened_at)} I went ${t.side === "buy" ? "long" : "short"} on ${mkt(t.symbol).toLowerCase()} at ${fpx(t.symbol, t.entry)}. ${r ? `The signal came from my ${r.name} rule. ${r.how} ` : ""}${why ? `At the entry I said: ${why} ` : ""}${way} ${reason(t)} After ${lasted(t)} the result was ${pnl < 0 ? "a loss of" : "a gain of"} ${eur(Math.abs(pnl))}. ${end}`;
}
