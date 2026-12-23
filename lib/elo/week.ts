// The week's range on the stream (Dec 23, Ádám): not a forecast of a price but a band from gold's own recent swings. Said on Monday, checked in public after Friday's close.
// Measured on 611 weeks (2015 to Dec 2026, research/2026-12-23/week-range): from Monday 8:00 Vienna to the week's last price the move stayed within 2.58 times
// the daily swing of the last 20 days in 75% of the weeks. With the factor taken from the first half only, 76% of the second half was inside.
import type { Bar } from "../market";
export const WEEK_K = 2.58;
export type Week = { from: string; ref: number; lo: number; hi: number; close: number | null; hit: boolean | null; hits: number; n: number };
/** Root mean square of the last 20 daily moves (weekdays, UTC), from closed 4h bars; today does not count. */
export function dailySwing(h4: Bar[], now: number): number | null {
  const day = Math.floor(now / 86400), c = new Map<number, number>(); for (const b of h4) { const d = Math.floor(b.time / 86400), w = new Date(b.time * 1000).getUTCDay(); if (d < day && w > 0 && w < 6) c.set(d, b.close); }
  const v = [...c].sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(-21); if (v.length < 21) return null;
  return Math.sqrt(v.slice(1).reduce((a, x, i) => a + Math.log(x / v[i]) ** 2, 0) / 20);
}
export function weekBand(h4: Bar[], ref: number, now: number) { const s = dailySwing(h4, now); if (!s || s > 0.06) return null; const r = (x: number) => Math.round(x * 100) / 100, k = WEEK_K * s; return { ref: r(ref), lo: r(ref * Math.exp(-k)), hi: r(ref * Math.exp(k)), k }; }
type Row = { id: string; data: Record<string, unknown> | null };
/** The newest week and the record of all finished ones, from the notes `week-<monday>` and `weekend-<monday>`. */
export function weekOf(rows: Row[]): Week | null {
  const open = rows.filter((r) => r.id.startsWith("week-")).sort((a, b) => b.id.localeCompare(a.id)), end = new Map(rows.filter((r) => r.id.startsWith("weekend-")).map((r) => [r.id.slice(8), r.data])), o = open[0]; if (!o?.data) return null;
  const from = o.id.slice(5), e = end.get(from), all = [...end.values()];
  return { from, ref: Number(o.data.ref), lo: Number(o.data.lo), hi: Number(o.data.hi), close: e ? Number(e.close) : null, hit: e ? !!e.hit : null, hits: all.filter((x) => x?.hit).length, n: all.length };
}
const p = (x: number) => Math.round(x).toLocaleString("en-US");
export const weekSaid = (lo: number, hi: number, ref: number) => `Here is my range for the week. Gold starts the week at ${p(ref)}. From its swings over the last twenty days I get a band from ${p(lo)} to ${p(hi)}. In about three out of four weeks since 2015, gold ended the week inside a band built like this. It is not a forecast of the direction. When the week is over, we check it together.`;
export const weekDone = (w: { lo: number; hi: number; close: number; hit: boolean }, hits: number, n: number) => `The week is over, so let's check Monday's range. I said ${p(w.lo)} to ${p(w.hi)}, and gold ended at ${p(w.close)}. ${w.hit ? "That is inside the band." : `That is ${w.close > w.hi ? "above" : "below"} the band, so this week moved more than usual.`} The record so far is ${hits} out of ${n}. Over many weeks I expect about three out of four.`;
