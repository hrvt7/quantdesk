import { closed, dayOf, net, type Trade } from "./naplo";

/** Chance of passing a prop exam, played through many times with the trader's own trades. Whole trading days are drawn, so what happens within a day (series, the daily limit) stays as it was.
 *  Everything is in per cent of the starting balance; a trade is measured in the trader's average losing trade, so the size of the account the history comes from does not matter. */
export type Exam = { goal: number; day: number; max: number };
export type Chance = { pass: number; fail: number; open: number; days: number | null };
export const LEAST = { trades: 30, days: 10 }, YEAR = 250;
export const RISKS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2];

export function history(ts: Trade[]) {
  const c = closed(ts).slice().sort((a, b) => a.close!.localeCompare(b.close!)), lost = c.map(net).filter((x) => x < 0), unit = lost.length ? -lost.reduce((a, b) => a + b, 0) / lost.length : 0, m = new Map<string, number[]>();
  if (unit) for (const t of c) { const d = dayOf(t.close!); m.set(d, [...(m.get(d) ?? []), net(t) / unit]); }
  const all = [...m.values()].flat(); return { days: [...m.values()], n: c.length, unit, mean: all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0 };
}
export function random(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** One exam. from: where the account stands now, in per cent of the start. Returns the number of trading days, negative when a limit was reached first, 0 when a year was not enough. */
function play(days: number[][], e: Exam, risk: number, from: number, rnd: () => number) {
  let x = from; for (let d = 1; d <= YEAR; d++) { let today = 0; for (const t of days[Math.floor(rnd() * days.length)]) { const y = t * risk; x += y; today += y; if (x <= -e.max + 1e-9 || today <= -e.day + 1e-9) return -d; if (x >= e.goal - 1e-9) return d; } } return 0;
}
export function chance(days: number[][], e: Exam, risk: number, from = 0, runs = 3000, seed = 7): Chance {
  const rnd = random(seed), took: number[] = []; let fail = 0; for (let i = 0; i < runs; i++) { const r = play(days, e, risk, from, rnd); if (r > 0) took.push(r); else if (r < 0) fail++; }
  took.sort((a, b) => a - b); return { pass: took.length / runs, fail: fail / runs, open: (runs - took.length - fail) / runs, days: took.length ? took[took.length >> 1] : null };
}
/** How far the answer could be off only because the history is short: the same question asked of histories drawn from this one. The middle 80%. */
export function spread(days: number[][], e: Exam, risk: number, from = 0, seed = 11): [number, number] {
  const rnd = random(seed), v: number[] = []; for (let k = 0; k < 120; k++) { const s = days.map(() => days[Math.floor(rnd() * days.length)]); v.push(chance(s, e, risk, from, 250, seed + k + 1).pass); } v.sort((a, b) => a - b); return [v[12], v[107]];
}
/** The risk with the best chance; between nearly equal ones the smaller. */
export function best(rows: { risk: number; c: Chance }[]) { const top = Math.max(...rows.map((r) => r.c.pass)); return rows.find((r) => r.c.pass >= top - 0.01)!; }
