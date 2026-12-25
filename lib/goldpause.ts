// "Arany trendkövető, kivárással" (Dec 25, Ádám's own idea): gold 4h, lab only, a tenth of the usual lab risk. In a falling trend it only sells, in a rising one it only buys;
// it leaves when price bounces two daily ATRs away from the best close, stands aside, and comes back only on a new close beyond the last two days.
// Backtest (research/2026-12-25/gold-trend-pause): 2015–2026 +0.37R, 142 trades, t 2.75; 2022–2026 +0.69R (54), 2015–2022 +0.17R (88): NOT proven. Review after 20 closed trades and once a year.
import type { Bar } from "./market";
import { goldDay } from "./nr7";
import { berlinMin } from "./scalp";

export const GP = { key: "trend_pause", risk: 0.1, maxBars: 1000, exit: "a trend megszűnt", days: 100, hours: 600, fours: 960 };
type Day = { k: string; high: number; low: number; close: number; n: number };
export type Pause = { four: Bar[]; trend: number; atr: number; nextTrend: number; nextAtr: number };
/** Trend and daily ATR14 known before trading day `day` began: 1 above a rising 100-day average, -1 below a falling one, else 0. */
function known(days: Day[], day: string) {
  const d = days.filter((x) => x.k < day), n = d.length; if (n < GP.days + 6) return null;
  const avg = (end: number) => { let s = 0; for (let i = end - GP.days; i < end; i++) s += d[i].close; return s / GP.days; }, m = avg(n), old = avg(n - 5), c = d[n - 1].close; let a = 0;
  for (let i = n - 14; i < n; i++) a += Math.max(d[i].high, d[i - 1].close) - Math.min(d[i].low, d[i - 1].close);
  return { trend: c < m && m < old ? -1 : c > m && m > old ? 1 : 0, atr: a / 14 };
}
/** The big gold trend at unix second t from hourly candles (recent weeks) and 4h ones (before that): 1, -1, 0, or null when the history is too short. */
export function goldTrend(h1: Bar[], h4: Bar[], t: number): number | null { return known(dayList(h1.filter((x) => x.time + 3600 <= t), h4), goldDay(t))?.trend ?? null; }
function dayList(h1: Bar[], h4: Bar[]) {
  const dm = new Map<string, Day>(), old = new Map<string, Day>(), first = h1.length ? goldDay(h1[0].time) : "", put = (m: Map<string, Day>, x: Bar, n: number) => { const k = goldDay(x.time), d = m.get(k); if (d) { d.high = Math.max(d.high, x.high); d.low = Math.min(d.low, x.low); d.close = x.close; d.n += n; } else m.set(k, { k, high: x.high, low: x.low, close: x.close, n }); };
  for (const x of h1) put(dm, x, 1); if (h4.length) dm.delete(first);   // the first hourly day may be cut in half
  for (const x of h4) { if (goldDay(x.time) > first) break; put(old, x, 4); }
  return [...old.values(), ...dm.values()].filter((x) => x.n >= 12);
}
/** The Turtle breakout that only trades with the big trend, measured next to the original (Dec 25; research/2026-12-25/team): with it +0.18R (2022–2026), against it −0.09R: NOT proven. */
export const TT = { key: "turtle55_trend", risk: 0.1 };
/** h1: closed hourly candles without weekend quotes, a few weeks of them; h4: 4h candles for the days before that (only their closes matter, for the average).
 *  F: the 4h border (UTC) that has just passed. */
export function pauseState(h1: Bar[], F: number, h4: Bar[] = []): Pause | null {
  const fm = new Map<number, Bar>(), hs = h1.filter((x) => x.time + 3600 <= F);
  for (const x of hs) { const t = Math.floor(x.time / 14400) * 14400, f = fm.get(t); if (f) { f.high = Math.max(f.high, x.high); f.low = Math.min(f.low, x.low); f.close = x.close; } else fm.set(t, { ...x, time: t }); }
  const days = dayList(hs, h4), four = [...fm.values()]; if (four.length < 20 || four[four.length - 1].time !== F - 14400) return null;
  const a = known(days, goldDay(F - 14400)), b = known(days, goldDay(F)); return a && b ? { four, trend: a.trend, atr: a.atr, nextTrend: b.trend, nextAtr: b.atr } : null;
}
/** Entry at the last closed 4h candle: a close beyond the two days (12 candles) before it, in the direction of the trend, 8–22 Vienna. */
export function pauseEntry(p: Pause): { side: 1 | -1; entry: number; stop: number } | null {
  const f = p.four, i = f.length - 1, w = f.slice(i - 12, i), c = f[i].close, m = berlinMin(f[i].time + 14400); if (!p.trend || m < 480 || m >= 1320) return null;
  const ok = p.trend > 0 ? c > Math.max(...w.map((x) => x.high)) : c < Math.min(...w.map((x) => x.low)); return ok ? { side: p.trend as 1 | -1, entry: c, stop: c - p.trend * 2 * p.atr } : null;
}
/** The stop for the next candle: two daily ATRs from the best 4h close since the entry. */
export function pauseStop(p: Pause, side: number, entry: number, entryBar: number) {
  const c = p.four.filter((x) => x.time > entryBar).map((x) => x.close), best = side > 0 ? Math.max(entry, ...c) : Math.min(entry, ...c); return best - side * 2 * p.nextAtr;
}
