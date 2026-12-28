// Which kind of entry makes the money (Dec 28, Ádám: "find the setup that actually makes you money"). The trader marks why he got in; the sums come from the trades.
import * as J from "./naplo";

export const SETUPS = ["Áttörés", "Visszapattanás szintről", "Dupla alj vagy tető", "Trend folytatása", "Hamis kitörés", "Hír", "Megérzés"], MOST = 14, LONG = 32, JOIN = 300;
export const setupsOf = (s: J.Settings) => (s.setups?.length ? s.setups : SETUPS);
/** A name typed by hand: trimmed, not too long, not twice. null: cannot be added. */
export function added(list: string[], raw: string): string[] | null { const x = raw.replace(/\s+/g, " ").trim(); return !x || x.length > LONG || list.length >= MOST || list.some((y) => y.toLowerCase() === x.toLowerCase()) ? null : [...list, x]; }

export type Entry = { id: string; sym: string; side: J.Trade["side"]; lots: number; open: string; closed: boolean; end: string | null; net: number; ids: string[] };
/** One decision, however many clicks and however it was closed: fills of one market and side opened within five minutes of the first. Oldest first. */
export function entries(ts: J.Trade[]): Entry[] {
  const g: J.Trade[][] = []; for (const t of [...ts].sort((a, b) => a.open.localeCompare(b.open) || a.id.localeCompare(b.id))) { const q = g.find((x) => x[0].sym === t.sym && x[0].side === t.side && Date.parse(t.open) - Date.parse(x[0].open) <= JOIN * 1000); if (q) q.push(t); else g.push([t]); }
  return g.map((q) => { const closed = q.every((t) => t.close); return { id: q[0].id, sym: q[0].sym, side: q[0].side, lots: q.reduce((a, t) => a + t.lots, 0), open: q[0].open, closed, end: closed ? q.map((t) => t.close!).sort().pop()! : null, net: q.reduce((a, t) => a + J.net(t), 0), ids: q.map((t) => t.id) }; });
}
/** The mark of an entry; it is on each of its fills, one is enough. */
export const whyOf = (e: Entry, notes: Record<string, J.Note>) => e.ids.map((i) => notes[i]).find((n) => n?.why) ?? null;

export type Verdict = "keves" | "gyulik" | "hozza" | "viszi" | "nyitott";
export type Line = { k: string; n: number; wins: number; net: number; avg: number; late: number; verdict: Verdict; need: number | null };
/** keves: under 5; gyulik: under 20; after that the average has to be further from zero than twice its own uncertainty. need: about how many entries that would take if it goes on like this, null when it cannot be told or is hopelessly many. */
export function judge(v: number[]): { verdict: Verdict; need: number | null } {
  const n = v.length; if (n < J.NEED.some) return { verdict: "keves", need: null };
  const m = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), k = m ? Math.ceil((2 * sd / m) ** 2) : Infinity, need = Math.max(J.NEED.enough, k);
  if (n < J.NEED.enough) return { verdict: "gyulik", need: null };
  return n >= k ? { verdict: m > 0 ? "hozza" : "viszi", need: null } : { verdict: "nyitott", need: need <= 1000 ? need : null };
}
/** One line per kind of entry, the best first; closed and marked entries only. */
export function table(es: Entry[], notes: Record<string, J.Note>): { rows: Line[]; marked: number; all: number } {
  const c = es.filter((e) => e.closed), m = new Map<string, { e: Entry; late: boolean }[]>();
  for (const e of c) { const n = whyOf(e, notes); if (n?.why) m.set(n.why, [...(m.get(n.why) ?? []), { e, late: !!n.whyAt && n.whyAt > e.end! }]); }
  const rows = [...m].map(([k, x]) => { const v = x.map((y) => y.e.net), net = v.reduce((a, b) => a + b, 0); return { k, n: v.length, wins: v.filter((y) => y > 0).length, net, avg: net / v.length, late: x.filter((y) => y.late).length, ...judge(v) }; }).sort((a, b) => b.net - a.net);
  return { rows, marked: rows.reduce((a, r) => a + r.n, 0), all: c.length };
}
