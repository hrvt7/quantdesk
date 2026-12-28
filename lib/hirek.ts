// News feed for a running story (Dec 28, Ádám: "Ezt a hírfolyamot követni kell mindenképp"). Headlines only, from known newsrooms, no AI and no paid service.
// Not connected to the live stream: news stays off there. Google News feeds are for personal use: replace the source before the journal is sold.
export type Item = { at: number; source: string; title: string; url: string; hu: boolean };
export type Kind = "csapas" | "valasz" | "targyalas" | "nagyhatalom" | "kilatas" | "piac";
export const KINDS: Record<Kind, { label: string; loud: string | null }> = {
  csapas: { label: "Új csapás", loud: "Új csapásról írnak" }, valasz: { label: "Kubai válasz", loud: "Kubai válaszlépésről írnak" },
  targyalas: { label: "Tárgyalás", loud: "Tárgyalásról írnak" }, nagyhatalom: { label: "Kína, Oroszország", loud: null },
  kilatas: { label: "Jöhet még csapás", loud: null }, piac: { label: "Piac", loud: null },
};
export const TOPIC = { name: "Kuba", en: "(cuba OR havana) (strike OR attack OR retaliation OR troops OR ceasefire) when:1d", hu: "kuba (csapás OR támadás OR válasz OR tárgyalás) when:1d", about: /cuba|havana|kub[aá]|havann/i };
const SOURCES = ["Reuters", "AP News", "Associated Press", "AFP.com", "Bloomberg", "Bloomberg.com", "CNBC", "BBC", "NBC News", "CBS News", "ABC News", "CNN", "NPR", "PBS", "Al Jazeera", "The Guardian", "The New York Times", "WSJ", "Financial Times", "The Washington Post", "Axios", "Politico", "DW.com", "France 24", "Sky News", "Fox News", "The Hill",
  "Portfolio.hu", "Telex", "Index.hu", "hvg.hu", "24.hu", "444", "Infostart", "Euronews.com", "Világgazdaság", "ATV.hu", "Privátbankár.hu"];
const KNOWN = new Set(SOURCES.map((s) => s.toLowerCase()));
const plain = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&(lt|gt|quot|apos|#39|#x27|nbsp);/g, (_, e) => ({ lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", "#x27": "'", nbsp: " " })[e as string]!).replace(/&amp;/g, "&").trim();
/** Reads one RSS answer; unknown newsrooms, other subjects and broken rows are dropped. */
export function parseFeed(xml: string, hu: boolean, now = Date.now()): Item[] {
  const out: Item[] = [];
  for (const [, x] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const f = (t: string) => plain(x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`))?.[1] ?? ""), source = f("source").replace(/^\|\s*/, ""), at = Date.parse(f("pubDate")), url = f("link");
    let title = f("title"); for (const tail of [` - ${f("source")}`, ` - ${source}`, ` | ${source}`]) if (title.endsWith(tail)) title = title.slice(0, -tail.length).trim();
    if (!title || !KNOWN.has(source.toLowerCase()) || !TOPIC.about.test(title) || !(at > now - 864e5 && at < now + 6e5) || !url.startsWith("https://news.google.com/")) continue;
    out.push({ at, source, title, url, hu });
  }
  return out;
}
/** Newest first, the same headline once. */
export function merge(lists: Item[][], max = 120): Item[] { const seen = new Set<string>(); return lists.flat().sort((a, b) => b.at - a.at).filter((x) => { const k = x.title.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, max); }
const MAYBE = /\b(no|not|never|denies|if|could|may|might|would|will|warns?|warned|threat(en)?s?|vows?|fears?|what|how|why|did|can)\b|\?|(^|[^\p{L}])(nem|sem|ha|lehet|jöhet|figyelmeztet\w*|megfenyeget\w*|fenyeget\w*|miért|mi lesz)(?![\p{L}])/iu;
const RULES: [Kind, RegExp, boolean][] = [
  ["valasz", /\bcuba(n)?\b[^.]*\b(cuts?|severs?|breaks?|expels?)\b[^.]*\b(ties|relations|diplomats?)\b|kub[aá]\w*[^.]*(megszakít\w*|kiutasít\w*)/iu, true],
  ["valasz", /\bcuba(n)?\b[^.]*\b(retaliates|retaliated|fires|fired|launches|launched|shoots|shot down|strikes back|hits back|attacks (us|u\.s\.))|kub[aá]\w*[^.]*(visszavág|visszatámad|megtorolt|rakétát lőtt|lelőtt)/iu, true],
  ["csapas", /\b(second|new|fresh|another|more|further|phase (2|two)|second wave)\b[^.]*\b(strikes?|attacks?|bomb(s|ing)?|wave)\b[^.]*\b(cuba|havana)|\b(cuba|havana)\b[^.]*\b(second (wave|strike|attack)|new (strikes?|attacks?)|phase (2|two))\b|(második|újabb) (csapás|támadás|hullám|fázis)/iu, true],
  ["targyalas", /\b(ceasefire|cease-fire|truce|talks|negotiat\w*|peace deal)\b|tűzszün|tárgyal|megállapod|fegyverszün/iu, false],
  ["nagyhatalom", /\b(china|chinese|beijing|russian?|moscow|kremlin|putin)\b|(^|[^\p{L}])(kín[aá]|peking|orosz|moszkv|kreml|putyin)/iu, false],
  ["kilatas", /not (finished|the end|over)|all the way|phase (1|one)|first phase|\bcrippling\b|locked and loaded|első fázis|végsőkig|\b(warns?|threatens?|could|may)\b[^.]*\b(strikes?|attacks?)\b[^.]*\b(cuba|havana)/iu, false],
  ["piac", /\b(gold|dollar|stocks|oil prices?|markets?|bitcoin)\b|(^|[^\p{L}])(arany(at|ár\w*)?|dollár\w*|tőzsd\w*|piaci|olajár\w*)(?![\p{L}])/iu, false],
];
/** What a headline is about, by fixed words; a headline that only wonders or warns does not count as a strike or an answer. */
export const kindOf = (t: string): Kind | null => RULES.find(([, re, sure]) => re.test(t) && !(sure && MAYBE.test(t)))?.[0] ?? null;
export const ALERT = { sources: 2, within: 45 * 6e4, quiet: 3 * 36e5 } as const;
/** A turn in the story: at least two newsrooms write of it within 45 minutes and nobody did in the three hours before. Returns the moment the second one came. */
export function turns(items: Item[]): { kind: Kind; at: number; sources: string[] }[] {
  const out: { kind: Kind; at: number; sources: string[] }[] = [];
  for (const kind of Object.keys(KINDS) as Kind[]) {
    if (!KINDS[kind].loud) continue; const l = items.filter((x) => kindOf(x.title) === kind).sort((a, b) => a.at - b.at); let first = 0, told = false, src: string[] = [], prev = -Infinity;
    for (const x of l) { if (x.at - prev > ALERT.quiet) { first = x.at; told = false; src = []; } prev = x.at; if (told || x.at - first > ALERT.within) continue; if (!src.includes(x.source)) src.push(x.source); if (src.length >= ALERT.sources) { told = true; out.push({ kind, at: x.at, sources: [...src] }); } }
  }
  return out.sort((a, b) => b.at - a.at);
}
/** How far the price went in the quarter hour after a moment; null while it is not over or there is no candle. */
export function after(b: { time: number; open: number; close: number }[], at: number, now = Date.now()): number | null {
  const from = Math.floor(at / 3e5) * 300, to = from + 900; if (now / 1000 < to) return null;
  const a = b.find((x) => x.time === from), z = b.find((x) => x.time === to - 300); return a && z ? z.close - a.open : null;
}
