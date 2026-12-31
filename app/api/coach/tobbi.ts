// The Coach beyond gold (Dec 31, Ádám: "nem csak az aranyat … a bitcoinon is van olyan pozíció, amit el tudunk kapni", "meg az összes többi is"): Bitcoin, Ethereum, silver, EUR/USD.
// Per market: the picture of the minute, a line when a quarter-hour close breaks the band or falls back into it, the long view, and the trend rules of the lab. On these markets the rules are not proven, several lost in the long test; the message says so. Journal only.
import type { SupabaseClient } from "@supabase/supabase-js";
import { band as bandOf, bandText, bigText, MARK, nowOf, play, place, runs as runRule, runSteps, stepsLine, TF, zones, type Coach } from "@/lib/coach";
import { BT_REF } from "@/lib/btref";
import { fourTrends } from "@/lib/earlyrange";
import { marketOpen } from "@/lib/hours";
import { BTC_SET, jelName } from "@/lib/jelzes";
import { nearest, RULES, type Rule } from "@/lib/kozel";
import { loadBars, type Bar, type TF as Tfm } from "@/lib/market";
import { marketOf, type Trade } from "@/lib/naplo";
import { turns } from "@/lib/poz";
import { inst } from "@/lib/piacok";
import { n1, priced } from "@/lib/szam";
import { follow, type Say } from "./sajat";
export const MARKETS: [string, string][] = [["BTC", "Bitcoin"], ["ETH", "Ethereum"], ["SILVER", "Ezüst"], ["EURUSD", "EUR/USD"]];
/** Average of 100 € risked in the long test of that very market. */
const ref = (rule: string, m: string, tf: string) => BT_REF[`${rule}|${m}|${tf}`] ?? null;
/** Bitcoin: the six trend rules that are announced anyway. Elsewhere only the ones that did not lose in the test. */
const told = (rule: string, m: string, tf: string) => BTC_SET.has(`${rule}|${tf}`) && (m === "BTC" || (ref(rule, m, tf)?.[1] ?? -1) > 0);
const LIST: Rule[] = (["donchian", "turtle55", "macd_cross"] as const).flatMap((key) => (["1h", "4h"] as const).map((tf) => ({ key, tf, name: RULES.find((r) => r.key === key)?.name ?? jelName(key), wait: "" })));
type Row = { id: string; symbol: string; strategy: string; timeframe: string; side: string; entry: number | string; stop: number | string; init_stop: number | string | null; target: number | string; opened_at: string };
type In = { sb: SupabaseClient; token: string; dry: boolean; now: number; nowS: number; seen: string[]; running: { id: string; data: Coach }[]; trades: Trade[]; px: Record<string, number>; say: Say };
export async function others(o: In): Promise<string[]> {
  const { data } = await o.sb.from("scalp_trades").select("id,symbol,strategy,timeframe,side,entry,stop,init_stop,target,opened_at").eq("account", "lab").in("symbol", MARKETS.map(([k]) => k)).is("closed_at", null).order("opened_at", { ascending: false }).limit(200);
  return (await Promise.all(MARKETS.map(([m, name]) => one(o, m, name, ((data ?? []) as Row[]).filter((r) => r.symbol === m)).catch((e) => `${m}: ${String(e).slice(0, 120)}`)))).filter((x): x is string => !!x);
}
async function one(o: In, m: string, name: string, open: Row[]): Promise<string | null> {
  const { nowS } = o; if (!marketOpen(m, nowS)) return null; const src = inst(m)!.binance, okx = src.startsWith("OKX:"), [r15, r1, r4, rd] = await Promise.all([loadBars(src, "15m", 400), loadBars(src, "1h", 700), loadBars(src, "4h", 400), loadBars(src, (okx ? "1Dutc" : "1d") as Tfm, 300)]); if (r15.length < 60 || nowS - r15[r15.length - 1].time > 1800) return `${m}: régi ár`;
  // the price of his own trading program when it sends one: everything moves by the same difference
  const last = r15[r15.length - 1].close, mine = Object.entries(o.px).find(([s]) => marketOf(s) === m)?.[1], gap = mine && Math.abs(mine / last - 1) < 0.01 ? last - mine : 0, mv = (b: Bar[]) => b.map((x) => ({ ...x, open: x.open - gap, high: x.high - gap, low: x.low - gap, close: x.close - gap })), shut = (b: Bar[], sec: number) => mv(b.filter((x) => x.time + sec <= nowS)), px = last - gap;
  const l15 = mv(r15), m15 = shut(r15, 900), h1 = shut(r1, 3600), h4 = shut(r4, 14400), d1 = shut(rd, 86400), tr = fourTrends(h1, h4, d1, nowS, m), zn = zones(h4, px, 8), id = (x: string) => `${m}~${x}`, eur = (r: number) => `${r >= 0 ? "+" : "−"}${Math.abs(Math.round(r * 100))} €`;
  for (const side of [1, -1] as const) {   // new trades of the lab
    const l = open.filter((r) => told(r.strategy, m, r.timeframe) && r.side === (side > 0 ? "buy" : "sell") && o.now - Date.parse(r.opened_at) < 10 * 60e3 && !o.seen.includes(id(r.id))); if (!l.length) continue;
    const best = [...l].sort((a, b) => (ref(b.strategy, m, b.timeframe)?.[1] ?? -1) - (ref(a.strategy, m, a.timeframe)?.[1] ?? -1))[0], entry = Number(best.entry) - gap, stop = Number(best.init_stop ?? best.stop) - gap, rules = [best, ...l.filter((x) => x !== best)].map((r) => ({ rule: r.strategy, tf: r.timeframe })), steps = runSteps({ side, entry, stop }, zones(h1.slice(-500), entry, 6)), c = { rules, side, entry, stop, steps, run: true, at: nowS, loss: 0, w: 0 } as unknown as Coach, q = ref(best.strategy, m, best.timeframe), yes = tr.filter((x) => x === side).length;
    const text = priced(m, () => `<b>${name}: ${side > 0 ? "vétel" : "eladás"} jelzés</b>\n${rules.map((r) => `${jelName(r.rule)} (${TF[r.tf] ?? r.tf})`).join(", ")}\nBelépő ${n1(entry)} · stop ${n1(stop)} (${n1(Math.abs(entry - stop))} $)\n${stepsLine(c)}\nA 4 trendből ${yes} erre mutat.\n${q ? `Ezen a piacon a teszt ${q[0]} kötésből 100 € kockázatra átlag ${eur(q[1])} volt${q[1] < 0 ? ", vagyis vesztett" : ""}` : "Ezen a piacon nincs rá teszt"}. Nem bizonyított, csak figyeljük.`);
    if (await o.say(id(best.id), "signal", text, { rules, side, entry, stop, steps, run: true, at: nowS, m })) for (const x of l) if (x.id !== best.id) await o.sb.rpc("coach_put", { token: o.token, id: id(x.id), data: { with: best.id }, claim: true });
  }
  for (const e of o.running.filter((x) => x.id.startsWith(`${m}~`))) {
    const d = e.data; if (!d?.steps || !d.at) continue; const r = play({ ...d, steps: d.steps }, l15.filter((x) => x.time >= Math.floor(d.at! / 900) * 900), turns(h1, d.side)), head = `${jelName(d.rules[0].rule)}, ${d.side > 0 ? "vétel" : "eladás"}`;
    for (let i = 0; i < r.hits; i++) await o.say(id(`t${i + 1}-${e.id.slice(m.length + 1)}`), "step", priced(m, () => `<b>🎯 ${name}: ${i + 1}. cél megvan, ${n1(d.steps![i].price)}</b>\n${head} ${n1(d.entry)}-ról. ${i < 2 ? "A terv szerint 20 % ki" : "Nem zárunk belőle"}${i === 1 ? ", a stop a belépőre megy" : i > 1 ? ", a stop egy céllal mögötte" : ", a stop marad"}.`), { side: d.side });
    if (r.out !== null) await o.say(`end-${e.id}`, "end", `<b>${r.sum > 0.005 ? "✅" : r.sum < -0.005 ? "❌" : "➖"} ${name}, lezárult: ${head}</b>\n${r.turn ? "A maradék a fordulásnál ment ki" : r.hits ? "A maradék a behúzott stopnál ment ki" : "Stop"}. 100 € kockázatra, díj nélkül ${eur(r.sum)}.`, { side: d.side });
  }
  const own = await follow({ m, trades: o.trades, seen: o.seen, h1, now15: l15, m15, px, nowS, perDollar: 0, cur: "", say: o.say, tell: async () => false });   // the lot size of these markets differs from broker to broker: no money amounts
  const cur4 = Math.floor(l15[l15.length - 1].time / 14400) * 14400, part = l15.filter((x) => x.time >= cur4), b4 = [...mv(r4).filter((x) => x.time < cur4), { ...part[0], time: cur4, high: Math.max(...part.map((x) => x.high)), low: Math.min(...part.map((x) => x.low)), close: px }];
  const near = nearest({ "15m": l15, "1h": mv(r1), "4h": b4 }, tr, LIST.filter((r) => told(r.key, m, r.tf)), 0.03).filter((x) => x.hit && x.at > nowS && !open.some((q) => q.strategy === x.rule.key && q.timeframe === x.rule.tf)).sort((a, b) => Math.abs(a.hit!.price - px) - Math.abs(b.hit!.price - px))[0], hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
  const pic = priced(m, () => ({ ...nowOf({ px, at: nowS, m15, z: zn, runs: [], trends: tr, soon: null, near: near ? `${near.rule.name} (${TF[near.rule.tf]}), ${near.hit!.side > 0 ? "vétel" : "eladás"}, ${hm(near.at)}-kor ${n1(near.hit!.price)} ${near.hit!.price >= px ? "fölötti" : "alatti"} zárásnál.` : null }), own, mt5: false, m }));
  const c15 = m15[m15.length - 1], slot = c15.time, text = `<b>${name}</b>${MARK}${JSON.stringify(pic)}`; if (o.dry) { await o.say(id("pic"), "pic", text); return null; }
  // one row per market is the picture: a new one each quarter of an hour, the one before is emptied so that it does not push the messages out of the window
  if (await o.say(id(`pic-${slot}`), "pic", text)) { for (const x of o.seen.filter((q) => q.startsWith(id("pic-")) && Number(q.slice(m.length + 5)) < slot).sort((a, b) => Number(b.slice(m.length + 5)) - Number(a.slice(m.length + 5))).slice(0, 2)) await o.sb.rpc("coach_put", { token: o.token, id: x, data: { kind: "left" }, claim: false }); }
  else await o.sb.rpc("coach_put", { token: o.token, id: id(`pic-${slot}`), data: { kind: "pic", text }, claim: false });
  const bd = bandOf(m15), pb = bandOf(m15.slice(0, -1)), was = pb ? place(pb, m15[m15.length - 2].close) : null, at = bd ? place(bd, c15.close) : null, news = at === "lo2" || at === "hi2" || (at === "in" && (was === "lo2" || was === "hi2"));
  if (news && nowS - slot < 1800) await o.say(id(`bar-${slot}`), "bar", priced(m, () => bandText(bd, c15, was, zn).text.replace("<b>", `<b>${name}: `)));
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date(o.now))) % 24, day = new Date(o.now).toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" }); await o.say(id(`big-${day}-${h >= 14 ? 14 : 0}`), "big", priced(m, () => bigText(d1, px, tr, h4, name)));
  return null;
}
