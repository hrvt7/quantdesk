// Rates, inflation and the dollar as the AI analyst sees them before a decision (Dec 24, Ádám). Official daily series from FRED (St. Louis Fed), numbers only, no news text.
// Measured first: research/2026-12-24/gold-macro. Gold moves against real yields and the dollar on the same day, but neither said anything about the next day or made our gold trades better, so this is context and never a filter.
import { MACRO } from "./macro";
import type { Bar } from "./market";

export type Point = { d: string; v: number };
export const parseFred = (csv: string): Point[] => csv.trim().split("\n").slice(1).map((l) => l.trim().split(",")).filter((x) => /^\d{4}-\d\d-\d\d$/.test(x[0]) && x[1] && x[1] !== "." && Number.isFinite(+x[1])).map((x) => ({ d: x[0], v: +x[1] }));
const IDS = { real: "DFII10", breakeven: "T10YIE", two: "DGS2", dollar: "DTWEXBGS", fed: "DFEDTARU", cpi: "CPIAUCNS" } as const;
export type Series = Partial<Record<keyof typeof IDS, Point[]>>;
let kept: { at: number; s: Series } | null = null;
/** The last 14 months of every series, asked again every hour. A source that fails is left out. */
export async function macroSeries(): Promise<Series> {
  if (kept && Date.now() - kept.at < 3600e3) return kept.s;
  const from = new Date(Date.now() - 430 * 864e5).toISOString().slice(0, 10), s: Series = {};
  await Promise.all((Object.keys(IDS) as (keyof typeof IDS)[]).map(async (k) => { try { const r = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${IDS[k]}&cosd=${from}`, { cache: "no-store", signal: AbortSignal.timeout(8000) }); const p = r.ok ? parseFred(await r.text()) : []; if (p.length) s[k] = p; } catch { /* left out */ } }));
  if (Object.keys(s).length === Object.keys(IDS).length) kept = { at: Date.now(), s };
  return s;
}
const ch = (p: Point[], n: number) => (p.length > n ? p[p.length - 1].v - p[p.length - 1 - n].v : null), r2 = (x: number | null) => (x == null ? null : +x.toFixed(2)), old = (d: string, now: number) => (now - Date.parse(d)) / 864e5;
/** What the analyst reads. Stale series (over 12 days, inflation 80) are left out rather than shown as current. */
export function macroView(s: Series, now: number, eur?: Bar[]) {
  const lvl = (k: "real" | "breakeven" | "two") => { const p = s[k]; if (!p?.length || old(p[p.length - 1].d, now) > 12) return null; return { percent: p[p.length - 1].v, as_of: p[p.length - 1].d, change_5_days: r2(ch(p, 5)), change_20_days: r2(ch(p, 20)) }; };
  const d = s.dollar, f = s.fed, c = s.cpi, L = c?.at(-1), y = L && c!.find((x) => x.d === `${+L.d.slice(0, 4) - 1}${L.d.slice(4)}`), P = c?.at(-2), py = P && c!.find((x) => x.d === `${+P.d.slice(0, 4) - 1}${P.d.slice(4)}`), fNow = f?.at(-1), fWas = fNow && [...f!].reverse().find((x) => x.v !== fNow.v);
  const e = eur?.at(-1), e4 = eur && eur.length > 16 ? eur[eur.length - 17] : null;
  return {
    real_10y_yield: lvl("real"), expected_inflation_10y: lvl("breakeven"), us_2y_yield: lvl("two"),
    dollar_index_broad: d?.length && old(d[d.length - 1].d, now) <= 16 ? { as_of: d[d.length - 1].d, change_20_days_pct: d.length > 20 ? r2((d[d.length - 1].v / d[d.length - 21].v - 1) * 100) : null } : null,
    dollar_vs_euro_last_4_hours_pct: e && e4 ? r2((e4.close / e.close - 1) * 100) : null,
    fed_rate_upper: fNow && old(fNow.d, now) <= 12 ? { percent: fNow.v, last_step: fWas ? r2(fNow.v - fWas.v) : null } : null,
    us_inflation_12m: L && y && old(L.d, now) <= 80 ? { percent: r2((L.v / y.v - 1) * 100), month: L.d.slice(0, 7), month_before: P && py ? r2((P.v / py.v - 1) * 100) : null } : null,
    next_big_releases_utc: MACRO.filter((x) => x.impact === "magas" && Date.parse(x.at) > now && (x.hits.includes("*") || x.hits.includes("GOLD"))).slice(0, 3).map((x) => ({ name: x.name, at: x.at })),
  };
}
/** Goes with the numbers every time, so they are not given more weight than they earned. */
export const MACRO_NOTE = "What we measured on 4,374 backtested gold trades of these rules since 2015: on the same day gold tends to move against the real yield and the dollar (correlation about -0.3 to -0.4), but the change of one day said nothing about the next. Trades that agreed with the 20-day direction of the real yield and the dollar were not better than trades against it. So use this to explain the background and to name it as an argument for or against, but never skip or halve because of it alone. The daily values are one or more days old. A null means unknown: do not guess it.";
