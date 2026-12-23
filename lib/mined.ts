// Lab only, gold only (Dec 23, Ádám). Rules found by searching the data, not taken from a book.
// 1) Four hourly rules that a search over 80 000 found on 2015–2025 and that stayed positive in the locked last year (research/2026-12-23/rule-mining): weak signal, NOT proven.
// 2) "Nagy délutáni mozgás": when 8:30–9:30 New York moves at least twice as far as usual, follow its direction (research/2026-12-23/calm-news): 114 days, +0.17 / +0.24R, t 2.1, NOT proven.
import { marketOpen } from "./hours";
import type { Bar } from "./market";
import { berlinMin } from "./scalp";

export type Mined = { key: string; side: 1 | -1; entry: number; stop: number; targets: number[]; maxBars: number; note: string };
export const MINED_NAMES: Record<string, string> = { m_night: "Talált: éjszakai csúcs folytatása", m_morning: "Talált: reggeli sávszél a trenddel", m_dip: "Talált: visszahúzás a sáv szélén", m_drift: "Talált: csendes sodródás", big_move: "Nagy délutáni mozgás, 2R", big_move_eod: "Nagy délutáni mozgás, nap végéig", pd_break: "Tegnapi sáv kitörése (4ó)" };
const ema = (c: number[], p: number) => { const e = [c[0]]; for (let i = 1; i < c.length; i++) e.push(e[i - 1] + ((c[i] - e[i - 1]) * 2) / (p + 1)); return e; };

/** Signals at the close of the last hourly candle. h: closed hourly candles, at least 45 trading days; weekend quotes are left out here. */
export function minedHourly(h: Bar[]): Mined[] {
  const b = h.filter((x) => marketOpen("GOLD", x.time + 1800)), i = b.length - 1; if (i < 750) return [];
  const t = b[i].time + 3600, m = berlinMin(t), c = b.map((x) => x.close), p = c[i]; if (m < 480 || m >= 1320) return [];
  let A = 0; for (let k = i - 13; k <= i; k++) A += Math.max(b[k].high, c[k - 1]) - Math.min(b[k].low, c[k - 1]); A /= 14; if (!(A > 0)) return [];
  const d0 = b[i].time - berlinMin(b[i].time) * 60, n = b.filter((x) => x.time >= d0 && x.time < d0 + 28800); if (n.length < 5) return [];
  const hi = Math.max(...n.map((x) => x.high)), lo = Math.min(...n.map((x) => x.low)), w = b.slice(i - 20, i), h20 = Math.max(...w.map((x) => x.high)), l20 = Math.min(...w.map((x) => x.low)), e20 = ema(c, 20)[i];
  const days = new Map<number, number>(), key = (x: number) => Math.floor((x + 7200) / 86400); for (const x of b) days.set(key(x.time), x.close);   // trading days from 22:00 UTC
  const dc = [...days].filter(([k]) => k < key(b[i].time)).map(([, v]) => v), dt = Math.sign(dc[dc.length - 1] - ema(dc, 20)[dc.length - 1]), up5 = Math.sign(p - c[i - 115]), mv32 = (p - c[i - 32]) / A, cl = (p - b[i].low) / (b[i].high - b[i].low || 1);
  const out: Mined[] = [], add = (k: string, ok: (s: 1 | -1) => boolean, atr: number, rs: number[], maxBars: number, note: string) => {
    const L = ok(1), S = ok(-1); if (L === S) return; const s = L ? 1 : -1, d = atr * A; out.push({ key: k, side: s, entry: p, stop: p - s * d, targets: rs.map((r) => p + s * r * d), maxBars, note });
  };
  const loc = (s: number) => { const q = (p - lo) / (hi - lo || 1); return s > 0 ? q : 1 - q; }, end = (s: number) => (s > 0 ? cl : 1 - cl), quarter = (s: number) => loc(s) >= 0.75 && loc(s) <= 1, mid = (s: number) => end(s) > 0.333 && end(s) <= 0.667;
  add("m_night", (s) => loc(s) > 1 && (s > 0 ? p > h20 : p < l20) && mid(s), 3, [2], 48, "az éjszakai sávon túl, új 20 órás szélső");
  add("m_morning", (s) => m < 600 && dt === s && quarter(s), 1.5, [3, 5], 48, "8–10 óra, napi trend vele, a sáv szélső negyede");
  add("m_dip", (s) => up5 === s && quarter(s) && end(s) <= 0.333, 3, [2], 48, "5 napos irány vele, ellene záró gyertya a sáv szélén");
  add("m_drift", (s) => { const q = (s * (p - e20)) / A; return q >= 0.5 && q < 1.5 && s * mv32 >= -1 && s * mv32 < 1 && mid(s); }, 2, [20], Math.max(1, Math.round((1320 - m) / 60)), "nincs cél, nap végi zárás");
  return out;
}
const NY = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", hour: "2-digit", minute: "2-digit", weekday: "short" });
/** Is unix second t the 9:30 New York mark of a weekday? */
export const isNyOpen = (t: number) => { const p = Object.fromEntries(NY.formatToParts(new Date(t * 1000)).map((x) => [x.type, x.value])); return p.hour === "09" && p.minute === "30" && !["Sat", "Sun"].includes(p.weekday); };
/** Called at 9:30 New York with closed 15-minute candles of at least five weeks. */
export function bigMove(b: Bar[], t: number): Mined[] {
  const at = new Map(b.map((x, i) => [x.time, i])), hour = (o: number) => { const i = at.get(o - 3600); if (i == null || i + 3 >= b.length || b[i + 3].time !== o - 900 || !marketOpen("GOLD", o - 1800)) return null; const w = b.slice(i, i + 4), hi = Math.max(...w.map((x) => x.high)), lo = Math.min(...w.map((x) => x.low)); return { hi, lo, w: (hi - lo) / lo, d: Math.sign(w[3].close - w[0].open), c: w[3].close }; };
  const now = hour(t); if (!now || !now.d) return []; const old: number[] = [];
  for (let k = 1; k <= 40 && old.length < 20; k++) for (const o of [t - k * 86400, t - k * 86400 - 3600, t - k * 86400 + 3600]) if (isNyOpen(o)) { const q = hour(o); if (q) old.push(q.w); break; }
  if (old.length < 20 || now.w < 2 * old.sort((x, y) => x - y)[10]) return [];
  const s = now.d as 1 | -1, stop = s > 0 ? now.lo : now.hi, d = Math.abs(now.c - stop); if (!(d > 0.0003 * now.c)) return [];
  const maxBars = Math.round((1305 - berlinMin(t)) / 15), note = `14:30–15:30 sávja ${(now.hi - now.lo).toFixed(1)} $, a szokásos ${(now.w / old[10]).toFixed(1)}×-e`;
  return [{ key: "big_move", side: s, entry: now.c, stop, targets: [now.c + s * 2 * d], maxBars, note }, { key: "big_move_eod", side: s, entry: now.c, stop, targets: [now.c + s * 20 * d], maxBars, note }];
}

/** Yesterday's range on 4-hour candles (research/2026-12-23/gold-missing): the first close of the day beyond yesterday's high or low, stop 2 ATR, target 2R.
 *  2022–2026: 211 trades, +0.27R, t 2.7; 2015–2022: 385 trades, +0.12R, t 1.7. Best of 146 cells, so NOT proven. b: closed 4-hour candles; the last one has just closed. */
export function prevDayBreak(h4: Bar[]): Mined[] {
  const b = h4.filter((x) => marketOpen("GOLD", x.time + 3600) || marketOpen("GOLD", x.time + 12600)), i = b.length - 1; if (i < 30) return [];
  const key = (t: number) => { const d = Math.floor((t + 7200) / 86400); return new Date(d * 864e5).getUTCDay() === 0 ? d + 1 : d; };   // Sunday evening belongs to Monday
  const today = key(b[i].time), day = b.filter((x) => key(x.time) === today), prev = key(b[i - day.length]?.time ?? 0), y = b.filter((x) => key(x.time) === prev); if (y.length < 3) return [];
  const hi = Math.max(...y.map((x) => x.high)), lo = Math.min(...y.map((x) => x.low)), out = (x: Bar) => (x.close > hi ? 1 : x.close < lo ? -1 : 0), s = out(b[i]); if (!s || day.slice(0, -1).some(out)) return [];
  let A = 0; for (let k = i - 13; k <= i; k++) A += Math.max(b[k].high, b[k - 1].close) - Math.min(b[k].low, b[k - 1].close); A /= 14; const e = b[i].close, d = 2 * A;
  return [{ key: "pd_break", side: s as 1 | -1, entry: e, stop: e - s * d, targets: [e + s * 2 * d], maxBars: 96, note: `a tegnapi ${s > 0 ? "csúcs" : "mélypont"} (${(s > 0 ? hi : lo).toFixed(1)}) mögött zárt` }];
}
