// Gamma levels of Bitcoin from Deribit's option book summary (Jan 1, Ádám sent a GEX advert for the Nasdaq; for Bitcoin the data is free).
// Usual convention: dealers are long the calls and short the puts. It cannot be checked, so the levels are information, never a signal.
export type Opt = { k: number; e: number; iv: number; oi: number; c: 1 | -1 };
export type Gamma = { at: number; px: number; gex: number; zero: number | null; call: number[]; put: number[]; n: number };
type Raw = { instrument_name: string; open_interest: number | null; mark_iv: number | null; estimated_delivery_price?: number | null; creation_timestamp?: number };
const MON = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" "), YEAR = 31557600;
/** "BTC-29JAN27-90000-C" → strike, expiry (8:00 UTC), side; null for anything else. */
export function parseName(name: string): { k: number; e: number; c: 1 | -1 } | null {
  const m = /^BTC-(\d{1,2})([A-Z]{3})(\d{2})-(\d+)-([CP])$/.exec(name), mo = m ? MON.indexOf(m[2]) : -1; if (!m || mo < 0) return null;
  return { k: +m[4], e: Date.UTC(2000 + +m[3], mo, +m[1], 8) / 1000, c: m[5] === "C" ? 1 : -1 };
}
export function options(rows: Raw[], at: number): Opt[] {
  return rows.flatMap((r) => { const p = parseName(r.instrument_name), oi = Number(r.open_interest), iv = Number(r.mark_iv) / 100; return p && p.e > at && oi > 0 && iv > 0 ? [{ ...p, oi, iv }] : []; });
}
/** Dollars dealers trade for a 1 % move, for one option at price s. */
const one = (o: Opt, s: number, at: number) => { const t = (o.e - at) / YEAR, v = o.iv * Math.sqrt(t), d = (Math.log(s / o.k) + (o.iv * o.iv * t) / 2) / v; return (o.c * o.oi * Math.exp((-d * d) / 2) * s * 0.01) / (Math.sqrt(2 * Math.PI) * v); };
export const gexAt = (o: Opt[], s: number, at: number) => o.reduce((a, x) => a + one(x, s, at), 0);
export function gammaOf(o: Opt[], px: number, at: number): Gamma {
  let zero: number | null = null, was: [number, number] | null = null;
  for (let i = 0; i <= 140; i++) { const s = px * (0.65 + i * 0.005), v = gexAt(o, s, at); if (was && was[1] * v < 0) { const z = was[0] + ((s - was[0]) * -was[1]) / (v - was[1]); if (zero == null || Math.abs(z - px) < Math.abs(zero - px)) zero = z; } was = [s, v]; }
  const by = new Map<number, number>(); for (const x of o) by.set(x.k, (by.get(x.k) ?? 0) + one(x, px, at));
  const l = [...by].sort((a, b) => b[1] - a[1]), up = l.filter((x) => x[1] > 0).slice(0, 3).map((x) => x[0]), dn = l.filter((x) => x[1] < 0).slice(-3).reverse().map((x) => x[0]);
  return { at, px, gex: gexAt(o, px, at), zero, call: up, put: dn, n: o.length };
}
/** One snapshot: the levels, and the raw book in short rows [strike, expiry, side, open interest, IV %] for the later measurement. */
export async function snapshot(): Promise<{ g: Gamma; raw: number[][] }> {
  const r = await fetch("https://www.deribit.com/api/v2/public/get_book_summary_by_currency?currency=BTC&kind=option", { cache: "no-store", signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`deribit ${r.status}`);
  const rows = ((await r.json()) as { result?: Raw[] }).result ?? [], px = Number(rows.find((x) => Number(x.estimated_delivery_price) > 0)?.estimated_delivery_price), at = Math.floor((rows[0]?.creation_timestamp ?? 0) / 1000), o = options(rows, at);
  if (!(px > 0) || !at || o.length < 200) throw new Error(`deribit: thin answer (${o.length})`);
  return { g: gammaOf(o, px, at), raw: o.map((x) => [x.k, x.e, x.c, x.oi, Math.round(x.iv * 10000) / 100]) };
}
