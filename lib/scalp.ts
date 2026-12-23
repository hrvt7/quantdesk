import { weeklyZones } from "./zones";
import { CANDLES, candleSignal, isCandle, type CandleKey } from "./candles";
// Micro-trading lab: short scalping strategies on 1m / 5m crypto bars, run side by side on a separate demo account.
// Every strategy uses only closed bars; entry at the signal bar's close; stop and target are fixed prices.
import type { Bar } from "./market";
import { bollinger, emaLine, macd, rsi, vwap } from "./indicators";

export type ScalpKey = "ema_cross" | "vwap_revert" | "rsi2" | "bb_fade" | "momentum" | "donchian" | "fib_pullback" | "ema_pullback" | "turtle55" | "macd_cross" | "inside_bar" | "double_top" | "fvg" | "rsi_div" | "pd_sweep" | "asian_sweep" | "orb" | "squeeze" | "macd_div" | "flag" | "head_shoulders" | "weekly_zone" | "day_range" | CandleKey;
export const SCALPS: { key: ScalpKey; name: string; idea: string }[] = [
  { key: "ema_cross", name: "EMA 9/21 keresztezés", idea: "rövid trendkövetés az EMA 50 irányába, cél = 1 ATR" },
  { key: "vwap_revert", name: "VWAP-visszatérés", idea: "2 szórásnyi eltávolodás után vissza a napi VWAP-hoz" },
  { key: "rsi2", name: "RSI(2) túlfeszítés", idea: "extrém RSI(2) a 200-as EMA irányában, kilépés RSI 50-nél" },
  { key: "bb_fade", name: "Bollinger-visszahúzás", idea: "sávon kívüli zárás után vissza a középvonalig" },
  { key: "momentum", name: "Delta-lendület", idea: "extrém vevői/eladói delta és erős zárás: menj vele 1 ATR-t" },
  { key: "donchian", name: "20 gyertyás kitörés", idea: "új 20 gyertyás csúcs/mély: kitörés 1,5 ATR célig" },
  { key: "fib_pullback", name: "Fibonacci-visszateszt", idea: "trendben visszahúzás az 50–61,8%-os zónába, cél az előző csúcs" },
  { key: "ema_pullback", name: "EMA 20 visszahúzás", idea: "erős trendben az EMA 20 érintése után vissza a trend irányába, 2 ATR cél" },
  { key: "turtle55", name: "Teknős 55 kitörés", idea: "klasszikus 55 gyertyás kitörés, 2 ATR stop, 4 ATR cél" },
  { key: "macd_cross", name: "MACD-keresztezés", idea: "MACD jelvonal-keresztezés az EMA 200 irányába" },
  { key: "inside_bar", name: "Belső gyertya kitörés", idea: "anyagyertya kitörése záróáron, stop a másik végén, 2R cél" },
  // added Dec 21 after the 2025–26 test (BTC/ETH/gold, 15m/1h/4h, costs); all four only with the higher-timeframe trend (EMA 200 slope)
  { key: "double_top", name: "Dupla csúcs / dupla alj", idea: "két közel egyforma csúcs (alj) után a nyakvonal törése, stop a csúcs fölött, 2R; csak a nagy trend irányába (teszt: +0,09R, BTC 15p +0,20R)" },
  { key: "fvg", name: "Árrés (FVG) visszateszt", idea: "erős mozgás után hátramaradt árrés visszatesztje, stop a rés túloldalán, 2R; trend irányába (teszt: arany +0,07…+0,15R)" },
  { key: "rsi_div", name: "RSI-divergencia", idea: "új csúcs/mély, de gyengébb RSI(14): fordulás, stop a csúcs/mély mögött, 2R; trend irányába (teszt: arany 15p +0,16R)" },
  { key: "pd_sweep", name: "Előző napi csúcs/mély söprése", idea: "az ár átszúr az előző napi csúcson/mélyen, majd visszazár: ellenirány, stop a kanóc végén, 2R; trend irányába (teszt: BTC 4ó +0,18R)" },
  // added Dec 21 for data: in the 2025–26 test these were flat or negative overall, the lab keeps measuring them live
  { key: "asian_sweep", name: "Ázsiai sáv söprése", idea: "az ázsiai óra (0–7 UTC) csúcsán/mélyén átszúr, majd visszazár 7–12 UTC között: ellenirány, 2R (teszt: −0,3R)" },
  { key: "orb", name: "Nyitási sáv kitörése (NY)", idea: "a New York-i nyitás első fél órájának (13:30–14:00 UTC) kitörése a trend irányába, stop a sáv túloldalán, 2R (arany 2022–2026: +0,10R, 555 kötés; télen ez 8:30 New York-i idő, a teszt szerint átállítva gyengébb lenne)" },
  { key: "squeeze", name: "Volatilitás-összehúzódás", idea: "a Bollinger-sáv 120 gyertya óta a legszűkebb, majd zárás a sávon kívül: menj a kitöréssel, 3 ATR cél (teszt: −0,06R)" },
  { key: "macd_div", name: "MACD-divergencia", idea: "új csúcs/mély, de gyengébb MACD: fordulás a trend irányába, stop a csúcs/mély mögött, 2R" },
  { key: "flag", name: "Zászló kitörése", idea: "erős lökés (≥3 ATR) után szűk konszolidáció, majd kitörés a lökés irányába, stop a zászló túloldalán, cél a lökés hossza" },
  { key: "weekly_zone", name: "Heti zóna (kereslet/kínálat)", idea: "napi grafikonon: az ár először tér vissza egy heti fordulópont zónájába, és visszazár: ellenirány, stop a zónán túl, 2R, max. 60 nap (teszt 2017–2026: −0,08 … −0,53R, swappal)" },
  // added Dec 22: gold 15m, MT5 bars 2022-09…2026-12 with IC Markets costs: +0.107R over 580 trades (t 2.7), every year positive,
  // still +0.086R with 0.30 $ extra slippage; without the trend filter only +0.04R, so the filter is part of the rule
  { key: "day_range", name: "Napi sávkitörés", idea: "arany, 15 perces: az éjszakai sáv (0–8 óra, berlini idő) első kitörése 8 és 16 óra között, csak a trend irányába, stop a sáv túloldalán, 2R, zárás 21 órakor (teszt 2022–2026: +0,11R, 580 kötés)" },
  { key: "head_shoulders", name: "Fej-váll", idea: "három csúcs, a középső a legmagasabb (vagy fordítva), a nyakvonal törése: ellenirány, cél a fej magassága" },
  // candlestick patterns, lab only, tenth of the risk (see lib/candles.ts)
  ...CANDLES,
];

/** Pattern geometry for the chart: lines [t1, p1, t2, p2] and boxes [t1, t2, top, bottom] (bar times in seconds). */
export type Geo = { lines?: [number, number, number, number][]; boxes?: [number, number, number, number][]; label?: string };
export type Plan = { side: 1 | -1; stop: number; target: number; maxBars: number; geo?: Geo };

function atr(b: Bar[], n = 14) {
  const out: number[] = new Array(b.length).fill(NaN);
  for (let i = n; i < b.length; i++) {
    let s = 0;
    for (let k = i - n + 1; k <= i; k++) s += Math.max(b[k].high - b[k].low, Math.abs(b[k].high - b[k - 1].close), Math.abs(b[k].low - b[k - 1].close));
    out[i] = s / n;
  }
  return out;
}

export type Prep = ReturnType<typeof prepare>;
export function prepare(b: Bar[]) {
  const c = b.map((x) => x.close);
  const d = b.map((x) => (x.buy === undefined ? 0 : 2 * x.buy - x.volume));
  const ph: number[] = [], pl: number[] = [];   // swing pivots (3 bars each side), confirmed 3 bars later
  for (let i = 3; i < b.length - 3; i++) {
    let H = true, L = true;
    for (let k = i - 3; k <= i + 3; k++) { if (b[k].high > b[i].high) H = false; if (b[k].low < b[i].low) L = false; }
    if (H) ph.push(i); if (L) pl.push(i);
  }
  return { ph, pl, r14: rsi(c, 14), b, c, a: atr(b), e9: emaLine(c, 9), e20: emaLine(c, 20), e21: emaLine(c, 21), e50: emaLine(c, 50), e200: emaLine(c, 200), r2: rsi(c, 2), bb: bollinger(c), vw: vwap(b), d, m: macd(c) };
}

const BERLIN = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", hourCycle: "h23", hour: "2-digit", minute: "2-digit" });
const bCache = new Map<number, number>();
/** Minutes after midnight in Berlin for a bar time (cached per hour, daylight saving included). */
export function berlinMin(t: number) {
  const h = Math.floor(t / 3600); let m = bCache.get(h);
  if (m === undefined) { const p = BERLIN.formatToParts(new Date(h * 3600e3)); m = +p.find((x) => x.type === "hour")!.value * 60 + +p.find((x) => x.type === "minute")!.value; if (bCache.size > 5000) bCache.clear(); bCache.set(h, m); }
  return m + Math.floor((t % 3600) / 60);
}

/** Higher-timeframe trend proxy: slope of the EMA 200 over the last 10 bars (+1 up, −1 down, 0 flat/unknown). */
function trend(p: Prep, i: number) {
  const e = p.e200[i], e0 = p.e200[i - 10];
  if (e == null || e0 == null || !Number.isFinite(e) || !Number.isFinite(e0)) return 0;
  return e > e0 ? 1 : e < e0 ? -1 : 0;
}

/** Signal on closed bar i, or null. */
export function signal(k: ScalpKey, p: Prep, i: number): Plan | null {
  const { b, c, a } = p, A = a[i];
  if (!(A > 0) || i < 60) return null;
  if (isCandle(k)) return candleSignal(k, b, a, i);
  const px = c[i];
  switch (k) {
    case "ema_cross": {
      const e9 = p.e9[i], e21 = p.e21[i], e9p = p.e9[i - 1], e21p = p.e21[i - 1], e50 = p.e50[i];
      if ([e9, e21, e9p, e21p, e50].some((x) => x == null)) return null;
      if (e9p! <= e21p! && e9! > e21! && px > e50!) return { side: 1, stop: px - A, target: px + A, maxBars: 30 };
      if (e9p! >= e21p! && e9! < e21! && px < e50!) return { side: -1, stop: px + A, target: px - A, maxBars: 30 };
      return null;
    }
    case "vwap_revert": {
      const v = p.vw[i]; if (v == null) return null;
      const devs: number[] = [];
      for (let j = i - 59; j <= i; j++) if (p.vw[j] != null) devs.push(c[j] - (p.vw[j] as number));
      const sd = Math.sqrt(devs.reduce((s, x) => s + x * x, 0) / devs.length);
      if (!(sd > 0)) return null;
      const z = (px - v) / sd;
      if (z < -2 && v - px > 0.5 * A) return { side: 1, stop: px - 1.2 * A, target: v, maxBars: 40 };
      if (z > 2 && px - v > 0.5 * A) return { side: -1, stop: px + 1.2 * A, target: v, maxBars: 40 };
      return null;
    }
    case "rsi2": {
      const r = p.r2[i], e = p.e200[i]; if (r == null || e == null) return null;
      if (r < 5 && px > e) return { side: 1, stop: px - 1.5 * A, target: px + A, maxBars: 20 };
      if (r > 95 && px < e) return { side: -1, stop: px + 1.5 * A, target: px - A, maxBars: 20 };
      return null;
    }
    case "bb_fade": {
      const up = p.bb.up[i - 1], dn = p.bb.dn[i - 1], mid = p.bb.mid[i], up2 = p.bb.up[i], dn2 = p.bb.dn[i];
      if ([up, dn, mid, up2, dn2].some((x) => x == null)) return null;
      if (c[i - 1] < dn! && px > dn2! && mid! - px > 0.5 * A) return { side: 1, stop: Math.min(b[i - 1].low, b[i].low) - 0.2 * A, target: mid!, maxBars: 30 };
      if (c[i - 1] > up! && px < up2! && px - mid! > 0.5 * A) return { side: -1, stop: Math.max(b[i - 1].high, b[i].high) + 0.2 * A, target: mid!, maxBars: 30 };
      return null;
    }
    case "momentum": {
      if (b[i].buy === undefined) return null;
      const w = p.d.slice(i - 50, i), m = w.reduce((s, x) => s + x, 0) / 50;
      const sd = Math.sqrt(w.reduce((s, x) => s + (x - m) ** 2, 0) / 50) || 1;
      const z = (p.d[i] - m) / sd, rng = b[i].high - b[i].low; if (!(rng > 0)) return null;
      const pos = (px - b[i].low) / rng;
      if (z > 2.5 && pos > 0.8) return { side: 1, stop: px - A, target: px + A, maxBars: 15 };
      if (z < -2.5 && pos < 0.2) return { side: -1, stop: px + A, target: px - A, maxBars: 15 };
      return null;
    }
    case "fib_pullback": {
      const e50 = p.e50[i], e200 = p.e200[i]; if (e50 == null || e200 == null) return null;
      let hh = -Infinity, ll = Infinity, ih = 0, il = 0;
      for (let j = i - 50; j < i; j++) { if (b[j].high > hh) { hh = b[j].high; ih = j; } if (b[j].low < ll) { ll = b[j].low; il = j; } }
      const rg = hh - ll; if (!(rg > 2 * A)) return null;
      if (e50 > e200 && il < ih) {                       // up-leg: low first, then high → buy the pullback
        const f50 = hh - 0.5 * rg, f618 = hh - 0.618 * rg, f786 = hh - 0.786 * rg;
        if (b[i].low <= f50 && b[i].low >= f786 && px > f618 && px < f50 + 0.3 * A && hh - px > A) return { side: 1, stop: f786 - 0.2 * A, target: hh, maxBars: 40, geo: { lines: [[b[il].time, ll, b[ih].time, hh], [b[ih].time, f50, b[i].time, f50], [b[ih].time, f618, b[i].time, f618], [b[ih].time, f786, b[i].time, f786]], label: "Fibonacci 50 · 61,8 · 78,6%" } };
      }
      if (e50 < e200 && ih < il) {
        const f50 = ll + 0.5 * rg, f618 = ll + 0.618 * rg, f786 = ll + 0.786 * rg;
        if (b[i].high >= f50 && b[i].high <= f786 && px < f618 && px > f50 - 0.3 * A && px - ll > A) return { side: -1, stop: f786 + 0.2 * A, target: ll, maxBars: 40, geo: { lines: [[b[ih].time, hh, b[il].time, ll], [b[il].time, f50, b[i].time, f50], [b[il].time, f618, b[i].time, f618], [b[il].time, f786, b[i].time, f786]], label: "Fibonacci 50 · 61,8 · 78,6%" } };
      }
      return null;
    }
    case "ema_pullback": {
      const e20 = p.e20[i], e50 = p.e50[i], e200 = p.e200[i]; if (e20 == null || e50 == null || e200 == null) return null;
      if (px > e200 && e20 > e50 && b[i].low <= e20 && px > e20 && c[i - 1] > (p.e20[i - 1] ?? Infinity)) return { side: 1, stop: px - 1.5 * A, target: px + 2 * A, maxBars: 40 };
      if (px < e200 && e20 < e50 && b[i].high >= e20 && px < e20 && c[i - 1] < (p.e20[i - 1] ?? -Infinity)) return { side: -1, stop: px + 1.5 * A, target: px - 2 * A, maxBars: 40 };
      return null;
    }
    case "turtle55": {
      if (i < 56) return null;
      let hh = -Infinity, ll = Infinity;
      for (let j = i - 55; j < i; j++) { hh = Math.max(hh, b[j].high); ll = Math.min(ll, b[j].low); }
      if (px > hh && c[i - 1] <= hh) return { side: 1, stop: px - 2 * A, target: px + 4 * A, maxBars: 100, geo: { lines: [[b[i - 55].time, hh, b[i].time, hh]], label: "55 gyertyás csúcs" } };
      if (px < ll && c[i - 1] >= ll) return { side: -1, stop: px + 2 * A, target: px - 4 * A, maxBars: 100, geo: { lines: [[b[i - 55].time, ll, b[i].time, ll]], label: "55 gyertyás mély" } };
      return null;
    }
    case "macd_cross": {
      const l = p.m.line[i], sg = p.m.signal[i], lp = p.m.line[i - 1], sp = p.m.signal[i - 1], e = p.e200[i];
      if ([l, sg, lp, sp, e].some((x) => x == null)) return null;
      if (lp! <= sp! && l! > sg! && px > e!) return { side: 1, stop: px - 1.5 * A, target: px + 2.5 * A, maxBars: 50 };
      if (lp! >= sp! && l! < sg! && px < e!) return { side: -1, stop: px + 1.5 * A, target: px - 2.5 * A, maxBars: 50 };
      return null;
    }
    case "inside_bar": {
      const mo = b[i - 2], ins = b[i - 1];
      if (!(ins.high <= mo.high && ins.low >= mo.low)) return null;
      const rg = mo.high - mo.low; if (!(rg > 0.5 * A && rg < 3 * A)) return null;
      const g: Geo = { boxes: [[mo.time, ins.time, mo.high, mo.low]], label: "anyagyertya" };
      if (px > mo.high) return { side: 1, stop: mo.low, target: px + 2 * (px - mo.low), maxBars: 30, geo: g };
      if (px < mo.low) return { side: -1, stop: mo.high, target: px - 2 * (mo.high - px), maxBars: 30, geo: g };
      return null;
    }
    case "double_top": {
      const tr = trend(p, i);
      const H = p.ph.filter((x) => x <= i - 3), L = p.pl.filter((x) => x <= i - 3);
      if (tr < 0 && H.length >= 2) {
        const p1 = H[H.length - 2], p2 = H[H.length - 1];
        if (p2 - p1 >= 8 && i - p2 <= 20 && Math.abs(b[p1].high - b[p2].high) / b[p2].high < 0.0035) {
          let neck = Infinity; for (let j = p1; j <= p2; j++) neck = Math.min(neck, b[j].low);
          if (px < neck && c[i - 1] >= neck) { const st = Math.max(b[p1].high, b[p2].high); return { side: -1, stop: st, target: px - 2 * (st - px), maxBars: 48, geo: { lines: [[b[p1].time, b[p1].high, b[p2].time, b[p2].high], [b[p1].time, neck, b[i].time, neck]], label: "dupla csúcs · nyakvonal" } }; }
        }
      }
      if (tr > 0 && L.length >= 2) {
        const p1 = L[L.length - 2], p2 = L[L.length - 1];
        if (p2 - p1 >= 8 && i - p2 <= 20 && Math.abs(b[p1].low - b[p2].low) / b[p2].low < 0.0035) {
          let neck = -Infinity; for (let j = p1; j <= p2; j++) neck = Math.max(neck, b[j].high);
          if (px > neck && c[i - 1] <= neck) { const st = Math.min(b[p1].low, b[p2].low); return { side: 1, stop: st, target: px + 2 * (px - st), maxBars: 48, geo: { lines: [[b[p1].time, b[p1].low, b[p2].time, b[p2].low], [b[p1].time, neck, b[i].time, neck]], label: "dupla alj · nyakvonal" } }; }
        }
      }
      return null;
    }
    case "fvg": {
      const tr = trend(p, i);
      for (let k = 2; k < 22; k++) {
        const j = i - k; if (j < 3) break;
        const disp = b[j - 1].close - b[j - 1].open;
        if (tr > 0 && b[j].low > b[j - 2].high && disp > (a[j - 1] ?? Infinity)) {
          const top = b[j].low, bot = b[j - 2].high; let untouched = true;
          for (let m = j + 1; m < i; m++) if (b[m].low <= top) { untouched = false; break; }
          if (untouched && b[i].low <= top && px > bot) { const st = bot - 0.1 * A; return { side: 1, stop: st, target: px + 2 * (px - st), maxBars: 48, geo: { boxes: [[b[j - 2].time, b[i].time, top, bot]], label: "árrés (FVG)" } }; }
        }
        if (tr < 0 && b[j].high < b[j - 2].low && -disp > (a[j - 1] ?? Infinity)) {
          const bot = b[j].high, top = b[j - 2].low; let untouched = true;
          for (let m = j + 1; m < i; m++) if (b[m].high >= bot) { untouched = false; break; }
          if (untouched && b[i].high >= bot && px < top) { const st = top + 0.1 * A; return { side: -1, stop: st, target: px - 2 * (st - px), maxBars: 48, geo: { boxes: [[b[j - 2].time, b[i].time, top, bot]], label: "árrés (FVG)" } }; }
        }
      }
      return null;
    }
    case "rsi_div": {
      const tr = trend(p, i), k = i - 3, R = p.r14;
      const H = p.ph.filter((x) => x <= k), L = p.pl.filter((x) => x <= k);
      if (tr < 0 && H.length >= 2 && H[H.length - 1] === k) {
        const p1 = H[H.length - 2];
        if (k - p1 >= 5 && k - p1 <= 40 && b[k].high > b[p1].high && (R[k] ?? 0) < (R[p1] ?? 0) - 2 && (R[p1] ?? 0) > 60) return { side: -1, stop: b[k].high, target: px - 2 * (b[k].high - px), maxBars: 48, geo: { lines: [[b[p1].time, b[p1].high, b[k].time, b[k].high]], label: "RSI-divergencia" } };
      }
      if (tr > 0 && L.length >= 2 && L[L.length - 1] === k) {
        const p1 = L[L.length - 2];
        if (k - p1 >= 5 && k - p1 <= 40 && b[k].low < b[p1].low && (R[k] ?? 100) > (R[p1] ?? 100) + 2 && (R[p1] ?? 100) < 40) return { side: 1, stop: b[k].low, target: px + 2 * (px - b[k].low), maxBars: 48, geo: { lines: [[b[p1].time, b[p1].low, b[k].time, b[k].low]], label: "RSI-divergencia" } };
      }
      return null;
    }
    case "pd_sweep": {
      const tr = trend(p, i), day = Math.floor(b[i].time / 86400);
      let ph = -Infinity, pl = Infinity, seen = false;
      for (let j = i - 1; j >= 0; j--) { const d = Math.floor(b[j].time / 86400); if (d === day - 1) { ph = Math.max(ph, b[j].high); pl = Math.min(pl, b[j].low); seen = true; } else if (d < day - 1) break; }
      if (!seen) return null;
      for (let j = i - 1; j >= 0 && Math.floor(b[j].time / 86400) === day; j--) if (b[j].high > ph || b[j].low < pl) return null;   // first sweep of the day only
      const d0 = (day - 1) * 86400;
      if (tr < 0 && b[i].high > ph && px < ph) return { side: -1, stop: b[i].high, target: px - 2 * (b[i].high - px), maxBars: 48, geo: { lines: [[d0, ph, b[i].time, ph]], label: "előző napi csúcs" } };
      if (tr > 0 && b[i].low < pl && px > pl) return { side: 1, stop: b[i].low, target: px + 2 * (px - b[i].low), maxBars: 48, geo: { lines: [[d0, pl, b[i].time, pl]], label: "előző napi mély" } };
      return null;
    }
    case "asian_sweep": {
      const sec = b[i].time - b[i - 1].time; if (sec > 3600) return null;
      const day = Math.floor(b[i].time / 86400) * 86400, h = (b[i].time + sec - day) / 3600;   // hour at the bar's close
      if (h <= 7 || h > 12) return null;
      let hi = -Infinity, lo = Infinity, n = 0;
      for (let j = i - 1; j >= 0 && b[j].time >= day; j--) if (b[j].time + sec <= day + 7 * 3600) { hi = Math.max(hi, b[j].high); lo = Math.min(lo, b[j].low); n++; }
      if (n < 3) return null;
      for (let j = i - 1; j >= 0 && b[j].time >= day + 7 * 3600; j--) if (b[j].high > hi || b[j].low < lo) return null;   // first sweep only
      const g: Geo = { boxes: [[day, day + 7 * 3600 - sec, hi, lo]], lines: [[day, hi, b[i].time, hi], [day, lo, b[i].time, lo]], label: "ázsiai sáv" };
      if (b[i].high > hi && px < hi) return { side: -1, stop: b[i].high + 0.1 * A, target: px - 2 * (b[i].high + 0.1 * A - px), maxBars: 32, geo: g };
      if (b[i].low < lo && px > lo) return { side: 1, stop: b[i].low - 0.1 * A, target: px + 2 * (px - b[i].low + 0.1 * A), maxBars: 32, geo: g };
      return null;
    }
    case "orb": {
      const sec = b[i].time - b[i - 1].time; if (sec > 1800) return null;
      const day = Math.floor(b[i].time / 86400) * 86400, o = day + 13.5 * 3600, e = o + 1800, tr = trend(p, i);
      if (b[i].time < e || b[i].time + sec > day + 17 * 3600 || !tr) return null;
      let hi = -Infinity, lo = Infinity, n = 0;
      for (let j = i - 1; j >= 0 && b[j].time >= o; j--) if (b[j].time < e) { hi = Math.max(hi, b[j].high); lo = Math.min(lo, b[j].low); n++; }
      if (!n) return null;
      for (let j = i - 1; j >= 0 && b[j].time >= e; j--) if (c[j] > hi || c[j] < lo) return null;   // first breakout close only
      const g: Geo = { boxes: [[o, e - sec, hi, lo]], lines: [[o, hi, b[i].time, hi], [o, lo, b[i].time, lo]], label: "nyitási sáv" };
      if (tr > 0 && px > hi) return { side: 1, stop: lo, target: px + 2 * (px - lo), maxBars: 24, geo: g };
      if (tr < 0 && px < lo) return { side: -1, stop: hi, target: px - 2 * (hi - px), maxBars: 24, geo: g };
      return null;
    }
    case "day_range": {
      if (b[i].time - b[i - 1].time !== 900) return null;                    // 15m bars only
      const m = berlinMin(b[i].time); if (m < 480 || m + 15 > 960) return null;   // entries 8:00–16:00 Berlin
      const d0 = b[i].time - m * 60;                                        // Berlin midnight of this bar
      let hi = -Infinity, lo = Infinity, n = 0, k0 = i;
      for (let j = i - 1; j >= 0 && b[j].time >= d0; j--) if (b[j].time < d0 + 480 * 60) { hi = Math.max(hi, b[j].high); lo = Math.min(lo, b[j].low); n++; } else k0 = j;
      for (let j = k0; j < i; j++) if (c[j] > hi || c[j] < lo) return null;   // an earlier close already left the range today
      if (n < 30) return null;
      const side = px > hi ? 1 : px < lo ? -1 : 0; if (!side || trend(p, i) !== side) return null;
      const stop = side > 0 ? lo : hi, left = Math.round((1260 - m) / 15) - 1; if (left < 1) return null;
      return { side: side as 1 | -1, stop, target: px + side * 2 * Math.abs(px - stop), maxBars: left, geo: { boxes: [[d0, d0 + 480 * 60 - 900, hi, lo]], lines: [[d0, hi, b[i].time, hi], [d0, lo, b[i].time, lo]], label: "éjszakai sáv" } };
    }
    case "squeeze": {
      const w = (j: number) => (p.bb.up[j] != null && p.bb.dn[j] != null ? (p.bb.up[j]! - p.bb.dn[j]!) : NaN);
      if (i < 130) return null;
      const now = w(i - 1); let min = Infinity; for (let j = i - 120; j < i - 1; j++) min = Math.min(min, w(j));
      if (!(now <= min * 1.05)) return null;
      const g: Geo = { lines: [[b[i - 20].time, p.bb.up[i - 1]!, b[i].time, p.bb.up[i - 1]!], [b[i - 20].time, p.bb.dn[i - 1]!, b[i].time, p.bb.dn[i - 1]!]], label: "összehúzódás" };
      if (px > p.bb.up[i]!) return { side: 1, stop: px - 1.5 * A, target: px + 3 * A, maxBars: 40, geo: g };
      if (px < p.bb.dn[i]!) return { side: -1, stop: px + 1.5 * A, target: px - 3 * A, maxBars: 40, geo: g };
      return null;
    }
    case "macd_div": {
      const tr = trend(p, i), k = i - 3, M = p.m.line;
      const H = p.ph.filter((x) => x <= k), L = p.pl.filter((x) => x <= k);
      if (tr < 0 && H.length >= 2 && H[H.length - 1] === k) {
        const p1 = H[H.length - 2];
        if (k - p1 >= 5 && k - p1 <= 40 && b[k].high > b[p1].high && M[k] != null && M[p1] != null && M[k]! < M[p1]! && M[p1]! > 0) return { side: -1, stop: b[k].high, target: px - 2 * (b[k].high - px), maxBars: 48, geo: { lines: [[b[p1].time, b[p1].high, b[k].time, b[k].high]], label: "MACD-divergencia" } };
      }
      if (tr > 0 && L.length >= 2 && L[L.length - 1] === k) {
        const p1 = L[L.length - 2];
        if (k - p1 >= 5 && k - p1 <= 40 && b[k].low < b[p1].low && M[k] != null && M[p1] != null && M[k]! > M[p1]! && M[p1]! < 0) return { side: 1, stop: b[k].low, target: px + 2 * (px - b[k].low), maxBars: 48, geo: { lines: [[b[p1].time, b[p1].low, b[k].time, b[k].low]], label: "MACD-divergencia" } };
      }
      return null;
    }
    case "flag": {
      for (let len = 4; len <= 12; len++) {
        const s0 = i - len, fl = b.slice(s0, i); if (s0 < 12) break;
        const fh = Math.max(...fl.map((x) => x.high)), fLo = Math.min(...fl.map((x) => x.low));
        const pole = c[s0 - 1] - c[s0 - 9];   // 8-bar impulse right before the flag
        if (Math.abs(pole) < 3 * A || fh - fLo > 0.5 * Math.abs(pole)) continue;
        const g: Geo = { boxes: [[b[s0].time, b[i - 1].time, fh, fLo]], lines: [[b[s0 - 9].time, c[s0 - 9], b[s0 - 1].time, c[s0 - 1]]], label: "zászló" };
        if (pole > 0 && px > fh && c[i - 1] <= fh) return { side: 1, stop: fLo, target: px + Math.abs(pole), maxBars: 40, geo: g };
        if (pole < 0 && px < fLo && c[i - 1] >= fLo) return { side: -1, stop: fh, target: px - Math.abs(pole), maxBars: 40, geo: g };
        return null;
      }
      return null;
    }
    case "weekly_zone": {
      if (b[i].time - b[i - 1].time < 80000 || i < 60) return null;   // daily bars only
      const z = weeklyZones(b.slice(0, i + 1) as never).filter((x) => x.touched === b[i].time);
      for (const q of z) {
        const pad = 0.5 * (q.top - q.bot);   // half a zone ≈ ¼ weekly ATR beyond it
        if (q.kind < 0 && px < q.top) { const st = q.top + pad; return { side: -1, stop: st, target: px - 2 * (st - px), maxBars: 60, geo: { boxes: [[q.from, b[i].time, q.top, q.bot]], label: "heti kínálati zóna" } }; }
        if (q.kind > 0 && px > q.bot) { const st = q.bot - pad; return { side: 1, stop: st, target: px + 2 * (px - st), maxBars: 60, geo: { boxes: [[q.from, b[i].time, q.top, q.bot]], label: "heti keresleti zóna" } }; }
      }
      return null;
    }
    case "head_shoulders": {
      const H = p.ph.filter((x) => x <= i - 3), L = p.pl.filter((x) => x <= i - 3);
      if (H.length >= 3) {
        const [l, hd, r] = H.slice(-3);
        if (b[hd].high > b[l].high && b[hd].high > b[r].high && Math.abs(b[l].high - b[r].high) < 1.5 * A && r - l <= 60) {
          const n1 = Math.min(...b.slice(l, hd).map((x) => x.low)), n2 = Math.min(...b.slice(hd, r).map((x) => x.low)), neck = Math.min(n1, n2);
          if (px < neck && c[i - 1] >= neck && i - r <= 20) { const st = b[r].high; return { side: -1, stop: st, target: px - (b[hd].high - neck), maxBars: 60, geo: { lines: [[b[l].time, b[l].high, b[hd].time, b[hd].high], [b[hd].time, b[hd].high, b[r].time, b[r].high], [b[l].time, neck, b[i].time, neck]], label: "fej-váll · nyakvonal" } }; }
        }
      }
      if (L.length >= 3) {
        const [l, hd, r] = L.slice(-3);
        if (b[hd].low < b[l].low && b[hd].low < b[r].low && Math.abs(b[l].low - b[r].low) < 1.5 * A && r - l <= 60) {
          const n1 = Math.max(...b.slice(l, hd).map((x) => x.high)), n2 = Math.max(...b.slice(hd, r).map((x) => x.high)), neck = Math.max(n1, n2);
          if (px > neck && c[i - 1] <= neck && i - r <= 20) { const st = b[r].low; return { side: 1, stop: st, target: px + (neck - b[hd].low), maxBars: 60, geo: { lines: [[b[l].time, b[l].low, b[hd].time, b[hd].low], [b[hd].time, b[hd].low, b[r].time, b[r].low], [b[l].time, neck, b[i].time, neck]], label: "fordított fej-váll · nyakvonal" } }; }
        }
      }
      return null;
    }
    case "donchian": {
      let hh = -Infinity, ll = Infinity;
      for (let j = i - 20; j < i; j++) { hh = Math.max(hh, b[j].high); ll = Math.min(ll, b[j].low); }
      if (px > hh && c[i - 1] <= hh) return { side: 1, stop: px - A, target: px + 1.5 * A, maxBars: 30, geo: { lines: [[b[i - 20].time, hh, b[i].time, hh]], label: "20 gyertyás csúcs" } };
      if (px < ll && c[i - 1] >= ll) return { side: -1, stop: px + A, target: px - 1.5 * A, maxBars: 30, geo: { lines: [[b[i - 20].time, ll, b[i].time, ll]], label: "20 gyertyás mély" } };
      return null;
    }
  }
}

/** Strategy-specific early exit on a closed bar (beyond stop/target/time). */
export function earlyExit(k: ScalpKey, p: Prep, i: number, side: 1 | -1) {
  if (k === "rsi2") { const r = p.r2[i]; return r != null && (side > 0 ? r > 50 : r < 50); }
  return false;
}

export const FEE = 0.0004; // per side, Binance USDⓈ-M futures taker; spot taker would be 0.001

/** Backtest one strategy: one position at a time, stop checked before target inside a bar (conservative). */
export function backtestScalp(k: ScalpKey, bars: Bar[], fee = FEE) {
  const p = prepare(bars);
  const trades: { t: number; side: number; r: number; gross: number; feeR: number }[] = [];
  for (let i = 60; i < bars.length - 1; i++) {
    const s = signal(k, p, i); if (!s) continue;
    const e = p.c[i], risk = Math.abs(e - s.stop); if (!(risk > 0)) continue;
    let exit = p.c[Math.min(i + s.maxBars, bars.length - 1)], j = i + 1, end = Math.min(i + s.maxBars, bars.length - 1);
    for (; j <= end; j++) {
      const x = bars[j];
      if (s.side > 0 ? x.low <= s.stop : x.high >= s.stop) { exit = s.stop; break; }
      if (s.side > 0 ? x.high >= s.target : x.low <= s.target) { exit = s.target; break; }
      if (earlyExit(k, p, j, s.side)) { exit = x.close; break; }
    }
    const gross = (s.side * (exit - e)) / risk, feeR = (fee * (e + exit)) / risk;
    trades.push({ t: bars[i].time, side: s.side, r: gross - feeR, gross, feeR });
    i = Math.min(j, end);
  }
  const n = trades.length, sum = (f: (t: (typeof trades)[number]) => number) => trades.reduce((s, t) => s + f(t), 0);
  return {
    n, win: n ? trades.filter((t) => t.r > 0).length / n : 0,
    gross_r: n ? sum((t) => t.gross) / n : 0, fee_r: n ? sum((t) => t.feeR) / n : 0, net_r: n ? sum((t) => t.r) / n : 0,
    total_r: sum((t) => t.r),
  };
}
