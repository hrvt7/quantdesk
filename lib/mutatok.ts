import type { Bar } from "./market";

/** Indicators of the own chart. Same definitions as the usual ones on trading platforms; every function returns one value per candle, null where there is not enough data. */
export type Row = (number | null)[];
const none = (n: number): Row => Array(n).fill(null);
export function sma(v: Row, n: number): Row { const o = none(v.length); let a = 0, k = 0; for (let i = 0; i < v.length; i++) { const x = v[i]; if (x == null) { a = 0; k = 0; continue; } a += x; k++; if (k > n) a -= v[i - n]!; if (k >= n) o[i] = a / n; } return o; }
function smooth(v: Row, n: number, w: number): Row { const o = none(v.length); let a = 0, k = 0; for (let i = 0; i < v.length; i++) { const x = v[i]; if (x == null) continue; k++; if (k < n) { a += x; continue; } a = k === n ? (a + x) / n : a + (x - a) * w; o[i] = a; } return o; }   // starts from the simple average of the first n
export const ema = (v: Row, n: number) => smooth(v, n, 2 / (n + 1));
export const rma = (v: Row, n: number) => smooth(v, n, 1 / n);
export function rsi(c: number[], n: number): Row { const d = c.map((x, i) => (i ? x - c[i - 1] : null)), u = rma(d.map((x) => (x == null ? null : Math.max(x, 0))), n), l = rma(d.map((x) => (x == null ? null : Math.max(-x, 0))), n); return u.map((x, i) => (x == null || l[i] == null ? null : l[i] === 0 ? (x === 0 ? 50 : 100) : 100 - 100 / (1 + x / l[i]!))); }
export function macd(c: number[], a = 12, b = 26, s = 9) { const f = ema(c, a), g = ema(c, b), m: Row = f.map((x, i) => (x == null || g[i] == null ? null : x - g[i]!)), sig = ema(m, s); return { m, sig, hist: m.map((x, i): number | null => (x == null || sig[i] == null ? null : x - sig[i]!)) }; }
export const trueRange = (b: Bar[]) => b.map((x, i) => (i ? Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)) : x.high - x.low));
export const atr = (b: Bar[], n: number) => rma(trueRange(b), n);
export function bands(c: number[], n: number, k = 2) { const mid = sma(c, n), dev = mid.map((m, i) => { if (m == null) return null; let a = 0; for (let j = i - n + 1; j <= i; j++) a += (c[j] - m) ** 2; return Math.sqrt(a / n) * k; }); return { mid, up: mid.map((m, i) => (m == null ? null : m + dev[i]!)), dn: mid.map((m, i) => (m == null ? null : m - dev[i]!)) }; }
const ext = (v: number[], n: number, f: (...x: number[]) => number): Row => v.map((_, i) => (i + 1 < n ? null : f(...v.slice(i - n + 1, i + 1))));
export const channel = (b: Bar[], n: number) => ({ up: ext(b.map((x) => x.high), n, Math.max), dn: ext(b.map((x) => x.low), n, Math.min) });
export function stoch(b: Bar[], n: number, s = 3) { const { up, dn } = channel(b, n), k: Row = b.map((x, i) => (up[i] == null ? null : up[i] === dn[i] ? 50 : ((x.close - dn[i]!) / (up[i]! - dn[i]!)) * 100)); return { k, d: sma(k, s) }; }
/** Trailing line: below the price in an uptrend, above it in a downtrend. */
export function supertrend(b: Bar[], n = 10, k = 3) {
  const a = atr(b, n), line = none(b.length), dir: (1 | -1 | null)[] = Array(b.length).fill(null); let U = NaN, L = NaN, d: 1 | -1 = -1, prev = NaN;
  for (let i = 0; i < b.length; i++) {
    if (a[i] == null) continue; const m = (b[i].high + b[i].low) / 2, u = m + k * a[i]!, l = m - k * a[i]!, pc = i ? b[i - 1].close : NaN, pu = U;
    U = Number.isNaN(U) || u < U || pc > U ? u : U; L = Number.isNaN(L) || l > L || pc < L ? l : L;
    d = Number.isNaN(prev) ? -1 : prev === pu ? (b[i].close > U ? 1 : -1) : b[i].close < L ? -1 : 1; prev = d === 1 ? L : U; line[i] = prev; dir[i] = d;
  }
  return { line, dir };
}
/** Volume-weighted average price from midnight UTC. before: the day's candles that came ahead of the first one; without them the first, cut day stays empty. */
export function vwap(b: Bar[], before: Bar[] = []): Row {
  const day = (t: number) => Math.floor(t / 86400), first = b[0] ? day(b[0].time) : 0, pre = b[0] ? before.filter((x) => day(x.time) === first && x.time < b[0].time) : [], whole = b[0] && ((pre[0] ?? b[0]).time % 86400 === 0); let p = 0, v = 0, cur = first;
  const add = (x: Bar) => { p += ((x.high + x.low + x.close) / 3) * x.volume; v += x.volume; }; pre.forEach(add);
  return b.map((x) => { const d = day(x.time); if (d !== cur) { cur = d; p = 0; v = 0; } add(x); return (d === first && !whole) || !v ? null : p / v; });
}
export function heikin(b: Bar[]): Bar[] { const o: Bar[] = []; b.forEach((x, i) => { const close = (x.open + x.high + x.low + x.close) / 4, open = i ? (o[i - 1].open + o[i - 1].close) / 2 : (x.open + x.close) / 2; o.push({ ...x, open, close, high: Math.max(x.high, open, close), low: Math.min(x.low, open, close) }); }); return o; }

/** Breakouts that closed back behind the level within three candles, as measured in research/2026-12-27/visszazaras: how often they left again. Bitcoin: volume of the breaking candle; gold: how far it went beyond the level. Only the outer thirds say anything. */
const CUTS: Record<string, Record<string, [number, number]>> = { BTC: { "15m": [1.946, 3.166], "1h": [1.727, 2.863], "4h": [1.478, 2.181] }, GOLD: { "15m": [0.273, 0.77], "1h": [0.274, 0.712], "4h": [0.26, 0.643] } };
export type Break = { at: number; back: number; up: boolean; level: number; value: number; third: -1 | 0 | 1 };
export function breaks(b: Bar[], market: string, tf: string): Break[] {
  const cut = CUTS[market]?.[tf]; if (!cut || b.length < 160) return []; const a = atr(b, 14), n = b.length, out: Break[] = [];
  for (const s of [1, -1]) {
    const h = b.map((x) => (s > 0 ? x.high : -x.low)), c = b.map((x) => s * x.close), peak = (i: number) => i >= 3 && i + 3 < n && h[i] >= h[i - 1] && h[i] >= h[i - 2] && h[i] >= h[i - 3] && h[i] > h[i + 1] && h[i] > h[i + 2] && h[i] > h[i + 3]; let last = -99;
    for (let i = 140; i < n; i++) {
      let m = -Infinity, j = -1; for (let q = i - 120; q < i; q++) if (h[q] > m) { m = h[q]; j = q; }
      if (h[i] <= m || i - last < 10) continue; last = i; if (j > i - 4 || !peak(j)) continue;
      let k = 0; while (k < 4 && i + k < n && c[i + k] >= m) k++; if (k > 3 || i + k >= n) continue; const A = a[i - 1]; if (!A) continue;
      const value = market === "BTC" ? b[i].volume / (b.slice(i - 120, i).reduce((q, x) => q + x.volume, 0) / 120) : (Math.max(...h.slice(i, i + k + 1)) - m) / A;
      out.push({ at: i, back: i + k, up: s > 0, level: s * m, value, third: value <= cut[0] ? -1 : value >= cut[1] ? 1 : 0 });
    }
  }
  return out.sort((x, y) => x.back - y.back);
}
export const breakText = (x: Break, market: string) => (x.third === 0 ? "visszazárt" : market === "BTC" ? (x.third < 0 ? "kis forgalom, 45%" : "nagy forgalom, 52%") : x.third < 0 ? "kis kitörés, 53%" : "nagy kitörés, 46%");

/** What the menu offers. len: the length the user may change. pane: drawn under the price. */
export const LIST = [
  { k: "f", n: "Gyors átlag", len: 20, col: "#5ee0b5", g: "ar", why: "az utóbbi gyertyák átlagára" },
  { k: "s", n: "Lassú átlag", len: 200, col: "#e9b949", g: "ar", why: "a nagy irányt mutatja" },
  { k: "e", n: "Exponenciális átlag", len: 50, col: "#c79bf2", g: "ar", why: "a friss árak többet számítanak" },
  { k: "w", n: "VWAP", col: "#58b6d8", g: "ar", why: "a nap átlagára forgalommal súlyozva" },
  { k: "b", n: "Bollinger-szalag", len: 20, col: "#9fb4ad", g: "ar", why: "mennyire tért el az ár az átlagától" },
  { k: "c", n: "Donchian-csatorna", len: 20, col: "#d8a07a", g: "ar", why: "az utóbbi gyertyák csúcsa és mélye" },
  { k: "p", n: "SuperTrend", len: 10, col: "#3ddc97", g: "ar", why: "követő vonal, irányváltáskor átfordul" },
  { k: "v", n: "Forgalom", col: "#5f736d", g: "ar", why: "mennyit adtak-vettek a gyertya alatt" },
  { k: "d", n: "Tegnapi csúcs, mély", col: "#eef5f2", g: "ar", why: "sokan figyelt szintek" },
  { k: "n", n: "New York-i nyitás ára", col: "#58b6d8", g: "ar", why: "15:30-kor nyit a tőzsde, a nap egyensúlya" },
  { k: "h", n: "Ár a hírek idején", col: "#c79bf2", g: "ar", why: "14:30, az amerikai adatok ideje" },
  { k: "q", n: "Ázsia és London széle", col: "#d8a07a", g: "ar", why: "a két ülés csúcsa és mélye" },
  { k: "l", n: "Padló és tető", col: "#7fd1c7", g: "ar", why: "ahonnan legalább háromszor visszafordult az ár, magától követi" },
  { k: "k", n: "Kitörés-jelző", col: "#e9b949", g: "ar", why: "visszazárt kitörés: az ilyenek hány százaléka indult el újra" },
  { k: "t", n: "Kötéseim", col: "#58b6d8", g: "ar", why: "a naplódból, stoppal és céllal" },
  { k: "r", n: "RSI", len: 14, col: "#c79bf2", g: "alul", why: "a mozgás lendülete 0 és 100 között" },
  { k: "m", n: "MACD", col: "#58b6d8", g: "alul", why: "két átlag távolsága, 12, 26, 9" },
  { k: "x", n: "Sztochasztikus", len: 14, col: "#5ee0b5", g: "alul", why: "hol zárt az ár a sávján belül" },
  { k: "u", n: "CVD", col: "#58b6d8", g: "alul", why: "vevők mínusz eladók, csak tőzsdei kriptónál" },
  { k: "a", n: "ATR", len: 14, col: "#e9b949", g: "alul", why: "mekkorát mozog egy gyertya átlagosan" },
] as const;
export type IndKey = (typeof LIST)[number]["k"];
