// The numbers of the trading program's own report that say something, computed from the journal's trades (Dec 28, Ádám sent the MT5 report: "van innen ami hasznos?").
// Left out on purpose: Sharpe ratio and growth by month from a few days, trades a week. Added: how far each trade went for and against him, which that report leaves empty.
import { closed, net, type Trade } from "./naplo";
import { worth } from "./prop";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0), ms = (s: string) => Date.parse(s), cost = (t: Trade) => (t.fee ?? 0) + (t.swap ?? 0);
/** From what the winners brought to what is left. Price result first, costs apart. */
export function money(ts: Trade[]) { const p = closed(ts).map((t) => t.pnl ?? 0), win = sum(p.filter((x) => x > 0)), loss = sum(p.filter((x) => x < 0)), fee = sum(closed(ts).map(cost)); return { win, loss, fee, net: win + loss + fee }; }
export type Run = { n: number; net: number };
export function extremes(ts: Trade[]) {
  const c = closed(ts); if (!c.length) return null; let w: Run = { n: 0, net: 0 }, l: Run = { n: 0, net: 0 }, cur: Run = { n: 0, net: 0 }, sign = 0, eq = 0, peak = 0, dd = 0;
  for (const t of c) { const x = net(t), s = Math.sign(x); eq += x; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq); if (!s) continue; cur = s === sign ? { n: cur.n + 1, net: cur.net + x } : { n: 1, net: x }; sign = s; if (s > 0 && (cur.n > w.n || (cur.n === w.n && cur.net > w.net))) w = cur; if (s < 0 && (cur.n > l.n || (cur.n === l.n && cur.net < l.net))) l = cur; }
  const by = [...c].sort((a, b) => net(b) - net(a)); return { best: by[0], worst: by[by.length - 1], win: w, lose: l, dd, recover: dd > 0 ? eq / dd : null };
}
export type Side = { n: number; net: number; fee: number; rate: number | null; avg: number | null };
export function sides(ts: Trade[]): { buy: Side; sell: Side } { const f = (k: Trade["side"]): Side => { const c = closed(ts).filter((t) => t.side === k), v = c.map(net); return { n: c.length, net: sum(v), fee: sum(c.map(cost)), rate: c.length ? v.filter((x) => x > 0).length / c.length : null, avg: c.length ? sum(v) / c.length : null }; }; return { buy: f("buy"), sell: f("sell") }; }
export type Market = { sym: string; n: number; net: number; fee: number; rate: number; pf: number | null; line: number[] };
/** Every market with its running result over the same trades, the ones that moved the most money first; from the fourth on they are one row. */
export function markets(ts: Trade[], most = 3): Market[] {
  const c = closed(ts), m = new Map<string, Trade[]>(); for (const t of c) m.set(t.sym, [...(m.get(t.sym) ?? []), t]);
  const big = [...m].sort((a, b) => sum(b[1].map((t) => Math.abs(net(t)))) - sum(a[1].map((t) => Math.abs(net(t)))) || a[0].localeCompare(b[0])), top = big.length > most ? [...big.slice(0, most - 1), ["Többi", big.slice(most - 1).flatMap((x) => x[1])] as [string, Trade[]]] : big;
  return top.map(([sym, x]) => { const own = new Set(x), v = x.map(net), l = sum(v.filter((y) => y < 0)); let a = 0; return { sym, n: x.length, net: sum(v), fee: sum(x.map(cost)), rate: v.filter((y) => y > 0).length / x.length, pf: l < 0 ? sum(v.filter((y) => y > 0)) / -l : null, line: [0, ...c.map((t) => (own.has(t) ? (a += net(t)) : a))] }; });
}
/** How many times the account was open at once: the value of the open trades over the balance before the first one. Trades of a market whose value per lot is not known yet are left out. */
export function exposure(ts: Trade[], balance: number) {
  const ev: { t: number; s: string; d: number }[] = [], w = new Map<string, number | null>(); let skipped = 0;
  for (const t of ts) { if (!w.has(t.sym)) w.set(t.sym, worth(ts, t.sym)); const v = w.get(t.sym); if (!v) { skipped++; continue; } const d = (t.side === "buy" ? 1 : -1) * t.in * v * t.lots; ev.push({ t: ms(t.open), s: t.sym, d }); if (t.close) ev.push({ t: ms(t.close), s: t.sym, d: -d }); }
  ev.sort((a, b) => a.t - b.t || Math.abs(b.d) - Math.abs(a.d)); const at = new Map<string, number>(), line: { t: number; x: number }[] = [];
  for (const e of ev) { at.set(e.s, (at.get(e.s) ?? 0) + e.d); const x = sum([...at.values()].map(Math.abs)) / balance, l = line[line.length - 1]; if (l?.t === e.t) l.x = x; else line.push({ t: e.t, x: x < 1e-9 ? 0 : x }); }
  return { line, skipped, top: line.reduce<{ t: number; x: number } | null>((a, b) => (!a || b.x > a.x ? b : a), null) };
}
/** Distance from the best result so far, after every trade: never above zero. */
export function below(ts: Trade[]) { let eq = 0, peak = 0; return closed(ts).map((t) => { eq += net(t); peak = Math.max(peak, eq); return { t: t.close!, v: eq - peak }; }); }

export type Reach = { id: string; up: number; dn: number; got: number };
type M1 = { time: number; high: number; low: number };
/** How far each closed trade went for and against the trader while it was open, in money before costs. Only whole minutes inside the trade count, moved to the broker's price by the nearest fills: it is at least this much, never invented. A trade without a whole minute inside has none. */
export function reach(all: Trade[], bars: M1[], sym: string): Reach[] {
  const w = worth(all, sym), at = new Map(bars.map((b) => [b.time, b])), mine = closed(all).filter((t) => t.sym === sym && t.out != null); if (!w || !mine.length) return [];
  const f: { t: number; x: number }[] = []; for (const t of mine) for (const [iso, p] of [[t.open, t.in], [t.close!, t.out!]] as const) { const b = at.get(Math.floor(ms(iso) / 60e3) * 60); if (b) f.push({ t: ms(iso), x: p - (b.high + b.low) / 2 }); }
  if (f.length < 3) return [];
  const gap = (t: number) => { const n = [...f].sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t)).slice(0, 9).map((q) => q.x).sort((a, b) => a - b); return n[n.length >> 1]; }, out: Reach[] = [];
  for (const t of mine) {
    const a = Math.ceil(ms(t.open) / 60e3) * 60, z = Math.floor(ms(t.close!) / 60e3) * 60, y = t.side === "buy" ? 1 : -1, end = y * (t.out! - t.in); let up = Math.max(0, end), dn = Math.min(0, end), n = 0, miss = 0; const g = gap((ms(t.open) + ms(t.close!)) / 2);
    for (let k = a; k < z; k += 60) { const b = at.get(k); if (!b) { miss++; continue; } n++; up = Math.max(up, y * ((y > 0 ? b.high : b.low) + g - t.in)); dn = Math.min(dn, y * ((y > 0 ? b.low : b.high) + g - t.in)); }
    if (n && miss <= n / 10) out.push({ id: t.id, up: up * w * t.lots, dn: dn * w * t.lots, got: t.pnl ?? 0 });
  }
  return out;
}
/** What the ranges say together: the part of the best moment the winners kept, and the losers that had been ahead. */
export function kept(r: Reach[]) { const w = r.filter((x) => x.got > 0 && x.up > 0), l = r.filter((x) => x.got < 0), had = l.filter((x) => x.up >= -x.got * 0.5); return { wins: w.length, share: w.length ? sum(w.map((x) => x.got)) / sum(w.map((x) => x.up)) : null, left: sum(w.map((x) => x.up - x.got)), heat: w.length ? sum(w.map((x) => x.dn)) / w.length : null, losses: l.length, ahead: had.length, could: sum(had.map((x) => x.up)) }; }
/** The minutes to ask for: the time of the trades with a little around, close ones together. */
export function windows(ts: Trade[], join = 3600): [number, number][] { const v = closed(ts).map((t) => [ms(t.open) / 1000 - 120, ms(t.close!) / 1000 + 120] as [number, number]).sort((a, b) => a[0] - b[0]), out: [number, number][] = []; for (const x of v) { const l = out[out.length - 1]; if (l && x[0] - l[1] < join) l[1] = Math.max(l[1], x[1]); else out.push([...x]); } return out; }
