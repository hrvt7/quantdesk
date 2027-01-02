// The Coach beyond gold (Dec 31, Ádám: "nem csak az aranyat … a bitcoinon is van olyan pozíció, amit el tudunk kapni", "meg az összes többi is"): Bitcoin, Ethereum, silver, EUR/USD.
// Per market the same as on gold (Dec 31, Ádám: "mindegyikre adjon jelzést és ugyanúgy mutasson, írjon mindent, mint aranyon"): the picture of the minute, a line at every quarter-hour close, what it is getting ready for, its opinion on a signal, targets, endings, the hourly line, the long view.
// The rules announced are the ones whose long test on that very market was not negative; none of them is proven there, and the opinion says so (never more than half risk). No lot and no money: the lot value differs from broker to broker. Journal only.
import type { SupabaseClient } from "@supabase/supabase-js";
import { levelsOf } from "@/lib/advisor";
import { almostText, argue, band as bandOf, bandText, bigText, coachText, endCoach, hourText, ladder, leftText, MARK, nearText, nowOf, play, place, pools, runs as runRule, runSteps, stepText, TF, votes, weigh, wide, zones, type Coach, type Scene } from "@/lib/coach";
import { BT_REF } from "@/lib/btref";
import { fourTrends, TREND_NAMES } from "@/lib/earlyrange";
import { eurGap } from "@/lib/elo/spot";
import { barOpen, marketOpen, traded } from "@/lib/hours";
import { COST_MAX, costShare } from "@/lib/costs";
import { BTC_SET, isNight, jelName, twin } from "@/lib/jelzes";
import { blackout, upcoming } from "@/lib/macro";
import { nearest, RULES, type Rule } from "@/lib/kozel";
import { loadBars, type Bar, type TF as Tfm } from "@/lib/market";
import { marketOf, type Trade } from "@/lib/naplo";
import { turns } from "@/lib/poz";
import { inst } from "@/lib/piacok";
import { n1, priced } from "@/lib/szam";
import { fits, tervOf } from "@/lib/terv";
import { follow, type Say } from "./sajat";
import { luckOf } from "./szeria";
import { fresh as bigBar, unusualText } from "@/lib/szokatlan";
import { closedPic } from "./zarva";
import { desk } from "@/lib/mind";
import { digitsOf } from "@/lib/szam";
import { stateOf, stateView } from "@/lib/elo/state";
import { factsOf, opinion, ruleFacts } from "@/lib/velemeny";
import { headsFor } from "./hirek";
import { geoFact, type Geo } from "@/lib/helyzet";
import { fkHitText, fkText, reached, scenarios, type Fk } from "@/lib/forgatokonyv";
export const MARKETS: [string, string][] = [["BTC", "Bitcoin"], ["ETH", "Ethereum"], ["SILVER", "Ezüst"], ["EURUSD", "EUR/USD"]];
/** The dollar index of the exchange per market: the spot price brokers quote. */
const SPOT: Record<string, string> = { BTC: "OKXI:BTC-USD", ETH: "OKXI:ETH-USD", SILVER: "OKXI:XAG-USD" };
/** Average of 100 € risked in the long test of that very market. */
const ref = (rule: string, m: string, tf: string) => BT_REF[`${rule}|${m}|${tf}`] ?? null;
/** Every rule of the lab whose long test on that market was not negative, and on Bitcoin the six trend rules that are announced anyway. */
const told = (rule: string, m: string, tf: string) => !twin(rule) && ((ref(rule, m, tf)?.[1] ?? -1) > 0 || (m === "BTC" && BTC_SET.has(`${rule}|${tf}`)));
/** The rules it can see coming: the ones lib/kozel.ts can compute ahead, and the trend rules on the hourly and the four-hour chart. */
const LIST: Rule[] = [...RULES, ...(["donchian", "turtle55", "macd_cross"] as const).flatMap((key) => (["1h", "4h"] as const).filter((tf) => !RULES.some((r) => r.key === key && r.tf === tf)).map((tf) => ({ key, tf, name: RULES.find((r) => r.key === key)?.name ?? jelName(key), wait: "" })))];
const vol = (b: Bar[], n = 14) => { let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close); return s / n; };
type Row = { id: string; symbol: string; strategy: string; timeframe: string; side: string; entry: number | string; stop: number | string; init_stop: number | string | null; target: number | string; opened_at: string };
type In = { sb: SupabaseClient; token: string; dry: boolean; now: number; nowS: number; seen: string[]; running: { id: string; data: Coach }[]; trades: Trade[]; px: Record<string, number>; plans: { id: string; fk?: Fk[] }[]; geo: Geo | null; say: Say; ask: { left: () => boolean; go: (b: object) => Promise<{ content: { type: string; input?: unknown }[]; usage?: unknown }> } | null; tell: (text: string) => Promise<unknown> };   // tell: his private Telegram (Dec 31, Ádám: "jöhet Telegramra is")
export async function others(o: In): Promise<string[]> {
  const { data } = await o.sb.from("scalp_trades").select("id,symbol,strategy,timeframe,side,entry,stop,init_stop,target,opened_at").eq("account", "lab").in("symbol", MARKETS.map(([k]) => k)).is("closed_at", null).order("opened_at", { ascending: false }).limit(200);
  return (await Promise.all(MARKETS.map(([m, name]) => one(o, m, name, ((data ?? []) as Row[]).filter((r) => r.symbol === m)).catch((e) => `${m}: ${String(e).slice(0, 120)}`)))).filter((x): x is string => !!x);
}
async function one(o: In, m: string, name: string, open: Row[]): Promise<string | null> {
  const { nowS } = o, hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }); if (!marketOpen(m, nowS)) { await closedPic({ sb: o.sb, token: o.token, dry: o.dry, nowS, seen: o.seen, say: o.say }, m, name); return null; } const src = inst(m)!.binance, okx = src.startsWith("OKX:"), sp = SPOT[m], full = () => Promise.all([loadBars(src, "15m", 700), loadBars(src, "1h", 700), loadBars(src, "4h", 400), loadBars(src, (okx ? "1Dutc" : "1d") as Tfm, 300)]);
  // Spot prices, as on gold (Dec 31, Ádám: "ne csak aranyon jöjjön azonnali ár, minden másra is"). Measured that evening on 4-hour closes: Bitcoin and Ethereum in USDT stood 0.03–0.15 % above the dollar index, the silver contract 0.02–0.10 $ above spot,
  // and EUR/USDT 4–18 pips away, each wandering. Levels: the exchange's dollar index (sp); EUR/USD has no usable index, its candles move by the distance from a bank's quote of this minute.
  // The rules of the lab run on the contract (k15, k1, k4), moved by the distance of this minute.
  const [kk, ix, bank] = await Promise.all([sp ? Promise.all([loadBars(src, "15m", 700), loadBars(src, "1h", 300), loadBars(src, "4h", 300)]) : full(), sp ? Promise.all([loadBars(sp, "15m", 700), loadBars(sp, "1h", 700), loadBars(sp, "4h", 400), loadBars(sp, "1Dutc" as Tfm, 300)]).catch(() => null) : null, m === "EURUSD" ? eurGap(o.now).catch(() => null) : null]);
  const k15 = kk[0], k1 = kk[1], k4 = kk[2], kLast = k15[k15.length - 1]?.close ?? 0, good = !!ix && ix[0].length > 300 && ix[1].length > 600 && ix[2].length > 300 && ix[3].length > 200 && ix[0][ix[0].length - 1].time === k15[k15.length - 1]?.time && Math.abs(kLast / ix[0][ix[0].length - 1].close - 1) < 0.012;
  const [r15, r1, r4, rd] = good ? ix! : sp ? await full() : (kk as Bar[][]); if (r15.length < 60 || nowS - r15[r15.length - 1].time > 1800 || !kLast) return `${m}: régi ár`;
  // the price of his own trading program when it sends one: everything moves by the same difference
  const last = r15[r15.length - 1].close, mine = Object.entries(o.px).find(([s]) => marketOf(s) === m)?.[1], now0 = mine && Math.abs(mine / last - 1) < 0.01 ? mine : good ? last : bank != null ? last - bank : last, gap = last - now0, gapK = kLast - now0;
  const sh = (g: number) => (b: Bar[]) => (g ? b.map((x) => ({ ...x, open: x.open - g, high: x.high - g, low: x.low - g, close: x.close - g })) : b), mv = sh(gap), mk = sh(gapK), shut = (b: Bar[], sec: number) => mv(b.filter((x) => x.time + sec <= nowS && barOpen(m, x.time, sec))), px = last - gap;
  const l15 = mv(r15), m15 = shut(r15, 900), h1 = shut(r1, 3600), h4 = shut(r4, 14400), d1 = shut(rd, 86400), tr = fourTrends(h1, h4, d1, nowS, m), zn = zones(h4, px, 8), id = (x: string) => `${m}~${x}`, eur = (r: number) => `${r >= 0 ? "+" : "−"}${Math.abs(Math.round(r * 100))} €`;
  const refM = (rule: string, tf: string) => { const q = ref(rule, m, tf); return q ? [q[0], q[1]] as [number, number] : null; }, quiet = isNight(o.now) && m !== "BTC";   // Bitcoin is watched at night too, as in the lab
  const next = upcoming(o.now, 5).find((e) => e.impact === "magas" && Date.parse(e.at) > o.now && Date.parse(e.at) < o.now + 6 * 3600e3), z: Scene = { trends: tr, levels: levelsOf(m15, d1, nowS, m), pools: pools(h1.slice(-240), px), soon: next ? { name: next.name, hm: hm(Date.parse(next.at) / 1000) } : null }, news = blackout(m, o.now)?.name ?? null;
  const plan = (c: { rules: { rule: string; tf: string }[]; side: 1 | -1; entry: number; stop: number; target: number | null }) => runRule(c.rules) ? { steps: runSteps(c, zones(h1.slice(-500), c.entry, 6)), run: true } : { steps: ladder(c, zones(h4, c.entry, 8)) };
  /** The same opinion as on gold, without lot and money. */
  const judge = (c: { rules: { rule: string; tf: string }[]; side: 1 | -1; entry: number; stop: number; target: number | null }, at: number, rest: Row[]): Coach => priced(m, () => { const v = votes(rest, c.rules, c.side), code = weigh({ ...c, px: at, against: v.against.length, news, ref: refM }); return { ...c, code: { w: code.w, why: code.why }, w: code.w, lot: 0, loss: 0, capped: false, limit: 0, cur: "", balance: null, room: null, votes: v, ...argue({ ...c, votes: v }, z), ...plan(c), at: nowS, m, name }; });
  for (const side of [1, -1] as const) {   // new trades of the lab
    const l = open.filter((r) => told(r.strategy, m, r.timeframe) && costShare(m, Number(r.entry), Number(r.init_stop ?? r.stop)) <= COST_MAX &&   // no signal where the costs would take more than a fifth of the risk (Jan 1 audit: Ethereum)
      r.side === (side > 0 ? "buy" : "sell") && (o.dry ? m === "BTC" : o.now - Date.parse(r.opened_at) < 10 * 60e3 && !o.seen.includes(id(r.id)))).slice(0, o.dry ? 1 : 99); if (!l.length) continue;   // rehearsal: the newest open Bitcoin trade of each side
    const best = [...l].sort((a, b) => (ref(b.strategy, m, b.timeframe)?.[1] ?? -1) - (ref(a.strategy, m, a.timeframe)?.[1] ?? -1))[0], entry = Number(best.entry) - gapK, stop = Number(best.init_stop ?? best.stop) - gapK, far = Number(best.target) - gapK, target = Math.abs(far - entry) > 20 * Math.abs(entry - stop) ? null : far;
    const rules = [best, ...l.filter((x) => x !== best)].map((r) => ({ rule: r.strategy, tf: r.timeframe })), c: Coach = { ...judge({ rules, side, entry, stop, target }, px, open.filter((q) => !l.some((x) => x.id === q.id))), luck: await luckOf(o.sb, best.strategy, m, best.timeframe).catch(() => "") };
    const first = priced(m, () => coachText(c, nowS)), mine = await o.say(id(best.id), "signal", first, c);   // the coded verdict is stored first, so a failed AI call loses nothing
    if (!mine && !o.dry) continue; let done = c;
    if (o.ask && c.code.w && !o.ask.left()) done = { ...c, note: "a napi AI-keret elfogyott" };
    else if (o.ask && (c.code.w || o.dry)) { const g = digitsOf(m)[0], f = (x: number) => +x.toFixed(g), lv = z.levels, p = z.pools, st = stateOf(h1, h4), day = m15.filter((x) => x.time > nowS - 86400), atr = { "15m": vol(m15), "1h": vol(h1), "4h": vol(h4) };
      const facts = factsOf({ name, m, c, px, digits: g, now: o.now, heads: await headsFor(m, name, o.now).catch(() => null), geo: geoFact(o.geo, o.now), rules: ruleFacts(rules, refM), extra: {
        trendek: Object.fromEntries(TREND_NAMES.map((n, i) => [n, tr[i] > 0 ? "fel" : tr[i] < 0 ? "le" : "nincs"])), piac_allapota: st ? stateView(st, side) : null, elmult_24_ora: day.length ? { csucs: f(Math.max(...day.map((x) => x.high))), melypont: f(Math.min(...day.map((x) => x.low))) } : null,
        szintek: lv.map((q) => ({ nev: q.name, ar: f(q.price) })), erintetlen_oras_csucsok_folottunk: p.above.map(f), erintetlen_oras_melypontok_alattunk: p.below.map(f), atlagos_mozgas: { "15 perc": f(atr["15m"]), "1 óra": f(atr["1h"]), "4 óra": f(atr["4h"]) },
        asztal: desk({ symbol: m, price: px, digits: g, now: nowS, m15, h1, d1, atr, open: [] }), naptar: upcoming(o.now, 3).map((e) => ({ mi: e.name, mikor: new Date(e.at).toLocaleString("hu-HU", { timeZone: "Europe/Vienna", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }), hatas: e.impact })) } });
      done = await opinion(c, facts, o.ask.go); }
    const text = priced(m, () => coachText(done, nowS)); if (o.dry) { await o.say(id(`proba-${side}`), "proba", text, { usage: done.usage, note: done.note }); continue; }
    { if (done !== c) await o.sb.rpc("coach_put", { token: o.token, id: id(best.id), data: { ...done, kind: "signal", text }, claim: false }); await o.tell(text).catch(() => false); for (const x of l) if (x.id !== best.id) await o.sb.rpc("coach_put", { token: o.token, id: id(x.id), data: { with: best.id }, claim: true }); }
  }
  const plan1 = async (i: string, kind: string, text: string, side: number) => { if (await o.say(i, kind, text, { side })) await o.tell(`🧠 ${text}\n\nTerv, te döntesz. Nem befektetési tanács.`).catch(() => false); };
  for (const e of o.running.filter((x) => x.id.startsWith(`${m}~`))) {   // the plan of each signal, followed on 15m candles from the signal on
    const d0 = e.data; if (!d0?.steps || !d0.at) continue; const d = { ...d0, m, name } as Coach, r = play({ ...d, steps: d.steps! }, l15.filter((x) => x.time >= Math.floor(d.at! / 900) * 900), d.run ? turns(h1, d.side) : []);
    for (let i = 0; i < Math.min(r.hits, d.run ? 4 : d.steps!.length - 1); i++) await plan1(id(`t${i + 1}-${e.id.slice(m.length + 1)}`), "step", priced(m, () => stepText(d, i)), d.side);
    if (r.out !== null) { await plan1(`end-${e.id}`, "end", priced(m, () => endCoach(d, r)), d.side); continue; }
    const t = priced(m, () => almostText(d, px)); if (t) await o.say(`most-${e.id}`, "most", t, { side: d.side });
  }
  const own = await follow({ m, trades: o.trades, seen: o.seen, h1, now15: l15, m15, px, nowS, perDollar: 0, cur: "", say: o.say, tell: async () => false });   // the lot size of these markets differs from broker to broker: no money amounts
  const q15 = mk(k15), cur4 = Math.floor(q15[q15.length - 1].time / 14400) * 14400, part = q15.filter((x) => x.time >= cur4), b4 = [...mk(k4).filter((x) => x.time < cur4), { ...part[0], time: cur4, high: Math.max(...part.map((x) => x.high)), low: Math.min(...part.map((x) => x.low)), close: px }];
  const nears = nearest({ "15m": traded(m, q15, 900), "1h": traded(m, mk(k1), 3600), "4h": traded(m, b4, 14400) }, tr, LIST.filter((r) => told(r.key, m, r.tf)), 0.03).filter((x) => x.hit && x.at > nowS && !open.some((q) => q.strategy === x.rule.key && q.timeframe === x.rule.tf)).map((x) => ({ ...x, hit: x.hit!, far: Math.abs(x.hit!.price - px) })).sort((a, b) => a.far - b.far), near = nears[0], band = vol(m15);
  if (!quiet) {   // what it is getting ready for: a rule that one average quarter-hour move could set off, once per candle
    const key = (x: { rule: Rule; at: number }, sd: number) => `${x.rule.key}|${x.rule.tf}|${sd}|${x.at}`;
    for (const x of nears.filter((y) => y.far <= band).slice(0, 3)) { const h = x.hit; if (o.seen.includes(id(`near-${key(x, h.side)}`))) continue; const c = judge({ rules: [{ rule: x.rule.key, tf: x.rule.tf }], side: h.side, entry: h.price, stop: h.stop, target: h.target }, h.price, open); await o.say(id(`near-${key(x, h.side)}`), "near", priced(m, () => nearText(c, px, x.at)), { side: h.side }); }
    for (const q of o.seen.filter((y) => y.startsWith(id("near-")))) {   // it was close on this very candle, and has gone three times as far
      const k = q.slice(m.length + 6), [rule, tf, sd, at] = k.split("|"), side = Number(sd) as 1 | -1; if (Number(at) <= nowS || open.some((y) => y.strategy === rule && y.timeframe === tf)) continue;
      const x = nears.find((y) => y.rule.key === rule && y.rule.tf === tf && y.hit.side === side); if (!x || x.far > 3 * band) await o.say(id(`left-${k}`), "left", priced(m, () => leftText(rule, tf, side, px, name)), { side });
    }
  }
  if (!quiet) {   // an unusually large candle (lib/szokatlan.ts), to his Telegram too: the range on the prices he sees, the volume from the contract
    const v15 = new Map(k15.map((x) => [x.time, x.volume])), a = m15.map((x) => ({ ...x, volume: v15.get(x.time) ?? 0 })), u = nowS - (a.at(-1)?.time ?? 0) < 1800 ? bigBar(a) : null; if (u) { const x = priced(m, () => unusualText(name, m, "15m", u)); if (await o.say(id(`szok-${u.time}`), "hour", x, { side: u.side })) await o.tell(`⚡ ${x} Nem befektetési tanács.`).catch(() => false); }
    if (m === "BTC" || m === "ETH") { const v1 = new Map(k1.map((x) => [x.time, x.volume])), b = h1.map((x) => ({ ...x, volume: v1.get(x.time) ?? 0 })), w = nowS - (b.at(-1)?.time ?? 0) < 4500 ? bigBar(b) : null; if (w) { const x = priced(m, () => unusualText(name, m, "1h", w)); if (await o.say(id(`szok1h-${w.time}`), "hour", x, { side: w.side })) await o.tell(`⚡ ${x} Nem befektetési tanács.`).catch(() => false); } }
  }
  const wd = priced(m, () => wide(h1, h4, d1, px, nowS));
  if (!quiet) { const fresh: string[] = []; for (const x of wd.hot) if (await o.say(id(`wide-${x.key}`), "hour", priced(m, () => `<b>${name}, nagyobb idősík · ${n1(px)}</b>\n${x.text}`))) fresh.push(x.text); if (fresh.length) await o.tell(priced(m, () => `🔭 <b>${name}, nagyobb idősík · ${n1(px)}</b>\n${fresh.join("\n")}\n\nTény, nem jelzés. Nem befektetési tanács.`)).catch(() => false); }
  const tv = priced(m, () => { const t = tervOf(h1, h4, d1, px, tr, nowS); if (t && near) t.near = fits(t, `${near.rule.name} (${TF[near.rule.tf]})`, near.hit.side, near.hit.price); return t; });   // the plan (lib/terv.ts), on the page only
  const pic = priced(m, () => ({ ...nowOf({ px, at: nowS, m15, z: zn, runs: [], trends: tr, soon: null, near: near ? `${near.rule.name} (${TF[near.rule.tf]}), ${near.hit.side > 0 ? "vétel" : "eladás"}, ${hm(near.at)}-kor ${n1(near.hit.price)} ${near.hit.price >= px ? "fölötti" : "alatti"} zárásnál.` : null }), own, mt5: false, m, wide: wd, plan: tv, ...(m === "EURUSD" ? { off: +gapK.toFixed(5) } : {}) }));
  const c15 = m15[m15.length - 1], slot = c15.time, text = `<b>${name}</b>${MARK}${JSON.stringify(pic)}`; if (o.dry) { await o.say(id("pic"), "pic", text); return null; }
  // one row per market is the picture: a new one each quarter of an hour, the one before is emptied so that it does not push the messages out of the window
  if (await o.say(id(`pic-${slot}`), "pic", text)) { for (const x of o.seen.filter((q) => q.startsWith(id("pic-")) && Number(q.slice(m.length + 5)) < slot).sort((a, b) => Number(b.slice(m.length + 5)) - Number(a.slice(m.length + 5))).slice(0, 2)) await o.sb.rpc("coach_put", { token: o.token, id: x, data: { kind: "left" }, claim: false }); }
  else await o.sb.rpc("coach_put", { token: o.token, id: id(`pic-${slot}`), data: { kind: "pic", text }, claim: false });
  const bd = bandOf(m15), pb = bandOf(m15.slice(0, -1)), was = pb ? place(pb, m15[m15.length - 2].close) : null, at = bd ? place(bd, c15.close) : null, brk = at === "lo2" || at === "hi2" || (at === "in" && (was === "lo2" || was === "hi2"));
  void brk; if (nowS - slot < 1800 && (!quiet || own.length > 0)) await o.say(id(`bar-${slot}`), "bar", priced(m, () => bandText(bd, c15, was, zn).text.replace("<b>", `<b>${name}: `)));   // a line at every quarter-hour close, as on gold
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date(o.now))) % 24, day = new Date(o.now).toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" }); if (!quiet) await o.say(id(`big-${day}-${h >= 20 ? 20 : h >= 14 ? 14 : h >= 8 ? 8 : 0}`), "big", priced(m, () => bigText(d1, px, tr, h4, name)));
  // scenarios ahead of the market (lib/forgatokonyv.ts): once a morning, and a message when the price gets to a zone
  if (h >= 8 && !o.seen.includes(id(`fk-${day}`))) { const bias = tv?.bias ?? 0, l = scenarios(zones(h4, px, 8), px, vol(h1), bias, nowS); if (l.length) { const t = priced(m, () => fkText(name, px, bias, l, nowS)); if (await o.say(id(`fk-${day}`), "hour", t, { fk: l })) await o.tell(t).catch(() => false); } }
  for (const p of o.plans.filter((x) => x.id.startsWith(id("fk-")))) for (const f of p.fk ?? []) { const k = `${p.id.replace("~fk-", "~fkhit-")}-${f.side}`; if (o.seen.includes(k) || nowS > f.until || !reached(f, l15.filter((x) => x.time >= f.at), px)) continue; const t = priced(m, () => fkHitText(name, f, px)); if (await o.say(k, "hour", t, { side: f.side })) await o.tell(t).catch(() => false); }
  const H = Math.floor(nowS / 3600) * 3600; if (!quiet && nowS - H < 900) await o.say(id(`hour-${H}`), "hour", priced(m, () => hourText({ name, px, names: TREND_NAMES, z, near: near ? { name: `${near.rule.name} (${TF[near.rule.tf]})`, side: near.hit.side, price: near.hit.price, close: near.at } : null }, nowS)));
  return null;
}
