// The AI analyst's 2 000 € account, every minute (pg_cron). It wakes only for a signal of a coded rule and decides: full, half or skip. No signal, no cost.
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { AI2K, AI2K_EUR, AI2K_USD, MAX_RISK, ai2kRule, ai2kSignals, ai2kSize, ai2kStopped, tooDear } from "@/lib/ai2k";
import { telegram } from "@/lib/alerts";
import { costShare, usedMargin } from "@/lib/costs";
import { DECIDER, WEIGHT, accountView, chase, clean, marketView, parseChoice, type Bars, type Signal } from "@/lib/elo/brain";
import { checkReleases } from "@/lib/elo/fresh";
import { eur, fpx, gapOf, mkt, setGap, tpx } from "@/lib/elo/en";
import type { ShowTrade } from "@/lib/elo/show";
import { goldGap } from "@/lib/elo/spot";
import { judge } from "@/lib/elo/desk";
import { deskSpread } from "@/lib/elo/deskload";
import { gapNotes, withGap } from "@/lib/elo/gaps";
import { stateOf, stateView } from "@/lib/elo/state";
import { marketOpen } from "@/lib/hours";
import { blackout, offHours } from "@/lib/macro";
import { MACRO_NOTE, macroSeries, macroView } from "@/lib/macronow";
import { loadBars, type Bar, type TF } from "@/lib/market";
import { ODDS_NOTE, oddsEn, oddsHu, oddsView } from "@/lib/odds";
import { ownRecent } from "@/lib/own";
import { MIND, desk, unargued, type Argument } from "@/lib/mind";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }), SRC = "OKX:XAU-USDT-SWAP", SEC: Record<string, number> = { "1m": 60, "15m": 900, "1h": 3600, "4h": 14400 };
const bars = async (tf: string, n: number): Promise<Bar[]> => { const now = Date.now() / 1000; return (await loadBars(SRC, tf as TF, n)).filter((x) => x.time + SEC[tf] <= now); };
const vol = (b: Bar[], n = 14) => { let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close); return s / n; };
const str = (d: string) => ({ type: "string" as const, description: d });
const TOOL: Anthropic.Tool = { name: "decide", description: "Record the decision. Always answer with this tool.", input_schema: { type: "object", properties: {
  context: str("Steps 1 and 2, one English sentence: direction of the daily and 4-hour picture, and where price stands between the levels."),
  thesis: str("Steps 3 and 4, one English sentence: what exactly happened, and why price should continue."),
  against: str("Step 8, one English sentence: the strongest concrete argument against this trade, with a level or a fact."),
  invalidation: str("Step 5, one short English sentence: at which PRICE the idea is wrong, and why there. Must contain a number."),
  decision: { type: "string", enum: ["full", "half", "skip"] }, reason: str("2-3 short English sentences in the first person for the viewer: what you see, why you decide this way, what speaks against it."),
  magyar: str("The same reason for the owner in HUNGARIAN, 1-2 short plain sentences."),
  conviction: { type: "integer", description: "1 = very uncertain, 5 = everything lines up" } }, required: ["context", "thesis", "against", "invalidation", "decision", "reason", "magyar", "conviction"] } };
const SYSTEM = `${MIND}

# Ezen a számlán (ez felülírja a fentieket, ahol eltér)
- Ez nem a nagy demószámla, hanem a saját 2000 eurós virtuális számlád. Csak arannyal kereskedsz. A trade_decision helyett a decide eszközt használod.
- Kötést nem te találsz ki: egy kódolt szabály jelzett, és te döntesz róla. Teljes méret (legfeljebb 2% kockázat), fél, vagy kihagyod.
- A stop és a cél a szabályé, ezeket nem változtatod. Az 5. és 6. lépésnél azt ítéled meg, hogy a kapott stop jó helyen van-e, és szabad-e az út a célig.
- A szabályok előnye kicsi, és a visszatesztben minden jel felvételéből jött össze. Kihagyni vagy felezni csak konkrét, az adatokban látható okból szabad. A két HRVT-szabály friss jele csak második vélemény: nem bizonyítottak, magukban sem mellette, sem ellene nem döntenek.
- Itt látod a kamatot, az inflációt és a dollárt is, hivatalos számokból. Ha beszélsz róluk, csak ezekkel a számokkal. Hírek szövegét itt sem látod, ezért ne írd, hogy valamilyen hír mozgatta az árat.
- Every text you write is in ENGLISH, first person, calm, without dashes, lists or emoji. Never advise the viewer, never promise a result, never invent news. In the reason, do not repeat the entry, stop or target price.`;

// messages to the owner's own chat, where the demo accounts report too; never to the public channel (Dec 24, Ádám)
const HU: Record<string, string> = { flag: "Zászló", turtle55: "Teknős 55", early_range: "Korai sávbelépés", day_range: "Napi sávkitörés", orb: "NY nyitási sáv" }, FX = AI2K_USD / AI2K_EUR;
const hu = (x: number, d = 2) => x.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d }), sign = (x: number) => `${x < 0 ? "−" : "+"}${hu(Math.abs(x))}`, esc = (t: string) => t.replace(/[<>&]/g, "");
const openMsg = (s: Signal, px: number, risk: number, bal: number, choice: string, why: string) => `🟡 <b>AI 2000 €: Arany ${s.side === "buy" ? "LONG" : "SHORT"}</b> (${s.timeframe}, ${HU[s.strategy] ?? s.strategy}${choice === "half" ? ", fél méret" : ""})\nBelépő ${fpx("GOLD", px)} · stop ${fpx("GOLD", s.stop)} · cél ${fpx("GOLD", s.target)}\nKockázat: ${hu((risk * bal) / FX)} € (${hu(risk * 100, 1)}%)${oddsHu(s.strategy) ? `\n${oddsHu(s.strategy)}` : ""}${why ? `\n${esc(why)}` : ""}\nVirtuális pénz.`;
type Shut = { id: string; strategy: string; side: string; timeframe: string; exit: unknown; pnl: unknown; opened_at: string; closed_at: string; exit_reason: string | null; gap?: number | null };
const closeMsg = (t: Shut, balance: number, wins: number, n: number) => { const p = Number(t.pnl) / FX, m = Math.round((Date.parse(t.closed_at) - Date.parse(t.opened_at)) / 60e3); return `${p >= 0 ? "🟢" : "🔴"} <b>AI 2000 €: Arany ${t.side === "buy" ? "LONG" : "SHORT"} lezárva, ${sign(p)} €</b>\n${HU[t.strategy] ?? t.strategy} · ${esc(String(t.exit_reason ?? ""))} · kilépő ${tpx({ symbol: "GOLD", gap: t.gap }, Number(t.exit))} · ${m >= 60 ? `${Math.floor(m / 60)} óra ` : ""}${m % 60} perc\nSzámla: ${hu(balance / FX)} € · ${n} lezárt kötésből ${wins} nyert\nVirtuális pénz.`; };
/** Trades closed in the last hour, each told once. */
async function closed(token: string): Promise<string[]> {
  const { data } = await sb.from("scalp_trades").select("id,strategy,side,timeframe,exit,pnl,opened_at,closed_at,exit_reason").eq("account", AI2K).eq("status", "lezárt").gte("closed_at", new Date(Date.now() - 3600e3).toISOString()); if (!data?.length) return [];
  const { data: was } = await sb.from("elo_notes").select("id").in("id", data.map((t) => `t2-${t.id}`)), left = withGap(data as Shut[], (await sb.from("elo_notes").select("id,data").in("id", data.flatMap((t) => gapNotes(t.id)))).data).filter((t) => !was?.some((w) => w.id === `t2-${t.id}`)); if (!left.length) return [];
  const [{ data: acc }, { data: all }, gap] = await Promise.all([sb.from("paper_account").select("balance").eq("id", AI2K).single(), sb.from("scalp_trades").select("pnl").eq("account", AI2K).eq("status", "lezárt"), goldGap()]); setGap("GOLD", gap); const out: string[] = [];
  for (const t of left) { const id = `t2-${t.id}`, { data: mine } = await sb.rpc("elo_write", { token, payload: { notes: [{ id, kind: "jel2", title: "telegram", done: false, data: { lang: AI2K, tg: true } }], claim: id } }); if (Number(mine) !== 1) continue; await telegram(closeMsg(t, Number(acc?.balance ?? 0), (all ?? []).filter((x) => Number(x.pnl) > 0).length, (all ?? []).length)).catch(() => false); out.push(`zárás elküldve: ${t.id}`); }
  return out;
}

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || ""; if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const dry = new URL(req.url).searchParams.get("do") === "decide", nowS = Math.floor(Date.now() / 1000), did: string[] = [], out: unknown[] = [];
  const write = async (p: Record<string, unknown>) => { for (const n of (p.notes ?? []) as { data?: Record<string, unknown> }[]) n.data = { ...n.data, lang: AI2K }; if (dry) { out.push(p); return 1; } const { data, error } = await sb.rpc("elo_write", { token, payload: p }); if (error) throw new Error(error.message); return Number(data); };
  if (!dry) did.push(...(await closed(token).catch((e) => [`zárás-üzenet hiba: ${String(e).slice(0, 120)}`])));
  let { data: wait } = await sb.from("elo_notes").select("id,ts,data").eq("kind", "jel2").eq("done", false).neq("title", "telegram").order("ts").limit(5);
  if (dry) {   // rehearsal: the last real signal of a rule, moved to the current price; writes nothing
    const { data: l } = await sb.from("scalp_trades").select("*").eq("account", "lab").eq("symbol", "GOLD").in("strategy", ["flag", "turtle55", "early_range", "day_range", "orb"]).in("timeframe", ["15m", "1h"]).order("opened_at", { ascending: false }).limit(1), one = await bars("1m", 3), o = l?.[0] && ai2kSignals([l[0]])[0], d = o ? one[one.length - 1].close - Number(o.entry) : 0;
    wait = o ? [{ id: "próba", ts: new Date().toISOString(), data: { ...o, id: `proba-${o.id}`, entry: Number(o.entry) + d, stop: Number(o.init_stop ?? o.stop) + d, target: Number(o.target) + d } }] : [];
  }
  if (!wait?.length) return Response.json({ idle: true, ...(did.length ? { did } : {}) });
  setGap("GOLD", await goldGap());
  const key = process.env.ANTHROPIC_API_KEY, ai = key ? new Anthropic({ apiKey: key, timeout: 60000, maxRetries: 1 }) : null, [{ data: acc, error: e1 }, { data: tr, error: e2 }] = await Promise.all([sb.from("paper_account").select("start_balance,balance").eq("id", AI2K).single(), sb.from("scalp_trades").select("*").eq("account", AI2K).order("opened_at", { ascending: false }).limit(500)]);
  if (!acc || e1 || e2) return Response.json({ error: "nincs számla" }, { status: 503 });
  const fx = AI2K_USD / AI2K_EUR, bal = Number(acc.balance), raw = tr ?? [], trades = (raw as ShowTrade[]).map((t) => ({ ...t, pnl: t.pnl == null ? null : Number(t.pnl) / fx }));
  for (const w of wait as { id: string; ts: string; data: Signal }[]) {
    if ((await write({ claim: w.id })) !== 1) continue;
    const s = w.data, rule = ai2kRule(s), long = s.side === "buy", dir = long ? "long" : "short", note = (title: string, body: string, data: Record<string, unknown> = {}) => write({ notes: [{ id: `d2-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title, body, data: { lab: s.id, weight: 0, auto: true, rule: rule?.name, ...data } }] });
    try {
      const pass = async (why: string) => { await note(`Passed: ${mkt(s.symbol)} ${dir}`, why); did.push(why); };
      if (!rule || Date.now() - Date.parse(w.ts) > 12 * 60e3) { await pass("The signal was stale by the time I got to it."); continue; }
      const one = await bars("1m", 5), px = one[one.length - 1]?.close ?? s.entry, near = chase(s, px), open = trades.filter((t) => !t.closed_at);
      const no = near === "elszaladt" ? "Price has already run too far from the signal. I do not chase entries." : near !== "ok" ? "The setup was invalidated before I could enter." : open.length ? "I already hold a position. One trade at a time on this account."
        : ai2kStopped((raw as { closed_at: string | null; pnl: unknown }[]).filter((t) => t.closed_at).map((t) => ({ closed_at: t.closed_at!, pnl: Number(t.pnl) })), bal, Date.now()) ?? (blackout(s.symbol) ? "High-impact news is close. I do not open positions around it." : offHours(s.symbol) || !marketOpen(s.symbol, nowS) ? "Outside my trading hours. No new positions." : tooDear(px, s.stop) ? "The costs would eat more than a fifth of the risk. Not worth it." : !ai2kSize(bal, px, s.stop, 1, 0) ? "The stop is too far away for this account. Even the smallest lot would risk more than two percent." : null);
      if (no && !dry) { await pass(no); continue; }
      if (!ai) { await pass("I could not review this one in time, so I stay out."); await telegram("⚠️ AI 2000 €: nincs AI-kulcs, a jel kimaradt.").catch(() => false); continue; }
      const [m15, long1, h4, d1, ser, eur15, eur1d] = await Promise.all([bars("15m", 300), bars("1h", 1000), bars("4h", 400), loadBars(SRC, "1Dutc" as TF, 300), macroSeries().catch(() => ({})), loadBars("EURUSDT", "15m", 40).catch(() => [] as Bar[]), loadBars("EURUSDT", "1d" as TF, 40).catch(() => [] as Bar[])]), h1 = long1.slice(-700), b: Bars = { m15, h1, h4, d1 }, on = (x: Bar[], sec: number) => x.filter((q) => marketOpen("GOLD", q.time + sec / 2)), state = stateOf(on(h1, 3600), on(h4, 14400));
      const { data: lab } = await sb.from("scalp_trades").select("strategy,side").eq("account", "lab").eq("symbol", s.symbol).eq("status", "nyitott"), votes = (lab ?? []).filter((x) => x.strategy !== s.strategy), up = votes.filter((x) => x.side === "buy").length, risk = Math.abs(px - s.stop), macro = macroView(ser, Date.now(), eur15, eur1d);
      const r = await ai.messages.create({ model: DECIDER, max_tokens: 5000, system: SYSTEM, tools: [TOOL], messages: [{ role: "user", content: `A coded rule has signalled on gold. Walk through the routine in order, then call the decide tool.
SIGNAL: ${JSON.stringify({ rule: rule.name, logic: rule.how, timeframe: s.timeframe, direction: dir, "signal price": fpx("GOLD", s.entry), "current price": fpx("GOLD", px), stop: fpx("GOLD", s.stop), target: fpx("GOLD", s.target), "reward to risk": +(Math.abs(s.target - px) / risk).toFixed(2), "costs as % of the risk": Math.round(costShare("GOLD", px, s.stop) * 100), "backtest average result in R": rule.bt[1], "backtest trades": rule.bt[0] })}
HOW ITS TRADES ENDED: ${JSON.stringify(oddsView(s.strategy))}
${ODDS_NOTE}
MARKET: ${JSON.stringify(marketView("GOLD", b, px, nowS))}
MARKET STATE: ${JSON.stringify(state ? stateView(state, long ? 1 : -1) : "unknown")}
DESK (prices here are the exchange contract, a few dollars above spot): ${JSON.stringify(desk({ symbol: "GOLD", price: px, digits: 2, now: nowS, m15: on(m15, 900), h1: on(h1, 3600), d1: d1.filter((x) => x.time + 86400 <= nowS), atr: { "15m": vol(m15), "1h": vol(h1), "4h": vol(h4) }, open: [] }))}
RATES, INFLATION AND THE DOLLAR (official numbers): ${JSON.stringify(macro)}
${MACRO_NOTE}
OUR OWN TWO UNPROVEN HOURLY RULES, signals of the last 24 hours (second opinion only): ${JSON.stringify(ownRecent(long1).map((x) => ({ rule: x.rule, side: x.side > 0 ? "long" : "short", "hours ago": Math.round((nowS - x.bar - 3600) / 3600) })))}
OPEN POSITIONS OF OTHER LAB RULES (mostly unproven): ${up} long, ${votes.length - up} short
ACCOUNT: ${JSON.stringify(accountView(bal / fx, trades))}` }] });
      const q = (r.content.find((x) => x.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input as (Argument & { decision?: string; magyar?: string }) | undefined, d = parseChoice(q), lack = q ? unargued(q) : "nincs válasz", arg = q && { context: clean(q.context ?? "", 300), thesis: clean(q.thesis ?? "", 300), against: clean(q.against ?? "", 300), invalidation: clean(q.invalidation ?? "", 300) };
      if (!d || (d.choice !== "skip" && lack)) { await note(`Passed: ${mkt(s.symbol)} ${dir}`, "I could not give a complete argument for this trade, so I stay out.", { arg, lack, usage: r.usage }); did.push(`hiányos érvelés: ${lack}`); continue; }
      const why = checkReleases(d.why) || "I decided from the levels and the trend on the chart.", weight = WEIGHT[d.choice], z = weight ? ai2kSize(bal, px, s.stop, weight, usedMargin(raw.filter((t) => !t.closed_at) as never)) : null;
      const shadow = judge({ symbol: "GOLD", entry: px, stop: s.stop, bt: rule.bt, block: no ?? "", spread: await deskSpread(sb), risk: (bal / fx) * MAX_RISK });   // only written down (lib/elo/desk.ts)
      let opened = false, failed = "";
      if (z) {
        const row = { id: `A2-${s.id}`, strategy: s.strategy, symbol: s.symbol, timeframe: s.timeframe, side: s.side, qty: z.qty, entry: px, stop: s.stop, target: s.target, max_bars: s.max_bars, entry_bar: s.entry_bar, account: AI2K, regime: `AI: ${d.choice}` };
        if (dry) out.push(row); else { const { error } = await sb.rpc("scalp_write", { token, payload: { opens: [row] } }); if (error) failed = error.message; }
        opened = !failed; if (opened) trades.unshift({ ...row, closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: 0, opened_at: new Date().toISOString() } as ShowTrade);
      }
      await note(opened ? `${d.choice === "half" ? "Half-size entry" : "New position"}: ${mkt(s.symbol)} ${dir}` : `Passed: ${mkt(s.symbol)} ${dir}`, weight && !opened ? "Broker sizing rules do not allow this position right now." : opened ? `${why} I risk ${eur((z!.risk * bal) / fx)}, ${(z!.risk * 100).toFixed(1)}% of the account. ${oddsEn(s.strategy)}`.trim() : why, { weight: opened ? weight : 0, gap: gapOf("GOLD"), choice: d.choice, sure: d.sure, px, state, arg, macro, shadow, odds: oddsView(s.strategy), risk: z?.risk, usage: r.usage, err: failed || undefined, auto: !!failed });
      if (opened) { const text = openMsg(s, px, z!.risk, bal, d.choice, clean(q!.magyar ?? "", 300)); if (dry) out.push({ telegram: text }); else await telegram(text).catch(() => false); }
      did.push(`${opened ? "nyitás" : "kihagyva"}: ${rule.name} ${dir}`); if (dry) did.push(`élesben: ${no ?? "mehetne"}`);
    } catch (e) {
      did.push(`hiba: ${String(e).slice(0, 160)}`); await note(`Missed: ${mkt(s.symbol)} ${dir}`, "A technical error kept me out of this signal.", { err: String(e).slice(0, 160) }).catch(() => 0); if (!dry) await telegram(`⚠️ AI 2000 €: hiba, a jel kimaradt. ${String(e).replace(/[<>&]/g, " ").slice(0, 160)}`).catch(() => false);
    }
  }
  return Response.json({ did, ...(dry ? { out } : {}) });
}
