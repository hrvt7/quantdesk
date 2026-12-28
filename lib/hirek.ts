// News next to the chart, for the market being looked at (Dec 28, Ádám: "a jobb oldalon legyenek a hírek… ha az arany, akkor az arannyal kapcsolatos hírek", "mindent figyeljen").
// Three feeds: the market's own, world events that move markets (war, sanctions, talks) and central banks with the big data releases. Headlines only, from known newsrooms, no AI, no paid service.
// Not connected to the live stream: news stays off there. Google News feeds are for personal use: replace the source before the journal is sold.
export type Feed = "piac" | "vilag" | "makro";
export type Item = { at: number; source: string; title: string; url: string; hu: boolean; feed: Feed };
export type Kind = "tamadas" | "kilatas" | "targyalas" | "szankcio" | "jegybank" | "adat" | "piac";
export const KINDS: Record<Kind, { label: string; loud: string | null }> = {
  tamadas: { label: "Támadás, háború", loud: "Új támadásról írnak" }, kilatas: { label: "Jöhet még", loud: null }, targyalas: { label: "Tárgyalás", loud: "Tárgyalásról írnak" },
  szankcio: { label: "Szankció, vám", loud: null }, jegybank: { label: "Jegybank, kamat", loud: null }, adat: { label: "Adat", loud: null }, piac: { label: "Piac", loud: null },
};
export const SHARED: { q: string; hl: string; gl: string; ceid: string; hu: boolean; feed: Feed }[] = [
  { q: "(strike OR attack OR war OR sanctions OR ceasefire OR tariffs) when:12h", hl: "en-US", gl: "US", ceid: "US:en", hu: false, feed: "vilag" },
  { q: '(Fed OR ECB OR inflation OR "interest rates" OR payrolls) when:1d', hl: "en-US", gl: "US", ceid: "US:en", hu: false, feed: "makro" },
];
const OWN: Record<string, [string, string]> = { GOLD: ["gold price", "arany árfolyam"], SILVER: ["silver price", "ezüst árfolyam"], BTC: ["bitcoin", "bitcoin"], ETH: ["ethereum", "ethereum"], EURUSD: ["euro dollar EUR/USD", "euró dollár árfolyam"] };
/** What to ask for one market. kind: what sort of market it is, when it is not one of the named ones. */
export function ownQueries(key: string, label: string, kind: "reszveny" | "index" | "deviza" | "kripto"): [string, string] {
  const [en, hu] = OWN[key] ?? (kind === "reszveny" ? [`${label} stock`, `${label} részvény`] : kind === "index" ? [`${label.replace(/ alap$/, "")} stocks`, `${label.replace(/ alap$/, "")} tőzsde`] : kind === "deviza" ? [`${label} exchange rate`, `${label} árfolyam`] : [`${label} crypto`, `${label} kripto`]);
  return [`${en} when:1d`, `${hu} when:1d`];
}
const SOURCES = ["Reuters", "AP News", "Associated Press", "AFP.com", "Bloomberg", "Bloomberg.com", "CNBC", "BBC", "NBC News", "CBS News", "ABC News", "CNN", "NPR", "PBS", "Al Jazeera", "The Guardian", "The New York Times", "WSJ", "Financial Times", "The Washington Post", "Axios", "Politico", "DW.com", "France 24", "Sky News", "Fox News", "The Hill",
  "Yahoo Finance", "MarketWatch", "Barron's", "Investing.com", "Kitco", "Mining.com", "CoinDesk", "Cointelegraph", "The Block", "Decrypt", "FXStreet", "Forbes", "Fortune", "Business Insider", "The Economist",
  "Portfolio.hu", "Telex", "Index.hu", "hvg.hu", "24.hu", "444", "Infostart", "Euronews.com", "Világgazdaság", "ATV.hu", "Privátbankár.hu", "Pénzcentrum", "Forbes Magyarország", "Economx", "Napi.hu", "G7.hu"];
const KNOWN = new Set(SOURCES.map((s) => s.toLowerCase()));
const plain = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&(lt|gt|quot|apos|#39|#x27|nbsp);/g, (_, e) => ({ lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", "#x27": "'", nbsp: " " })[e as string]!).replace(/&amp;/g, "&").trim();
/** Reads one RSS answer; unknown newsrooms, old or broken rows and unsafe links are dropped. */
export function parseFeed(xml: string, hu: boolean, feed: Feed, now = Date.now()): Item[] {
  const out: Item[] = [];
  for (const [, x] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const f = (t: string) => plain(x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`))?.[1] ?? ""), source = f("source").replace(/^\|\s*/, ""), at = Date.parse(f("pubDate")), url = f("link");
    let title = f("title"); for (const tail of [` - ${f("source")}`, ` - ${source}`, ` | ${source}`]) if (title.endsWith(tail)) title = title.slice(0, -tail.length).trim();
    if (!title || !KNOWN.has(source.toLowerCase()) || !(at > now - 864e5 && at < now + 6e5) || !url.startsWith("https://news.google.com/")) continue;
    out.push({ at, source, title, url, hu, feed });
  }
  return out;
}
/** Newest first, the same headline once; a headline of the market's own feed wins over the same one from a shared feed. */
export function merge(lists: Item[][], max = 120): Item[] { const seen = new Set<string>(); return lists.flat().sort((a, b) => b.at - a.at || (a.feed === "piac" ? -1 : 1)).filter((x) => { const k = x.title.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, max); }
const MAYBE = /\b(no|not|never|denies|if|could|may|might|would|will|warns?|warned|threat(en)?s?|vows?|fears?|what|how|why|did|can)\b|\?|(^|[^\p{L}])(nem|sem|ha|lehet|jöhet|figyelmeztet\w*|megfenyeget\w*|fenyeget\w*|miért|mi lesz)(?![\p{L}])/iu;
const RULES: [Kind, RegExp, boolean][] = [
  ["tamadas", /\b(launch(es|ed)?|carr(y|ies|ied) out|fires?|fired)\b[^.]*\b(strikes?|attacks?|missiles?|drones?)\b|\b(strikes|attacks|bombs|invades|shells)\s(on\s)?[A-Z][a-z]+|\b(second|new|fresh|another|more|further)\b[^.]*\b(strikes?|attacks?|wave)\b|\b(retaliates|retaliated|strikes back|hits back|shot down)\b|([Mm]ásodik|[Úú]jabb) (csapás|támadás|hullám)|(csapást mért|megtámadt\w*|megtámadták|visszavág\w*|rakétát lőtt)/u, true],
  ["targyalas", /\b(ceasefire|cease-fire|truce|talks|negotiat\w*|peace deal)\b|tűzszün|tárgyal|megállapod|fegyverszün/iu, false],
  ["kilatas", /not (finished|the end|over)|all the way|phase (1|one)|first phase|\bcrippling\b|locked and loaded|első fázis|végsőkig|\b(warns?|threatens?|could|may|vows?)\b[^.]*\b(strikes?|attacks?|war|retaliat\w+)\b/iu, false],
  ["szankcio", /\b(sanctions?|tariffs?|embargo|blockade)\b|szankció|vámok|vámot|blokád/iu, false],
  ["jegybank", /\b(Fed|FOMC|ECB|BoJ|Powell|Lagarde)\b|\b(rate (cut|hike)s?|interest rates?|central bank)\b|kamatdönt|kamatemel|kamatcsökk|jegybank|EKB/u, false],
  ["adat", /\b(inflation|CPI|PCE|payrolls|jobs report|GDP|unemployment|jobless)\b|infláció|munkaerőpiac|GDP-adat/u, false],
  ["piac", /\b(gold|dollar|stocks|oil prices?|markets?|bitcoin|yields?)\b|(^|[^\p{L}])(arany(at|ár\w*)?|dollár\w*|tőzsd\w*|piaci|olajár\w*)(?![\p{L}])/iu, false],
];
/** What a headline is about, by fixed words. A headline that only wonders or warns is not an attack. Whatever the market's own feed brings counts at least as market news. */
export const kindOf = (t: string, feed: Feed = "vilag"): Kind | null => RULES.find(([, re, sure]) => re.test(t) && !(sure && MAYBE.test(t)))?.[0] ?? (feed === "piac" ? "piac" : null);
export const ALERT = { sources: 2, within: 45 * 6e4, quiet: 3 * 36e5 } as const;
/** A turn in the news: at least two newsrooms write of it within 45 minutes and nobody did in the three hours before. Returns the moment the second one came. */
export function turns(items: Item[]): { kind: Kind; at: number; sources: string[] }[] {
  const out: { kind: Kind; at: number; sources: string[] }[] = [];
  for (const kind of Object.keys(KINDS) as Kind[]) {
    if (!KINDS[kind].loud) continue; const l = items.filter((x) => kindOf(x.title, x.feed) === kind).sort((a, b) => a.at - b.at); let first = 0, told = false, src: string[] = [], prev = -Infinity;
    for (const x of l) { if (x.at - prev > ALERT.quiet) { first = x.at; told = false; src = []; } prev = x.at; if (told || x.at - first > ALERT.within) continue; if (!src.includes(x.source)) src.push(x.source); if (src.length >= ALERT.sources) { told = true; out.push({ kind, at: x.at, sources: [...src] }); } }
  }
  return out.sort((a, b) => b.at - a.at);
}
/** How far the price went in the quarter hour after a moment; null while it is not over or there is no candle. */
export function after(b: { time: number; open: number; close: number }[], at: number, now = Date.now()): number | null {
  const from = Math.floor(at / 3e5) * 300, to = from + 900; if (now / 1000 < to) return null;
  const a = b.find((x) => x.time === from), z = b.find((x) => x.time === to - 300); return a && z ? z.close - a.open : null;
}
