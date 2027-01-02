// The daily review (Jan 1, Ádám: "nálunk ezt a backtestet helyettem tudná csinálni az AI Coach"): what the announced rules did yesterday, over seven and thirty days beside their long test, and what is still open.
// Counted from the lab's closed trades, cost included, as 100 € risked per trade. Past results: they say how a rule is doing, not what comes next.
import { BT_REF, fit, type Fit } from "./btref";
import { COST_MAX, costShare } from "./costs";
import { BTC_SET, jelName, NIGHT, pays, refOf, twin } from "./jelzes";

export type Lab = { symbol: string; strategy: string; timeframe: string; side: string; entry: number; stop: number; init_stop: number | null; target: number | null; exit: number | null; r: number | null; opened_at: string; closed_at: string | null; exit_reason: string | null };
export const FIVE: [string, string][] = [["GOLD", "Arany"], ["BTC", "Bitcoin"], ["ETH", "Ethereum"], ["SILVER", "Ezüst"], ["EURUSD", "EUR/USD"]];
export const COLS = "symbol,strategy,timeframe,side,entry,stop,init_stop,target,exit,r,opened_at,closed_at,exit_reason";
/** The rules the Coach announces: on gold the proven and the watched ones, elsewhere those whose long test on that market was not negative. */
export const announced = (rule: string, m: string, tf: string) => !twin(rule) && (m === "GOLD" ? pays(rule, tf) || `${rule}|${tf}` in NIGHT : (BT_REF[`${rule}|${m}|${tf}`]?.[1] ?? -1) > 0 || (m === "BTC" && BTC_SET.has(`${rule}|${tf}`)));
export const TFN: Record<string, string> = { "1m": "1 perces", "5m": "5 perces", "15m": "15 perces", "1h": "1 órás", "4h": "4 órás" };
const VIE = { timeZone: "Europe/Vienna" } as const;
export const dayOf = (ms: number) => new Date(ms).toLocaleDateString("sv-SE", VIE);
export type Sum = { n: number; win: number; eur: number };
export type Item = { m: string; rule: string; name: string; tf: string; side: 1 | -1; entry: number; stop: number; target: number | null; exit: number; eur: number; why: string; open: number; close: number };
export type RuleRow = { m: string; rule: string; name: string; tf: string; week: Sum; month: Sum; ref: number | null; fit: Fit | null };
export type Review = { day: string; yest: Item[]; sums: { yest: Sum; week: Sum; month: Sum }; rules: RuleRow[]; markets: { m: string; sum: Sum }[]; open: number; since: string | null };
const sum = (l: Lab[]): Sum => ({ n: l.length, win: l.filter((t) => (t.r ?? 0) > 0).length, eur: Math.round(l.reduce((a, t) => a + (t.r ?? 0), 0) * 100) });
/** Only signals opened from here are counted (Jan 1, Ádám: "ne a labort vegyük figyelembe, az első kötéseket még kezdetleges szabályokkal kötöttük"): that morning closed-market candles left every rule's numbers, and the cost gate came in.
 *  The 202 signals before it averaged −18 € per 100 € risked; the 32 opened after Dec 30 averaged −17 €, so the restart is for a clean count, not because the later ones were better. */
export const REVIEW_FROM = Date.parse("2027-01-01T09:20:00Z");
/** As the Coach announces it: outside gold only when the cost is at most a fifth of the stop distance. */
const worth = (t: Lab) => t.symbol === "GOLD" || costShare(t.symbol, +t.entry, +(t.init_stop ?? t.stop)) <= COST_MAX;
/** now in ms. Yesterday is the Vienna calendar day before today. */
export function review(all: Lab[], now: number, from = REVIEW_FROM): Review {
  const mine = all.filter((t) => Date.parse(t.opened_at) >= from && announced(t.strategy, t.symbol, t.timeframe) && worth(t)), done = mine.filter((t) => t.closed_at && t.r != null), at = (t: Lab) => Date.parse(t.closed_at!), day = dayOf(now - 86400e3);
  const y = done.filter((t) => dayOf(at(t)) === day).sort((a, b) => at(a) - at(b)), wk = done.filter((t) => at(t) > now - 7 * 86400e3), mo = done.filter((t) => at(t) > now - 30 * 86400e3), keys = [...new Set(mo.map((t) => `${t.symbol}|${t.strategy}|${t.timeframe}`))];
  const rules = keys.map((k): RuleRow => { const [m, rule, tf] = k.split("|"), is = (t: Lab) => t.symbol === m && t.strategy === rule && t.timeframe === tf, l = mo.filter(is), ref = m === "GOLD" ? refOf(rule, tf)?.[1] : BT_REF[`${rule}|${m}|${tf}`]?.[1];
    return { m, rule, name: jelName(rule), tf, week: sum(wk.filter(is)), month: sum(l), ref: ref == null ? null : Math.round(ref * 100), fit: fit(l) }; }).sort((a, b) => b.month.eur - a.month.eur);
  return { day, yest: y.map((t) => ({ m: t.symbol, rule: t.strategy, name: jelName(t.strategy), tf: t.timeframe, side: t.side === "buy" ? 1 : -1, entry: +t.entry, stop: +(t.init_stop ?? t.stop), target: t.target == null ? null : +t.target, exit: +(t.exit ?? t.entry), eur: Math.round((t.r ?? 0) * 100), why: t.exit_reason ?? "", open: Date.parse(t.opened_at), close: at(t) })),
    sums: { yest: sum(y), week: sum(wk), month: sum(mo) }, rules, markets: FIVE.map(([m]) => ({ m, sum: sum(wk.filter((t) => t.symbol === m)) })), open: mine.filter((t) => !t.closed_at).length, since: dayOf(from) };
}
/** Monday (Vienna calendar) of the week a moment falls in, as YYYY-MM-DD. */
export const weekOf = (ms: number) => { const d = new Date(`${dayOf(ms)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
export type Week = { from: string; to: string; all: Sum; hoped: number | null; known: number; markets: { m: string; sum: Sum }[]; best: RuleRow | null; worst: RuleRow | null; since: string | null };
/** Last week held against what was expected of it (Jan 2, Ádám saw another trader's report grade its own forecast): the announced signals closed in the last full Vienna week,
 *  and beside the result what their long tests would have brought on the same signals. hoped is null when no closed signal has a long test. */
export function weekly(all: Lab[], now: number, from = REVIEW_FROM): Week {
  const mon = weekOf(now - 7 * 86400e3), end = new Date(`${mon}T12:00:00Z`); end.setUTCDate(end.getUTCDate() + 6);
  const l = all.filter((t) => Date.parse(t.opened_at) >= from && announced(t.strategy, t.symbol, t.timeframe) && worth(t) && t.closed_at && t.r != null && weekOf(Date.parse(t.closed_at)) === mon);
  const ref = (t: Lab) => (t.symbol === "GOLD" ? refOf(t.strategy, t.timeframe)?.[1] : BT_REF[`${t.strategy}|${t.symbol}|${t.timeframe}`]?.[1]) ?? null, k = l.map(ref).filter((x): x is number => x !== null);
  const rules = [...new Set(l.map((t) => `${t.symbol}|${t.strategy}|${t.timeframe}`))].map((key): RuleRow => { const [m, rule, tf] = key.split("|"), q = l.filter((t) => t.symbol === m && t.strategy === rule && t.timeframe === tf), r = ref(q[0]); return { m, rule, name: jelName(rule), tf, week: sum(q), month: sum(q), ref: r === null ? null : Math.round(r * 100), fit: null }; }).sort((a, b) => b.week.eur - a.week.eur);
  return { from: mon, to: end.toISOString().slice(0, 10), all: sum(l), hoped: k.length ? Math.round(k.reduce((a, b) => a + b, 0) * 100) : null, known: k.length, markets: FIVE.map(([m]) => ({ m, sum: sum(l.filter((t) => t.symbol === m)) })).filter((x) => x.sum.n), best: rules[0] ?? null, worst: rules.length > 1 ? rules[rules.length - 1] : null, since: dayOf(from) };
}
export const eur = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("hu-HU")} €`;
const MN = new Map(FIVE), hu = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("hu-HU", { month: "long", day: "numeric", timeZone: "UTC" });
/** The short morning message. */
export function morningText(r: Review): string {
  const s = r.sums, best = [...r.yest].sort((a, b) => b.eur - a.eur), one = (x: Item) => `${MN.get(x.m)}, ${x.name} (${TFN[x.tf] ?? x.tf}) ${eur(x.eur)}`;
  const fresh = r.since != null && r.since >= r.day, y = s.yest.n ? `Tegnap ${s.yest.n} bejelentett jel zárult, ${s.yest.win} nyerő, együtt ${eur(s.yest.eur)}.${best.length > 1 ? `\nLegjobb: ${one(best[0])}.\nLeggyengébb: ${one(best[best.length - 1])}.` : ""}` : "Tegnap nem zárult bejelentett jel.";
  return `<b>☀️ Napi áttekintő · ${hu(r.day)}</b>\n${y}\n7 nap: ${s.week.n} jel, ${eur(s.week.eur)}. 30 nap: ${s.month.n} jel, ${eur(s.month.eur)}.${r.open ? `\nMost ${r.open} jel fut.` : ""}\nMinden szám 100 € kockázatra, költséggel. A részletek a Coach fülön.\n\nMúltbeli eredmény, nem ígéret. Nem befektetési tanács.`;
}
/** Monday's message: last week's result beside what the long tests would have brought. */
export function weekText(w: Week): string {
  const one = (x: RuleRow) => `${MN.get(x.m)}, ${x.name} (${TFN[x.tf] ?? x.tf}) ${eur(x.week.eur)} (${x.week.n} jel)`, head = `<b>📊 Múlt hét · ${hu(w.from)} – ${hu(w.to)}</b>`, tail = "\nMinden szám 100 € kockázatra, költséggel. A részletek a Coach fülön.\n\nMúltbeli eredmény, nem ígéret. Nem befektetési tanács.";
  if (!w.all.n) return `${head}\nA múlt héten nem zárult bejelentett jel.${tail}`;
  const hope = w.hoped === null ? "" : `\nA hosszú tesztek alapján ${w.known} jelre ${eur(w.hoped)} volt várható. ${w.all.eur >= w.hoped ? "A hét ennél jobb lett." : "A hét ennél gyengébb lett."}`;
  return `${head}\n${w.all.n} bejelentett jel zárult, ${w.all.win} nyerő, együtt ${eur(w.all.eur)}.${hope}\n${w.markets.map((x) => `${MN.get(x.m)}: ${eur(x.sum.eur)} (${x.sum.n} jel)`).join(" · ")}${w.best ? `\nLegjobb: ${one(w.best)}.` : ""}${w.worst ? `\nLeggyengébb: ${one(w.worst)}.` : ""}${w.all.n < 30 ? "\nEgy hét kevés jel: ebből még nem látszik, melyik szabály jó." : ""}${tail}`;
}
