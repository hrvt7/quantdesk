// Early entry inside gold's night range (Dec 23, Ádám). Lab only: the backtest gave +0.165R since 2022-09 (268 trades) and +0.108R in 2015–2022 (377),
// together t 2.77, just under the bar of 3.0 set beforehand (research/2026-12-23/early-range/RULES-trend.md): NOT proven.
// Range 0:00–8:00 Berlin. From 8:00 to 16:00 the first 15m close in the top (bottom) quarter of the range, still inside it, uses up the day;
// it is traded only when at least three of four trends point the same way. Stop at the other side of the range, target 2R, out at 21:00.
import { marketOpen } from "./hours";
import type { Bar } from "./market";
import { berlinMin } from "./scalp";

export const EARLY = { key: "early_range", name: "Korai sávbelépés", idea: "arany, 15 perces: 8 óra után az éjszakai sáv felső vagy alsó negyedébe érve lép be, ha az órás, 4 órás, napi és heti trendből legalább 3 arra mutat; stop a sáv túlsó széle, 2R, zárás 21 órakor (teszt: +0,13R, 645 kötés, még nem bizonyított)" };
const EDGE = 0.75;
export type Early = { side: 1 | -1; hi: number; lo: number; entry: number; stop: number; target: number; maxBars: number; day: number };

/** The day's single event if it happened on the last closed 15m bar, else null. The trend is checked by the caller. */
export function earlyRange(b: Bar[]): Early | null {
  const i = b.length - 1; if (i < 40 || b[i].time - b[i - 1].time !== 900) return null;
  const m = berlinMin(b[i].time); if (m < 480 || m >= 960) return null;
  const d0 = b[i].time - m * 60, s = d0 + 480 * 60; let hi = -Infinity, lo = Infinity, n = 0, open = NaN, k0 = i;
  for (let j = i; j >= 0 && b[j].time >= d0; j--) if (b[j].time < s) { hi = Math.max(hi, b[j].high); lo = Math.min(lo, b[j].low); n++; if (Number.isNaN(open)) open = b[j].close; } else k0 = j;
  if (n < 30) return null;
  const w = hi - lo, at = (p: number) => (p - lo) / w; let below = at(open) < EDGE, above = at(open) > 1 - EDGE;
  for (let j = k0; j <= i; j++) {
    const c = b[j].close, side = below && at(c) >= EDGE && c <= hi ? 1 : above && at(c) <= 1 - EDGE && c >= lo ? -1 : 0;
    if (side) {
      if (j !== i) return null;                                // the day's event is already over
      const stop = side > 0 ? lo : hi, left = Math.round((1260 - m) / 15) - 1, risk = Math.abs(c - stop);
      return risk > 0.0003 * c && left >= 1 ? { side, hi, lo, entry: c, stop, target: c + side * 2 * risk, maxBars: left, day: d0 } : null;
    }
    if (c > hi || c < lo) return null;                         // left the range without stopping in the outer quarter
    if (at(c) < 0.5) below = true; if (at(c) > 0.5) above = true;
  }
  return null;
}

const ema = (c: number[], per: number) => c.reduce<number[]>((e, x, i) => { e.push(i ? e[i - 1] + ((x - e[i - 1]) * 2) / (per + 1) : x); return e; }, []);
const slope = (c: number[], per: number, back: number) => { const e = ema(c, per), k = e.length - 1; return k > back ? Math.sign(e[k] - e[k - back]) : 0; };
export const TREND_NAMES = ["órás", "4 órás", "napi", "heti"];
/** Hourly, 4-hour, daily and weekly trend (+1 / −1) at time t from closed bars; weekend quotes are left out. Daily bars are UTC days. */
export function fourTrends(h1: Bar[], h4: Bar[], d1: Bar[], t: number, key = "GOLD"): number[] {
  const ok = (b: Bar[], sec: number) => b.filter((x) => x.time + sec <= t && marketOpen(key, x.time + (sec > 14400 ? 43200 : 0)));
  const d = ok(d1, 86400), dc = d.map((x) => x.close), de = ema(dc, 20), week = (x: number) => Math.floor((x - 4 * 86400) / 604800);   // Monday to Sunday
  const w = new Map<number, number>(); for (const x of d) w.set(week(x.time), x.close);
  const wc = [...w].filter(([k]) => k < week(t)).map(([, c]) => c);   // closed weeks only
  return [slope(ok(h1, 3600).map((x) => x.close), 50, 5), slope(ok(h4, 14400).map((x) => x.close), 50, 5), dc.length > 25 ? Math.sign(dc[dc.length - 1] - de[de.length - 1]) : 0, wc.length > 12 ? slope(wc, 10, 1) : 0];
}
export const agree = (tr: number[], side: number) => tr.filter((x) => x === side).length;
