// Theme watch (Jan 1, Ádám: "időben kiszűrni, hogy milyen részvényeket érdemes venni"): which US sector and theme funds are the strongest over six months, and the best known companies behind them.
// Measured first on 34 funds since 2006: holding the top three every month made 9.7 % a year against 10.5 % for the S&P 500 (research/2027-01-01/tema-momentum). So it says what to look at, never what to buy.
import { merge, parseFeed, type Item } from "./hirek";
export type Theme = { s: string; name: string; q: string; co: string[] };
/** co: well-known US-listed companies of the theme, chosen by hand; not the fund's holdings list. */
export const THEMES: Theme[] = [
  { s: "BUG", name: "Kiberbiztonság", q: "cybersecurity stocks", co: ["CRWD", "PANW", "FTNT", "ZS", "OKTA", "S"] },
  { s: "SMH", name: "Félvezetők", q: "semiconductor stocks", co: ["NVDA", "AVGO", "AMD", "TSM", "ASML", "MU"] },
  { s: "IGV", name: "Szoftver", q: "software stocks", co: ["MSFT", "ORCL", "CRM", "ADBE", "NOW", "PLTR"] },
  { s: "SKYY", name: "Felhő", q: "cloud computing stocks", co: ["AMZN", "MSFT", "GOOGL", "ORCL", "SNOW", "NET"] },
  { s: "BOTZ", name: "Robotika", q: "robotics stocks", co: ["ISRG", "ROK", "TER", "SYM", "CGNX"] },
  { s: "XLC", name: "Kommunikáció", q: "communication services stocks", co: ["META", "GOOGL", "NFLX", "DIS", "TMUS"] },
  { s: "XBI", name: "Biotechnológia", q: "biotech stocks", co: ["VRTX", "REGN", "GILD", "AMGN", "MRNA"] },
  { s: "XLV", name: "Egészségügy", q: "healthcare stocks", co: ["LLY", "JNJ", "UNH", "ABBV", "MRK"] },
  { s: "XLE", name: "Olaj és gáz", q: "oil stocks", co: ["XOM", "CVX", "COP", "SLB", "EOG"] },
  { s: "URA", name: "Uránium", q: "uranium stocks", co: ["CCJ", "UEC", "LEU", "NXE", "OKLO"] },
  { s: "TAN", name: "Napenergia", q: "solar stocks", co: ["FSLR", "ENPH", "NXT", "SEDG", "RUN"] },
  { s: "ICLN", name: "Tiszta energia", q: "clean energy stocks", co: ["FSLR", "BE", "ORA", "PLUG", "ENPH"] },
  { s: "XLU", name: "Áramszolgáltatók", q: "utility stocks", co: ["NEE", "CEG", "VST", "SO", "DUK"] },
  { s: "GDX", name: "Aranybányák", q: "gold mining stocks", co: ["NEM", "AEM", "B", "KGC", "GFI"] },
  { s: "SIL", name: "Ezüstbányák", q: "silver mining stocks", co: ["PAAS", "WPM", "HL", "CDE", "AG"] },
  { s: "COPX", name: "Rézbányák", q: "copper mining stocks", co: ["FCX", "SCCO", "TECK", "BHP", "HBM"] },
  { s: "LIT", name: "Lítium és akkumulátor", q: "lithium stocks", co: ["ALB", "SQM", "TSLA", "LAC", "ENS"] },
  { s: "ITA", name: "Hadiipar", q: "defense stocks", co: ["RTX", "LMT", "NOC", "GD", "GE"] },
  { s: "XLI", name: "Ipar", q: "industrial stocks", co: ["GE", "CAT", "HON", "UNP", "DE"] },
  { s: "XLF", name: "Pénzügy", q: "financial stocks", co: ["JPM", "V", "MA", "BAC", "GS"] },
  { s: "KRE", name: "Regionális bankok", q: "regional bank stocks", co: ["RF", "MTB", "HBAN", "CFG", "ZION"] },
  { s: "XHB", name: "Lakásépítők", q: "homebuilder stocks", co: ["DHI", "LEN", "PHM", "NVR", "TOL"] },
  { s: "XRT", name: "Kiskereskedelem", q: "retail stocks", co: ["WMT", "COST", "TGT", "TJX", "ROST"] },
  { s: "JETS", name: "Légitársaságok", q: "airline stocks", co: ["DAL", "UAL", "LUV", "AAL", "ALK"] },
  { s: "XLP", name: "Alapvető fogyasztás", q: "consumer staples stocks", co: ["PG", "KO", "PEP", "WMT", "COST"] },
  { s: "XLRE", name: "Ingatlan", q: "REIT stocks", co: ["PLD", "AMT", "EQIX", "WELL", "SPG"] },
];
export type Perf = { m1: number; m6: number; y1: number | null; high: number; up: boolean; px: number; day: string };
export type Co = { s: string; m1: number; m6: number; high: number };
export type Row = { s: string; name: string; rank: number; was: number | null; p: Perf; co: Co[]; news: { t: string; u: string; at: number; src: string }[] };
export type Temak = { at: number; day: string; spy: Perf; top: Row[]; rest: { s: string; name: string; m6: number }[]; failed: string[] };
const DAY = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
/** Returns in percent from daily closes, oldest first; null with less than half a year. */
export function perf(b: [number, number][]): Perf | null {
  const c = b.map((x) => x[1]), n = c.length - 1; if (n < 127) return null; const ch = (k: number) => (c[n] / c[n - k] - 1) * 100;
  return { m1: ch(21), m6: ch(126), y1: n >= 252 ? ch(252) : null, high: (c[n] / Math.max(...c.slice(-252)) - 1) * 100, up: c.length >= 200 && c[n] > c.slice(-200).reduce((a, x) => a + x, 0) / 200, px: c[n], day: DAY(b[n][0]) };
}
async function closes(s: string): Promise<[number, number][]> {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${s}?interval=1d&range=2y`, { headers: { "user-agent": "Mozilla/5.0" }, cache: "no-store", signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${s} ${r.status}`);
  const x = (await r.json()).chart?.result?.[0], a = x?.indicators?.adjclose?.[0]?.adjclose as (number | null)[] | undefined, t = x?.timestamp as number[] | undefined; if (!a || !t) throw new Error(`${s} empty`);
  return t.flatMap((v, i) => (a[i] && a[i]! > 0 ? [[v, a[i]!] as [number, number]] : []));
}
async function many(l: string[], failed: string[]): Promise<Map<string, [number, number][]>> {
  const m = new Map<string, [number, number][]>(); for (let i = 0; i < l.length; i += 6) await Promise.all(l.slice(i, i + 6).map((s) => closes(s).then((b) => { m.set(s, b); }).catch(() => { failed.push(s); }))); return m;
}
/** Place a month (21 sessions) ago, by the same six-month measure. */
export function ranks(m: Map<string, [number, number][]>, back = 0): string[] { return [...m].flatMap(([s, b]) => { const p = perf(back ? b.slice(0, -back) : b); return p ? [{ s, v: p.m6 }] : []; }).sort((a, b) => b.v - a.v).map((x) => x.s); }
/** Keeps a headline only when it is about the shares of the theme: one of the theme words and a market word. */
export const about = (title: string, q: string) => { const w = q.replace(/ stocks$/, "").split(" ")[0]; return new RegExp(`\\b${w}`, "i").test(title) && /\b(stocks?|shares?|ETFs?|trade|rally|sell-?off|index)\b/i.test(title); };
async function news(q: string): Promise<Item[]> { try { const r = await fetch(`https://news.google.com/rss/search?${new URLSearchParams({ q: `${q} when:1d`, hl: "en-US", gl: "US", ceid: "US:en" })}`, { signal: AbortSignal.timeout(10000) }); return r.ok ? merge([parseFeed(await r.text(), false, "piac")]).filter((x) => about(x.title, q)).slice(0, 3) : []; } catch { return []; } }
export async function readThemes(now: number, N = 5): Promise<Temak> {
  const failed: string[] = [], m = await many(["SPY", ...THEMES.map((t) => t.s)], failed), spy = perf(m.get("SPY") ?? []); m.delete("SPY"); if (!spy || m.size < 20) throw new Error(`yahoo: ${failed.length} failed`);
  const r = ranks(m), old = ranks(m, 21), by = new Map(THEMES.map((t) => [t.s, t])), best = r.slice(0, N), st = await many([...new Set(best.flatMap((s) => by.get(s)!.co))], failed);
  const top = await Promise.all(best.map(async (s, i): Promise<Row> => { const t = by.get(s)!; return { s, name: t.name, rank: i + 1, was: old.includes(s) ? old.indexOf(s) + 1 : null, p: perf(m.get(s)!)!,
    co: t.co.flatMap((c) => { const p = perf(st.get(c) ?? []); return p ? [{ s: c, m1: p.m1, m6: p.m6, high: p.high }] : []; }).sort((a, b) => b.m6 - a.m6), news: (await news(t.q)).map((x) => ({ t: x.title.slice(0, 160), u: x.url, at: x.at, src: x.source })) }; }));
  return { at: now, day: spy.day, spy, top, rest: r.slice(N).map((s) => ({ s, name: by.get(s)!.name, m6: perf(m.get(s)!)!.m6 })), failed };
}
const pc = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(0)}%`;
/** The monthly message: the three strongest themes, which of them is new among the three, and what the long test said. */
export function themesText(t: Temak): string {
  return `<b>Témafigyelő · a három legerősebb részvénytéma</b>\n${t.top.slice(0, 3).map((x) => `${x.rank}. <b>${x.name}</b> ${pc(x.p.m6)} fél év alatt${x.was == null || x.was > 3 ? " · ÚJ az első háromban" : ""}\n${x.co.slice(0, 4).map((c) => `${c.s} ${pc(c.m6)}`).join(", ")}`).join("\n")}\nS&amp;P 500: ${pc(t.spy.m6)}\n\nMit érdemes megnézni, nem vételi jel: a legerősebb három téma havi követése 20 év alatt nem verte meg a piacot. Nem befektetési tanács.`;
}
