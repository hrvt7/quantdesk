// The AI trader of the public account, every minute (pg_cron). Usually there is nothing to do and it costs nothing.
// 1) a rule signalled: decide and open. 2) every 15 minutes: one short comment. 3) twice a day: news. 4) in the evening: lessons.
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { loadBars, type Bar, type TF } from "@/lib/market";
import { stockBars } from "@/lib/stocks";
import { barOpen, marketOpen } from "@/lib/hours";
import { blackout, offHours } from "@/lib/macro";
import { sizePosition } from "@/lib/broker";
import { riskFor, usedMargin } from "@/lib/costs";
import { fpx, mkt } from "@/lib/names";
import { SHOW_EUR, SHOW_ID, SHOW_RISK, SHOW_RULES, dayStopped, type ShowTrade } from "@/lib/elo/show";
import { newsFor } from "@/lib/elo/events";
import { DECIDER, NARRATOR, PERSONA, WEIGHT, accountView, chase, clean, marketView, parseChoice, type Bars, type Signal } from "@/lib/elo/brain";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const SRC: Record<string, string> = { GOLD: "OKX:XAU-USDT-SWAP", BTC: "BTCUSDT", ETH: "ETHUSDT", EURUSD: "EURUSDT" };
const SEC = { "1m": 60, "15m": 900, "1h": 3600, "4h": 14400 } as const;
async function bars(k: string, tf: keyof typeof SEC, n: number): Promise<Bar[]> {
  const now = Date.now() / 1000, b = k === "QQQ" ? (await stockBars("QQQ", tf, Math.ceil(n * 1.6))).filter((x) => barOpen("QQQ", x.time, SEC[tf])).slice(-n) : await loadBars(SRC[k], tf as TF, n);
  return b.filter((x) => x.time + SEC[tf] <= now);
}
async function daily(k: string): Promise<Bar[]> {
  if (k !== "QQQ") return loadBars(SRC[k], (k === "GOLD" ? "1Dutc" : "1d") as TF, 300);
  const { data } = await sb.from("stock_daily").select("t,o,h,l,c").eq("symbol", "QQQ").order("t", { ascending: false }).limit(300);
  return ((data ?? []) as Record<string, number>[]).map((r) => ({ time: Number(r.t), open: +r.o, high: +r.h, low: +r.l, close: +r.c, volume: 0 })).reverse();
}
const all = async (k: string): Promise<Bars> => { const [m15, h1, h4, d1] = await Promise.all([bars(k, "15m", 300), bars(k, "1h", 500), bars(k, "4h", 400), daily(k)]); return { m15, h1, h4, d1 }; };
const vienna = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour, m: +p.minute }; };
type Note = { id: string; ts: string; kind: string; symbol: string | null; title: string; body: string; data: Record<string, unknown> };

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || ""; if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const q = new URL(req.url).searchParams, force = q.get("do"), dry = q.get("dry") === "1" || force === "decide", key = process.env.ANTHROPIC_API_KEY, ai = key ? new Anthropic({ apiKey: key, timeout: 40000, maxRetries: 1 }) : null;
  const nowS = Math.floor(Date.now() / 1000), v = vienna(), did: string[] = [], out: unknown[] = [];
  const write = async (p: Record<string, unknown>) => { if (dry) { out.push(p); return 1; } const { data, error } = await sb.rpc("elo_write", { token, payload: p }); if (error) throw new Error(error.message); return Number(data); };
  let { data: wait } = await sb.from("elo_notes").select("id,ts,data").eq("kind", "jel").eq("done", false).order("ts").limit(5);
  if (force === "decide") {   // rehearsal: the last real signal moved to the current price; writes nothing
    const { data: l } = await sb.from("scalp_trades").select("*").eq("account", "lab").in("strategy", ["flag", "turtle55", "early_range", "day_range", "orb"]).in("timeframe", ["15m", "1h"]).eq("symbol", "GOLD").order("opened_at", { ascending: false }).limit(1), o = l?.[0], one = await bars("GOLD", "1m", 3), d = o ? one[one.length - 1].close - Number(o.entry) : 0;
    wait = o ? [{ id: "próba", ts: new Date().toISOString(), data: { ...o, id: `proba-${o.id}`, entry: Number(o.entry) + d, stop: Number(o.init_stop ?? o.stop) + d, target: Number(o.target) + d } }] : [];
  } else if (dry) wait = [];
  const slot = Math.floor(nowS / 900), talk = force === "talk" || (v.m % 15 === 3 && ((v.h >= 8 && v.h < 22) || v.m < 15)), brief = force === "news" || (v.m === 40 && (v.h === 7 || v.h === 12)), learn = force === "learn" || (v.h === 22 && v.m === 10);
  if (!wait?.length && !talk && !brief && !learn) return Response.json({ idle: true });

  const [{ data: acc }, { data: tr }, { data: notes }] = await Promise.all([
    sb.from("paper_account").select("start_balance,balance").eq("id", SHOW_ID).single(),
    sb.from("scalp_trades").select("*").eq("account", SHOW_ID).order("opened_at", { ascending: false }).limit(200),
    sb.from("elo_notes").select("id,ts,kind,symbol,title,body,data").neq("kind", "jel").order("ts", { ascending: false }).limit(60)]);
  if (!acc) return Response.json({ error: "nincs számla" }, { status: 503 });
  const fx = Number(acc.start_balance) / SHOW_EUR, trades = ((tr ?? []) as ShowTrade[]).map((t) => ({ ...t, pnl: t.pnl == null ? null : Number(t.pnl) / fx })), account = accountView(Number(acc.balance) / fx, trades), N = (notes ?? []) as Note[];
  const lessons = (N.find((n) => n.kind === "tanulság")?.data?.lessons as string[] | undefined) ?? [], news = N.filter((n) => n.title === "Hírek" && Date.parse(n.ts) > Date.now() - 20 * 3600e3).slice(0, 2).map((n) => `${vienna(new Date(n.ts)).h} óra: ${n.body}`);

  // 1) signals of the rules
  for (const w of (wait ?? []) as { id: string; ts: string; data: Signal }[]) {
    if ((await write({ claim: w.id })) !== 1) continue;
    const s = w.data;
    try {
    const rule = SHOW_RULES.find((r) => r.strategy === s.strategy && r.symbol === s.symbol && r.tf === s.timeframe), dir = s.side === "buy" ? "vétel" : "eladás", no = (title: string, body: string, weight = 0) => write({ notes: [{ id: `d-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title, body, data: { lab: s.id, weight, auto: true } }] });
    if (!rule || Date.now() - Date.parse(w.ts) > 12 * 60e3) { await no(`Kimaradt: ${mkt(s.symbol)} ${dir}`, "A jel túl régi volt, mire sorra került."); continue; }
    const b = await all(s.symbol), one = await bars(s.symbol, "1m", 5), px = one[one.length - 1]?.close ?? s.entry, ok = chase(s, px);
    if (ok !== "ok") { await no(`Kihagyva: ${rule.name}, ${mkt(s.symbol)}`, ok === "elszaladt" ? "Az ár már túl messze futott a jeltől, ennyivel drágábban nem szállok be." : "Mire odaértem, a jel már nem volt érvényes."); did.push(ok); continue; }
    const { data: lab } = await sb.from("scalp_trades").select("strategy,side,timeframe").eq("account", "lab").eq("symbol", s.symbol).eq("status", "nyitott");
    const votes = (lab ?? []).filter((x) => x.strategy !== s.strategy), up = votes.filter((x) => x.side === "buy").length;
    let d: ReturnType<typeof parseChoice> = null, usage: unknown = null, err = "";
    if (ai) try {
      const r = await ai.messages.create({ model: DECIDER, max_tokens: 4000, system: PERSONA, tools: [{ name: "dontes", description: "A döntés rögzítése. Mindig ezzel válaszolj.", input_schema: { type: "object", properties: { dontes: { type: "string", enum: ["teljes", "fél", "kihagy"] }, indoklas: { type: "string", description: "2-3 rövid mondat első személyben: mit látsz, miért így döntesz, mi szól ellene." }, biztossag: { type: "integer", description: "1 = nagyon bizonytalan, 5 = minden egybevág" } }, required: ["dontes", "indoklas", "biztossag"] } }],
        messages: [{ role: "user", content: `Az egyik lemért szabályod jelzett. Döntsd el: teljes tétel (1% kockázat), fél tétel, vagy kihagyod. Hívd meg a dontes eszközt.
Alapelv: a szabály a visszatesztben úgy hozott pluszt, hogy minden jelét megkötötte. Kihagyni csak konkrét, az adatokban látható ok miatt érdemes (például közeli fontos hír, több trend is ellene szól, a cél előtt erős szint áll). Ha nincs ilyen ok, kösd meg.
JEL: ${JSON.stringify({ szabály: rule.name, működése: rule.how, irány: dir, "jel ára": s.entry, "mostani ár": px, stop: s.stop, cél: s.target, "visszateszt átlag R": rule.bt[1], "visszateszt kötésszám": rule.bt[0] })}
PIAC: ${JSON.stringify(marketView(s.symbol, b, px, nowS))}
TÖBBI SZABÁLY NYITOTT ÁLLÁSA EZEN A PIACON (többségük nem bizonyított): ${up} vétel, ${votes.length - up} eladás
SZÁMLA: ${JSON.stringify(account)}
HÍREK: ${news.length ? news.join(" | ") : "nincs friss összefoglaló"}
KORÁBBI TANULSÁGAIM: ${lessons.length ? lessons.join(" | ") : "még nincs"}` }] });
      usage = r.usage; d = parseChoice((r.content.find((x) => x.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input);
    } catch (e) { err = String(e).slice(0, 160); }
    const choice = d?.choice ?? "teljes", weight = WEIGHT[choice], why = d?.why ?? "Most nem tudtam átgondolni, ezért a szabály szerint, teljes tétellel kötöttem.";
    // the checks are repeated here: another trade may have opened since the signal
    const mine = trades.filter((t) => !t.closed_at), today = trades.filter((t) => t.closed_at && vienna(new Date(t.closed_at)).day === v.day).reverse().map((t) => Number(t.r));
    const stopIt = mine.some((t) => t.symbol === s.symbol) ? "Ezen a piacon már van nyitott kötésem." : dayStopped(today) ? "Mára elértem a napi veszteséghatárt, ma már nem nyitok." : blackout(s.symbol) ? "Fontos hír közeleg, ilyenkor nem nyitok." : offHours(s.symbol) || !marketOpen(s.symbol, nowS) ? "Ilyenkor nem nyitok új kötést." : "";
    let opened = false, failed = "";
    if (weight && !stopIt) {
      const z = sizePosition({ symbol: s.symbol, equity: Number(acc.balance), riskPct: riskFor(s.symbol, SHOW_RISK) * weight, entry: px, stop: s.stop, usedMargin: usedMargin(mine as never) });
      if (z.ok) { const row = { id: `ELO-${s.id}`, strategy: s.strategy, symbol: s.symbol, timeframe: s.timeframe, side: s.side, qty: +z.volume.toFixed(8), entry: px, stop: s.stop, target: s.target, max_bars: s.max_bars, entry_bar: s.entry_bar, account: SHOW_ID, regime: `AI: ${choice}` };
        if (dry) out.push(row); else { const { error } = await sb.rpc("scalp_write", { token, payload: { opens: [row] } }); if (error) failed = error.message; }
        opened = !failed; if (opened) trades.unshift({ ...row, closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: 0, opened_at: new Date().toISOString() } as ShowTrade); }
      else failed = z.reason;
    }
    const title = opened ? `${choice === "fél" ? "Fél tétellel beszálltam" : "Beszálltam"}: ${mkt(s.symbol)} ${dir}` : `Kihagytam: ${mkt(s.symbol)} ${dir}`;
    await write({ notes: [{ id: `d-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title, body: stopIt || (weight && !opened ? "A bróker szabályai szerint ezt a méretet most nem tudom megnyitni." : why), data: { lab: s.id, weight: opened ? weight : 0, choice, sure: d?.sure ?? null, rule: rule.name, px, usage, err: failed || err || undefined, auto: !!stopIt || !d || !!failed } }] });
    did.push(title);
    } catch (e) { did.push(`döntés hiba: ${String(e).slice(0, 160)}`); await write({ notes: [{ id: `d-${s.id}`, kind: "döntés", symbol: s.symbol, side: s.side, title: `Kimaradt: ${mkt(s.symbol)}`, body: "Technikai hiba miatt ezt a jelet nem tudtam megkötni.", data: { lab: s.id, weight: 0, auto: true, err: String(e).slice(0, 160) } }] }).catch(() => 0); }
  }

  // 2) a comment on the market that moves the most, never the same one twice in a row
  if (talk && ai) {
    const open = ["GOLD", "QQQ", "BTC", "ETH", "EURUSD"].filter((k) => marketOpen(k, nowS) && (v.h >= 8 && v.h < 22 ? true : k === "BTC")), prev = N.find((n) => n.kind === "gondolat" && n.symbol)?.symbol, held = trades.find((t) => !t.closed_at)?.symbol;
    const pick = await Promise.all(open.map(async (k) => { const b = await bars(k, "15m", 40).catch(() => [] as Bar[]); if (b.length < 30) return { k, z: -1 }; const r = b.slice(-29, -1).reduce((a, x) => a + x.high - x.low, 0) / 28, L = b[b.length - 1]; return { k, z: (Math.abs(L.close - b[b.length - 4].close) / r) * (k === prev ? 0.4 : 1) * (k === held ? 1.8 : k === "GOLD" ? 1.2 : 1) }; }));
    const k = pick.sort((a, b) => b.z - a.z)[0]?.k;
    if (k) try {
      const b = await all(k), px = b.m15[b.m15.length - 1].close, t = trades.find((x) => !x.closed_at && x.symbol === k);
      const r = await ai.messages.create({ model: NARRATOR, max_tokens: 2500, system: PERSONA, messages: [{ role: "user", content: `Mondj 1-2 rövid mondatot (legfeljebb 220 karakter) arról, mit látsz most ezen a piacon, és mire vársz. Ne ismételd a korábbi megjegyzéseidet. Csak a szöveget írd.
PIAC: ${JSON.stringify(marketView(k, b, px, nowS))}
NYITOTT KÖTÉSEM ITT: ${t ? `${t.side === "buy" ? "vétel" : "eladás"} ${fpx(k, Number(t.entry))}, stop ${fpx(k, Number(t.stop))}, cél ${fpx(k, Number(t.target))}` : "nincs"}
SZABÁLYAIM EZEN A PIACON: ${SHOW_RULES.filter((x) => x.symbol === k).map((x) => `${x.name}: ${x.how}`).join(" ") || "nincs, itt csak figyelek, nem kereskedem"}
HÍREK: ${news[0] ?? "nincs friss"}
KORÁBBI MEGJEGYZÉSEIM: ${N.filter((n) => n.kind === "gondolat").slice(0, 5).map((n) => n.body).join(" | ") || "nincs"}` }] });
      const text = clean(r.content.filter((x): x is Anthropic.TextBlock => x.type === "text").map((x) => x.text).join(" "), 320);
      if (text) { await write({ notes: [{ id: `t-${force ? nowS : slot}`, kind: "gondolat", symbol: k, title: mkt(k), body: text, data: { usage: r.usage } }] }); did.push("gondolat"); }
    } catch (e) { did.push(`gondolat hiba: ${String(e).slice(0, 160)}`); }
  }

  // 3) the day's news, looked up on the web
  if (brief && ai) try {
    const r = await ai.messages.create({ model: DECIDER, max_tokens: 6000, system: PERSONA, tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 } as unknown as Anthropic.Tool], messages: [{ role: "user", content: `Ma ${v.day}, ${v.h}:${String(v.m).padStart(2, "0")} van Bécsben. Keresd meg, milyen mai hírek mozgathatják az aranyat, a Nasdaq-100-at, a Bitcoint és az EUR/USD-t. A naptáram szerint ezek a biztos időpontok, ezeket használd: ${[...new Set(["GOLD", "QQQ", "BTC", "EURUSD"].flatMap((k) => newsFor(k, nowS * 1000).map((n) => `${n.name}, ${n.when}`)))].join("; ")}. Foglald össze saját szavaiddal 3-4 rövid mondatban, legfeljebb 500 karakterben: mi történt, mikor jön fontos adat, és melyik piacot érinti. Ha valami nem biztos, mondd ki. Csak az összefoglalót írd, bevezetés nélkül.` }] });
    const parts = r.content.filter((x): x is Anthropic.TextBlock => x.type === "text"), lastTool = r.content.map((x) => x.type).lastIndexOf("web_search_tool_result"), text = clean(r.content.slice(lastTool + 1).filter((x): x is Anthropic.TextBlock => x.type === "text").map((x) => x.text).join(""), 620);
    const src = [...new Map(parts.flatMap((p) => p.citations ?? []).filter((c) => c.type === "web_search_result_location").map((c) => [c.url, { url: c.url, title: c.title }])).values()].slice(0, 4);
    if (text) { await write({ notes: [{ id: `n-${v.day}-${force ? nowS : v.h}`, kind: "gondolat", title: "Hírek", body: text, data: { src, usage: r.usage } }] }); did.push("hírek"); }
  } catch (e) { did.push(`hírek hiba: ${String(e).slice(0, 160)}`); }

  // 4) lessons from the closed trades and from the signals it skipped
  const ds = N.filter((n) => n.kind === "döntés"), fresh = trades.some((t) => t.closed_at && vienna(new Date(t.closed_at)).day === v.day) || ds.some((n) => vienna(new Date(n.ts)).day === v.day);
  if (learn && ai && (fresh || force)) try {
    const ids = ds.map((n) => String(n.data.lab)), { data: lr } = ids.length ? await sb.from("scalp_trades").select("id,r").in("id", ids).eq("status", "lezárt") : { data: [] }, R = Object.fromEntries((lr ?? []).map((x) => [x.id, Number(x.r)]));
    const r = await ai.messages.create({ model: DECIDER, max_tokens: 5000, system: PERSONA, tools: [{ name: "tanulsag", description: "A nap tanulságának rögzítése. Mindig ezzel válaszolj.", input_schema: { type: "object", properties: { osszegzes: { type: "string", description: "2-3 mondat a napról, a veszteséget is kimondva" }, tanulsagok: { type: "array", items: { type: "string" }, maxItems: 6, description: "a teljes, frissített jegyzetfüzet; egy mondat pontonként" } }, required: ["osszegzes", "tanulsagok"] } }],
      messages: [{ role: "user", content: `Vége a napnak. Nézd át a döntéseidet, és frissítsd a jegyzetfüzetedet. Hívd meg a tanulsag eszközt.
Fontos: néhány kötésből nem lehet szabályt levonni. Ami 20-nál kevesebb esetre épül, azt megfigyelésnek nevezd, és írd mellé, hány esetből látod. Régi pontot csak akkor törölj, ha az adat cáfolja.
DÖNTÉSEIM (R = mit hozott volna teljes tétellel; üres = még nem dőlt el): ${JSON.stringify(ds.slice(0, 40).map((n) => ({ mikor: n.ts.slice(5, 16), mit: n.title, miért: n.body, R: R[String(n.data.lab)] ?? null })))}
SZÁMLA: ${JSON.stringify(account)}
JEGYZETFÜZET: ${lessons.join(" | ") || "még üres"}` }] });
    const o = (r.content.find((x) => x.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input as { osszegzes?: string; tanulsagok?: string[] } | undefined;
    if (o?.osszegzes) { await write({ notes: [{ id: `l-${v.day}${force ? `-${nowS}` : ""}`, kind: "tanulság", title: "A nap tanulsága", body: clean(o.osszegzes, 500), data: { lessons: (o.tanulsagok ?? []).slice(0, 6).map((x) => clean(x, 220)), usage: r.usage } }] }); did.push("tanulság"); }
  } catch (e) { did.push(`tanulság hiba: ${String(e).slice(0, 160)}`); }
  return Response.json({ did, ...(dry ? { out } : {}) });
}
