// "NR7": lab only, gold only, a tenth of the usual lab risk (Dec 25, Ádám). When yesterday was the narrowest of the last seven days, a stop order
// stands at yesterday's high and one at its low from 8:00 Vienna; the first one touched is the trade. Stop at the other end, target 2R, out at the end of the New York day (17:00).
// Backtest (research/2026-12-25/new-signals): 2022–2026 +0.12R (101 trades, t 1.5), 2015–2022 +0.05R (185, t 0.7): NOT proven. Review after 40 closed trades.
import { marketOpen } from "./hours";
import type { Bar } from "./market";
import { berlinMin } from "./scalp";

export const NR7 = { key: "nr7", risk: 0.1 };
const NY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
/** Trading day of a gold candle: 18:00 New York belongs to the next day. A closed hour cannot fall in between, so 7 hours are added as in the test. */
export const goldDay = (t: number) => NY.format(new Date((t + 7 * 3600) * 1000));

/** Yesterday's range if it was the narrowest of the last seven full days, seen from unix second t. h1: hourly candles of at least eight trading days. */
export function nr7Range(h1: Bar[], t: number): { hi: number; lo: number; day: string } | null {
  const day = goldDay(t), days = new Map<string, Bar[]>();
  for (const x of h1) { if (x.time + 3600 > t || !marketOpen("GOLD", x.time + 1800)) continue; const k = goldDay(x.time); if (k < day) days.set(k, [...(days.get(k) ?? []), x]); }
  const full = [...days.values()].filter((x) => x.length >= 12).slice(-7).map((x) => ({ hi: Math.max(...x.map((q) => q.high)), lo: Math.min(...x.map((q) => q.low)) })); if (full.length < 7) return null;
  const y = full[6], w = y.hi - y.lo; return full.slice(0, 6).every((q) => q.hi - q.lo > w) ? { ...y, day } : null;
}
export type Nr7 = { day: string; side: 1 | -1; entry: number; stop: number; target: number; hi: number; lo: number; maxBars: number };
/** The trade of the minute that starts at `slot`, if it is the first touch since 8:00. b15: 15-minute candles, m1: 1-minute candles covering the current 15 minutes. */
export function nr7Signal(h1: Bar[], b15: Bar[], m1: Bar[], slot: number): Nr7 | null {
  const m = berlinMin(slot), b = m1.find((x) => x.time === slot); if (m < 480 || m >= 1320 || !b || !marketOpen("GOLD", slot)) return null;
  const r = nr7Range(h1, slot); if (!r) return null;
  const from = slot - (m - 480) * 60, c = Math.floor(slot / 900) * 900, before = [...b15.filter((x) => x.time >= from && x.time + 900 <= c), ...m1.filter((x) => x.time >= Math.max(c, from) && x.time < slot)];
  if (c > from && before[0]?.time !== from) return null;                                   // the morning is not covered: we cannot know that this is the first touch
  if (before.some((x) => x.high >= r.hi || x.low <= r.lo)) return null;
  const open = (before[0] ?? b).open; if (!(open > r.lo && open < r.hi)) return null;       // already outside at 8:00
  const u = b.high >= r.hi, d = b.low <= r.lo; if (u === d) return null;
  const side = u ? 1 : -1, entry = u ? Math.max(r.hi, b.open) : Math.min(r.lo, b.open), stop = u ? r.lo : r.hi, k = Math.abs(entry - stop); if (!(k > 0.0003 * entry)) return null;
  let maxBars = 0; for (let x = c; marketOpen("GOLD", x) && maxBars < 96; x += 900) maxBars++;
  return { day: r.day, side, entry, stop, target: entry + side * 2 * k, hi: r.hi, lo: r.lo, maxBars };
}
