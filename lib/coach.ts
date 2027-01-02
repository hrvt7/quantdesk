// AI Coach (Dec 31, Ádám: "csinálnánk egy ilyen AI agentet … amikor valamelyik szabály szerint belép, ezeket mind át tudja gondolni … írja ki, hogy mennyi kockázattal vállalná"): advice only, it never trades.
// Everything that is a number is worked out here, in code. The AI (app/api/coach) may only explain these numbers and may only lower the risk, never raise it; sentences with a number that is not in the facts are thrown away (keepTrue).
import type { Bar } from "./market";
import { isNew, NIGHT, refOf } from "./jelzes";
import { swings } from "./fordulo";
import { lotFor } from "./lot";
import type { Guard } from "./prop";
import { jelName } from "./jelzes";
import { n1, p0 } from "./szam";
import { rungs, stopAfter, type Own } from "./poz";
import type { Terv } from "./terv";

/** The voters of research/2026-12-31/egyutt: only breakout and trend rules on 1h and 4h, and three rules on 15m. A rule votes while its lab trade is open. */
const VOTE = new Set(["donchian", "turtle55", "inside_bar", "momentum", "squeeze", "flag", "day_range", "orb", "ema_cross", "macd_cross", "ema_pullback", "fib_pullback"]), FAST = new Set(["day_range", "orb", "flag"]);
export type Open = { strategy: string; timeframe: string; side: string };
export const votes = (open: Open[], own: { rule: string; tf: string }[], side: 1 | -1) => {
  const v = open.filter((o) => VOTE.has(o.strategy) && (o.timeframe === "1h" || o.timeframe === "4h" || (o.timeframe === "15m" && FAST.has(o.strategy))) && !own.some((x) => x.rule === o.strategy && x.tf === o.timeframe));
  const name = (o: Open) => `${jelName(o.strategy)} (${TF[o.timeframe] ?? o.timeframe})`, w = side > 0 ? "buy" : "sell";
  return { with: v.filter((o) => o.side === w).map(name), against: v.filter((o) => o.side !== w).map(name) };
};
export const TF: Record<string, string> = { "1m": "1 perces", "5m": "5 perces", "15m": "15 perces", "1h": "1 órás", "4h": "4 órás" };

/** Swing highs above and lows below the price that nobody has traded through since: stops are likely to rest behind them. That they are there is an inference, not a fact. Nearest first. */
export function pools(b: Bar[], px: number, n = 3): { above: number[]; below: number[] } {
  const side = (h: number[], p: number) => { const idx = [...new Set(swings(h))].filter((i) => i >= 0); return idx.filter((i) => h[i] > p && h.slice(i + 1).every((x) => x <= h[i])).map((i) => h[i]).sort((a, c) => a - c).filter((x, i, a) => !i || x - a[i - 1] > 0.0005 * Math.abs(p)).slice(0, n); };
  return { above: side(b.map((x) => x.high), px), below: side(b.map((x) => -x.low), -px).map((x) => -x) };
}

export const STEP = [0, 0.25, 0.5, 1] as const; export type Weight = (typeof STEP)[number];
export const VERDICT: Record<string, string> = { "1": "Teljes kockázattal", "0.5": "Fél kockázattal", "0.25": "Negyed kockázattal", "0": "Kihagynám" };
export type In = { rules: { rule: string; tf: string; night?: boolean }[]; side: 1 | -1; entry: number; stop: number; target: number | null; px: number; against: number; news: string | null; week?: number; ref?: (rule: string, tf: string) => [number, number] | null };
/** Direction of the last closed week (Monday 0:00 UTC) from daily candles: +1 up, -1 down, 0 flat or unknown. */
export function weekDir(d1: { time: number; open: number; close: number }[], now: number): number {
  const wk = (t: number) => Math.floor((t - 4 * 86400) / 604800), w = d1.filter((x) => wk(x.time) === wk(now) - 1); if (!w.length) return 0;
  return Math.sign(w[w.length - 1].close - w[0].open);
}
/** How much of his own limit the case deserves. Hard stops first; then each open doubt halves it. The steps are a rule of thumb, not a tested sizing rule. */
export function weigh(o: In): { w: Weight; why: string[]; stop: boolean } {
  const risk = Math.abs(o.entry - o.stop), run = o.side * (o.px - o.entry), left = o.side * (o.px - o.stop), no: string[] = [];
  if (o.news) no.push(`Nagy hatású adat van közel: ${o.news}.`);
  if (o.week && o.week !== o.side) no.push(`A múlt hét ${o.week > 0 ? "emelkedve" : "esve"} zárt, ez a jel azzal szemben megy. Aranyon 15 év alatt az ilyen jel 100 € kockázatra átlag −5 €-t hozott, a heti iránnyal egyező +10 €-t.`);   // Jan 2 (research/2027-01-02/feltetelek): the only entry condition that passed, gold only
  if (left <= 0.25 * risk) no.push("Az ár már a stop közelében jár, a jel nem él.");
  else if (run > 0.25 * risk) no.push("Az ár már elszaladt a belépőtől, utána nem ugrunk.");
  if (o.target !== null && o.side * (o.target - o.px) < 0.5 * left && !no.length) no.push("A cél már túl közel van a stophoz képest.");
  if (no.length) return { w: 0, why: no, stop: true };
  const why: string[] = [], best = o.rules.map((r) => ({ r, night: r.night ? NIGHT[`${r.rule}|${r.tf}`] : undefined, ref: (o.ref ?? refOf)(r.rule, r.tf) })).sort((a, b) => (b.ref?.[1] ?? -1) - (a.ref?.[1] ?? -1))[0], e = best.night ? best.night[2] : best.ref?.[1] ?? null;
  let k = 0;
  if (o.ref) { k++; why.push(e === null ? "Ezen a piacon nincs rá teszt." : `Ezen a piacon nem bizonyított: a teszt ${best.ref![0]} kötésből 100 € kockázatra átlag ${e >= 0 ? "+" : "−"}${Math.abs(Math.round(e * 100))} € volt${e < 0 ? ", vagyis vesztett" : ""}.`); } else if (best.night || isNew(best.r.rule, best.r.tf)) { k++; why.push("A szabály még új, nem bizonyított."); } else if (e === null || e < 0.05) { k++; why.push("A szabály hosszú távon csak nagyjából nullán van."); }
  if (o.against) { k++; why.push(`${o.against} nyitott szabály a másik irányba mutat.`); }
  if (e !== null && e < 0) k = Math.max(k, 2);   // Jan 1: a rule that lost in its own long test never gets more than a quarter, on any market
  return { w: ([1, 0.5, 0.25] as const)[Math.min(k, 2)], why, stop: false };
}

/** Euro (account money) for one trade: his own limit times the weight, but never more than a third of what the exam may still lose after every open stop. */
export function budget(limit: number, w: number, room: number | null): { risk: number; capped: boolean } { const a = limit * w, b = room === null ? Infinity : Math.max(0, room) / 3; return { risk: Math.min(a, b), capped: b < a }; }
export const sizeFor = (risk: number, dist: number, perDollar: number) => lotFor(risk, dist, perDollar);
/** What the account may still lose today and in all, if the gold trades that are open now all run to their stops. null: no prop limits are set. */
export function roomLeft(g: Guard | null, open: { sym: string; side: string; lots: number; sl?: number | null; in: number }[], px: number, perDollar: number): { room: number | null; bare: number } {
  if (!g) return { room: null, bare: 0 }; let x = 0, bare = 0;
  for (const t of open) { if (!t.sl || !/^XAU/i.test(t.sym)) { bare++; continue; } x += Math.max(0, (t.side === "buy" ? 1 : -1) * (px - t.sl)) * perDollar * t.lots; }
  return { room: Math.min(g.daily.room, g.total.room) - x, bare };
}

const NUM = /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g, CLOCK = /\b\d{1,2}:\d{2}\b/g;
/** Numbers of a text as [value, digits after the point]. */
export const numbers = (t: string): [number, number][] => [...t.replace(CLOCK, " ").matchAll(NUM)].map((m) => { const s = m[0].replace(/[ \u00a0\u202f]/g, "").replace(",", "."); return [Number(s), s.split(".")[1]?.length ?? 0]; });
/** Numbers and clock times in the text that the facts do not contain, rounding allowed. */
export function stray(text: string, facts: string): string[] {
  const have = [...facts.replace(CLOCK, " ").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])), clocks = new Set((facts.match(CLOCK) ?? []).map((x) => x.padStart(5, "0")));
  return [...numbers(text).filter(([v, d]) => !have.some((h) => Math.abs(h - v) <= 0.5 * 10 ** -d + 1e-9)).map(([v]) => String(v)), ...(text.match(CLOCK) ?? []).filter((c) => !clocks.has(c.padStart(5, "0")))];
}
/** Keeps only the sentences whose every number is in the facts. */
export function keepTrue(text: string, facts: string): { text: string; cut: number } {
  const all = String(text ?? "").replace(/[*_#`<>]/g, "").replace(/\s*—\s*/g, ", ").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÖŐÚÜŰ])/).filter(Boolean), ok = all.filter((s) => !stray(s, facts).length);
  return { text: ok.join(" "), cut: all.length - ok.length };
}

/** Partial targets (Dec 31, Ádám: "target 1, target 2 … még egy nagyon keveset a target 4-ig is"): share of the position to take off at each price. */
export type Step = { price: number; share: number };
const SHARE: Record<number, number[]> = { 1: [100], 2: [60, 40], 3: [50, 30, 20], 4: [40, 30, 20, 10] };
/** One to four targets, only where the market turned before (zones, their near edge) and at the rule's own target; none nearer than 0.6 of the stop distance, none closer to each other than half of it. */
export function ladder(o: { side: 1 | -1; entry: number; stop: number; target: number | null }, z: { above: Zone[]; below: Zone[] }): Step[] {
  const dist = Math.abs(o.entry - o.stop), way = (p: number) => o.side * (p - o.entry), all = [...(o.side > 0 ? z.above.map((x) => x.lo) : z.below.map((x) => x.hi)), ...(o.target === null ? [] : [o.target])].filter((p) => way(p) >= 0.6 * dist && way(p) <= 6 * dist).sort((a, b) => way(a) - way(b)), out: number[] = [];
  for (const p of all) if (!out.length || way(p) - way(out[out.length - 1]) >= 0.5 * dist) out.push(p);
  const t = out.slice(0, 4); return t.map((price, i) => ({ price, share: SHARE[t.length][i] }));
}
/** The rules on which letting most of it run was better than one target (research/2026-12-31/lepcsos-zaras; the direction held in both halves, not proven). */
const RUN = new Set(["donchian|4h", "turtle55|1h", "turtle55|4h", "ema_pullback|4h"]);
export const runs = (rules: { rule: string; tf: string }[]) => RUN.has(`${rules[0].rule}|${rules[0].tf}`);
/** 20 % off at the first and the second area, 60 % runs, the later areas only pull the stop. */
export const runSteps = (o: { side: 1 | -1; entry: number; stop: number }, z: { above: Zone[]; below: Zone[] }): Step[] => rungs({ side: o.side, entry: o.entry, dist: Math.abs(o.entry - o.stop) }, z).map((price, i) => ({ price, share: i < 2 ? 20 : 0 }));
/** Where the stop of a plan stands after so many targets. */
export const stopNow = (c: { entry: number; stop: number; steps?: Step[]; run?: boolean }, hits: number): number => (c.run ? stopAfter(c.entry, c.steps!.map((x) => x.price), hits) ?? c.stop : hits === 0 ? c.stop : hits === 1 ? c.entry : c.steps![hits - 2].price);
/** What the plan would have done since the signal: after the first target the stop goes to the entry, after each later one to the target before it. If a candle holds both, the stop counts first. sum: in units of the risk. */
export function play(c: { side: 1 | -1; entry: number; stop: number; steps: Step[]; run?: boolean }, b: { time?: number; open?: number; high: number; low: number }[], turn: number[] = []): { hits: number; out: number | null; sum: number; turn?: boolean } {
  const dist = Math.abs(c.entry - c.stop), way = (p: number) => (c.side * (p - c.entry)) / dist; let i = 0, stop = c.stop, left = 100, sum = 0;
  for (const x of b) {
    if (c.run && i && x.open !== undefined && turn.includes(x.time ?? -1)) return { hits: i, out: x.open, sum: sum + (left / 100) * way(x.open), turn: true };
    if (c.side > 0 ? x.low <= stop : x.high >= stop) return { hits: i, out: stop, sum: sum + (left / 100) * way(stop) };
    while (i < c.steps.length && (c.side > 0 ? x.high >= c.steps[i].price : x.low <= c.steps[i].price)) { sum += (c.steps[i].share / 100) * way(c.steps[i].price); left -= c.steps[i].share; i++; stop = stopNow(c, i); }
    if (!c.run && c.steps.length && i === c.steps.length) return { hits: i, out: c.steps[i - 1].price, sum };
  }
  return { hits: i, out: null, sum };
}

export type Coach = { rules: { rule: string; tf: string; night?: boolean }[]; side: 1 | -1; entry: number; stop: number; target: number | null; code: { w: Weight; why: string[] }; w: Weight; lot: number; loss: number; limit: number; cur: string; balance: number | null; room: number | null; capped: boolean; votes: { with: string[]; against: string[] }; ai?: { reason: string; for: string; against: string; wrong: string; news?: string; wait?: string } | null; usage?: unknown; note?: string; pro?: string[]; con?: string[]; steps?: Step[]; at?: number; run?: boolean; m?: string; name?: string; luck?: string };   // m, name: a market other than gold; there no lot and no money, the lot value differs from broker to broker
const n0 = (v: number) => Math.round(v).toLocaleString("hu-HU"), n2 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** What he sees when the AI is off or has nothing usable to say. */
export const plainWhy = (c: Pick<Coach, "code" | "votes">) => c.code.why.length ? c.code.why.join(" ") : "Bizonyított szabály, és nincs nyitott szabály a másik irányban.";
export type Scene = { trends: number[]; levels: { name: string; price: number }[]; pools: { above: number[]; below: number[] }; soon: { name: string; hm: string } | null };
/** The arguments for and against, put together in code from checked numbers (Dec 31, Ádám: no paid AI, "csak az adatokat szöveggé alakítja"). Prices are the broker's. */
export function argue(o: { side: 1 | -1; entry: number; stop: number; target: number | null; votes: { with: string[]; against: string[] } }, z: Scene): { pro: string[]; con: string[] } {
  const pro: string[] = [], con: string[] = [], dist = Math.abs(o.entry - o.stop), up = o.side > 0, way = (p: number) => o.side * (p - o.entry), a = z.trends.filter((t) => t === o.side).length, b = z.trends.filter((t) => t === -o.side).length, end = o.target === null ? 2 * dist : way(o.target);
  if (a >= 3) pro.push(`A 4 trendből ${a} erre mutat.`); else if (b >= 3) con.push(`A 4 trendből ${b} a másik irányba mutat.`);
  if (o.votes.with.length) pro.push(`Mellette: ${o.votes.with.slice(0, 3).join(", ")}${o.votes.with.length > 3 ? ` és még ${o.votes.with.length - 3}` : ""}.`);
  if (o.votes.against.length) con.push(`Ellene: ${o.votes.against.slice(0, 3).join(", ")}${o.votes.against.length > 3 ? ` és még ${o.votes.against.length - 3}` : ""}.`);
  const wall = z.levels.filter((l) => way(l.price) > 0 && way(l.price) < end / 2).sort((x, y) => way(x.price) - way(y.price))[0]; if (wall) con.push(`Közel van előtte egy szint: ${wall.name}, ${n1(wall.price)}.`);
  const list = up ? z.pools.above : z.pools.below, pull = list.find((p) => way(p) > 0.25 * dist && way(p) <= end && !z.levels.some((l) => Math.abs(l.price - p) < 0.0005 * p)); if (pull) pro.push(`Az útján érintetlen ${up ? "csúcs" : "mélypont"} van ${n1(pull)}-nál, ott valószínűleg stopok ülnek.`);
  const trap = (up ? z.pools.below : z.pools.above).find((p) => { const x = o.side * (p - o.stop); return x >= 0 && x < 0.15 * dist; }); if (trap) con.push(`A stop ott van, ahol valószínűleg másoké is (${n1(trap)} mögött), egy kiszúrás elviheti.`);
  if (o.target !== null && dist > 0 && way(o.target) < 1.95 * dist) con.push(`A cél a stop távolságának ${(way(o.target) / dist).toLocaleString("hu-HU", { maximumFractionDigits: 1 })}-szerese, ez 1:2 alatt van. A szabály ezzel a céllal lett tesztelve.`);
  if (z.soon) con.push(`${z.soon.hm}-kor nagy adat jön: ${z.soon.name}.`);
  return { pro, con };
}
const HM = (at: number) => new Date(at * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }), CUR = (c: string) => (c === "EUR" ? "€" : c === "USD" ? "$" : c);
const sized = (c: Coach) => (!c.w || c.m ? "" : c.lot > 0 ? `${n2(c.lot)} lot, stopnál −${n0(c.loss)} ${CUR(c.cur)}${c.capped ? " (a vizsga határa miatt kisebb)" : ""}` : "ekkora stophoz a legkisebb méret is túl nagy");
/** The private Telegram message, and with the marks taken off the same text in the journal. */
export function coachText(c: Coach, at: number): string {
  const pro = c.ai ? [c.ai.for].filter(Boolean) : c.pro ?? [], con = c.ai ? [c.ai.against, c.ai.wrong].filter(Boolean) : c.con ?? [];
  return `🧠 <b>Coach · ${c.name ?? "arany"} ${c.side > 0 ? "VÉTEL" : "ELADÁS"}</b> · ${HM(at)}\n${c.rules.map((r) => `${jelName(r.rule)} (${TF[r.tf] ?? r.tf})`).join(", ")}\n\n<b>${c.w ? `${VERDICT[String(c.w)]} vállalnám` : VERDICT["0"]}</b>${c.w && sized(c) ? `: ${sized(c)}` : ""}${c.ai?.wait ? `\n⏳ Várnék vele: ${c.ai.wait}` : ""}\n${c.ai?.reason || plainWhy(c)}\n${c.ai?.news ? `📰 ${c.ai.news}\n` : ""}${pro.length || con.length ? `\n${[...pro.map((x) => `👍 ${x}`), ...con.map((x) => `👎 ${x}`)].join("\n")}\n` : ""}\nBelépő ${n1(c.entry)} · stop ${n1(c.stop)} (${n1(Math.abs(c.entry - c.stop))} $)${c.steps?.length || c.target === null ? "" : ` · cél ${n1(c.target)}`}${c.steps?.length ? `\n${stepsLine(c)}` : ""}${c.room === null ? "" : `\nA vizsga határáig még ${n0(Math.max(0, c.room))} ${CUR(c.cur)} van.`}${c.luck ? `\n${c.luck}` : ""}\n\nVélemény, te döntesz. Nem befektetési tanács.`;
}
/** A rule is about one average quarter-hour move from its signal: what would happen, before it happens. Journal only. */
export function nearText(c: Coach, px: number, close: number): string {
  return `<b>${c.name ? `${c.name}: készülök, ` : "Készülök: "}${jelName(c.rules[0].rule)} (${TF[c.rules[0].tf]}), ${c.side > 0 ? "vétel" : "eladás"}</b>\n${Math.abs(c.entry - px) < 0.05 ? `Ha ${HM(close)}-kor itt, ${n1(px)} körül zár a gyertya, jelez.` : `Ha ${HM(close)}-kor ${n1(c.entry)} ${c.entry >= px ? "fölött" : "alatt"} zár a gyertya, jelez. Most ${n1(px)}, még ${n1(Math.abs(c.entry - px))} $ kell.`}\nStop ${n1(c.stop)}${c.target === null || c.steps?.length ? "" : `, cél ${n1(c.target)}`} lenne. ${c.steps?.length ? `${stepsLine(c)}\n` : ""}${c.w ? `${VERDICT[String(c.w)]} vállalnám${sized(c) ? `: ${sized(c)}` : ""}.` : "Most kihagynám."}\n${[c.code.why.join(" "), ...(c.pro ?? []), ...(c.con ?? [])].filter(Boolean).join(" ")}`;
}
export const leftText = (rule: string, tf: string, side: 1 | -1, px: number, name = "") => `${name ? `${name}: ` : ""}${jelName(rule)} (${TF[tf]}), ${side > 0 ? "vétel" : "eladás"}: eltávolodott tőle az ár (${n1(px)}). Ezen a gyertyán már nem számítok rá.`;
/** The band the price is stuck in (Dec 31, Ádám: "nézni kéne ezeket a sávokat mindig … látja, melyik gyertya hol zárt"). Closed 15m candles before the last one, as long as they fit into 3 average candles' height, at least 6 of them.
 *  body: highest and lowest open or close; wick: highest and lowest price. */
export type Band = { n: number; from: number; bodyLo: number; bodyHi: number; lo: number; hi: number };
export function band(b: Bar[], max = 48): Band | null {
  const past = b.slice(0, -1), ref = past.slice(-96); if (ref.length < 40) return null; const size = ref.map((x) => x.high - x.low).sort((x, y) => x - y)[ref.length >> 1] * 3.2; let lo = Infinity, hi = -Infinity, n = 0;
  for (let i = past.length - 1; i >= 0 && n < max; i--) { const l = Math.min(lo, past[i].low), h = Math.max(hi, past[i].high); if (h - l > size) break; lo = l; hi = h; n++; }
  if (n < 6) return null; const w = past.slice(-n), body = w.flatMap((x) => [x.open, x.close]); return { n, from: w[0].time, bodyLo: Math.min(...body), bodyHi: Math.max(...body), lo, hi };
}
export type Place = "in" | "lo1" | "lo2" | "hi1" | "hi2";
/** Where the last candle closed: 1 = past the bodies, 2 = past the wicks as well. */
export const place = (b: Band, close: number): Place => (close < b.lo ? "lo2" : close > b.hi ? "hi2" : close < b.bodyLo ? "lo1" : close > b.bodyHi ? "hi1" : "in");
/** Every quarter of an hour: where the candle closed against the band. was: the place of the close before. Tells what happened; a break of the band has no proven edge. */
export function bandText(b: Band | null, c: Bar, was: Place | null, z: { above: Zone[]; below: Zone[] }): { text: string; at: Place } {
  const t = HM(c.time + 900), head = (x: string) => `<b>${t}-s zárás ${n1(c.close)} · ${x}</b>`; if (!b) return { at: "in", text: `${head(c.close >= c.open ? "fölfelé" : "lefelé")}\nMost nincs szűk sáv, az ár mozgásban van (gyertya: ${n1(c.low)}–${n1(c.high)}).` };
  const at = place(b, c.close), next = at.startsWith("lo") ? z.below.find((x) => x.hi < c.close) : at.startsWith("hi") ? z.above.find((x) => x.lo > c.close) : null, go = next ? ` A következő korábbi fordulópont ${p0(next.lo)}${p0(next.lo) === p0(next.hi) ? "" : `–${p0(next.hi)}`}.` : "";
  const edge = `Sáv: ${n1(b.lo)}–${n1(b.hi)}, a gyertyatestek ${n1(b.bodyLo)} és ${n1(b.bodyHi)} között.`;
  if (at === "lo2") return { at, text: `${head("lefelé kitört")}\n${edge} A gyertya a kanócok alja (${n1(b.lo)}) alatt zárt.${go}` };
  if (at === "hi2") return { at, text: `${head("fölfelé kitört")}\n${edge} A gyertya a kanócok teteje (${n1(b.hi)}) fölött zárt.${go}` };
  if (at === "lo1") return { at, text: `${head("első jel lefelé")}\n${edge} A testek alatt zárt, de a kanócok alja, ${n1(b.lo)} még tart. Megerősítés: zárás ${n1(b.lo)} alatt, még ${n1(c.close - b.lo)} $.` };
  if (at === "hi1") return { at, text: `${head("első jel fölfelé")}\n${edge} A testek fölött zárt, de a kanócok teteje, ${n1(b.hi)} még tart. Megerősítés: zárás ${n1(b.hi)} fölött, még ${n1(b.hi - c.close)} $.` };
  return { at, text: `${head(was && was !== "in" ? "visszazárt a sávba" : "a sávban")}\n${edge} ${was === "lo1" || was === "lo2" ? "A lefelé kitörés egyelőre elbukott. " : was === "hi1" || was === "hi2" ? "A fölfelé kitörés egyelőre elbukott. " : ""}Lefelé ${n1(c.close - b.bodyLo)} $ kell az első jelhez és ${n1(c.close - b.lo)} $ a megerősítéshez, fölfelé ${n1(b.bodyHi - c.close)} $ és ${n1(b.hi - c.close)} $.` };
}
export const MARK = "\n§";   // between a close's text and the picture of the minute that travels with it
export type Row = { p: number; to?: number; what: string; kind: "ceil" | "floor" | "up" | "dn" | "stop" | "goal" | "px" };
export type Now = { px: number; at: number; close: number; head: string; lines: string[]; rows: Row[]; bars?: number[][]; band?: { lo: number; hi: number; bodyLo: number; bodyHi: number } | null; trends?: number[]; runs?: { name: string; side: 1 | -1; entry: number; stop: number; goals: number[]; hits: number }[]; soon?: string | null; own?: Own[]; mt5?: boolean; m?: string; wide?: Wide; off?: number; plan?: Terv | null; shut?: boolean };   // off: how far the exchange price the page can ask for stands above the price shown here (EUR/USD); plan: lib/terv.ts; shut: drawn while the market is closed, from its last open candles
/** What it is watching this minute (Dec 31, Ádám: "lássam, hogy éppen hogy gondolkodik … mi alatt kell zárni, mi fölött, mikor teljesül a stop, meddig eshet, hol a következő plafon"). Rewritten every minute. */
export function nowOf(o: { px: number; at: number; m15: Bar[]; z: { above: Zone[]; below: Zone[] }; runs: { c: Coach; hits: number }[]; near: string | null; trends?: number[]; soon?: string | null }): Now {
  const { px, m15, z } = o, b = band([...m15, { time: 0, open: px, high: px, low: px, close: px, volume: 0 } as Bar]), close = (Math.floor(o.at / 900) + 1) * 900, rg = (v: Zone) => (p0(v.lo) === p0(v.hi) ? p0(v.lo) : `${p0(v.lo)}–${p0(v.hi)}`), rows: Row[] = [{ p: px, what: "Most", kind: "px" }], lines: string[] = [];
  const edge = (side: 1 | -1) => (b ? (side > 0 ? b.hi : b.lo) : null), after = (side: 1 | -1, from: number) => (side > 0 ? z.above.filter((v) => v.lo > from + 0.00014 * px) : z.below.filter((v) => v.hi < from - 0.00014 * px)), dn = b ? px - b.lo : Infinity, up = b ? b.hi - px : Infinity;
  const way = (side: 1 | -1) => { const e = edge(side)!, d = side > 0 ? "fölött" : "alatt", bod = side > 0 ? b!.bodyHi : b!.bodyLo, l = after(side, e), first = l[0], past = side * (px - e) > 0; return `${side > 0 ? "Fölfelé" : "Lefelé"}: ${past ? `most ${n1(e)} ${d} van, de csak a zárás számít` : `első jel a ${n1(bod)} ${d}i zárás, megerősítés a ${n1(e)} ${d}i zárás (még ${n1(Math.abs(e - px))} $)`}. ${first ? `Onnan a következő ${side > 0 ? "plafon" : "padló"} ${rg(first)}, az ${p0(Math.abs((side > 0 ? first.lo : first.hi) - e))} $ út${l[1] ? `, utána ${rg(l[1])}` : ""}.` : `Onnan nem látok korábbi ${side > 0 ? "plafont" : "padlót"} az elmúlt hetekből.`}`; };
  let head = "Nincs szűk sáv, az ár mozgásban van";
  if (b) { const first = dn <= up ? -1 : 1; head = `${first < 0 ? "Lefelé" : "Fölfelé"} van közelebb a kitörés: ${n1(Math.max(0, Math.min(dn, up)))} $`; lines.push(way(first as 1 | -1), way(-first as 1 | -1)); rows.push({ p: b.hi, what: "Sáv teteje, kanóc", kind: "up" }, { p: b.bodyHi, what: "Sáv teteje, testek", kind: "up" }, { p: b.bodyLo, what: "Sáv alja, testek", kind: "dn" }, { p: b.lo, what: "Sáv alja, kanóc", kind: "dn" }); }
  else { const f = z.below[0], c = z.above[0]; lines.push(`${f ? `Következő padló ${rg(f)} (${p0(px - f.hi)} $)` : "Lefelé nincs közeli korábbi padló"}, ${c ? `következő plafon ${rg(c)} (${p0(c.lo - px)} $)` : "fölfelé nincs közeli korábbi plafon"}.`); }
  const w = m15.slice(-48), top = (h: number[]) => [...new Set(swings(h))].filter((i) => i >= 0).slice(-3).map((i) => h[i]), H = top(w.map((x) => x.high)), L = top(w.map((x) => -x.low)).map((x) => -x), fall = (a: number[]) => a.length === 3 && a[0] > a[1] && a[1] > a[2], rise = (a: number[]) => a.length === 3 && a[0] < a[1] && a[1] < a[2], ls = (a: number[]) => a.map(p0).join(", ");
  lines.push(`Utolsó negyedórás zárások: ${m15.slice(-4).map((x) => n1(x.close)).join(", ")}.${fall(H) ? ` A csúcsok egyre lejjebb: ${ls(H)}.` : rise(H) ? ` A csúcsok egyre följebb: ${ls(H)}.` : ""}${fall(L) ? ` A mélypontok egyre lejjebb: ${ls(L)}.` : rise(L) ? ` A mélypontok egyre följebb: ${ls(L)}.` : ""}`);
  for (const { c, hits } of o.runs.slice(0, 2)) { const st = stopNow(c, hits), g = c.steps?.[hits]; lines.push(`Fut: ${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"} ${n1(c.entry)}-ról. A stop ${n1(st)}, odáig ${n1(Math.abs(st - px))} $${g ? `; ${hits ? "a" : "az"} ${hits + 1}. cél ${n1(g.price)}, odáig ${n1(Math.abs(g.price - px))} $` : ""}.`); rows.push({ p: st, what: `Stop, ${c.side > 0 ? "vétel" : "eladás"}`, kind: "stop" }); if (g) rows.push({ p: g.price, what: `${hits + 1}. cél, ${c.side > 0 ? "vétel" : "eladás"}`, kind: "goal" }); }
  if (o.near) lines.push(`Legközelebbi szabály: ${o.near}`);
  rows.push(...z.above.slice(0, 3).map((v): Row => ({ p: v.lo, to: v.hi, what: `Plafon, ${v.n} fordulat`, kind: "ceil" })), ...z.below.slice(0, 3).map((v): Row => ({ p: v.hi, to: v.lo, what: `Padló, ${v.n} fordulat`, kind: "floor" })));
  const r1 = (x: number) => +x.toPrecision(7);
  return { px, at: o.at, close, head, lines, rows: rows.sort((x, y) => y.p - x.p), bars: m15.slice(-28).map((x) => [x.open, x.high, x.low, x.close].map(r1)), band: b && { lo: r1(b.lo), hi: r1(b.hi), bodyLo: r1(b.bodyLo), bodyHi: r1(b.bodyHi) }, trends: o.trends, soon: o.soon ?? null,
    runs: o.runs.slice(0, 2).map(({ c, hits }) => ({ name: jelName(c.rules[0].rule), side: c.side, entry: r1(c.entry), stop: r1(stopNow(c, hits)), goals: (c.steps ?? []).map((x) => r1(x.price)), hits })) };
}
/** Once an hour: where the market stands. Journal only. */
export function hourText(o: { name?: string; px: number; names: string[]; z: Scene; near: { name: string; side: 1 | -1; price: number; close: number } | null }, at: number): string {
  const by = (s: number) => o.names.filter((_, i) => o.z.trends[i] === s), li = [by(1).length && `emelkedik: ${by(1).join(", ")}`, by(-1).length && `esik: ${by(-1).join(", ")}`].filter(Boolean).join("; "), all = [...o.z.levels.map((l) => ({ p: l.price, n: l.name })), ...o.z.pools.above.map((p) => ({ p, n: "érintetlen csúcs" })), ...o.z.pools.below.map((p) => ({ p, n: "érintetlen mélypont" }))];
  const u = all.filter((x) => x.p > o.px).sort((a, b) => a.p - b.p)[0], d = all.filter((x) => x.p < o.px).sort((a, b) => b.p - a.p)[0];
  return `<b>${HM(at)} · ${o.name ?? "arany"} ${n1(o.px)}</b>\n${li ? `Trend: ${li}.` : "Nincs tiszta trend."}\n${[u && `Fölötte ${n1(u.p)} (${u.n})`, d && `alatta ${n1(d.p)} (${d.n})`].filter(Boolean).join(", ")}.\n${o.near ? `Legközelebb: ${o.near.name}, ${o.near.side > 0 ? "vétel" : "eladás"}, ha ${HM(o.near.close)}-kor ${Math.abs(o.near.price - o.px) < 0.05 ? "itt" : `${n1(o.near.price)} ${o.near.price >= o.px ? "fölött" : "alatt"}`} zár.` : "Most egyik szabály sincs jel közelében."}${o.z.soon ? `\n${o.z.soon.hm}-kor nagy adat: ${o.z.soon.name}.` : ""}`;
}
const eur = (c: Coach, x: number) => `${x * c.loss >= 0 ? "+" : "−"}${n0(Math.abs(x * c.loss))} ${CUR(c.cur)}`;
export const stepsLine = (c: Coach) => (c.run && c.steps?.length ? `🎯 1. cél ${n1(c.steps[0].price)} (20 % ki) · 2. cél ${n1(c.steps[1].price)} (20 % ki) · 60 % fut, a stop ${c.steps.slice(2).map((s) => n1(s.price)).join(" és ")} után is megy utána` : c.steps?.length ? `🎯 ${c.steps.map((s, i) => `${c.steps!.length > 1 ? `${i + 1}. cél` : "Cél"} ${n1(s.price)}${c.steps!.length > 1 ? ` (${s.share} % ki)` : ""}`).join(" · ")}` : "");
/** A target of the plan has been reached. */
export function stepText(c: Coach, i: number): string {
  const s = c.steps![i], rest = c.steps!.slice(i + 1), left = rest.reduce((a, x) => a + x.share, 0), got = c.steps!.slice(0, i + 1).reduce((a, x) => a + (x.share / 100) * (Math.abs(x.price - c.entry) / Math.abs(c.entry - c.stop)), 0);
  if (c.run) return `<b>🎯 ${c.name ? `${c.name}: ` : ""}${i + 1}. cél megvan: ${n1(s.price)}</b>\n${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"} ${n1(c.entry)}-ról.\nA terv szerint most ${s.share ? `${s.share} % ki` : "nem zárunk"}, ${i ? `a stop ${i === 1 ? "a belépőre" : "közelebb"}, ${n1(stopNow(c, i + 1))}-ra megy` : `a stop még marad (${n1(c.stop)})`}.${c.loss ? ` Eddig ${eur(c, got)}.` : ""}\n${rest.length ? `Következő cél ${n1(rest[0].price)}, még ${n1(Math.abs(rest[0].price - s.price))} $.` : "A maradék addig fut, amíg nem fordul."}`;
  return `<b>🎯 ${c.name ? `${c.name}: ` : ""}${i + 1}. cél megvan: ${n1(s.price)}</b>\n${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"} ${n1(c.entry)}-ról.\nA terv szerint most ${s.share} % ki, a maradék ${left} % stopja ${i ? `az előző célra (${n1(c.steps![i - 1].price)})` : `a belépőre (${n1(c.entry)})`} megy.${c.loss ? ` Eddig ${eur(c, got)}.` : ""}\nKövetkező cél ${n1(rest[0].price)}, még ${n1(Math.abs(rest[0].price - s.price))} $.`;
}
/** How the plan ended. */
export function endCoach(c: Coach, r: { hits: number; out: number | null; sum: number; turn?: boolean }): string {
  const n = c.steps?.length ?? 0, how = r.turn ? `${r.hits} cél megvolt, a maradék a fordulásnál ment ki` : n && r.hits === n && !c.run ? "Minden cél megvolt" : r.hits ? `${r.hits} cél megvolt, a maradék a behúzott stopnál ment ki` : "Stop";
  return `<b>${r.sum > 0.005 ? "✅" : r.sum < -0.005 ? "❌" : "➖"} ${c.name ? `${c.name}, lezárult` : "Lezárult"}: ${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"}</b>\n${how}. ${c.m ? `100 € kockázatra, díj nélkül ${r.sum >= 0 ? "+" : "−"}${n0(Math.abs(r.sum * 100))} € lett volna.` : c.w && c.loss ? `${n2(c.lot)} lottal, díj nélkül ${eur(c, r.sum)} lett volna.` : `Ezt kihagytam volna, ${r.sum > 0 ? "de nyert" : "és nem is nyert"}.`}`;
}

export type Zone = { lo: number; hi: number; n: number; last: number };
/** Price areas where the market turned at least twice before (swing highs and lows of the given candles, grouped within 0.25 %): where sellers or buyers ran out earlier. The past of the level, not a promise. Nearest first. */
export function zones(b: Bar[], px: number, n = 3): { above: Zone[]; below: Zone[] } {
  const at = (h: number[], s: 1 | -1) => [...new Set(swings(h))].filter((i) => i >= 0).map((i) => ({ p: s * h[i], t: b[i].time })), all = [...at(b.map((x) => x.high), 1), ...at(b.map((x) => -x.low), -1)].sort((x, y) => x.p - y.p), z: Zone[] = [];
  for (const x of all) { const l = z[z.length - 1]; if (l && x.p - l.lo <= 0.0025 * px) { l.hi = x.p; l.n++; l.last = Math.max(l.last, x.t); } else z.push({ lo: x.p, hi: x.p, n: 1, last: x.t }); }
  const k = z.filter((x) => x.n >= 2); return { above: k.filter((x) => x.lo > px).slice(0, n), below: k.filter((x) => x.hi < px).reverse().slice(0, n) };
}

/** The long view from daily candles (Dec 31, Ádám: "minden csúcsot … napokra visszamenőleg, hosszú távra is", like a trader who waits for 3500 from 3600): the big direction, the untouched daily highs and lows still ahead, and the price at which the picture is wrong. */
export function bigText(d1: Bar[], px: number, trends: number[], h4: Bar[] = [], name = "arany"): string {
  const y = d1.slice(-300), hi = Math.max(...y.map((x) => x.high)), lo = Math.min(...y.map((x) => x.low)), p = pools(y, px, 3), back = (n: number) => y.at(-1 - n)?.close, ch = (n: number) => { const c = back(n); return c ? `${n} nap alatt ${px >= c ? "+" : "−"}${p0(Math.abs(px - c))} $` : ""; };
  const d = trends[2] === trends[3] ? trends[2] : 0, last = (h: number[]) => { const i = swings(h).at(-1) ?? -1; return i < 0 ? null : h[i]; }, top = last(y.map((x) => x.high)), bot0 = last(y.map((x) => -x.low)), bot = bot0 === null ? null : -bot0;
  const way = (l: number[], w: string) => l.length ? `${w} érintetlen napi ${w === "Lefelé" ? "mélypontok" : "csúcsok"}: ${l.map((v) => `${p0(v)} (${p0(Math.abs(v - px))} $)`).join(", ")}.` : `${w} ${y.length} napon belül már nincs érintetlen napi ${w === "Lefelé" ? "mélypont" : "csúcs"}.`;
  const view = d < 0 ? `Nagy irány: lefelé, a napi és a heti trend is esik.${top !== null && top > px ? ` Ez addig él, amíg ${p0(top)} fölött nem zár egy nap.` : ""}` : d > 0 ? `Nagy irány: fölfelé, a napi és a heti trend is emelkedik.${bot !== null && bot < px ? ` Ez addig él, amíg ${p0(bot)} alatt nem zár egy nap.` : ""}` : "Nagy irány: vegyes, a napi és a heti trend nem egyezik. Ilyenkor nagy célra várni kevésbé van alapja.";
  // where earlier turns are missing, price has often little to stop at: seen on Dec 29, when below 3559 the next turning area was 3498–3503 (not measured as a rule yet)
  const q = zones(h4, px, 6), rg = (v: Zone) => (p0(v.lo) === p0(v.hi) ? p0(v.lo) : `${p0(v.lo)}–${p0(v.hi)}`), zt = (l: Zone[]) => l.slice(0, 3).map((v) => `${rg(v)} (${v.n} fordulat)`).join(", ");
  const hole = (l: Zone[], down: boolean) => { for (let i = 1; i < l.length; i++) { const g = down ? l[i - 1].lo - l[i].hi : l[i].lo - l[i - 1].hi; if (g >= 0.01 * px) return `${p0(down ? l[i - 1].lo : l[i - 1].hi)} ${down ? "alatt" : "fölött"} ${p0(g)} $-on át nincs korábbi fordulópont, a következő ${rg(l[i])}.`; } return ""; };
  const turn = [q.below.length && `Esésnél itt fogyhatnak el az eladók: ${zt(q.below)}. ${hole(q.below, true)}`.trim(), q.above.length && `Emelkedésnél itt fogyhatnak el a vevők: ${zt(q.above)}. ${hole(q.above, false)}`.trim()].filter(Boolean).join("\n");
  return `<b>Nagy kép · ${name} ${n1(px)}</b>\n${view}\n${way(p.below, "Lefelé")}\n${way(p.above, "Fölfelé")}${turn ? `\n${turn}` : ""}\nAz elmúlt ${y.length} nap csúcsa ${p0(hi)}, mélypontja ${p0(lo)}: most a sáv ${Math.max(0, Math.min(100, Math.round(((px - lo) / (hi - lo || 1)) * 100)))} %-ánál járunk. ${[ch(5), ch(20)].filter(Boolean).join(", ")}.`;
}
/** Most of the way is done: how little is left to win and how much stands to be given back. The choice is his; closing early did not beat holding in our tests. */
export function almostText(c: Coach, px: number): string | null {
  if (c.run) return null;
  const goal = c.steps?.at(-1)?.price ?? c.target; if (goal === null) return null; const all = c.side * (goal - c.entry), got = c.side * (px - c.entry), left = all - got; if (!(got >= 0.85 * all) || left <= 0) return null;
  return `<b>${c.name ? `${c.name}: közel a cél, ` : "Közel a cél: "}${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"}</b>\nMegvan ${n1(got)} $, a célig már csak ${n1(left)} $ van. Ha innen a belépőig visszafordul, a megszerzett ${n1(got)} $-t adod vissza a maradék ${n1(left)} $-ért. Itt érdemes eldönteni, hogy kiveszed-e, vagy közelebb húzod a stopot.`;
}

/** The larger timeframes (Dec 31, Ádám: "ne csak a 15 perces gyertyákat nézze, 1 órás is, 4 órás is, akár hosszabb időtávokon, ha észrevesz valamit, hogy mondjuk heti mélypontnál járunk"). Facts only, from closed hourly, four-hour and daily candles (UTC days, weeks from Monday):
 *  rows = where the price stands in the day, the week and the month; notes = what stands out now; hot = the notes worth a message of their own, with a key that stays the same for the day. */
export type Wide = { rows: { name: string; change: number; lo: number; hi: number; at: number }[]; notes: string[]; hot: { key: string; text: string }[] };
export function wide(h1: Bar[], h4: Bar[], d1: Bar[], px: number, now: number): Wide {
  const day0 = Math.floor(now / 86400) * 86400, wk = (t: number) => Math.floor((t - 4 * 86400) / 604800), mo = (t: number) => { const d = new Date(t * 1000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }, past = d1.filter((x) => x.time < day0), today = h1.filter((x) => x.time >= day0);
  const hiOf = (b: Bar[]) => Math.max(...b.map((x) => x.high)), loOf = (b: Bar[]) => Math.min(...b.map((x) => x.low)), tHi = Math.max(px, ...today.map((x) => x.high)), tLo = Math.min(px, ...today.map((x) => x.low)), out: Wide = { rows: [], notes: [], hot: [] };
  if (past.length < 30) return out;
  const adr = past.slice(-14).reduce((s, x) => s + x.high - x.low, 0) / 14, dayKey = new Date(now * 1000).toISOString().slice(0, 10);
  const frame = (name: string, b: Bar[]) => { const open = b[0]?.open ?? today[0]?.open ?? px, lo = Math.min(tLo, ...b.map((x) => x.low)), hi = Math.max(tHi, ...b.map((x) => x.high)); out.rows.push({ name, change: px - open, lo, hi, at: hi > lo ? (px - lo) / (hi - lo) : 0.5 }); };
  frame("Nap", []); frame("Hét", past.filter((x) => wk(x.time) === wk(now))); frame("Hónap", past.filter((x) => mo(x.time) === mo(now)));
  // levels of the larger timeframes: the longest first, a shorter one at the same price is the same level
  const lw = past.filter((x) => wk(x.time) === wk(now) - 1), lm = past.filter((x) => mo(x.time) === mo(now) - 1), sets: [string, Bar[]][] = [[`${past.length >= 250 ? "éves" : `${past.length} napos`}`, past.slice(-250)], ["60 napos", past.slice(-60)], ["múlt havi", lm], ["20 napos", past.slice(-20)], ["múlt heti", lw], ["előző napi", past.slice(-1)]];
  const lv: { name: string; p: number; s: 1 | -1 }[] = [], prev = past[past.length - 1].close;
  for (const [n, b] of sets) { if (!b.length) continue; for (const s of [1, -1] as const) { const p = s > 0 ? hiOf(b) : loOf(b), same = lv.find((x) => x.s === s && Math.abs(x.p - p) < 0.03 * adr); if (same) { if (!same.name.includes(n) && same.name.split(" és ").length < 2) same.name += ` és ${n}`; } else lv.push({ name: n, p, s }); } }
  const found: { d: number; key: string; text: string }[] = [];
  for (const l of lv) {
    const what = `${l.name} ${l.s > 0 ? "csúcs" : "mélypont"}`, Wh = what[0].toUpperCase() + what.slice(1), ext = l.s > 0 ? tHi : tLo, was = l.s * (prev - l.p) > 0, through = l.s * (ext - l.p) > 0, beyond = l.s * (px - l.p) > 0, d = Math.abs(px - l.p);
    if (!was && beyond) found.push({ d, key: `tor-${l.name}-${l.s}`, text: `Ma ${l.s > 0 ? "áttörte" : "letörte"}: ${what}, ${n1(l.p)}. Most ${n1(d)} $-ral ${l.s > 0 ? "fölötte" : "alatta"}; hogy megtartja-e, a napi zárás dönti el.` });
    else if (!was && through) found.push({ d, key: `szur-${l.name}-${l.s}`, text: `Ma ${l.s > 0 ? "fölé" : "alá"} szúrt, de visszajött: ${what}, ${n1(l.p)} (a mai ${l.s > 0 ? "csúcs" : "mélypont"} ${n1(ext)}).` });
    else if (was && !beyond) found.push({ d, key: `vissza-${l.name}-${l.s}`, text: `Tegnap még ${l.s > 0 ? "fölötte" : "alatta"} zárt, ma visszajött ${l.s > 0 ? "alá" : "fölé"}: ${what}, ${n1(l.p)}. Most ${n1(d)} $-ral ${l.s > 0 ? "alatta" : "fölötte"}.` });
    else if (d <= 0.15 * adr) found.push({ d, key: `kozel-${l.name}-${l.s}`, text: `${Wh} közelében jár: ${n1(l.p)}, még ${n1(d)} $.` });
  }
  found.sort((a, b) => a.d - b.d); for (const f of found.slice(0, 4)) { out.notes.push(f.text); out.hot.push({ key: `${f.key}-${dayKey}`, text: f.text }); }
  // candles of the larger timeframes: a run of one colour, or the largest candle of the last twenty
  for (const [n, b] of [["órás", h1], ["4 órás", h4], ["napi", past]] as [string, Bar[]][]) {
    const c = b.at(-1); if (!c || b.length < 22) continue; const col = (x: Bar) => Math.sign(x.close - x.open); let run = 1; while (run < 12 && col(b[b.length - 1 - run]) === col(c) && col(c) !== 0) run++;
    if (run >= 4) out.notes.push(`${run} ${col(c) > 0 ? "emelkedő" : "eső"} ${n} gyertya egymás után.`);
    const rg = c.high - c.low; if (rg > Math.max(...b.slice(-21, -1).map((x) => x.high - x.low))) { const t = `Az utolsó lezárt ${n} gyertya a legnagyobb az utolsó húszból: ${n1(rg)} $, ${c.close >= c.open ? "fölfelé" : "lefelé"}.`; out.notes.push(t); if (n !== "órás") out.hot.push({ key: `nagy-${n}-${c.time}`, text: t }); }
    const hh = hiOf(b.slice(-21, -1)), ll = loOf(b.slice(-21, -1)); if (n !== "napi" && (c.close > hh || c.close < ll)) out.notes.push(`Az utolsó ${n} gyertya az előző húsz ${c.close > hh ? `csúcsa (${n1(hh)}) fölött` : `mélypontja (${n1(ll)}) alatt`} zárt.`);
  }
  const move = tHi - tLo; if (move >= 1.3 * adr) out.notes.push(`A mai mozgás ${n1(move)} $, az átlagos napi (${n1(adr)} $) ${Math.round((move / adr) * 100)} %-a.`);
  return out;
}
