// Hourly watcher (Dec 22): plain code, no AI, no trades. It only says when something rare happens on BTC, ETH, gold and QQQ:
// long moving averages, last week / month / year high and low, unusually large days, 30-day extremes in crypto positioning.
import type { Bar } from "./market";

/** key = what happened (the same key is not sent again within `cool` hours). */
export type Hit = { key: string; symbol: string; text: string; cool: number };
export type Market = {
  key: string; label: string; digits: number;
  daily: Bar[];        // oldest first, the last one is the current day
  weekly: number[];    // weekly closes, the last one = current price
  monthly: number[];   // monthly closes, the last one = current price
  hours: Bar[];        // 1h candles, oldest first, the last one is still forming
  yearDaily?: Bar[];   // longer daily history for last year's high / low, if `daily` is too short
};

export const weekOf = (t: number) => Math.floor((Math.floor(t / 86400) + 3) / 7);
export const monthOf = (t: number) => new Date(t * 1000).toISOString().slice(0, 7);
const yearOf = (t: number) => new Date(t * 1000).getUTCFullYear();
const dayOf = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export const lastAvg = (a: number[], n: number) => (a.length >= n ? avg(a.slice(-n)) : null);
/** Last close of each period. */
export function closesBy(b: Bar[], per: (t: number) => string | number) {
  const m = new Map<string | number, number>(); for (const x of b) m.set(per(x.time), x.close); return [...m.values()];
}
const fmt = (x: number, d: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: 0, maximumFractionDigits: Math.min(d, x > 10000 ? 0 : 2) });

/** Price path since `since`: the close before the window counts too, so an overnight gap through a level is seen. */
export function windowOf(hours: Bar[], since: number) {
  const i = hours.findIndex((b) => b.time + 3600 > since); if (i < 0) return null;
  const w = hours.slice(i), from = i > 0 ? hours[i - 1].close : w[0].open;
  return { from, low: Math.min(from, ...w.map((b) => b.low)), high: Math.max(from, ...w.map((b) => b.high)), last: w[w.length - 1].close };
}

export function levelsOf(m: Market) {
  const out: { id: string; name: string; v: number; cool: number }[] = [];
  const add = (id: string, name: string, v: number | null, cool: number) => { if (v != null && Number.isFinite(v) && v > 0) out.push({ id, name, v, cool }); };
  add("sma200d", "a 200 napos átlagát", lastAvg(m.daily.map((b) => b.close), 200), 168);
  add("sma200w", "a 200 hetes átlagát", lastAvg(m.weekly, 200), 168);
  add("sma100m", "a 100 havi átlagát", lastAvg(m.monthly, 100), 168);
  const now = m.daily[m.daily.length - 1].time;
  const per = (src: Bar[], f: (t: number) => number | string, prev: number | string, id: string, name: string, minDays: number, cool: number) => {
    const x = src.filter((b) => f(b.time) === prev); if (x.length < minDays) return;
    add(`${id}h-${prev}`, `${name} csúcsát`, Math.max(...x.map((b) => b.high)), cool); add(`${id}l-${prev}`, `${name} mélypontját`, Math.min(...x.map((b) => b.low)), cool);
  };
  const d = new Date(now * 1000), pm = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  per(m.daily, weekOf, weekOf(now) - 1, "w", "az előző hét", 3, 24 * 8);
  per(m.daily, monthOf, pm, "m", "az előző hónap", 15, 24 * 32);
  per(m.yearDaily ?? m.daily, yearOf, yearOf(now) - 1, "y", "az előző év", 240, 24 * 30);
  return out;
}

export function marketHits(m: Market, since: number): Hit[] {
  const w = windowOf(m.hours, since); if (!w || m.daily.length < 25) return [];
  const hits: Hit[] = [];
  for (const l of levelsOf(m)) if (w.low <= l.v && l.v <= w.high)
    hits.push({ key: `${m.key}|${l.id}`, symbol: m.key, cool: l.cool, text: `elérte ${l.name}: <b>${fmt(l.v, m.digits)}</b> (${w.from > l.v ? "felülről" : "alulról"}, most ${fmt(w.last, m.digits)})` });
  const tr = m.daily.map((b, i) => (i ? Math.max(b.high, m.daily[i - 1].close) - Math.min(b.low, m.daily[i - 1].close) : b.high - b.low));
  const cur = m.daily[m.daily.length - 1], prev = m.daily[m.daily.length - 2], usual = avg(tr.slice(-21, -1)), x = tr[tr.length - 1] / usual;
  if (cur.time + 86400 > since && x > 2) hits.push({ key: `${m.key}|move-${dayOf(cur.time)}`, symbol: m.key, cool: 48,
    text: `szokatlanul nagy napi mozgás: a megszokott ${x.toLocaleString("hu-HU", { maximumFractionDigits: 1 })}-szerese (${((cur.close / prev.close - 1) * 100).toLocaleString("hu-HU", { maximumFractionDigits: 1, signDisplay: "always" })}% a tegnapi záróhoz)` });
  return hits;
}

/** Newest-first series: is the newest value beyond everything before it? Needs `min` earlier points. */
export function extreme(v: number[], min: number): "max" | "min" | null {
  if (v.length < min + 1) return null; const h = v.slice(1);
  return v[0] > Math.max(...h) ? "max" : v[0] < Math.min(...h) ? "min" : null;
}
