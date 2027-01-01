// The plan (Jan 1, Ádám: "nyitás után egy kész tervvel, stratégiával álljunk elő … inkább a shortokat vagy a buy-okat kellene erőltetni", then "ne a jelzésbe írja bele … a Coach fülön … oda tegyük be"):
// which side the larger trends favour, the two prices that decide (an hourly close beyond the nearest wall of known levels on either side), where the move may go from there, and what speaks for and against the next rule signal.
// Everything is a level of the past, read from closed candles of open hours. None of it is a tested rule: it informs, and never changes the weight of a signal.
import type { Bar } from "./market";
import { pools, zones } from "./coach";
import { n1, p0 } from "./szam";

type Lv = { lo: number; hi: number; name: string };
/** Levels that stand close together on one side of the price: lo–hi and what they are, nearest first. */
export type Wall = { lo: number; hi: number; what: string[] };
export type Fit = { name: string; side: 1 | -1; price: number; pro: string[]; con: string[] };
/** bias: +1 buys, −1 sells, 0 neither (the daily and the weekly trend disagree). up / dn: the wall above and below; an hourly close beyond its far edge opens that side. flip: where a daily close would turn the daily trend. adr: the average daily range. */
export type Terv = { bias: 1 | -1 | 0; trends: number[]; up: Wall | null; dn: Wall | null; upGoals: number[]; dnGoals: number[]; flip: number | null; adr: number; near?: Fit | null };

/** Levels belong to one wall while the next stands within GAP of the average daily range and the wall stays narrower than WIDE of it; a target is at least STEP of it further. Chosen by eye on gold, Jan 1: not measured. */
const GAP = 0.08, WIDE = 0.4, STEP = 0.15;
const ema = (c: number[], n: number) => { let e = c[0]; for (const x of c) e += ((x - e) * 2) / (n + 1); return e; };
/** now: seconds. h1, h4, d1: closed candles of open hours, d1 in UTC days. */
export function tervOf(h1: Bar[], h4: Bar[], d1: Bar[], px: number, trends: number[], now: number): Terv | null {
  const day0 = Math.floor(now / 86400) * 86400, past = d1.filter((x) => x.time < day0), today = h1.filter((x) => x.time >= day0); if (past.length < 30 || h1.length < 210 || h4.length < 60) return null;
  const adr = past.slice(-14).reduce((s, x) => s + x.high - x.low, 0) / 14, wk = (t: number) => Math.floor((t - 4 * 86400) / 604800), c: Lv[] = [];
  const add = (name: string, p: number) => { c.push({ lo: p, hi: p, name }); };
  const ends = (n: string, b: Bar[]) => { if (b.length) { add(`${n} csúcs`, Math.max(...b.map((x) => x.high))); add(`${n} mélypont`, Math.min(...b.map((x) => x.low))); } };
  ends("múlt heti", past.filter((x) => wk(x.time) === wk(now) - 1)); ends("heti", past.filter((x) => wk(x.time) === wk(now))); ends("előző napi", past.slice(-1)); ends("mai", today);
  const pl = pools(h1.slice(-240), px, 4); for (const p of pl.above) add("órás csúcs", p); for (const p of pl.below) add("órás mélypont", p);
  const hc = h1.slice(-200).map((x) => x.close), flip = ema(past.map((x) => x.close), 20);
  add("órás 200-as átlag", hc.reduce((a, x) => a + x, 0) / hc.length); add("4 órás 50-es átlag", ema(h4.map((x) => x.close), 50)); add("napi 20-as átlag", flip);
  const z = zones(h4, px, 5); for (const v of [...z.above, ...z.below]) c.push({ lo: v.lo, hi: v.hi, name: `fordulósáv (${v.n} fordulat)` });
  const side = (s: 1 | -1) => {
    const l = c.filter((v) => (s > 0 ? v.lo > px : v.hi < px)).sort((a, b) => (s > 0 ? a.lo - b.lo : b.hi - a.hi)); if (!l.length) return { wall: null, goals: [] as number[] };
    const w: Wall = { lo: l[0].lo, hi: l[0].hi, what: [l[0].name] }; let i = 1;
    for (; i < l.length; i++) { const v = l[i], gap = s > 0 ? v.lo - w.hi : w.lo - v.hi; if (gap > GAP * adr || Math.max(w.hi, v.hi) - Math.min(w.lo, v.lo) > WIDE * adr) break; w.lo = Math.min(w.lo, v.lo); w.hi = Math.max(w.hi, v.hi); if (!w.what.includes(v.name)) w.what.push(v.name); }
    const goals: number[] = []; let from = s > 0 ? w.hi : w.lo;
    for (const v of l.slice(i)) { const p = s > 0 ? v.lo : v.hi; if (s * (p - from) >= STEP * adr) { goals.push(p); from = p; if (goals.length === 3) break; } }
    return { wall: w, goals };
  };
  const u = side(1), d = side(-1), bias = trends[2] && trends[2] === trends[3] ? (trends[2] as 1 | -1) : 0;
  return { bias, trends, up: u.wall, dn: d.wall, upGoals: u.goals, dnGoals: d.goals, flip, adr };
}

const rg = (w: Wall) => (p0(w.lo) === p0(w.hi) ? p0(w.lo) : `${p0(w.lo)}–${p0(w.hi)}`);
/** What in the plan speaks for and against a signal of this side at this price. Sentences for the Coach page; call it inside priced() of the market. */
export function fits(t: Terv, name: string, s: 1 | -1, price: number): Fit {
  const pro: string[] = [], con: string[] = [], dir = (x: number) => (x > 0 ? "emelkedik" : "esik"), w = s > 0 ? t.up : t.dn, goals = s > 0 ? t.upGoals : t.dnGoals, what = s > 0 ? "ellenállás" : "támasz";
  if (t.bias === s) pro.push(`A nagy irányba megy: a napi és a heti trend is ${dir(s)}.`); else if (t.bias === -s) con.push(`A nagy irány ellen megy: a napi és a heti trend is ${dir(-s)}.`); else con.push("A napi és a heti trend nem egyezik, a nagy kép egyik oldalt sem segíti.");
  const n = t.trends.filter((x) => x === s).length; if (t.trends.length === 4 && t.bias !== s && n >= 3) pro.push(`A négy idősíkból ${n} erre mutat.`); else if (t.trends.length === 4 && t.bias !== -s && n <= 1) con.push(`A négy idősíkból csak ${n} mutat erre.`);
  if (w) {
    const near = s > 0 ? w.lo : w.hi, far = s > 0 ? w.hi : w.lo, room = s * (near - price), list = w.what.slice(0, 3).join(", ");
    if (s * (price - far) >= 0) { const g = goals[0]; pro.push(`A belépő már a legközelebbi ${what} (${rg(w)}) túloldalán lenne${g != null ? `, a következő szint ${n1(g)}, odáig ${n1(Math.abs(g - price))} $` : ""}.`); }
    else if (room <= 0.1 * t.adr) con.push(`${s > 0 ? "Ellenállásba" : "Támaszba"} lép bele: ${rg(w)} (${list}). Tiszta csak ${n1(far)} ${s > 0 ? "fölött" : "alatt"} lenne.`);
    else if (room < 0.25 * t.adr) con.push(`Kevés a hely: ${n1(room)} $ a következő ${what}ig (${rg(w)}: ${list}).`);
    else pro.push(`Van hely: ${n1(room)} $ a következő ${what}ig (${rg(w)}).`);
  }
  return { name, side: s, price, pro, con };
}

/** The one verdict of a market (Jan 1 audit: six different direction words stood on one card): the side the daily and the weekly trend favour. Never a signal by itself. */
export const WORD = (b: number) => (b > 0 ? "Inkább vétel" : b < 0 ? "Inkább eladás" : "Kivárás");
export type Found = { plan: Terv; px: number; shut: boolean } | null;
/** The plan of a market: the Coach's picture of this minute where it has one (at most a quarter of an hour old, or the closing picture of a shut market), otherwise the hourly note of the market watch. */
export function findPlan(k: string, kepek: Record<string, { at: number; px: number; shut?: boolean; plan?: Terv | null }>, notes: { k: string; px: number; shut: boolean; plan: Terv }[] | null, nowS = Date.now() / 1000): Found {
  const kep = kepek[k]; if (kep?.plan && nowS - kep.at < (kep.shut ? 4 * 86400 : 900)) return { plan: kep.plan, px: kep.px, shut: !!kep.shut };
  const n = notes?.find((x) => x.k === k); return n ? { plan: n.plan, px: n.px, shut: n.shut } : null;
}
