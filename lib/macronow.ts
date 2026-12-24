// Rates, inflation and the dollar as the AI analyst sees them before a decision (Dec 24, Ádám). Official numbers from the US Treasury, the New York Fed and the BLS, no news text.
// Measured first: research/2026-12-24/gold-macro. Gold moves against real yields and the dollar on the same day, but neither said anything about the next day or made our gold trades better, so this is context and never a filter.
import { MACRO } from "./macro";
import type { Bar } from "./market";

export type Point = { d: string; v: number };
/** Column of a Treasury year file ("12/23/2026,2.69,..."), oldest first. */
export function parseTreasury(csv: string, col: string): Point[] {
  const l = csv.trim().split("\n").map((x) => x.trim().split(",")), i = (l[0] ?? []).findIndex((h) => h.replace(/"/g, "").trim().toLowerCase() === col.toLowerCase()); if (i < 1) return [];
  return l.slice(1).filter((x) => /^\d\d\/\d\d\/\d{4}$/.test(x[0]) && x[i] && Number.isFinite(+x[i])).map((x) => ({ d: `${x[0].slice(6)}-${x[0].slice(0, 2)}-${x[0].slice(3, 5)}`, v: +x[i] })).sort((a, b) => a.d.localeCompare(b.d));
}
export type Series = Partial<Record<"real" | "breakeven" | "two" | "fed" | "cpi", Point[]>>;
/** US consumer prices, not seasonally adjusted (BLS), as published up to Dec 24, 2026. Used while the BLS service does not answer; macroView drops them once they are too old. */
const CPI: Point[] = ([["2025-06-01",322.561],["2025-07-01",323.048],["2025-08-01",323.976],["2025-09-01",324.800],["2025-11-01",324.122],["2025-12-01",324.054],["2026-01-01",325.252],["2026-02-01",326.785],["2026-03-01",330.213],["2026-04-01",333.020],["2026-05-01",335.123],["2026-06-01",333.952],["2026-07-01",333.918],["2026-08-01",334.980],["2026-09-01",336.940],["2026-10-01",337.511],["2026-11-01",336.040]] as [string, number][]).map(([d, v]) => ({ d, v }));
let kept: { at: number; s: Series } | null = null;
const get = async (u: string) => { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(String(r.status)); return r.text(); };
/** Official sources, asked again every hour: US Treasury (yields), New York Fed (Fed rate), BLS (prices). A source that fails is left out. */
export async function macroSeries(): Promise<Series> {
  if (kept && Date.now() - kept.at < 3600e3) return kept.s;
  const y = new Date().getUTCFullYear(), s: Series = {}, year = (t: string, n: number) => get(`https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${n}/all?type=${t}&field_tdr_date_value=${n}&page&_format=csv`), none = () => "";
  const early = new Date().getUTCMonth() < 2, two = async (t: string) => Promise.all([early ? year(t, y - 1).catch(none) : "", year(t, y).catch(none)]);   // the change over 20 days needs last year's file in January and February
  const [real, nom, fed, cpi] = await Promise.all([two("daily_treasury_real_yield_curve"), two("daily_treasury_yield_curve"), get("https://markets.newyorkfed.org/api/rates/unsecured/effr/last/250.json").catch(none), get("https://api.bls.gov/publicAPI/v1/timeseries/data/CUUR0000SA0").catch(none)]);
  const col = (f: string[], c: string) => f.flatMap((x) => parseTreasury(x, c)), R = col(real, "10 YR"), N = new Map(col(nom, "10 Yr").map((p) => [p.d, p.v])), T = col(nom, "2 Yr");
  if (R.length) s.real = R; if (T.length) s.two = T; const B = R.filter((p) => N.has(p.d)).map((p) => ({ d: p.d, v: +(N.get(p.d)! - p.v).toFixed(2) })); if (B.length) s.breakeven = B;
  try { const f = (JSON.parse(fed) as { refRates: { effectiveDate: string; targetRateTo: number }[] }).refRates.map((x) => ({ d: x.effectiveDate, v: Number(x.targetRateTo) })).filter((x) => x.v > 0).sort((a, b) => a.d.localeCompare(b.d)); if (f.length) s.fed = f; } catch { /* left out */ }
  s.cpi = CPI; try { const b = (JSON.parse(cpi) as { Results: { series: { data: { year: string; period: string; value: string }[] }[] } }).Results.series[0].data.filter((x) => /^M(0\d|1[0-2])$/.test(x.period) && +x.value > 0).map((x) => ({ d: `${x.year}-${x.period.slice(1)}-01`, v: +x.value })).sort((a, c) => a.d.localeCompare(c.d)); if (b.length > 13) s.cpi = b; } catch { /* the stored months stand */ }
  if (s.real && s.two && s.fed) kept = { at: Date.now(), s };
  return s;
}
const ch = (p: Point[], n: number) => (p.length > n ? p[p.length - 1].v - p[p.length - 1 - n].v : null), r2 = (x: number | null) => (x == null ? null : +x.toFixed(2)), old = (d: string, now: number) => (now - Date.parse(d)) / 864e5;
/** What the analyst reads. Stale series (over 12 days, inflation 80) are left out rather than shown as current. */
export function macroView(s: Series, now: number, eur?: Bar[], eurDay?: Bar[]) {
  const lvl = (k: "real" | "breakeven" | "two") => { const p = s[k]; if (!p?.length || old(p[p.length - 1].d, now) > 12) return null; return { percent: p[p.length - 1].v, as_of: p[p.length - 1].d, change_5_days: r2(ch(p, 5)), change_20_days: r2(ch(p, 20)) }; };
  const f = s.fed, c = s.cpi, L = c?.at(-1), y = L && c!.find((x) => x.d === `${+L.d.slice(0, 4) - 1}${L.d.slice(4)}`), P = c?.at(-2), py = P && c!.find((x) => x.d === `${+P.d.slice(0, 4) - 1}${P.d.slice(4)}`), fNow = f?.at(-1), fWas = fNow && [...f!].reverse().find((x) => x.v !== fNow.v);
  const D = eurDay?.at(-1), D20 = eurDay && eurDay.length > 20 ? eurDay[eurDay.length - 21] : null, e = eur?.at(-1), e4 = eur && eur.length > 16 ? eur[eur.length - 17] : null;
  return {
    real_10y_yield: lvl("real"), expected_inflation_10y: lvl("breakeven"), us_2y_yield: lvl("two"),
    dollar_vs_euro_20_days_pct: D && D20 ? r2((D20.close / D.close - 1) * 100) : null,
    dollar_vs_euro_last_4_hours_pct: e && e4 ? r2((e4.close / e.close - 1) * 100) : null,
    fed_rate_upper: fNow && old(fNow.d, now) <= 12 ? { percent: fNow.v, last_step: fWas ? r2(fNow.v - fWas.v) : null } : null,
    us_inflation_12m: L && y && old(L.d, now) <= 80 ? { percent: r2((L.v / y.v - 1) * 100), month: L.d.slice(0, 7), month_before: P && py ? r2((P.v / py.v - 1) * 100) : null } : null,
    next_big_releases_utc: MACRO.filter((x) => x.impact === "magas" && Date.parse(x.at) > now && (x.hits.includes("*") || x.hits.includes("GOLD"))).slice(0, 3).map((x) => ({ name: x.name, at: x.at })),
  };
}
/** Goes with the numbers every time, so they are not given more weight than they earned. */
export const MACRO_NOTE = "What we measured on 4,374 backtested gold trades of these rules since 2015: on the same day gold tends to move against the real yield and the dollar (correlation about -0.3 to -0.4), but the change of one day said nothing about the next. Trades that agreed with the 20-day direction of the real yield and the dollar were not better than trades against it. So use this to explain the background and to name it as an argument for or against, but never skip or halve because of it alone. The daily values are one or more days old. A null means unknown: do not guess it.";
