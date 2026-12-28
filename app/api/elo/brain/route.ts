// The AI trader of the public account, every minute (pg_cron). Usually there is nothing to do and it costs nothing.
// 1) a rule signalled: decide and open. 2) every 15 minutes: one short comment. 3) news five times a day and after every big release. 4) in the evening: lessons.
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { loadBars, type Bar, type TF } from "@/lib/market";
import { stockBars } from "@/lib/stocks";
import { barOpen, marketOpen } from "@/lib/hours";
import { channel, editChannel, editChannelPhoto, hasChannel, ownerFile, telegram } from "@/lib/alerts";
import { MACRO, blackout, offHours } from "@/lib/macro";
import { ODDS_NOTE, oddsView } from "@/lib/odds";
import { sizePosition } from "@/lib/broker";
import { riskFor, usedMargin } from "@/lib/costs";
import { fpx, gapOf, macro, mkt, setGap, tpx } from "@/lib/elo/en";
import { goldGap, goldSpread } from "@/lib/elo/spot";
import { judge } from "@/lib/elo/desk";
import { deskSpread } from "@/lib/elo/deskload";
import { gapNotes, untilExit, withGap } from "@/lib/elo/gaps";
import { weekBand, weekDone, weekSaid } from "@/lib/elo/week";
import { ALL_RULES, SHOW_EUR, SHOW_ID, SHOW_RISK, TEST_RISK, dayStopped, isTest, placeOf, type ShowTrade } from "@/lib/elo/show";
import { readCandle } from "@/lib/elo/candle";
import { stateOf, stateView } from "@/lib/elo/state";
import { card } from "@/lib/elo/card";
import { story } from "@/lib/elo/story";
import { closePost, openPost, type PostTrade } from "@/lib/elo/post";
import { MAX_HEADS, eveningPost, headsPost, headsUp, missPost, morningPost, passPost, wayPost, type Heads } from "@/lib/elo/pulse";
import { goldNext } from "@/lib/elo/nextload";
import { sessions } from "@/lib/elo/day";
import { newsFor } from "@/lib/elo/events";
import { checkReleases, freshNews } from "@/lib/elo/fresh";
import { onShow } from "@/lib/elo/plan";
import { DECIDER, NARRATOR, PERSONA, WEIGHT, accountView, chase, clean, holdView, marketView, parseChoice, withPosition, type Bars, type Signal } from "@/lib/elo/brain";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const SRC: Record<string, string> = { GOLD: "OKX:XAU-USDT-SWAP", BTC: "BTCUSDT", EURUSD: "EURUSDT" };
const SEC = { "1m": 60, "15m": 900, "1h": 3600, "4h": 14400 } as const;
async function bars(k: string, tf: keyof typeof SEC, n: number): Promise<Bar[]> {
  const now = Date.now() / 1000, b = !SRC[k] ? (await stockBars(k, tf, Math.ceil(n * 1.6))).filter((x) => barOpen(k, x.time, SEC[tf])).slice(-n) : await loadBars(SRC[k], tf as TF, n);
  return b.filter((x) => x.time + SEC[tf] <= now);
}
async function daily(k: string): Promise<Bar[]> {
  if (SRC[k]) return loadBars(SRC[k], (k === "GOLD" ? "1Dutc" : "1d") as TF, 300);
  const { data } = await sb.from("stock_daily").select("t,o,h,l,c").eq("symbol", k).order("t", { ascending: false }).limit(300);
  return ((data ?? []) as Record<string, number>[]).map((r) => ({ time: Number(r.t), open: +r.o, high: +r.h, low: +r.l, close: +r.c, volume: 0 })).reverse();
}
const all = async (k: string): Promise<Bars> => { const [m15, h1, h4, d1] = await Promise.all([bars(k, "15m", 300), bars(k, "1h", 700), bars(k, "4h", 400), daily(k)]); return { m15, h1, h4, d1 }; };
const vienna = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour, m: +p.minute }; };
type Note = { id: string; ts: string; kind: string; symbol: string | null; title: string; body: string; data: Record<string, unknown> };

/** Subjects of the spoken lines, taken in turn: only what today's data and news show. Teaching is not the model's job, it is read from lib/elo/lessons.ts. */
const THEMES_ALL = ["what the last hour did on the chart", "how today's news could matter for gold", "what the higher timeframe says", "where price stands between the nearest key levels", "whether the short and the long trend agree right now", "what is still on the calendar", "what speaks against the obvious view right now"];

/** The paid news search is off until the channel starts (Dec 23, Ádám: "most még ne is menjen a hír"). By hand it still works: ?do=news. */
const NEWS_SEARCH = false;

async function alarm(did: string[], nowS: number, write: (p: Record<string, unknown>) => Promise<number>) {
  const bad = did.filter((x) => x.includes("hiba")); if (bad.length) { const id = `alarm-${Math.floor(nowS / 3600)}`, { data: was } = await sb.from("elo_notes").select("id").eq("id", id).maybeSingle(); if (!was) { await write({ notes: [{ id, kind: "jel", title: "alarm", done: true }] }).catch(() => 0); await telegram(`⚠️ Élő AI-kereskedő: ${bad.join(" | ").replace(/[<>&]/g, " ").slice(0, 400)}`).catch(() => false); } }
}
/** The week's range: written on Monday at 8:00 Vienna, checked once gold has closed for the week. Printed as spot. No model, no cost. */
async function week(write: (p: Record<string, unknown>) => Promise<number>, nowS: number, now: { day: string; h: number; m: number }, force: boolean): Promise<string | null> {
  const wd = new Date(`${now.day}T12:00Z`).getUTCDay(), shut = [0, 6, 12, 18, 24].every((h) => !marketOpen("GOLD", nowS + h * 3600)), start = force || (wd === 1 && now.h >= 8 && now.h < 22), end = !start && wd >= 4 && shut;
  if ((!start && !end) || (!force && now.m % 5 !== 0)) return null;
  const mon = new Date(Date.parse(`${now.day}T12:00Z`) - ((wd + 6) % 7) * 864e5).toISOString().slice(0, 10), { data: rows } = await sb.from("elo_notes").select("id,data").like("id", "week%").limit(400), at = (id: string) => rows?.find((x) => x.id === id), w = at(`week-${mon}`)?.data;
  if (!force && (start ? !!w : !w || !!at(`weekend-${mon}`))) return null;
  const gap = await goldGap(); if (gap == null) return null;
  if (start) { const h4 = await bars("GOLD", "4h", 260), m1 = await bars("GOLD", "1m", 3), px = m1[m1.length - 1]?.close, b = px ? weekBand(h4.filter((x) => barOpen("GOLD", x.time, 14400)), px - gap, nowS) : null; if (!b) return null;
    await write({ notes: [{ id: `week-${mon}`, kind: "gondolat", symbol: "GOLD", title: "This week's range", body: weekSaid(b.lo, b.hi, b.ref), data: b }] }); return "heti sáv"; }
  const m15 = (await bars("GOLD", "15m", 300)).filter((x) => barOpen("GOLD", x.time, 900)), close = +(m15[m15.length - 1].close - gap).toFixed(2), r = { lo: Number(w!.lo), hi: Number(w!.hi), close, hit: close >= Number(w!.lo) && close <= Number(w!.hi) }, old = (rows ?? []).filter((x) => x.id.startsWith("weekend-"));
  await write({ notes: [{ id: `weekend-${mon}`, kind: "gondolat", symbol: "GOLD", title: "Checking the week's range", body: weekDone(r, old.filter((x) => x.data?.hit).length + +r.hit, old.length + 1), data: r }] }); return "heti sáv ellenőrizve";
}
/** Trades with the gap they were opened with. */
async function gapped<T extends { id: string }>(t: T[]) { return t.length ? withGap(t, (await sb.from("elo_notes").select("id,data").in("id", t.flatMap((x) => gapNotes(x.id)))).data) : t; }
/** The share picture of a closed trade, its last candle cut at the exit. */
async function shareOf(t: PostTrade, all: PostTrade[]) {
  const tf = t.timeframe as "15m" | "1h" | "4h", sec = SEC[tf], now = Date.now() / 1000, old = Math.ceil((now - Date.parse(t.opened_at) / 1000) / sec), z = Date.parse(t.closed_at!) / 1000, need = Math.ceil((now - Math.floor(z / sec) * sec) / 60) + 3;
  const [b, m1] = await Promise.all([bars(t.symbol, tf, Math.min(300, Math.ceil(old * 1.8) + 30)), need <= 300 ? bars(t.symbol, "1m", need).catch(() => [] as Bar[]) : []]);
  return story(t, m1.length ? untilExit(b, m1, t.closed_at!, Number(t.exit), sec) : b, all);
}
async function announce() {
  const { data } = await sb.from("scalp_trades").select("*").eq("account", SHOW_ID).or(`closed_at.is.null,closed_at.gte.${new Date(Date.now() - 3600e3).toISOString()}`).order("opened_at"), out: string[] = [];
  const due = (await gapped((data ?? []) as PostTrade[])).flatMap((t) => [{ id: `ch-o-${t.id}`, t, close: false }, ...(t.closed_at ? [{ id: `ch-c-${t.id}`, t, close: true }, { id: `st-${t.id}`, t, close: true }] : [])]);
  if (!due.length) return out;
  const { data: was } = await sb.from("elo_notes").select("id").in("id", due.map((x) => x.id)), on = await hasChannel(), left = due.filter((x) => (on || x.id.startsWith("st-")) && !was?.some((w) => w.id === x.id));
  if (!left.length) return out;
  setGap("GOLD", await goldGap());
  const [{ data: acc }, { data: all }] = await Promise.all([sb.from("paper_account").select("start_balance,balance").eq("id", SHOW_ID).single(), sb.from("scalp_trades").select("*").eq("account", SHOW_ID)]);
  if (!acc) return out;
  const mark = (id: string, msg?: number, gap?: number | null) => sb.rpc("elo_write", { token: process.env.SCAN_TOKEN, payload: { notes: [{ id, kind: "jel", title: "channel", done: true, data: msg ? { msg, ...(gap != null ? { gap } : {}) } : {} }] } });
  for (const x of left) {
    const tf = x.t.timeframe as "15m" | "1h" | "4h", old = Math.ceil((Date.now() - Date.parse(x.t.opened_at)) / 1000 / SEC[tf]);
    // a closed trade gets the share picture: in the channel under its opening post, and as a file to the owner
    const share = () => shareOf(x.t, (all ?? []) as PostTrade[]);
    if (x.id.startsWith("st-")) {
      if (!(await ownerFile(await share(), `HRVT-${x.t.symbol}-${x.t.closed_at!.slice(0, 10)}.png`, "Story-kép a lezárt kötésről, mehet Instára."))) throw new Error("a story-kép nem ment el");
      await mark(x.id); out.push("story-kép"); continue;
    }
    if (!x.close && x.t.gap == null && x.t.symbol === "GOLD") x.t = { ...x.t, gap: gapOf("GOLD") };   // the opening post fixes the numbers if the decision could not
    const png = await (x.close ? share() : bars(x.t.symbol, tf, Math.min(140, Math.max(60, old + 25))).then((b) => (b.length > 20 ? card({ ...x.t, closed_at: null }, b) : null))).catch(() => null);
    // the result answers the opening post, so everyone sees the call was public before the outcome was known
    const first = x.close ? Number((await sb.from("elo_notes").select("data").eq("id", `ch-o-${x.t.id}`).maybeSingle()).data?.data?.msg) || null : null;
    const ok = await channel(x.close ? closePost(x.t, (all ?? []) as PostTrade[], Number(acc.start_balance), Number(acc.balance)) : openPost(x.t), png, first);
    if (ok === null) return out;   // no channel connected
    if (ok === false) throw new Error("a Telegram nem fogadta a posztot");
    await mark(x.id, ok, x.close ? null : x.t.gap);
    out.push(`csatorna: ${x.close ? "zárás" : "nyitás"} ${x.t.symbol}`);
  }
  return out;
}

/** Life between the trades (lib/elo/pulse.ts): at most one post a minute, each only once, between 8:00 and 22:05 while gold trades. No model, no cost. */
async function pulse(nowS: number, v: { day: string; h: number; m: number }, dry: boolean): Promise<string[]> {
  if (v.h < 8 || (v.h >= 22 && !(v.h === 22 && v.m < 6)) || !marketOpen("GOLD", nowS - 300) || (!dry && !(await hasChannel()))) return [];
  const since = new Date((nowS - 30 * 3600) * 1000).toISOString(), [{ data: tr }, { data: old }, { data: ds }, { data: acc }, one, gap] = await Promise.all([
    sb.from("scalp_trades").select("*").eq("account", SHOW_ID).eq("symbol", "GOLD").or(`closed_at.is.null,closed_at.gte.${since}`), sb.from("elo_notes").select("id,ts,data").like("id", "pl-%").gte("ts", since),
    sb.from("elo_notes").select("id,ts,side,title,body,data").eq("kind", "döntés").like("id", "d-%").eq("symbol", "GOLD").gte("ts", new Date((nowS - 1800) * 1000).toISOString())   /* d-: this account only; the 2000 € account writes d2- and is private */, sb.from("paper_account").select("start_balance,balance").eq("id", SHOW_ID).single(), bars("GOLD", "1m", 3), goldGap()]);
  const px = one[one.length - 1]; if (gap == null || !px || nowS - px.time > 300 || !acc) return []; setGap("GOLD", gap);
  const p = px.close, trades = (await gapped((tr ?? []) as PostTrade[])), open = trades.find((t) => !t.closed_at) ?? null, P = (old ?? []) as { id: string; ts: string; data: { heads?: Heads; msg?: number } }[], has = (id: string) => P.some((x) => x.id === id), msgOf = (id: string) => P.find((x) => x.id === `${id}-m`)?.data?.msg ?? null;
  // the note comes first and only one run can get it: rather one post lost than the same one twice
  const send = async (id: string, text: string, data: Record<string, unknown> = {}, reply: number | null = null) => {
    if (dry) return [`${id}: ${text}`];
    const { data: got, error } = await sb.rpc("elo_write", { token: process.env.SCAN_TOKEN, payload: { notes: [{ id, kind: "jel", title: "channel", done: false, data }], claim: id } }); if (error) throw new Error(error.message); if (Number(got) !== 1) return [];
    const msg = await channel(text, null, reply); if (msg) await sb.rpc("elo_write", { token: process.env.SCAN_TOKEN, payload: { notes: [{ id: `${id}-m`, kind: "jel", title: "channel", done: true, data: { msg } }] } }); return [`csatorna: ${id.split("-")[1]}`];
  };
  if (open) {
    const w = wayPost(open, p), id = w && `pl-${w.k}-${open.id}`;
    if (w && id && !has(id)) { const { data: f } = await sb.from("elo_notes").select("data").eq("id", `ch-o-${open.id}`).maybeSingle(); return send(id, w.text, {}, Number(f?.data?.msg) || null); }
  }
  for (const d of ds ?? []) { const id = `pl-pass-${d.id}`; if (Number(d.data?.weight) === 0 && String(d.title).startsWith("Passed") && !has(id)) return send(id, passPost(String(d.side), checkReleases(String(d.body)) || "The setup did not fit the market right now.")); }
  for (const h of P.filter((x) => x.data?.heads)) {
    const x = h.data.heads!, id = h.id.replace("pl-h-", "pl-miss-"); if (nowS < x.at + 120 || nowS > x.at + 900 || has(id) || trades.some((t) => Date.parse(t.opened_at) > Date.parse(h.ts)) || (ds ?? []).some((d) => Date.parse(d.ts) > Date.parse(h.ts))) continue;
    const sec = x.tf === "1h" ? 3600 : 900, b = (await bars("GOLD", x.tf as "15m" | "1h", 4)).find((q) => q.time + sec === x.at), text = b && missPost(x, b.close); if (text) return send(id, text, {}, msgOf(h.id));
  }
  if (v.h === 8 && v.m >= 5 && v.m < 30 && !has(`pl-am-${v.day}`)) {
    const from = nowS - (nowS % 60) - (v.h * 60 + v.m) * 60, n = (await bars("GOLD", "15m", 60)).filter((x) => x.time >= from && x.time < from + 8 * 3600); if (n.length >= 20) return send(`pl-am-${v.day}`, morningPost(Math.max(...n.map((x) => x.high)), Math.min(...n.map((x) => x.low)), p, open));
  }
  if (v.h === 22 && !has(`pl-pm-${v.day}`)) {
    const b = await bars("GOLD", "15m", 110), s = sessions(b, nowS), first = s.length ? b.find((x) => x.time >= Math.min(...s.map((q) => q.from))) : null;
    return send(`pl-pm-${v.day}`, eveningPost(trades.filter((t) => t.closed_at && vienna(new Date(t.closed_at)).day === v.day), open, p, first ? p - first.open : null, Number(acc.balance), Number(acc.start_balance)));
  }
  if (open || P.filter((x) => x.data?.heads && vienna(new Date(x.ts)).day === v.day).length >= MAX_HEADS) return [];
  const h = headsUp((await goldNext(nowS)).list, p, nowS); if (!h || P.some((x) => x.data?.heads?.rule === h.rule && x.data.heads.side === h.side && nowS - Date.parse(x.ts) / 1000 < 3 * 3600)) return [];
  return send(`pl-h-${h.rule}-${h.side}-${h.at}`, headsPost(h, p), { heads: h });
}

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || ""; if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const q = new URL(req.url).searchParams, force = q.get("do"), dry = q.get("dry") === "1" || force === "decide" || force === "week", key = process.env.ANTHROPIC_API_KEY, ai = key ? new Anthropic({ apiKey: key, timeout: 40000, maxRetries: 1 }) : null;
  const nowS = Math.floor(Date.now() / 1000), v = vienna(), did: string[] = ai ? [] : ["hiba: nincs AI-kulcs"], out: unknown[] = [];
  const write = async (p: Record<string, unknown>) => { for (const n of (p.notes ?? []) as { data?: Record<string, unknown> }[]) n.data = { ...n.data, lang: "en" }; if (dry) { out.push(p); return 1; } const { data, error } = await sb.rpc("elo_write", { token, payload: p }); if (error) throw new Error(error.message); return Number(data); };
  // the spread of gold, kept every minute while it trades: the shadow desk measures itself against it
  if (!dry && !force && marketOpen("GOLD", nowS)) try { const sp = await goldSpread(); if (sp != null) await sb.rpc("spread_write", { token, sym: "GOLD", val: sp }); } catch { /* the next minute tries again */ }
  // 0) the public Telegram channel: open trades and the ones closed in the last hour, each once
  if (!dry && !force) try { did.push(...(await announce())); } catch (e) { did.push(`csatorna hiba: ${String(e).slice(0, 160)}`); }
  if (force === "fixpost") {   // rewrite the opening (or with close=1 the closing) post of a trade by the present rules, with the prices of its opening; dry=1 only shows the words
    const id = q.get("id") ?? "", close = q.get("close") === "1", [{ data: raw }, { data: n }, { data: acc }] = await Promise.all([sb.from("scalp_trades").select("*").eq("account", SHOW_ID), sb.from("elo_notes").select("data").eq("id", `ch-${close ? "c" : "o"}-${id}`).maybeSingle(), sb.from("paper_account").select("start_balance").eq("id", SHOW_ID).single()]);
    const all = await gapped((raw ?? []) as PostTrade[]), t = all.find((x) => x.id === id); if (!t || !n?.data?.msg || !acc || (close && !t.closed_at)) return Response.json({ error: "nincs ilyen poszt" }, { status: 404 }); if (t.gap == null) return Response.json({ error: "a nyitáskori különbség nincs meg" }, { status: 409 });
    if (!close) { const text = openPost(t); return Response.json({ text, ok: q.get("dry") === "1" ? null : await editChannel(Number(n.data.msg), text) }); }
    // the record as it stood at that closing
    const then = all.filter((x) => x.closed_at && x.closed_at <= t.closed_at!), start = Number(acc.start_balance), text = closePost(t, then, start, start + then.reduce((a, x) => a + Number(x.pnl), 0)), png = await shareOf(t, then);
    return Response.json({ text, png: png.byteLength, ok: q.get("dry") === "1" ? null : await editChannelPhoto(Number(n.data.msg), text, png) });
  }
  if (force === "pulse") return Response.json({ out: await pulse(nowS, q.get("at") ? { ...v, h: Number(q.get("at")), m: q.get("at") === "8" ? 10 : 1 } : v, true) });
  if (!dry && !force) try { did.push(...(await pulse(nowS, v, false))); } catch (e) { did.push(`élet-poszt hiba: ${String(e).slice(0, 160)}`); }
  if (!dry || force === "week") try { const x = await week(write, nowS, v, force === "week"); if (x) did.push(x); } catch (e) { did.push(`heti sáv hiba: ${String(e).slice(0, 160)}`); }
  if (force === "week") return Response.json({ did, out });
  let { data: wait } = await sb.from("elo_notes").select("id,ts,data").eq("kind", "jel").eq("done", false).order("ts").limit(5);
  if (force === "decide") {   // rehearsal: the last real signal moved to the current price; writes nothing
    const { data: l } = await sb.from("scalp_trades").select("*").eq("account", "lab").in("strategy", ["flag", "turtle55", "early_range", "day_range", "orb"]).in("timeframe", ["15m", "1h"]).eq("symbol", "GOLD").order("opened_at", { ascending: false }).limit(1), o = l?.[0], one = await bars("GOLD", "1m", 3), d = o ? one[one.length - 1].close - Number(o.entry) : 0;
    wait = o ? [{ id: "próba", ts: new Date().toISOString(), data: { ...o, id: `proba-${o.id}`, entry: Number(o.entry) + d, stop: Number(o.init_stop ?? o.stop) + d, target: Number(o.target) + d } }] : [];
  } else if (dry) wait = [];
  const due = MACRO.find((e) => e.impact === "magas" && [8, 22].includes(Math.floor((nowS - Date.parse(e.at) / 1000) / 60)) && (e.hits.includes("*") || e.hits.includes("GOLD")));   // a big release came out 8 (and 22) minutes ago: read its result
  const slot = Math.floor(nowS / 900), talk = force === "talk" || (v.m % 15 === 1 && ((v.h >= 8 && v.h < 22) || v.m < 15)), brief = force === "news" || (NEWS_SEARCH && (!!due || (v.m === 40 && [7, 10, 13, 16, 19].includes(v.h)))), learn = force === "learn" || (v.h === 22 && v.m === 10);
  if (!wait?.length && !talk && !brief && !learn) { await alarm(did, nowS, write); return Response.json({ idle: true, ...(did.length ? { did } : {}) }); }

  setGap("GOLD", await goldGap());   // the AI speaks in spot prices; its trades stay on the contract
  const [{ data: acc }, { data: tr }, { data: notes }] = await Promise.all([
    sb.from("paper_account").select("start_balance,balance").eq("id", SHOW_ID).single(),
    sb.from("scalp_trades").select("*").eq("account", SHOW_ID).order("opened_at", { ascending: false }).limit(200),
    sb.from("elo_notes").select("id,ts,kind,symbol,title,body,data").neq("kind", "jel").eq("data->>lang", "en").order("ts", { ascending: false }).limit(60)]);
  if (!acc) return Response.json({ error: "nincs számla" }, { status: 503 });
  const fx = Number(acc.start_balance) / SHOW_EUR, own = await gapped(((tr ?? []) as ShowTrade[]).filter((t) => !t.closed_at)), trades = ((tr ?? []) as ShowTrade[]).map((t) => own.find((x) => x.id === t.id) ?? t).map((t) => ({ ...t, pnl: t.pnl == null ? null : Number(t.pnl) / fx })), account = accountView(Number(acc.balance) / fx, trades), N = (notes ?? []) as Note[];
  const lessons = (N.find((n) => n.kind === "tanulság")?.data?.lessons as string[] | undefined) ?? [], news = N.filter((n) => n.title === "Market News" && freshNews(n.ts)).slice(0, 2).map((n) => `${vienna(new Date(n.ts)).h}:00: ${n.body}`);

  // 1) signals of the rules
  for (const w of (wait ?? []) as { id: string; ts: string; data: Signal }[]) {
    if ((await write({ claim: w.id })) !== 1) continue;
    const s = w.data;
    try {
    const rule = ALL_RULES.find((r) => r.strategy === s.strategy && r.symbol === s.symbol && r.tf === s.timeframe), dir = s.side === "buy" ? "long" : "short", no = (title: string, body: string, weight = 0) => write({ notes: [{ id: `d-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title, body, data: { lab: s.id, weight, auto: true } }] });
    if (!rule || Date.now() - Date.parse(w.ts) > 12 * 60e3) { await no(`Missed: ${mkt(s.symbol)} ${dir}`, "The signal was stale by the time I got to it."); continue; }
    const b = await all(s.symbol), one = await bars(s.symbol, "1m", 5), px = one[one.length - 1]?.close ?? s.entry, ok = chase(s, px);
    if (ok !== "ok") { await no(`Passed: ${mkt(s.symbol)} ${dir}`, ok === "elszaladt" ? "Price has already run too far from the signal. I do not chase entries." : "The setup was invalidated before I could enter."); did.push(ok); continue; }
    const { data: lab } = await sb.from("scalp_trades").select("strategy,side,timeframe").eq("account", "lab").eq("symbol", s.symbol).eq("status", "nyitott");
    const votes = (lab ?? []).filter((x) => x.strategy !== s.strategy), up = votes.filter((x) => x.side === "buy").length;
    const open1 = b.h1.filter((x) => marketOpen(s.symbol, x.time + 1800)), state = s.symbol === "GOLD" ? stateOf(open1, b.h4.filter((x) => marketOpen(s.symbol, x.time + 3600))) : null; let d: ReturnType<typeof parseChoice> = null, usage: unknown = null, err = "";
    if (ai) try {
      const r = await ai.messages.create({ model: DECIDER, max_tokens: 4000, system: PERSONA, tools: [{ name: "decide", description: "Record the decision. Always answer with this tool.", input_schema: { type: "object", properties: { decision: { type: "string", enum: ["full", "half", "skip"] }, reason: { type: "string", description: "2-3 short sentences in the first person: what you see, why you decide this way, what speaks against it." }, conviction: { type: "integer", description: "1 = very uncertain, 5 = everything lines up" } }, required: ["decision", "reason", "conviction"] } }],
        messages: [{ role: "user", content: `One of your measured strategies has signalled. Decide: full size (${rule.test ? "0.25% risk" : "1% risk"}), half size, or skip. Call the decide tool.
${rule.test ? "This is a TEST trade: the rule is unproven and was about break-even in the backtest, so the size is a quarter of the normal one. It is on the account to find out live whether it works, and that needs trades. Say plainly that it is a test." : "Principle: in the backtest the strategy made its edge by taking every signal."} In the reason, do not name the strategy, and do not repeat the entry, stop or target price: they stand next to your text. Releases still ahead are only those in the economic calendar of MARKET, on the dates given there. Skip or halve only for a concrete reason visible in the data (for example high-impact news shortly ahead, several trend timeframes against it, a strong level in front of the target). Without such a reason, take it.
SIGNAL: ${JSON.stringify({ strategy: rule.name, logic: rule.how, timeframe: s.timeframe, "signal candle opened": `${vienna(new Date(s.entry_bar * 1000)).day} ${vienna(new Date(s.entry_bar * 1000)).h}:${String(vienna(new Date(s.entry_bar * 1000)).m).padStart(2, "0")} Vienna`, direction: dir, "signal price": fpx(s.symbol, s.entry), "current price": fpx(s.symbol, px), stop: fpx(s.symbol, s.stop), target: fpx(s.symbol, s.target), "backtest expectancy in R": rule.bt[1], "backtest trades": rule.bt[0] })}
HOW ITS TRADES ENDED: ${JSON.stringify(oddsView(s.strategy))}
${ODDS_NOTE}
MARKET: ${JSON.stringify(marketView(s.symbol, b, px, nowS))}
MARKET STATE: ${state ? JSON.stringify(stateView(state, s.side === "buy" ? 1 : -1)) : "unknown"}
OPEN POSITIONS OF OTHER RULES ON THIS MARKET (mostly unproven): ${up} long, ${votes.length - up} short
ACCOUNT: ${JSON.stringify(account)}
NEWS: ${news.length ? news.join(" | ") : "no recent summary"}
MY JOURNAL: ${lessons.length ? lessons.join(" | ") : "empty"}` }] });
      usage = r.usage; d = parseChoice((r.content.find((x) => x.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input);
    } catch (e) { err = String(e).slice(0, 160); did.push(`AI-döntés hiba, teljes mérettel ment tovább: ${err}`); }
    const choice = d?.choice ?? "full", weight = WEIGHT[choice], why = (d?.why && checkReleases(d.why)) || "I could not review this one in time, so I followed the strategy at full size.";
    // the checks are repeated here: another trade may have opened since the signal
    const mine = trades.filter((t) => !t.closed_at), today = trades.filter((t) => t.closed_at && vienna(new Date(t.closed_at)).day === v.day && isTest(t) === !!rule.test).reverse().map((t) => Number(t.r));
    const stopIt = mine.some((t) => placeOf(t) === placeOf(s)) ? "I already hold a position on this market." : dayStopped(today, rule.test) ? "I hit my daily loss limit. No new trades today." : blackout(s.symbol) ? "High-impact news is close. I do not open positions around it." : offHours(s.symbol) || !marketOpen(s.symbol, nowS) ? "Outside my trading hours. No new positions." : "";
    // shadow desk: what it would have done. It is only written down (lib/elo/desk.ts), nothing below reads it.
    const shadow = s.symbol === "GOLD" ? judge({ symbol: s.symbol, entry: px, stop: s.stop, bt: rule.bt, block: stopIt, spread: await deskSpread(sb), risk: SHOW_EUR * (rule.test ? TEST_RISK : SHOW_RISK) }) : null;
    let opened = false, failed = ""; const gap0 = s.symbol === "GOLD" ? await goldGap() : null;
    if (weight && !stopIt) {
      const z = sizePosition({ symbol: s.symbol, equity: Number(acc.balance), riskPct: riskFor(s.symbol, rule.test ? TEST_RISK : SHOW_RISK) * weight, entry: px, stop: s.stop, usedMargin: usedMargin(mine as never) });
      if (z.ok) { const row = { id: `ELO-${s.id}`, strategy: s.strategy, symbol: s.symbol, timeframe: s.timeframe, side: s.side, qty: +z.volume.toFixed(8), entry: px, stop: s.stop, target: s.target, max_bars: s.max_bars, entry_bar: s.entry_bar, account: SHOW_ID, regime: `AI: ${choice}` };
        if (dry) out.push(row); else { const { error } = await sb.rpc("scalp_write", { token, payload: { opens: [row] } }); if (error) failed = error.message; }
        opened = !failed; if (opened) trades.unshift({ ...row, closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: 0, opened_at: new Date().toISOString(), gap: gap0 } as ShowTrade); }
      else failed = z.reason;
    }
    const title = opened ? `${choice === "half" ? `Half-size ${rule.test ? "test " : ""}entry` : rule.test ? "New test trade" : "New position"}: ${mkt(s.symbol)} ${dir}` : `Passed: ${mkt(s.symbol)} ${dir}`;
    await write({ notes: [{ id: `d-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title, body: stopIt || (weight && !opened ? "Broker sizing rules do not allow this position right now." : why), data: { lab: s.id, weight: opened ? weight : 0, ...(opened && s.symbol === "GOLD" ? { gap: gap0 } : {}), choice, sure: d?.sure ?? null, rule: rule.name, px, state, shadow, usage, err: failed || err || undefined, auto: !!stopIt || !d || !!failed } }] });
    did.push(title);
    } catch (e) { did.push(`döntés hiba: ${String(e).slice(0, 160)}`); await write({ notes: [{ id: `d-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title: `Missed: ${mkt(s.symbol)}`, body: "A technical error kept me out of this signal.", data: { lab: s.id, weight: 0, auto: true, err: String(e).slice(0, 160) } }] }).catch(() => 0); }
  }

  const themes = THEMES_ALL.filter((x) => news.length || !x.includes("news"));
  // 2) a comment on the market that moves the most, never the same one twice in a row
  if (talk && ai) {
    const open = onShow(nowS).filter((k) => marketOpen(k, nowS)), prev = N.find((n) => n.kind === "gondolat" && n.symbol)?.symbol, held = trades.find((t) => !t.closed_at)?.symbol;
    const pick = await Promise.all(open.map(async (k) => { const b = await bars(k, "15m", 40).catch(() => [] as Bar[]); if (b.length < 30) return { k, z: -1 }; const r = b.slice(-29, -1).reduce((a, x) => a + x.high - x.low, 0) / 28, L = b[b.length - 1]; return { k, z: (Math.abs(L.close - b[b.length - 4].close) / r) * (k === prev ? 0.4 : 1) * (k === held ? 1.8 : k === "GOLD" ? 1.2 : 1) }; }));
    // with a trade open, every second comment is about that trade
    const best = pick.sort((a, b) => b.z - a.z), k = held && held !== prev && best.some((x) => x.k === held && x.z >= 0) ? held : best[0]?.k;
    if (k) try {
      const b = await all(k), px = b.m15[b.m15.length - 1].close, t = trades.find((x) => !x.closed_at && x.symbol === k), hold = t ? holdView(t as never, px, fx, fpx) : null;
      const others = trades.filter((x) => !x.closed_at && x.symbol !== k).map((x) => `${mkt(x.symbol)} ${x.side === "buy" ? "long" : "short"} from ${tpx(x, Number(x.entry))}`);
      const r = await ai.messages.create({ model: NARRATOR, max_tokens: 5000, system: PERSONA, tools: [{ name: "speak", description: "Record the comment and the spoken lines. Always answer with this tool.", input_schema: { type: "object", properties: { comment: { type: "string", description: "the 1-2 sentence comment" }, lines: { type: "array", maxItems: 3, items: { type: "object", properties: { title: { type: "string", description: "2-4 words" }, text: { type: "string", description: "2-4 spoken sentences, 160-320 characters" } }, required: ["title", "text"] } } }, required: ["comment", "lines"] } }],
        messages: [{ role: "user", content: `COMMENT: say in 1-2 short sentences (200 characters at most, one or two price levels only) ${hold ? `how your OPEN ${hold.direction.toUpperCase()} on this market stands and the one thing that speaks for or against it right now. You are already in this trade: say "my ${hold.direction}", never sound as if you were waiting to enter, and admit it plainly when the candle or the price goes against you. The stop and target stay where they are, do not announce changes` : "what you see on this market right now. You hold no position here, so do not talk as if you did"}. Do not repeat your earlier comments. A 15-minute candle has just closed: ${JSON.stringify((({ name, text, facts }) => ({ name, text, facts }))(readCandle(b.m15)!))}. If its shape or size matters, say what it tells you. Never name my strategies in the comment.
LINES: also write three different things to say aloud on the live stream in the next fifteen minutes. Use these subjects, one line each, in this order: ${themes.map((_, i) => themes[(slot * 3 + i) % themes.length]).slice(0, 3).join("; ")}. Every claim must come from the MARKET or NEWS data below, with exactly those numbers. If the data says nothing about a subject, choose another one from the data. Never say which price or which close you are waiting for or would act on, neither in the comment nor in the lines: the page announces the exact levels of my rules itself, and any other level would contradict it. You may say where price stands compared with a level. Speak plainly: no "regime", no "the note says", no "the data says", no field names from the data. Do not teach: no general statements about how markets work, no history, no statistics, no studies, no rules of thumb. That part is covered by checked texts. Do not mention prices that will be old in a few minutes. Every line must stand on its own, sound like a person talking, and open differently. Explain any term in plain words. No greetings, no questions to a named viewer, no call to follow or buy.
MARKET: ${JSON.stringify(marketView(k, b, px, nowS))}
MY OPEN POSITION HERE: ${hold ? JSON.stringify(hold) : "none"}
MY OPEN POSITIONS ON OTHER MARKETS: ${others.join("; ") || "none"}. The spoken lines must not contradict any open position.
MY STRATEGIES ON THIS MARKET: ${ALL_RULES.filter((x) => x.symbol === k).map((x) => `${x.name}${x.test ? " (test)" : ""}: ${x.how}`).join(" ") || "none, I only watch this market and do not trade it"}
TIME NOW: ${v.h}:${String(v.m).padStart(2, "0")} in Vienna
NEWS, written at ${news[0] ?? "none"}
Releases still ahead are only those in the economic calendar of MARKET, on the dates given there, whatever the news or your earlier comments say. A release whose time has passed is already out: never announce it as still to come. If the news does not give its result, say it is out and do not guess the figure.
MY EARLIER COMMENTS: ${N.filter((n) => n.kind === "gondolat").slice(0, 5).map((n) => checkReleases(n.body)).join(" | ") || "none"}` }] });
      const sp = (r.content.find((x) => x.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input as { comment?: string; lines?: { title?: string; text?: string }[] } | undefined, raw = clean(sp?.comment ?? "", 320), text = raw && withPosition(checkReleases(raw), hold), talkLines = (Array.isArray(sp?.lines) ? sp.lines : []).filter((x) => x?.title && x.text).slice(0, 5).map((x) => ({ title: clean(x.title!, 40), text: checkReleases(clean(x.text!, 420)) })).filter((x) => x.text);
      if (!text) throw new Error("üres válasz");
      if (text) { await write({ notes: [{ id: `t-${force ? nowS : slot}`, kind: "gondolat", symbol: k, title: mkt(k), body: text, data: { usage: r.usage, talk: talkLines } }] }); did.push(`gondolat, ${talkLines.length} mondanivaló`); }
    } catch (e) { did.push(`gondolat hiba: ${String(e).slice(0, 160)}`); }
  }

  // 3) the day's news, looked up on the web
  if (brief && ai) try {
    const told = N.filter((n) => n.title === "Market News" && vienna(new Date(n.ts)).day === v.day).slice(0, 2).map((n) => n.body).join(" ");
    const r = await ai.messages.create({ model: DECIDER, max_tokens: 6000, system: PERSONA, tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 } as unknown as Anthropic.Tool], messages: [{ role: "user", content: `It is ${v.day}, ${v.h}:${String(v.m).padStart(2, "0")} in Vienna. ${due ? `${macro(due.key, due.name)} was released a few minutes ago. Find the actual figures, what was expected, and the previous figures, from the agency itself or a major news service. ` : ""}Find today's news that could move gold, the market I trade. These release times come from my calendar and are certain (Vienna time), use them: ${[...new Set(["GOLD"].flatMap((k) => newsFor(k, nowS * 1000).map((n) => `${n.name}, ${n.when}`)))].join("; ")}. Summarise in your own words in 3-4 short sentences, 450 characters at most: what happened, when key data is due, and which market it affects. If something is not certain, say so. Prefer official pages (bea.gov, bls.gov, federalreserve.gov) and major news services over small trading sites, and name the source of every figure in the sentence itself.${told ? ` This was already said earlier, do not repeat it: "${told}". If there is nothing new and important since then, answer with the single word NOTHING.` : ""} Write only the summary, no introduction.` }] });
    const parts = r.content.filter((x): x is Anthropic.TextBlock => x.type === "text"), lastTool = r.content.map((x) => x.type).lastIndexOf("web_search_tool_result"), text = clean(r.content.slice(lastTool + 1).filter((x): x is Anthropic.TextBlock => x.type === "text").map((x) => x.text).join(""), 620);
    const src = [...new Map(parts.flatMap((p) => p.citations ?? []).filter((c) => c.type === "web_search_result_location").map((c) => [c.url, { url: c.url, title: c.title }])).values()].slice(0, 4);
    if (/^NOTHING\b/.test(text)) did.push("nincs új hír");
    else if (text) { await write({ notes: [{ id: `n-${v.day}-${force || due ? nowS : v.h}`, kind: "gondolat", title: "Market News", body: text, data: { src, usage: r.usage } }] }); did.push("hírek"); }
  } catch (e) { did.push(`hírek hiba: ${String(e).slice(0, 160)}`); }

  // 4) lessons from the closed trades and from the signals it skipped
  const ds = N.filter((n) => n.kind === "döntés"), fresh = trades.some((t) => t.closed_at && vienna(new Date(t.closed_at)).day === v.day) || ds.some((n) => vienna(new Date(n.ts)).day === v.day);
  if (learn && ai && (fresh || force)) try {
    const ids = ds.map((n) => String(n.data.lab)), { data: lr } = ids.length ? await sb.from("scalp_trades").select("id,r").in("id", ids).eq("status", "lezárt") : { data: [] }, R = Object.fromEntries((lr ?? []).map((x) => [x.id, Number(x.r)]));
    const r = await ai.messages.create({ model: DECIDER, max_tokens: 5000, system: PERSONA, tools: [{ name: "review", description: "Record the review of the day. Always answer with this tool.", input_schema: { type: "object", properties: { summary: { type: "string", description: "2-3 sentences on the day, losses stated plainly" }, lessons: { type: "array", items: { type: "string" }, maxItems: 6, description: "the full updated journal, one sentence per point" } }, required: ["summary", "lessons"] } }],
      messages: [{ role: "user", content: `The day is over. Review your decisions and update your trading journal. Call the review tool.
Important: a handful of trades proves nothing. Anything based on fewer than 20 cases is an observation: call it that and say how many cases it rests on. Remove an old point only if the data contradicts it.
MY DECISIONS (R = result at full size; null = not resolved yet): ${JSON.stringify(ds.slice(0, 40).map((n) => ({ when: n.ts.slice(5, 16), what: n.title, why: n.body, R: R[String(n.data.lab)] ?? null })))}
ACCOUNT: ${JSON.stringify(account)}
JOURNAL: ${lessons.join(" | ") || "empty"}` }] });
    const o = (r.content.find((x) => x.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input as { summary?: string; lessons?: string[] } | undefined;
    if (o?.summary) { await write({ notes: [{ id: `l-${v.day}${force ? `-${nowS}` : ""}`, kind: "tanulság", title: "End-of-Day Review", body: clean(o.summary, 500), data: { lessons: (o.lessons ?? []).slice(0, 6).map((x) => clean(x, 220)), usage: r.usage } }] }); did.push("tanulság"); }
  } catch (e) { did.push(`tanulság hiba: ${String(e).slice(0, 160)}`); }
  // trouble goes to Ádám's phone, once an hour at most
  if (!dry) await alarm(did, nowS, write);
  return Response.json({ did, ...(dry ? { out } : {}) });
}
