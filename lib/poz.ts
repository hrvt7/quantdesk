// His own open gold positions in the Coach (Dec 31, Ádám: "ha van nyitott pozíció, ahhoz is hozzá tud szólni … most értük el az első célt, hova húzzam a stopot, mennyi lotot vegyek ki").
// The plan is variant 3 of research/2026-12-31/lepcsos-zaras: 20 % off at the first and at the second turning area, 60 % runs; the stop stays at the first one, goes to the entry at the second, and then follows one area behind; the rest leaves when an hour closes past the last hourly turn.
// Over 17 years it was better than one target on the breakout rules, but not proven. What comes off first is the worst entry, so the best one runs longest (his idea). Nothing is traded from here.
import type { Zone } from "./coach";
import type { Bar } from "./market";

export type Pos = { id: string; side: 1 | -1; lots: number; entry: number; stop: number | null; at: number; src: "mt5" | "sajat" };
export type Mine = { id: string; side: 1 | -1; lots: number; entry: number; stop?: number };
const n1 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }), n2 = (v: number) => v.toLocaleString("hu-HU", { maximumFractionDigits: 2, useGrouping: false }), n0 = (v: number) => Math.round(v).toLocaleString("hu-HU");
/** "short 2 lot 3560,15 stop 3570,5"; several with ; or new lines. null: something in it cannot be understood. */
export function readMine(text: string, id: () => string): Mine[] | null {
  const out: Mine[] = [];
  for (const row of text.toLowerCase().split(/[;\n]+/).map((x) => x.trim().replace(/(?<![\d.,])(\d)[ \u00a0](\d{3})(?!\d)/g, "$1$2")).filter(Boolean)) {
    const side = /\b(sell|short|sort|eladás|elad|eladas)/.test(row) ? -1 : /\b(buy|long|vétel|vetel|vett|vesz)/.test(row) ? 1 : 0; if (!side) return null;
    const num = (s?: string) => (s ? Number(s.replace(",", ".")) : NaN), st = /(?:stop|sl|s\/l)\D{0,4}(\d+(?:[.,]\d+)?)/.exec(row), rest = st ? row.replace(st[0], " ") : row, all = [...rest.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => num(m[0]));
    const price = all.filter((x) => x >= 500), lot = all.filter((x) => x > 0 && x <= 100); if (price.length !== 1 || lot.length !== 1) return null;
    const stop = st ? num(st[1]) : NaN; if (st && !(stop >= 500)) return null; if (st && Math.abs(stop - price[0]) > 0.1 * price[0]) return null;
    out.push({ id: id(), side: side as 1 | -1, lots: lot[0], entry: price[0], ...(st ? { stop } : {}) });
  }
  return out.length ? out : null;
}
export type Pack = { key: string; src: Pos["src"]; side: 1 | -1; list: Pos[]; lots: number; avg: number; from: Pos };
/** All positions of one direction and one account belong together. */
export function packs(p: Pos[]): Pack[] {
  return (["mt5", "sajat"] as const).flatMap((src) => ([1, -1] as const).flatMap((side) => { const list = p.filter((x) => x.src === src && x.side === side && x.lots > 0).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)); if (!list.length) return []; const lots = list.reduce((a, x) => a + x.lots, 0); return [{ key: `${src[0]}${side > 0 ? "b" : "s"}`, src, side, list, lots, avg: list.reduce((a, x) => a + x.lots * x.entry, 0) / lots, from: list[0] }]; }));
}
/** The last hourly turn against the position that is already confirmed by three candles on each side: past it the picture is wrong. */
export function turnOf(h1: Bar[], side: 1 | -1): number | null {
  const h = h1.map((x) => (side > 0 ? -x.low : x.high)); for (let i = h.length - 4; i >= 3; i--) if ([1, 2, 3].every((k) => h[i] >= h[i - k] && h[i] > h[i + k])) return side > 0 ? -h[i] : h[i]; return null;
}
/** Closing times of the hours that closed past that turn. */
export function turns(h1: Bar[], side: 1 | -1, back = 110): number[] { const out: number[] = []; for (let n = Math.max(8, h1.length - back); n <= h1.length; n++) { const b = h1.slice(Math.max(0, n - 80), n), t = turnOf(b, side), c = b[b.length - 1]; if (t !== null && side * (c.close - t) < 0) out.push(c.time + 3600); } return out; }
/** Four prices ahead: turning areas at least 0.6 stop distance from the entry and half of one from each other; where there is none, one stop distance further. */
export function rungs(o: { side: 1 | -1; entry: number; dist: number; px?: number }, z: { above: Zone[]; below: Zone[] }): number[] {
  const way = (p: number) => o.side * (p - o.entry), near = Math.max(0.6 * o.dist, o.px === undefined ? 0 : way(o.px) + 0.1 * o.dist), out: number[] = [];
  for (const p of (o.side > 0 ? z.above.map((x) => x.lo) : z.below.map((x) => x.hi)).filter((p) => way(p) >= near).sort((a, b) => way(a) - way(b))) if (!out.length || way(p) - way(out[out.length - 1]) >= 0.5 * o.dist) out.push(p);
  while (out.length < 4) out.push((out.length ? out[out.length - 1] : o.entry + o.side * Math.max(0, near - o.dist)) + o.side * o.dist);
  return out.slice(0, 4).map((x) => +x.toFixed(1));
}
/** The plan has to stay the same from minute to minute, so it travels in the id of its first message. */
export const planId = (k: Pack, steps: number[], at: number) => `own|${k.key}|${k.from.id}|${Math.floor(at / 60)}|${steps.join("|")}`;
export function planFrom(id: string): { key: string; pid: string; at: number; steps: number[] } | null { const q = id.split("|"); return q[0] === "own" && q.length === 8 ? { key: q[1], pid: q[2], at: Number(q[3]) * 60, steps: q.slice(4).map(Number) } : null; }
/** Which lots come off: the worst entries first. */
export function takeOff(k: Pack, share: number): { lots: number; from: { entry: number; lots: number }[] } {
  let left = Math.floor(k.lots * share * 100 + 1e-6) / 100; const lots = left, from: { entry: number; lots: number }[] = [];
  for (const p of [...k.list].sort((a, b) => k.side * (b.entry - a.entry))) { if (left < 0.005) break; const q = Math.min(p.lots, left); from.push({ entry: p.entry, lots: +q.toFixed(2) }); left -= q; }
  return { lots, from };
}
/** Where the stop belongs after so many targets; null: it stays. */
export const stopAfter = (avg: number, steps: number[], hits: number): number | null => (hits < 2 ? null : hits === 2 ? avg : steps[hits - 3]);
const offText = (k: Pack, hit: number) => { if (hit > 2) return "nem zárunk belőle, csak a stop megy utána"; const t = takeOff(k, hit === 1 ? 0.2 : 0.25); if (t.lots < 0.01) return "ekkora méretet nem lehet bontani, így a méret marad"; return `${n2(t.lots)} lot ki${k.list.length > 1 ? `, a legrosszabb belépőből (${t.from.map((f) => `${n1(f.entry)}: ${n2(f.lots)}`).join(", ")})` : ""}`; };
const better = (k: Pack, to: number) => k.list.every((p) => p.stop !== null && k.side * (p.stop - to) >= -0.05);
const stopText = (k: Pack, steps: number[], hits: number) => { const to = stopAfter(k.avg, steps, hits); if (to === null) return "a stop még marad a helyén"; if (better(k, to)) return "a stopod már jobb helyen van, maradhat"; return hits === 2 ? `a stop az átlagos belépőre, ${n1(to)}-ra: onnantól az egész legrosszabb esetben nulla, csúszás nélkül` : `a stop a(z) ${hits - 2}. célra, ${n1(to)}-ra`; };
export type Own = { src: Pos["src"]; side: 1 | -1; lots: number; avg: number; perDollar: number; cur: string; stop?: number | null; steps: number[]; hits: number; lines: string[] };
export const headOf = (k: Pack) => `${k.side > 0 ? "Vétel" : "Eladás"}, ${n2(k.lots)} lot, ${k.list.length > 1 ? "átlagos belépő" : "belépő"} ${n1(k.avg)}`;
/** What it says about the position every minute. */
export function ownOf(k: Pack, steps: number[], hits: number, o: { px: number; perDollar: number; cur: string; turn: number | null }): Own {
  const lines: string[] = [], bare = k.list.filter((p) => p.stop === null), withStop = k.list.filter((p) => p.stop !== null), res = withStop.reduce((a, p) => a + k.side * (p.stop! - p.entry) * p.lots * o.perDollar, 0), side = k.side > 0 ? "alatt" : "fölött";
  if (withStop.length && o.perDollar) lines.push(`Stopnál: ${res >= 0 ? "+" : "−"}${n0(Math.abs(res))} ${o.cur}${bare.length ? ` azokon, amelyeken van stop` : ""}.`);
  if (bare.length) lines.push(`Nincs stop: ${bare.length === k.list.length ? "a pozíción" : `${bare.length} belépőn`}.${o.turn !== null && k.side * (o.px - o.turn) > 0 ? ` A legközelebbi szerkezeti hely ${n1(o.turn)}, az utolsó órás forduló.` : ""}`);
  const now = stopAfter(k.avg, steps, hits); if (now !== null && !better(k, now) && k.side * (o.px - now) > 0) lines.push(`Teendő a terv szerint: ${stopText(k, steps, hits)}.`);
  if (hits < 4) lines.push(`${hits + 1}. cél: ${n1(steps[hits])}, még ${n1(Math.max(0, k.side * (steps[hits] - o.px)))} $. Ott ${offText(k, hits + 1)}, ${stopText(k, steps, hits + 1)}.`); else lines.push("Mind a négy lépcső megvan. A maradék addig fut, amíg nem fordul.");
  if (o.turn !== null) lines.push(`Fordul: ha egy órás gyertya ${n1(o.turn)} ${side} zár.${hits ? " A mérésben a maradék ilyenkor szállt ki." : ""}`);
  return { src: k.src, side: k.side, lots: +k.lots.toFixed(2), avg: +k.avg.toFixed(2), perDollar: o.perDollar, cur: o.cur, stop: withStop.length ? withStop.reduce((a, p) => a + p.stop! * p.lots, 0) / withStop.reduce((a, p) => a + p.lots, 0) : null, steps, hits, lines };
}
const FOOT = "A lépcsők korábbi fordulópontok, a terv nem bizonyított.";
export const ownStart = (k: Pack, steps: number[]) => `<b>Figyelem a pozíciódat: ${headOf(k)}</b>\nCélok: ${steps.map(n1).join(", ")}.\nAz elsőnél ${offText(k, 1)}, ${stopText(k, steps, 1)}. A másodiknál megint ennyi, és a stop a belépőre megy. A többi fut.\n${FOOT}`;
export const ownStep = (k: Pack, steps: number[], hit: number) => `<b>🎯 Pozíciód, ${hit}. cél megvan: ${n1(steps[hit - 1])}</b>\n${headOf(k)}.\nA terv szerint most ${offText(k, hit)}, ${stopText(k, steps, hit)}.${hit < 4 ? `\nKövetkező cél ${n1(steps[hit])}, még ${n1(Math.abs(steps[hit] - steps[hit - 1]))} $.` : "\nTöbb lépcső nincs, a maradék a fordulásig fut."}`;
export const ownTurn = (k: Pack, close: number) => `<b>↩️ Pozíciód: fordulhat, órás zárás ${n1(close)}</b>\n${headOf(k)}.\nAz órás gyertya az utolsó forduló ${k.side > 0 ? "alatt" : "fölött"} zárt. A mérésben a maradék ilyenkor szállt ki.`;
