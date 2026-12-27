// Days on which the price runs away from its open and does not come back (research/2026-12-26/elszalado-nap). noiseReplay is the measurement;
// noiseNow is the same decision for the lab, LAB ONLY since Dec 27 (Ádám: "Beteheted"), idea O1, a tenth of the usual lab risk.
// Usual move = the average distance from the open at the same minute over the last 14 days. A close outside it (and on the right side of the
// day's volume-weighted price) is a trend day in the making: go with it, leave when the price is back inside, otherwise at the close.
import { nyOf, type Side } from "./dovy";
import type { Bar } from "./market";

export type NOpt = { kind: "band" | "first"; stop: number; vol?: boolean; calm?: boolean; hold?: boolean; flip?: boolean; cost: number; from?: number; to?: number };
export type NT = { time: number; out: number; side: Side; r: number; g: number };
export const IDEAS: [string, Omit<NOpt, "cost">][] = [["O1 zajsav", { kind: "band", stop: 0.25 }], ["O2 + nagy forgalom", { kind: "band", stop: 0.25, vol: true }], ["O3 + nyugodt nap utan", { kind: "band", stop: 0.25, calm: true }], ["O4 elso gyertya", { kind: "first", stop: 0.1 }], ["O5 elso + forgalom", { kind: "first", stop: 0.1, vol: true }], ["O6 elso + forgalom, tagabb stop", { kind: "first", stop: 0.25, vol: true }], ["O7 zajsav zarasig", { kind: "band", stop: 0.25, hold: true }], ["O8 zajsav+forgalom, szoros stop", { kind: "band", stop: 0.1, vol: true }], ["KONTROLL O1 ellen", { kind: "band", stop: 0.25, flip: true }], ["KONTROLL O4 ellen", { kind: "first", stop: 0.1, flip: true }]];

type Day = { b: (Bar & { min: number })[]; dev: Map<number, number>; cum: Map<number, number>; hi: number; lo: number; c: number };
export function noiseReplay(bars: Bar[], q: NOpt): NT[] {
  const from = q.from ?? 570, to = q.to ?? 960, days: Day[] = []; let key = "";
  for (const x of bars) { const n = nyOf(x.time); if (n.min < from || n.min >= to) continue; if (n.day !== key) { key = n.day; days.push({ b: [], dev: new Map(), cum: new Map(), hi: -Infinity, lo: Infinity, c: 0 }); }
    const d = days[days.length - 1]; d.b.push({ ...x, min: n.min }); d.dev.set(n.min, Math.abs(x.close / d.b[0].open - 1)); d.cum.set(n.min, (d.cum.size ? [...d.cum.values()].pop()! : 0) + (x.volume ?? 0)); d.hi = Math.max(d.hi, x.high); d.lo = Math.min(d.lo, x.low); d.c = x.close; }
  const out: NT[] = [];
  for (let i = 15; i < days.length; i++) {
    const d = days[i], prev = days.slice(i - 14, i), y = days[i - 1]; if (d.b[0].min !== from || d.b.length < 20) continue;
    const atr = prev.reduce((s, x, j) => { const pc = days[i - 14 + j - 1].c; return s + Math.max(x.hi, pc) - Math.min(x.lo, pc); }, 0) / 14, o = d.b[0].open;
    if (q.calm && y.hi - y.lo >= atr) continue;
    const mean = (m: number, k: "dev" | "cum") => { const v = prev.map((x) => x[k].get(m)).filter((x): x is number => x !== undefined); return v.length >= 10 ? v.reduce((s, x) => s + x, 0) / v.length : NaN; };
    let pv = 0, vv = 0, pos: { side: Side; px: number; st: number; R: number; t: number } | null = null;
    const close = (px: number, t: number) => { const p = pos!, g = (p.side * (px - p.px)) / p.R; out.push({ time: p.t, out: t, side: p.side, g, r: g - (q.cost * p.px) / p.R }); pos = null; };
    const enter = (s: Side, k: number) => { const n = d.b[k + 1]; if (!n) return; const side = (q.flip ? -s : s) as Side, R = q.stop * atr; pos = { side, px: n.open, st: n.open - side * R, R, t: n.time }; };
    for (let k = 0; k < d.b.length; k++) {
      const x = d.b[k]; const p = pos as { side: Side; px: number; st: number; R: number; t: number } | null;
      if (p && (p.side > 0 ? x.low <= p.st : x.high >= p.st)) close(p.side > 0 ? Math.min(p.st, x.open) : Math.max(p.st, x.open), x.time);
      const v = x.volume || 1; pv += ((x.high + x.low + x.close) / 3) * v; vv += v; const vw = pv / vv;
      if (q.kind === "first") { if (k === 0 && x.close !== x.open && (!q.vol || (d.cum.get(x.min) ?? 0) > mean(x.min, "cum"))) enter(x.close > x.open ? 1 : -1, k); continue; }
      if ((x.min + 5) % 30 !== 0 || x.min + 5 < from + 30 || x.min + 5 >= to) continue;
      const s = mean(x.min, "dev"); if (!(s > 0)) continue; const up = Math.max(o, y.c) * (1 + s), dn = Math.min(o, y.c) * (1 - s), sig: Side | 0 = x.close > up && x.close > vw ? 1 : x.close < dn && x.close < vw ? -1 : 0;
      const n = pos as { side: Side } | null, natural = n ? ((q.flip ? -n.side : n.side) as Side) : 0;
      if (n && !q.hold && (natural > 0 ? x.close < Math.max(up, vw) : x.close > Math.min(dn, vw)) && d.b[k + 1]) close(d.b[k + 1].open, d.b[k + 1].time);
      if (!pos && sig && (!q.vol || (d.cum.get(x.min) ?? 0) > mean(x.min, "cum")) && !(q.hold && out.length && nyOf(out[out.length - 1].time).day === nyOf(x.time).day)) enter(sig, k);
    }
    if (pos) close(d.b[d.b.length - 1].close, d.b[d.b.length - 1].time);
  }
  return out;
}

/** The lab's copy of O1. cost = a round trip in micro Nasdaq futures (research/2026-12-27/hataridos-dij): commission, one tick of spread, one of slippage.
 *  Test at 0.01 %: +0.12R, 2091 trades 2016 to June 2025, t 4.2; candles never seen before, June 2025 to Dec 2026: +0.06R, 339 trades, t 0.8. NOT proven. Review after 40 closed trades. */
export const NOISE = { key: "noise_band", risk: 0.1, stop: 0.25, cost: 0.000041, exit: "visszajött a szokásos sávba" };
/** What O1 sees when the last candle of `bars` (5m, regular session is enough) has just closed; null when it is not a half hour between 10:00 and 15:30 or days are missing. */
export function noiseNow(bars: Bar[]): { sig: Side | 0; up: number; dn: number; vw: number; dist: number; leave: (side: Side) => boolean } | null {
  const days: { day: string; b: (Bar & { min: number })[] }[] = [];
  for (const x of bars) { const n = nyOf(x.time); if (n.min < 570 || n.min >= 960) continue; if (days.at(-1)?.day !== n.day) days.push({ day: n.day, b: [] }); days[days.length - 1].b.push({ ...x, min: n.min }); }
  const i = days.length - 1; if (i < 15) return null;
  const d = days[i].b, x = d[d.length - 1], prev = days.slice(i - 14, i); if (d[0].min !== 570 || (x.min + 5) % 30 !== 0 || x.min + 5 < 600 || x.min + 5 >= 960) return null;
  const last = (k: number) => days[k].b[days[k].b.length - 1].close, atr = prev.reduce((s, q, j) => { const pc = last(i - 15 + j); return s + Math.max(...q.b.map((e) => e.high), pc) - Math.min(...q.b.map((e) => e.low), pc); }, 0) / 14;
  const dev = prev.map((q) => { const e = q.b.find((c) => c.min === x.min); return e ? Math.abs(e.close / q.b[0].open - 1) : NaN; }).filter((q) => !Number.isNaN(q)); if (dev.length < 10) return null;
  const s = dev.reduce((a, q) => a + q, 0) / dev.length; if (!(s > 0)) return null;
  let pv = 0, vv = 0; for (const c of d) { const v = c.volume || 1; pv += ((c.high + c.low + c.close) / 3) * v; vv += v; }
  const vw = pv / vv, yc = last(i - 1), o = d[0].open, up = Math.max(o, yc) * (1 + s), dn = Math.min(o, yc) * (1 - s);
  return { sig: x.close > up && x.close > vw ? 1 : x.close < dn && x.close < vw ? -1 : 0, up, dn, vw, dist: NOISE.stop * atr, leave: (side) => (side > 0 ? x.close < Math.max(up, vw) : x.close > Math.min(dn, vw)) };
}
/** Today's freshest candles come from one exchange: bring their volume to the size of all exchanges, so that they weigh the same in the day's average price. */
export function sameVolume(all: Bar[], one: Bar[], cut: number): Bar[] {
  const by = new Map(all.map((q) => [q.time, q.volume])); let a = 0, b = 0; for (const q of one) { const v = by.get(q.time); if (q.time < cut && v !== undefined) { a += v; b += q.volume; } }
  const k = a > 0 && b > 0 ? a / b : 1; return [...all.filter((q) => q.time < cut), ...one.filter((q) => q.time >= cut).map((q) => ({ ...q, volume: q.volume * k }))];
}
