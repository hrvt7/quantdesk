// AI Coach (Dec 31, Ádám: "csinálnánk egy ilyen AI agentet … amikor valamelyik szabály szerint belép, ezeket mind át tudja gondolni … írja ki, hogy mennyi kockázattal vállalná"): advice only, it never trades.
// Everything that is a number is worked out here, in code. The AI (app/api/coach) may only explain these numbers and may only lower the risk, never raise it; sentences with a number that is not in the facts are thrown away (keepTrue).
import type { Bar } from "./market";
import { isNew, NIGHT, refOf } from "./jelzes";
import { swings } from "./fordulo";
import { lotFor } from "./lot";
import type { Guard } from "./prop";
import { jelName } from "./jelzes";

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
export type In = { rules: { rule: string; tf: string; night?: boolean }[]; side: 1 | -1; entry: number; stop: number; target: number | null; px: number; against: number; news: string | null };
/** How much of his own limit the case deserves. Hard stops first; then each open doubt halves it. The steps are a rule of thumb, not a tested sizing rule. */
export function weigh(o: In): { w: Weight; why: string[]; stop: boolean } {
  const risk = Math.abs(o.entry - o.stop), run = o.side * (o.px - o.entry), left = o.side * (o.px - o.stop), no: string[] = [];
  if (o.news) no.push(`Nagy hatású adat van közel: ${o.news}.`);
  if (left <= 0.25 * risk) no.push("Az ár már a stop közelében jár, a jel nem él.");
  else if (run > 0.25 * risk) no.push("Az ár már elszaladt a belépőtől, utána nem ugrunk.");
  if (o.target !== null && o.side * (o.target - o.px) < 0.5 * left && !no.length) no.push("A cél már túl közel van a stophoz képest.");
  if (no.length) return { w: 0, why: no, stop: true };
  const why: string[] = [], best = o.rules.map((r) => ({ r, night: r.night ? NIGHT[`${r.rule}|${r.tf}`] : undefined, ref: refOf(r.rule, r.tf) })).sort((a, b) => (b.ref?.[1] ?? -1) - (a.ref?.[1] ?? -1))[0], e = best.night ? best.night[2] : best.ref?.[1] ?? null;
  let k = 0;
  if (best.night || isNew(best.r.rule, best.r.tf)) { k++; why.push("A szabály még új, nem bizonyított."); } else if (e === null || e < 0.05) { k++; why.push("A szabály hosszú távon csak nagyjából nullán van."); }
  if (o.against) { k++; why.push(`${o.against} nyitott szabály a másik irányba mutat.`); }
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
/** What the plan would have done since the signal: after the first target the stop goes to the entry, after each later one to the target before it. If a candle holds both, the stop counts first. sum: in units of the risk. */
export function play(c: { side: 1 | -1; entry: number; stop: number; steps: Step[] }, b: { high: number; low: number }[]): { hits: number; out: number | null; sum: number } {
  const dist = Math.abs(c.entry - c.stop), way = (p: number) => (c.side * (p - c.entry)) / dist; let i = 0, stop = c.stop, left = 100, sum = 0;
  for (const x of b) {
    if (c.side > 0 ? x.low <= stop : x.high >= stop) return { hits: i, out: stop, sum: sum + (left / 100) * way(stop) };
    while (i < c.steps.length && (c.side > 0 ? x.high >= c.steps[i].price : x.low <= c.steps[i].price)) { sum += (c.steps[i].share / 100) * way(c.steps[i].price); left -= c.steps[i].share; stop = i ? c.steps[i - 1].price : c.entry; i++; }
    if (c.steps.length && i === c.steps.length) return { hits: i, out: c.steps[i - 1].price, sum };
  }
  return { hits: i, out: null, sum };
}

export type Coach = { rules: { rule: string; tf: string; night?: boolean }[]; side: 1 | -1; entry: number; stop: number; target: number | null; code: { w: Weight; why: string[] }; w: Weight; lot: number; loss: number; limit: number; cur: string; balance: number | null; room: number | null; capped: boolean; votes: { with: string[]; against: string[] }; ai?: { reason: string; for: string; against: string; wrong: string } | null; usage?: unknown; note?: string; pro?: string[]; con?: string[]; steps?: Step[]; at?: number };
const n1 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }), n0 = (v: number) => Math.round(v).toLocaleString("hu-HU"), n2 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
  if (z.soon) con.push(`${z.soon.hm}-kor nagy adat jön: ${z.soon.name}.`);
  return { pro, con };
}
const HM = (at: number) => new Date(at * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }), CUR = (c: string) => (c === "EUR" ? "€" : c === "USD" ? "$" : c);
const sized = (c: Coach) => (!c.w ? "" : c.lot > 0 ? `${n2(c.lot)} lot, stopnál −${n0(c.loss)} ${CUR(c.cur)}${c.capped ? " (a vizsga határa miatt kisebb)" : ""}` : "ekkora stophoz a legkisebb méret is túl nagy");
/** The private Telegram message, and with the marks taken off the same text in the journal. */
export function coachText(c: Coach, at: number): string {
  const pro = c.ai ? [c.ai.for].filter(Boolean) : c.pro ?? [], con = c.ai ? [c.ai.against, c.ai.wrong].filter(Boolean) : c.con ?? [];
  return `🧠 <b>Coach · arany ${c.side > 0 ? "VÉTEL" : "ELADÁS"}</b> · ${HM(at)}\n${c.rules.map((r) => `${jelName(r.rule)} (${TF[r.tf] ?? r.tf})`).join(", ")}\n\n<b>${c.w ? `${VERDICT[String(c.w)]} vállalnám` : VERDICT["0"]}</b>${c.w ? `: ${sized(c)}` : ""}\n${c.ai?.reason || plainWhy(c)}\n${pro.length || con.length ? `\n${[...pro.map((x) => `👍 ${x}`), ...con.map((x) => `👎 ${x}`)].join("\n")}\n` : ""}\nBelépő ${n1(c.entry)} · stop ${n1(c.stop)} (${n1(Math.abs(c.entry - c.stop))} $)${c.steps?.length || c.target === null ? "" : ` · cél ${n1(c.target)}`}${c.steps?.length ? `\n${stepsLine(c)}` : ""}${c.room === null ? "" : `\nA vizsga határáig még ${n0(Math.max(0, c.room))} ${CUR(c.cur)} van.`}\n\nVélemény, te döntesz. Nem befektetési tanács.`;
}
/** A rule is about one average quarter-hour move from its signal: what would happen, before it happens. Journal only. */
export function nearText(c: Coach, px: number, close: number): string {
  return `<b>Készülök: ${jelName(c.rules[0].rule)} (${TF[c.rules[0].tf]}), ${c.side > 0 ? "vétel" : "eladás"}</b>\n${Math.abs(c.entry - px) < 0.05 ? `Ha ${HM(close)}-kor itt, ${n1(px)} körül zár a gyertya, jelez.` : `Ha ${HM(close)}-kor ${n1(c.entry)} ${c.entry >= px ? "fölött" : "alatt"} zár a gyertya, jelez. Most ${n1(px)}, még ${n1(Math.abs(c.entry - px))} $ kell.`}\nStop ${n1(c.stop)}${c.target === null || c.steps?.length ? "" : `, cél ${n1(c.target)}`} lenne. ${c.steps?.length ? `${stepsLine(c)}\n` : ""}${c.w ? `${VERDICT[String(c.w)]} vállalnám: ${sized(c)}.` : "Most kihagynám."}\n${[c.code.why.join(" "), ...(c.pro ?? []), ...(c.con ?? [])].filter(Boolean).join(" ")}`;
}
export const leftText = (rule: string, tf: string, side: 1 | -1, px: number) => `${jelName(rule)} (${TF[tf]}), ${side > 0 ? "vétel" : "eladás"}: eltávolodott tőle az ár (${n1(px)}). Ezen a gyertyán már nem számítok rá.`;
/** Once an hour: where the market stands. Journal only. */
export function hourText(o: { px: number; names: string[]; z: Scene; near: { name: string; side: 1 | -1; price: number; close: number } | null }, at: number): string {
  const by = (s: number) => o.names.filter((_, i) => o.z.trends[i] === s), li = [by(1).length && `emelkedik: ${by(1).join(", ")}`, by(-1).length && `esik: ${by(-1).join(", ")}`].filter(Boolean).join("; "), all = [...o.z.levels.map((l) => ({ p: l.price, n: l.name })), ...o.z.pools.above.map((p) => ({ p, n: "érintetlen csúcs" })), ...o.z.pools.below.map((p) => ({ p, n: "érintetlen mélypont" }))];
  const u = all.filter((x) => x.p > o.px).sort((a, b) => a.p - b.p)[0], d = all.filter((x) => x.p < o.px).sort((a, b) => b.p - a.p)[0];
  return `<b>${HM(at)} · arany ${n1(o.px)}</b>\n${li ? `Trend: ${li}.` : "Nincs tiszta trend."}\n${[u && `Fölötte ${n1(u.p)} (${u.n})`, d && `alatta ${n1(d.p)} (${d.n})`].filter(Boolean).join(", ")}.\n${o.near ? `Legközelebb: ${o.near.name}, ${o.near.side > 0 ? "vétel" : "eladás"}, ha ${HM(o.near.close)}-kor ${Math.abs(o.near.price - o.px) < 0.05 ? "itt" : `${n1(o.near.price)} ${o.near.price >= o.px ? "fölött" : "alatt"}`} zár.` : "Most egyik szabály sincs jel közelében."}${o.z.soon ? `\n${o.z.soon.hm}-kor nagy adat: ${o.z.soon.name}.` : ""}`;
}
const eur = (c: Coach, x: number) => `${x * c.loss >= 0 ? "+" : "−"}${n0(Math.abs(x * c.loss))} ${CUR(c.cur)}`;
export const stepsLine = (c: Coach) => (c.steps?.length ? `🎯 ${c.steps.map((s, i) => `${c.steps!.length > 1 ? `${i + 1}. cél` : "Cél"} ${n1(s.price)}${c.steps!.length > 1 ? ` (${s.share} % ki)` : ""}`).join(" · ")}` : "");
/** A target of the plan has been reached. */
export function stepText(c: Coach, i: number): string {
  const s = c.steps![i], rest = c.steps!.slice(i + 1), left = rest.reduce((a, x) => a + x.share, 0), got = c.steps!.slice(0, i + 1).reduce((a, x) => a + (x.share / 100) * (Math.abs(x.price - c.entry) / Math.abs(c.entry - c.stop)), 0);
  return `<b>🎯 ${i + 1}. cél megvan: ${n1(s.price)}</b>\n${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"} ${n1(c.entry)}-ról.\nA terv szerint most ${s.share} % ki, a maradék ${left} % stopja ${i ? `az előző célra (${n1(c.steps![i - 1].price)})` : `a belépőre (${n1(c.entry)})`} megy.${c.loss ? ` Eddig ${eur(c, got)}.` : ""}\nKövetkező cél ${n1(rest[0].price)}, még ${n1(Math.abs(rest[0].price - s.price))} $.`;
}
/** How the plan ended. */
export function endCoach(c: Coach, r: { hits: number; out: number | null; sum: number }): string {
  const n = c.steps?.length ?? 0, how = n && r.hits === n ? "Minden cél megvolt" : r.hits ? `${r.hits} cél megvolt, a maradék a behúzott stopnál ment ki` : "Stop";
  return `<b>${r.sum > 0.005 ? "✅" : r.sum < -0.005 ? "❌" : "➖"} Lezárult: ${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"}</b>\n${how}. ${c.w && c.loss ? `${n2(c.lot)} lottal, díj nélkül ${eur(c, r.sum)} lett volna.` : `Ezt kihagytam volna, ${r.sum > 0 ? "de nyert" : "és nem is nyert"}.`}`;
}

export type Zone = { lo: number; hi: number; n: number; last: number };
/** Price areas where the market turned at least twice before (swing highs and lows of the given candles, grouped within 0.25 %): where sellers or buyers ran out earlier. The past of the level, not a promise. Nearest first. */
export function zones(b: Bar[], px: number, n = 3): { above: Zone[]; below: Zone[] } {
  const at = (h: number[], s: 1 | -1) => [...new Set(swings(h))].filter((i) => i >= 0).map((i) => ({ p: s * h[i], t: b[i].time })), all = [...at(b.map((x) => x.high), 1), ...at(b.map((x) => -x.low), -1)].sort((x, y) => x.p - y.p), z: Zone[] = [];
  for (const x of all) { const l = z[z.length - 1]; if (l && x.p - l.lo <= 0.0025 * px) { l.hi = x.p; l.n++; l.last = Math.max(l.last, x.t); } else z.push({ lo: x.p, hi: x.p, n: 1, last: x.t }); }
  const k = z.filter((x) => x.n >= 2); return { above: k.filter((x) => x.lo > px).slice(0, n), below: k.filter((x) => x.hi < px).reverse().slice(0, n) };
}

/** The long view from daily candles (Dec 31, Ádám: "minden csúcsot … napokra visszamenőleg, hosszú távra is", like a trader who waits for 3500 from 3600): the big direction, the untouched daily highs and lows still ahead, and the price at which the picture is wrong. */
export function bigText(d1: Bar[], px: number, trends: number[], h4: Bar[] = []): string {
  const y = d1.slice(-300), hi = Math.max(...y.map((x) => x.high)), lo = Math.min(...y.map((x) => x.low)), p = pools(y, px, 3), back = (n: number) => y.at(-1 - n)?.close, ch = (n: number) => { const c = back(n); return c ? `${n} nap alatt ${px >= c ? "+" : "−"}${n0(Math.abs(px - c))} $` : ""; };
  const d = trends[2] === trends[3] ? trends[2] : 0, last = (h: number[]) => { const i = swings(h).at(-1) ?? -1; return i < 0 ? null : h[i]; }, top = last(y.map((x) => x.high)), bot0 = last(y.map((x) => -x.low)), bot = bot0 === null ? null : -bot0;
  const way = (l: number[], w: string) => l.length ? `${w} érintetlen napi ${w === "Lefelé" ? "mélypontok" : "csúcsok"}: ${l.map((v) => `${n0(v)} (${n0(Math.abs(v - px))} $)`).join(", ")}.` : `${w} ${y.length} napon belül már nincs érintetlen napi ${w === "Lefelé" ? "mélypont" : "csúcs"}.`;
  const view = d < 0 ? `Nagy irány: lefelé, a napi és a heti trend is esik.${top !== null && top > px ? ` Ez addig él, amíg ${n0(top)} fölött nem zár egy nap.` : ""}` : d > 0 ? `Nagy irány: fölfelé, a napi és a heti trend is emelkedik.${bot !== null && bot < px ? ` Ez addig él, amíg ${n0(bot)} alatt nem zár egy nap.` : ""}` : "Nagy irány: vegyes, a napi és a heti trend nem egyezik. Ilyenkor nagy célra várni kevésbé van alapja.";
  // where earlier turns are missing, price has often little to stop at: seen on Dec 29, when below 3559 the next turning area was 3498–3503 (not measured as a rule yet)
  const q = zones(h4, px, 6), rg = (v: Zone) => (n0(v.lo) === n0(v.hi) ? n0(v.lo) : `${n0(v.lo)}–${n0(v.hi)}`), zt = (l: Zone[]) => l.slice(0, 3).map((v) => `${rg(v)} (${v.n} fordulat)`).join(", ");
  const hole = (l: Zone[], down: boolean) => { for (let i = 1; i < l.length; i++) { const g = down ? l[i - 1].lo - l[i].hi : l[i].lo - l[i - 1].hi; if (g >= 0.01 * px) return `${n0(down ? l[i - 1].lo : l[i - 1].hi)} ${down ? "alatt" : "fölött"} ${n0(g)} $-on át nincs korábbi fordulópont, a következő ${rg(l[i])}.`; } return ""; };
  const turn = [q.below.length && `Esésnél itt fogyhatnak el az eladók: ${zt(q.below)}. ${hole(q.below, true)}`.trim(), q.above.length && `Emelkedésnél itt fogyhatnak el a vevők: ${zt(q.above)}. ${hole(q.above, false)}`.trim()].filter(Boolean).join("\n");
  return `<b>Nagy kép · arany ${n1(px)}</b>\n${view}\n${way(p.below, "Lefelé")}\n${way(p.above, "Fölfelé")}${turn ? `\n${turn}` : ""}\nAz elmúlt ${y.length} nap csúcsa ${n0(hi)}, mélypontja ${n0(lo)}: most a sáv ${Math.max(0, Math.min(100, Math.round(((px - lo) / (hi - lo || 1)) * 100)))} %-ánál járunk. ${[ch(5), ch(20)].filter(Boolean).join(", ")}.`;
}
/** Most of the way is done: how little is left to win and how much stands to be given back. The choice is his; closing early did not beat holding in our tests. */
export function almostText(c: Coach, px: number): string | null {
  const goal = c.steps?.at(-1)?.price ?? c.target; if (goal === null) return null; const all = c.side * (goal - c.entry), got = c.side * (px - c.entry), left = all - got; if (!(got >= 0.85 * all) || left <= 0) return null;
  return `<b>Közel a cél: ${jelName(c.rules[0].rule)}, ${c.side > 0 ? "vétel" : "eladás"}</b>\nMegvan ${n1(got)} $, a célig már csak ${n1(left)} $ van. Ha innen a belépőig visszafordul, a megszerzett ${n1(got)} $-t adod vissza a maradék ${n1(left)} $-ért. Itt érdemes eldönteni, hogy kiveszed-e, vagy közelebb húzod a stopot.`;
}
