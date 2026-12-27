// Price lines of the day on the journal chart (Dec 27, Ádám, after the lines seen in Dovy's videos): the New York opening price, the price at the time of the US morning releases, and the highs and lows of Asia and London.
// Measured by us: a trade back to the opening or the news price did not earn anything by itself (research/2026-12-27/dovy-egyensuly, dovy-hir-tamasz). They are lines to look at, not signals.
import type { Bar } from "./market";
import { marketOpen, nyOffset } from "./hours";

export type Line = { k: "n" | "h" | "q"; price: number; title: string };
const DAY = ["vas.", "hétf.", "kedd", "szer.", "csüt.", "pént.", "szomb."];
/** b: 15-minute candles, oldest first, about five days of them. Only days on which the New York stock exchange opens, and sessions in which gold trades, count. */
export function dayLines(b: Bar[], now: number): Line[] {
  const ny = (t: number) => { const d = new Date((t + nyOffset(t) * 3600) * 1000); return { m: d.getUTCHours() * 60 + d.getUTCMinutes(), day: Math.floor((t + nyOffset(t) * 3600) / 86400) }; }, out: Line[] = [], here = (t: number) => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "Europe/Budapest" });
  const when = (t: number) => (here(t) === here(now) ? "" : `, ${DAY[new Date(`${here(t)}T12:00:00Z`).getUTCDay()]}`), last = (min: number) => [...b].reverse().find((x) => ny(x.time).m === min && marketOpen("s:NVDA", x.time + (570 - min) * 60));
  const o = last(570), h = last(510); if (o) out.push({ k: "n", price: o.open, title: `NY nyitás${when(o.time)}` }); if (h) out.push({ k: "h", price: h.open, title: `hír ideje${when(h.time)}` });
  for (const [name, from, to] of [["Ázsia", 1200, 1440], ["London", 120, 300]] as const) {
    const w = b.filter((x) => { const q = ny(x.time); return q.m >= from && q.m < to && marketOpen("GOLD", x.time); }), z = w[w.length - 1]; if (!z) continue; const s = w.filter((x) => ny(x.time).day === ny(z.time).day);
    out.push({ k: "q", price: Math.max(...s.map((x) => x.high)), title: `${name} csúcs${when(z.time)}` }, { k: "q", price: Math.min(...s.map((x) => x.low)), title: `${name} mély${when(z.time)}` });
  }
  return out;
}
/** Market buyers minus market sellers, added up from the first candle. Needs the exchange's own split; null all along where there is none (some feeds fill in exactly half of the volume instead). */
export function cvd(b: Bar[]): (number | null)[] { if (!b.length || b.some((x) => x.buy == null || !Number.isFinite(x.buy)) || b.every((x) => Math.abs(2 * x.buy! - x.volume) < 1e-9 * (x.volume || 1))) return b.map(() => null); let a = 0; return b.map((x) => (a += 2 * x.buy! - x.volume)); }
