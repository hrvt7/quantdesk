// "Két váltás, két 50 %" (Dec 30, Ádám, from an Instagram post; he asked for the lab and for a private message when it happens): gold, LAB ONLY, a tenth of the usual lab risk.
// 1. A 4h candle closes beyond the last swing against a trend that ran the other way (swing: 2 candles each side; 4h candles from 17:00 New York).
// 2. Price comes back to half of the move ("half": the simple variant enters here, at the close of that 15m candle, stop at the start of the move).
// 3. 15m: a close beyond the last 15m swing that came before the end of the pullback. 4. Half of that smaller move, then a candle in our direction that closes beyond the one before ("full"), stop at the end of the pullback.
// "early" (Dec 31, Ádám: the full one sees the turn too late when the way up had no small lows): four of five signs of a turn (lib/fordulo.ts), stop at the end of the pullback. His messages come from half and early; full is only measured.
// Target twice the stop, at most 10 days. One trade per 4h shift and variant. Test: research/2026-12-30/ket-valtas-50 (about two a month): positive, but t below 1.5, so NOT proven. Review after 30 closed trades.
import { nyOffset } from "./hours";
import type { Bar } from "./market";
import { ema20, flip, signs, swings } from "./fordulo";

export const KV = { risk: 0.1, maxBars: 640, need15: 1300, need60: 1500 };
export const KV_FULL = "two_shift", KV_HALF = "two_shift_half", KV_EARLY = "two_shift_early", KV_RULES = [KV_FULL, KV_HALF, KV_EARLY];
export type KvEvent = { kind: "half" | "full" | "early"; i: number; time: number; end: number; side: 1 | -1; entry: number; stop: number; target: number; low: number; high: number; shift: number };
/** Start of the 4h candle that holds unix second t: 17, 21, 1, 5, 9, 13 New York. */
export const four = (t: number) => { const o = nyOffset(t) * 3600 - 3600; return Math.floor((t + o) / 14400) * 14400 - o; };
/** Hourly candles up to the first whole 4h candle of the 15m ones, then the 15m ones. sec: length of each. */
export function mixBars(h1: Bar[], m15: Bar[]): (Bar & { sec: number })[] {
  const a = m15.findIndex((x, i) => i > 0 && four(x.time) !== four(m15[i - 1].time)); if (a < 0) return [];
  const cut = four(m15[a].time); return [...h1.filter((x) => x.time < cut).map((x) => ({ ...x, sec: 3600 })), ...m15.filter((x) => x.time >= cut).map((x) => ({ ...x, sec: 900 }))];
}
const pivots = (h: number[], w: number) => { const last: number[] = []; let c = -1; for (let j = 0; j < h.length; j++) { const p = j - w; if (p >= w) { let ok = true; for (let k = p - w; k <= j && ok; k++) if (h[k] > h[p]) ok = false; if (ok) c = p; } last.push(c); } return last; };
/** Every event of the closed candles in b (weekend quotes dropped, oldest first). now: unix second up to which candles are closed; decides whether the last 4h candle is finished. */
export function twoShift(b: (Bar & { sec: number })[], now: number): KvEvent[] {
  const n = b.length, f: { a: number; e: number; h: number; l: number; c: number }[] = []; let key = NaN;
  for (let i = 0; i < n; i++) { const k = four(b[i].time), x = b[i]; if (k !== key) { f.push({ a: i, e: i + 1, h: x.high, l: x.low, c: x.close }); key = k; } else { const y = f[f.length - 1]; y.e = i + 1; y.h = Math.max(y.h, x.high); y.l = Math.min(y.l, x.low); y.c = x.close; } }
  if (f.length && now < key + 14400 && b[n - 1].time + b[n - 1].sec < key + 14400) f.pop();   // still running
  const ph = pivots(f.map((x) => x.h), 2), pl = pivots(f.map((x) => -x.l), 2), sh: { x: number; s: 1 | -1 }[] = []; let s = 0;
  f.forEach((x, i) => { const up = ph[i] >= 0 && x.c > f[ph[i]].h, dn = pl[i] >= 0 && x.c < f[pl[i]].l; if (s >= 0 && dn) { if (s > 0) sh.push({ x: i, s: -1 }); s = -1; } else if (s <= 0 && up) { if (s < 0) sh.push({ x: i, s: 1 }); s = 1; } });
  const D3 = { 1: b, [-1]: flip(b) } as Record<number, (Bar & { sec: number })[]>, EM = { 1: ema20(b.map((x) => x.close)), [-1]: ema20(D3[-1].map((x) => x.close)) } as Record<number, number[]>, SW = { 1: swings(b.map((x) => x.high)), [-1]: swings(D3[-1].map((x) => x.high)) } as Record<number, number[]>;
  const up = b.map((x) => x.high), dn = b.map((x) => -x.low), P = { 1: pivots(up, 2), [-1]: pivots(dn, 2) } as Record<number, number[]>, out: KvEvent[] = [];
  sh.forEach(({ x, s: d }, q) => {
    const H = (i: number) => (d > 0 ? b[i].high : -b[i].low), L = (i: number) => (d > 0 ? b[i].low : -b[i].high), C = (i: number) => b[i].close * d, O = (i: number) => b[i].open * d, pv = P[d];
    const p = d > 0 ? ph[x] : pl[x], from = f[x].e, end = q + 1 < sh.length ? f[sh[q + 1].x].e : n; let lo = Infinity, hi = -Infinity;
    for (let k = p; k <= x; k++) { lo = Math.min(lo, d > 0 ? f[k].l : -f[k].h); hi = Math.max(hi, d > 0 ? f[k].h : -f[k].l); }
    const add = (kind: "half" | "full" | "early", i: number, st: number) => { const e = C(i); if (e > st) out.push({ kind, i, time: b[i].time, end: b[i].time + b[i].sec, side: d, entry: e * d, stop: st * d, target: (e + 2 * (e - st)) * d, low: lo * d, high: hi * d, shift: b[from - 1].time + b[from - 1].sec }); };
    let i = from; while (i < end && L(i) > (hi + lo) / 2) hi = Math.max(hi, H(i++)); if (i >= end) return;
    add("half", i, lo);
    let z = i; while (z > from && H(z) < hi) z--; let lw = z; for (let k = z; k <= i; k++) if (L(k) < L(lw)) lw = k;
    for (let j = i, w = lw; j < end && L(j) >= lo; j++) {
      if (L(j) < L(w)) w = j;
      if (j <= w || j < 8 || b[j - 8].sec !== 900 || signs(D3[d], j, EM[d], SW[d], L(w) + 0.25 * (hi - L(w))) < 4) continue;
      let tr = 0; for (let k = j - 13; k <= j; k++) tr += k > 0 ? Math.max(b[k].high - b[k].low, Math.abs(b[k].high - b[k - 1].close), Math.abs(b[k].low - b[k - 1].close)) / 14 : 0;
      if (C(j) - L(w) >= 0.25 * tr) add("early", j, L(w)); break;
    }
    let on = false, top = 0, hit = false;
    for (; i < end; i++) {
      if (L(i) < lo) return;
      if (L(i) < L(lw)) { lw = i; on = false; }
      if (!on) { let r = pv[i]; while (r >= lw && r > 0) r = pv[r - 1]; if (r >= 0 && i > lw && C(i) > H(r)) { on = true; hit = false; top = -Infinity; for (let k = lw; k <= i; k++) top = Math.max(top, H(k)); } continue; }
      if (!hit) { if (L(i) <= (top + L(lw)) / 2) hit = true; else top = Math.max(top, H(i)); }
      if (hit && C(i) > O(i) && C(i) > H(i - 1)) return add("full", i, L(lw));
    }
  });
  return out.sort((a, c) => a.i - c.i);
}
const n1 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: "always" } as Intl.NumberFormatOptions), hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
/** Private message. gap: contract price minus broker price; with it every price is the broker's (MT5). */
export function kvText(x: KvEvent, gap: number | null): string {
  const g = gap ?? 0, k = Math.abs(x.entry - x.stop), way = x.side > 0 ? "VÉTEL" : "ELADÁS", p = (v: number) => n1(v - g);
  const lv = `Belépő: ${p(x.entry)} $\nStop: ${p(x.stop)} $ (${n1(k)} $)\nCél: ${p(x.target)} $ (${n1(2 * k)} $)\n0,10 loton a stop kb. ${Math.round(k * 10)} $.`, foot = `${gap === null ? "Az árak a tőzsdei arany árai, az MT5 pár dollárral eltér. " : "MT5-árak. "}Még nem bizonyított szabály. Nem befektetési tanács.`;
  if (x.kind === "early") return `🟢 <b>MOST: arany ${way}, korai forduló</b> (${hm(x.end)})\nSzabály: Két váltás. Az ár visszajött a nagy mozgás feléhez, és most az öt fordulójelből legalább négy egyszerre megvan.\n${lv}\n\n🟢 Teszt: +11 € kötésenként, 100 € kockázattal, 614 kötés, 39 % nyerő (2018 előtt nulla)\n${foot}`;
  return x.kind === "full"
    ? `🟢 <b>MOST: arany ${way}</b> (${hm(x.end)})\nSzabály: Két váltás, két 50 %. Minden lépés megvolt.\n${lv}\n\n${foot}`
    : `👀 <b>Arany ${way}: megvan a nagy 50 %</b> (${hm(x.end)})\nSzabály: Két váltás, két 50 %. A 4 órás irány ${x.side > 0 ? "felfelé" : "lefelé"} váltott, az ár visszajött a mozgás feléhez.\nA jobb belépő a fordulóra vár: öt jelből négynek kell egyszerre meglennie. Arról külön szólok.\n\nAz egyszerű változat itt lép be:\n${lv}\n\n${foot}`;
}
