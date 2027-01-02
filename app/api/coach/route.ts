// AI Coach (Dec 31, Ádám), every minute (pg_cron). It writes into the chat window of the journal: which rule it is getting ready for, its opinion on every announced gold signal (this one goes to his Telegram too), how it ended, and once an hour where the market stands.
// Advice only: it opens nothing. Every number and sentence comes from lib/coach.ts, free of charge, except the written opinion of the AI on a signal (lib/velemeny.ts).
import { FX_TOLD, fxDue, fxWorth, type FxTrade } from "@/lib/devizajel";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { levelsOf } from "@/lib/advisor";
import { telegram } from "@/lib/alerts";
import { weekDir, almostText, argue, band as bandOf, bandText, bigText, budget, coachText, endCoach, hourText, keepTrue, ladder, leftText, MARK, nowOf, runs as runRule, runSteps, nearText, place, play, plainWhy, pools, roomLeft, sizeFor, stepText, TF, votes, weigh, wide, zones, type Coach, type Scene, type Weight } from "@/lib/coach";
import { COLS, dayOf, FIVE, morningText, review, weekly, weekOf, weekText, type Lab } from "@/lib/attekinto";
import { fits, tervOf } from "@/lib/terv";
import { closedPic } from "./zarva";
import { fourTrends, TREND_NAMES } from "@/lib/earlyrange";
import { goldGap } from "@/lib/elo/spot";
import { stateOf, stateView } from "@/lib/elo/state";
import { barOpen, marketOpen, traded } from "@/lib/hours";   // barOpen: the exchange goes on flat through nights, weekends and holidays; a band drawn from those candles would call every opening a breakout (Jan 1)
import { turns } from "@/lib/poz";
import { follow } from "./sajat";
import { luckOf } from "./szeria";
import { fresh as bigBar, unusualText } from "@/lib/szokatlan";
import { others } from "./tobbi";
import { nearest, type Tf } from "@/lib/kozel";
import { isNight, jelName, NIGHT, nightRule, pays, refOf, twin } from "@/lib/jelzes";
import { blackout, upcoming } from "@/lib/macro";
import { MACRO_NOTE, macroSeries, macroView } from "@/lib/macronow";
import { loadBars, type Bar, type TF as Tfm } from "@/lib/market";
import { desk } from "@/lib/mind";
import { DAILY, factsOf, opinion, ruleFacts } from "@/lib/velemeny";
import { headsFor, worldNews } from "./hirek";
import { geoDue, geoFact, geoHeads, geoPicture, geoText, type Geo } from "@/lib/helyzet";
import { fkHitText, fkText, reached, scenarios, type Fk } from "@/lib/forgatokonyv";
import { DEFAULTS, type Settings, type Trade } from "@/lib/naplo";
import { ODDS_NOTE, oddsView } from "@/lib/odds";
import { guard } from "@/lib/prop";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const FOLLOW = false;   // Dec 31, Ádám: the connected FTMO account is not to be followed; true again once his new demo account is connected
const PAID = true;   // Jan 2, Ádám: "Kössük be az ai elemzonket is". Runs only once ANTHROPIC_API_KEY is among the secrets of Supabase; until then the coded verdict goes out as before
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }), SRC = "OKX:XAU-USDT-SWAP";
const vol = (b: Bar[], n = 14) => { let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close); return s / n; };
const HM = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });

type Row = { id: string; strategy: string; timeframe: string; side: string; entry: number | string; stop: number | string; init_stop: number | string | null; target: number | string; opened_at: string };
type Got = { sync: { at: string; cur?: string; equity: number; balance: number; px?: Record<string, number> } | null; set: Partial<Settings> | null; trades: Trade[]; seen: string[]; ai_today: number; running: { id: string; data: Coach }[]; plans?: { id: string; fk?: Fk[] }[]; geo?: Geo | null };

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || ""; if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const dry = new URL(req.url).searchParams.get("do") === "proba", now = Date.now(), nowS = Math.floor(now / 1000);
  const { data: rows, error } = await sb.from("scalp_trades").select("id,strategy,timeframe,side,entry,stop,init_stop,target,opened_at").eq("account", "lab").eq("symbol", "GOLD").is("closed_at", null).order("opened_at", { ascending: false }).limit(80);
  if (error) return Response.json({ error: error.message }, { status: 503 });
  const open = (rows ?? []) as Row[], byNight = (r: Row) => !pays(r.strategy, r.timeframe) && nightRule("lab", "GOLD", r.strategy, r.timeframe) && isNight(Date.parse(r.opened_at)), told = (r: Row) => !twin(r.strategy) && (pays(r.strategy, r.timeframe) || byNight(r));
  let fresh = open.filter((r) => told(r) && now - Date.parse(r.opened_at) < 10 * 60e3);
  if (dry) fresh = open.filter((r) => pays(r.strategy, r.timeframe) || r.strategy === "turtle55").slice(0, 1);   // rehearsal: the last open signal, moved to the price of now; nothing is written or sent
  const { data: got, error: e2 } = await sb.rpc("coach_in", { token }); if (e2) return Response.json({ error: e2.message }, { status: 503 });
  const g = got as Got; if (!dry) fresh = fresh.filter((r) => !g.seen.includes(r.id));

  const out: unknown[] = [];
  const key = process.env.ANTHROPIC_API_KEY, client = PAID && key ? new Anthropic({ apiKey: key, timeout: 45000, maxRetries: 0 }) : null; let spent = g.ai_today;
  /** One paid question, counted over all markets; null: no key, or today's limit is used up. */
  const ask = client ? { left: () => dry || spent < DAILY, go: (b: object) => { spent++; return client.messages.create(b as Anthropic.MessageCreateParamsNonStreaming) as Promise<Anthropic.Message>; } } : null;
  const say = async (id: string, kind: string, text: string, more: object = {}) => { if (dry) { const x = more as { note?: string; usage?: unknown }; out.push({ kind, text, ...(x.note ? { note: x.note } : {}), ...(x.usage ? { usage: x.usage } : {}) }); return false; } if (g.seen.includes(id)) return false; const { data: ok, error: e } = await sb.rpc("coach_put", { token, id, data: { ...more, kind, text }, claim: true }); if (e) throw new Error(e.message); if (ok) out.push(id); return ok === true; };
  const rest = await others({ sb, token, dry, now, nowS, seen: g.seen, running: g.running ?? [], trades: FOLLOW && g.sync && now - Date.parse(g.sync.at) < 5 * 60e3 ? g.trades : [], px: g.sync && now - Date.parse(g.sync.at) < 5 * 60e3 ? g.sync.px ?? {} : {}, plans: g.plans ?? [], geo: g.geo ?? null, say, ask, tell: (t) => telegram(t, isNight(now)) }).catch((e) => [String(e).slice(0, 200)]); if (rest.length) out.push({ others: rest });
  // the other main currency pairs: only what the lab opened or closed on an announced cell, in a short message
  if (!dry) try { const since = new Date(now - 65 * 60e3).toISOString(), { data: fx } = await sb.from("scalp_trades").select("id,symbol,strategy,timeframe,side,entry,stop,init_stop,target,r,opened_at,closed_at,exit_reason").eq("account", "lab").in("symbol", FX_TOLD.map(([k]) => k)).or(`opened_at.gte.${since},closed_at.gte.${since}`).limit(300);
    const list = (fx ?? []) as FxTrade[], luck = new Map(await Promise.all(list.filter((t) => !t.closed_at && now - Date.parse(t.opened_at) < 20 * 60e3 && fxWorth(t)).map(async (t) => [t.id, await luckOf(sb, t.strategy, t.symbol, t.timeframe).catch(() => "")] as const)));
    for (const x of fxDue(list, now, (t) => luck.get(t.id) ?? "")) if (await say(x.id, x.kind, x.text, { side: x.side })) await telegram(`🧠 ${x.text}`, isNight(now)).catch(() => false); } catch (e) { out.push({ fx: String(e).slice(0, 200) }); }
  // the daily review, once a morning from eight (lib/attekinto.ts): into the journal and, in short, to his private Telegram
  { const vh = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date(now))) % 24, id = `nap-${dayOf(now)}`;
    if (!dry && vh >= 8 && !g.seen.includes(id)) try { const all: Lab[] = []; for (let p = 0; p < 6; p++) { const { data, error: e } = await sb.from("scalp_trades").select(COLS).eq("account", "lab").in("symbol", FIVE.map(([k]) => k)).or(`closed_at.is.null,closed_at.gte.${new Date(now - 31 * 86400e3).toISOString()}`).order("opened_at", { ascending: false }).range(p * 1000, p * 1000 + 999); if (e) throw new Error(e.message); all.push(...(data as Lab[])); if (data.length < 1000) break; }
      const text = morningText(review(all, now)); if (await say(id, "hour", text)) await telegram(text, false).catch(() => false); if (new Date(now).toLocaleDateString("en-US", { timeZone: "Europe/Vienna", weekday: "short" }) === "Mon") { const w = weekText(weekly(all, now)); if (await say(`het-${weekOf(now)}`, "hour", w)) await telegram(w, false).catch(() => false); } } catch (e) { out.push({ nap: String(e).slice(0, 200) }); } }
  // the geopolitical picture (lib/helyzet.ts): the news is looked at every ten minutes, the AI is asked only when a summary is due; also while gold is closed
  if (ask && ask.left() && (dry || Math.floor(nowS / 60) % 10 === 0)) try { const items = await worldNews(now), hs = items ? geoHeads(items, now) : [], hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date(now))) % 24;
    const id = !items ? null : dry ? "geo-proba" : geoDue({ items, heads: hs, now, hour, day: dayOf(now), seen: g.seen, last: g.geo?.at ?? null });
    if (id && hs.length) { const p = await geoPicture(hs, now, ask.go); if (p) { const t = geoText(p.geo, id.startsWith("geo-t-")); if (await say(id, "hour", t, { geo: p.geo, usage: p.usage })) await telegram(t, isNight(now)).catch(() => false); } else if (dry) out.push({ geo: "nincs használható válasz" }); } else if (dry) out.push({ geo: items ? "nincs cím" : "a hírek nem érhetők el" }); } catch (e) { out.push({ geo: String(e).slice(0, 200) }); }
  if (!marketOpen("GOLD", nowS) && !fresh.length) { await closedPic({ sb, token, dry, nowS, seen: g.seen, say }, "GOLD", "Arany").catch((e) => out.push({ zarva: String(e).slice(0, 200) })); return Response.json({ out }); }

  const load = (tf: string, n: number) => loadBars(SRC, tf as Tfm, n), none = () => [] as Bar[];
  // The candles are the spot index of the exchange (Dec 31, Ádám: "biztos jól írja a szinteket?", "csúszás is van"): against his broker's 15m candles of that evening they differ by 0.2–0.4 $.
  // Until then they were the contract minus its distance from spot of this minute, but that distance was 2–8 $ in the weeks before, so older levels stood 1 $ off on average and up to 6 $.
  // The contract is still loaded for the rules that the lab runs on it (k15, k1, k4), moved by the distance measured on the two last candles.
  const spot = (tf: string, n: number) => loadBars("OKXI:XAU-USD", tf as Tfm, n);
  const [ix, k15, k1, k4, kd, gap0, eur15] = await Promise.all([Promise.all([spot("15m", 700), spot("1h", 1000), spot("4h", 600), spot("1Dutc", 300)]).then((x) => (x[0].length > 300 && nowS - x[0][x[0].length - 1].time < 1200 && x[1].length > 600 && x[2].length > 300 && x[3].length > 200 ? x : null)).catch(() => null), load("15m", 700), load("1h", 300), load("4h", 300), load("1Dutc", 300), goldGap().catch(() => null), loadBars("EURUSDT", "15m", 40).catch(none)]);
  // from here every price is the broker's: the exchange contract minus its distance from spot
  const kl = k15[k15.length - 1], il = ix?.[0][ix[0].length - 1], gap = ix && il && kl && il.time === kl.time && Math.abs(kl.close - il.close) < 0.012 * il.close ? kl.close - il.close : gap0 ?? 0, down = (b: Bar[]) => b.map((x) => ({ ...x, open: x.open - gap, high: x.high - gap, low: x.low - gap, close: x.close - gap }));
  const [r15, r1, r4, rd] = ix ?? [down(k15), down(k1), down(k4), down(kd)], shut = (b: Bar[], sec: number) => b.filter((x) => x.time + sec <= nowS && barOpen("GOLD", x.time, sec)), m15 = shut(r15, 900), h1 = shut(r1, 3600), h4 = shut(r4, 14400), d1 = shut(rd, 86400), px = r15[r15.length - 1].close;
  const cur = g.sync?.cur ?? "EUR", eurusd = eur15.at(-1)?.close ?? 0, perDollar = cur === "USD" ? 100 : cur === "EUR" && eurusd ? 100 / eurusd : 0, set = { ...DEFAULTS, ...(g.set ?? {}) } as Settings;   // one lot of gold earns or loses 100 $ for every dollar
  const gd = g.sync && set.prop ? guard(set.prop, g.sync, g.trades, now) : null, { room, bare } = roomLeft(gd, g.trades.filter((t) => !t.close) as never, px, perDollar);
  const ex = blackout("GOLD", now), tr = fourTrends(h1, h4, d1, nowS), st = stateOf(h1, h4), pl = pools(h1.slice(-240), px), zn = zones(h4, px, 8), lv = levelsOf(m15, d1, nowS, "GOLD"), day = m15.filter((x) => x.time > nowS - 86400), f1 = (x: number) => +x.toFixed(1);
  const next = upcoming(now, 5).find((e) => e.impact === "magas" && Date.parse(e.at) > now && Date.parse(e.at) < now + 6 * 3600e3), z: Scene = { trends: tr, levels: lv, pools: pl, soon: next ? { name: next.name, hm: new Date(next.at).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }) } : null };

  const plan = (o: { rules: { rule: string; tf: string }[]; side: 1 | -1; entry: number; stop: number; target: number | null }) => runRule(o.rules) ? { steps: runSteps(o, zones(h1.slice(-500), o.entry, 6)), run: true } : { steps: ladder(o, zones(h4, o.entry, 8)) };

  for (const side of [1, -1] as const) {
    const list = fresh.filter((r) => r.side === (side > 0 ? "buy" : "sell")); if (!list.length) continue;
    const best = [...list].sort((a, b) => (refOf(b.strategy, b.timeframe)?.[1] ?? -1) - (refOf(a.strategy, a.timeframe)?.[1] ?? -1))[0], move = (dry ? px + gap - Number(best.entry) : 0) - gap;
    const entry = Number(best.entry) + move, stop = Number(best.init_stop ?? best.stop) + move, far = Number(best.target) + move, dist = Math.abs(entry - stop), target = Math.abs(far - entry) > 20 * dist ? null : far;   // rules without a target store a far one
    const rules = [best, ...list.filter((r) => r !== best)].map((r) => ({ rule: r.strategy, tf: r.timeframe, night: byNight(r) })), v = votes(open.filter((o) => !list.some((x) => x.id === o.id)), rules, side);
    const code = weigh({ rules, side, entry, stop, target, px, against: v.against.length, news: ex?.name ?? null, week: weekDir(d1, nowS) });
    const size = (x: Weight) => { const b = budget(set.limit, x, room), z = perDollar ? sizeFor(b.risk, dist, perDollar) : null; return { w: x, lot: z?.lot ?? 0, loss: z?.loss ?? 0, capped: b.capped }; };
    let c: Coach = { rules, side, entry, stop, target, code: { w: code.w, why: code.why }, ...size(code.w), limit: set.limit, cur, balance: g.sync?.equity ?? null, room, votes: v, ...argue({ side, entry, stop, target, votes: v }, z), ...plan({ rules, side, entry, stop, target }), at: nowS, luck: await luckOf(sb, rules[0].rule, "GOLD", rules[0].tf, rules[0].night).catch(() => "") };
    if (!dry) {   // the coded verdict is stored first, so a failed AI call loses nothing
      const mine = await sb.rpc("coach_put", { token, id: best.id, data: { ...c, kind: "signal", text: coachText(c, nowS) }, claim: true }); if (mine.error || mine.data !== true) continue;
      for (const x of list) if (x.id !== best.id) await sb.rpc("coach_put", { token, id: x.id, data: { with: best.id }, claim: true });
    }
    if (code.stop) { /* the code has already said no: nothing to pay for */ }
    else if (!ask) { /* no key: the coded sentences are the opinion */ }
    else if (!ask.left()) c = { ...c, note: "a napi AI-keret elfogyott" };
    else if (marketOpen("GOLD", nowS) || dry) {
      const [hl, ser, eur1d] = await Promise.all([headsFor("GOLD", "Arany", now).catch(() => null), macroSeries().catch(() => ({})), loadBars("EURUSDT", "1d" as Tfm, 40).catch(none)]);
      const facts = factsOf({ name: "arany", m: "GOLD", c, px, digits: 1, now, heads: hl, geo: geoFact(g.geo, now), rules: ruleFacts(rules, (r, tf) => { const n = rules.find((x) => x.rule === r && x.tf === tf)?.night ? NIGHT[`${r}|${tf}`] : null, f = refOf(r, tf); return n ? [n[0], n[2]] : f ? [f[0], f[1]] : null; }, (r) => ({ hogyan_vegzodtek: oddsView(r) })), extra: {
        szavazat_merve: "17 év arany: ha volt ellenszavazat, átlag −6 € kötésenként, ha nem volt, +2 € (100 € kockázatnál); irányt mutat, nem bizonyított",
        trendek: Object.fromEntries(TREND_NAMES.map((n, i) => [n, tr[i] > 0 ? "fel" : tr[i] < 0 ? "le" : "nincs"])), piac_allapota: st ? stateView(st, side) : null, elmult_24_ora: day.length ? { csucs: f1(Math.max(...day.map((x) => x.high))), melypont: f1(Math.min(...day.map((x) => x.low))) } : null,
        szintek: lv.map((l) => ({ nev: l.name, ar: f1(l.price) })), erintetlen_oras_csucsok_folottunk: pl.above.map(f1), erintetlen_oras_melypontok_alattunk: pl.below.map(f1), stopokrol: "Ezek mögött valószínűleg stopok vannak, ez következtetés.",
        atlagos_mozgas: { "15 perc": f1(vol(m15)), "1 óra": f1(vol(h1)), "4 óra": f1(vol(h4)) }, asztal: desk({ symbol: "GOLD", price: px, digits: 1, now: nowS, m15, h1, d1, atr: { "15m": vol(m15), "1h": vol(h1), "4h": vol(h4) }, open: [] }),
        kamat_inflacio_dollar: macroView(ser, now, eur15, eur1d), naptar: upcoming(now, 3).map((e) => ({ mi: e.name, mikor: new Date(e.at).toLocaleString("hu-HU", { timeZone: "Europe/Vienna", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }), hatas: e.impact })),
        szamla: { teljes_kockazat: set.limit, penznem: cur, vizsga_hataraig_meg: room === null ? "nincs beállítva" : Math.round(room), stop_nelkuli_vagy_mas_piaci_nyitott_kotes: bare } } });
      c = await opinion(c, facts, ask.go, `\n${ODDS_NOTE}\n${MACRO_NOTE}`); c = { ...c, ...size(c.w) };
    }

    const text = coachText(c, nowS); if (dry) { out.push({ c, text }); continue; }
    const saved = await sb.rpc("coach_put", { token, id: best.id, data: { ...c, kind: "signal", text }, claim: false }), sent = await telegram(text, isNight(now)).catch(() => false);
    out.push({ id: best.id, w: c.w, sent, ...(saved.error ? { save: saved.error.message } : {}), ...(c.note ? { note: c.note } : {}) });
  }

  if (!marketOpen("GOLD", nowS)) return Response.json({ out });
  const live = (b: Bar[]) => b;   // already at the broker's price
  for (const e of g.running ?? []) {   // the plan of each signal, followed on 15m candles from the signal on
    const d = e.data; if (!d?.steps || !d.at || e.id.includes("~")) continue;   // other markets: tobbi.ts
    const r = play({ ...d, steps: d.steps }, live(r15).filter((x) => x.time >= Math.floor(d.at! / 900) * 900), d.run ? turns(h1, d.side) : []), tell = async (id: string, kind: string, text: string) => { if (await say(id, kind, text, { side: d.side })) await telegram(`🧠 ${text}

Terv, te döntesz. Nem befektetési tanács.`, isNight(now)).catch(() => false); };
    for (let i = 0; i < Math.min(r.hits, d.run ? 4 : d.steps.length - 1); i++) await tell(`t${i + 1}-${e.id}`, "step", stepText(d, i));
    if (r.out !== null) { await tell(`end-${e.id}`, "end", endCoach(d, r)); continue; }
    const t = almostText(d, px); if (t) await say(`most-${e.id}`, "most", t, { side: d.side });
  }

  // his own open positions (none are followed until his new demo account is connected)
  const mt5 = FOLLOW && !!g.sync && now - Date.parse(g.sync.at) < 5 * 60e3, own = await follow({ m: "GOLD", trades: mt5 ? g.trades : [], seen: g.seen, h1, now15: live(r15), m15, px, nowS, perDollar, cur: cur === "EUR" ? "€" : cur === "USD" ? "$" : cur, say, tell: (t) => telegram(t, isNight(now)) });

  // what it is getting ready for: a rule that one average quarter-hour move could set off, once per candle
  const c15 = down(k15), F = Math.floor(c15[c15.length - 1].time / 14400) * 14400, part = c15.filter((x) => x.time >= F);
  const b4 = [...down(k4).filter((x) => x.time < F), { ...part[0], time: F, high: Math.max(...part.map((x) => x.high)), low: Math.min(...part.map((x) => x.low)), close: c15[c15.length - 1].close }], band = vol(m15);
  const near = nearest({ "15m": traded("GOLD", c15, 900), "1h": traded("GOLD", down(k1), 3600), "4h": traded("GOLD", b4, 14400) }, tr).filter((x) => x.hit && x.at > nowS && !open.some((o) => o.strategy === x.rule.key && o.timeframe === x.rule.tf)).map((x) => ({ ...x, hit: x.hit!, far: Math.abs(x.hit!.price - px) })).sort((a, b) => a.far - b.far);
  const n0 = near[0], now1 = nowOf({ px, at: nowS, m15, z: zn, runs: [], trends: tr, soon: z.soon ? `${z.soon.hm} ${z.soon.name}` : null, near: n0 ? `${n0.rule.name} (${TF[n0.rule.tf]}), ${n0.hit.side > 0 ? "vétel" : "eladás"}, ${HM(n0.at)}-kor ${n0.hit.price.toFixed(1).replace(".", ",")} ${n0.hit.price >= px ? "fölötti" : "alatti"} zárásnál.` : null });
  now1.own = own; now1.runs = own.slice(0, 2).map((o) => ({ name: "Nyitott pozíciód", side: o.side, entry: o.avg, stop: o.stop ?? o.avg - o.side * Math.abs(o.steps[0] - o.avg), goals: o.steps, hits: o.hits })); now1.mt5 = mt5; const wd = wide(h1, h4, d1, px, nowS); now1.wide = wd; now1.plan = tervOf(h1, h4, d1, px, tr, nowS); if (now1.plan && n0) now1.plan.near = fits(now1.plan, `${n0.rule.name} (${TF[n0.rule.tf]})`, n0.hit.side, n0.hit.price);   // the plan (lib/terv.ts): on the page only, the messages stay as short as they were if (dry) out.push(now1);
  // scenarios ahead of the market (lib/forgatokonyv.ts): once a morning, and a message when the price gets to a zone
  { const vh = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date(now))) % 24, fid = `fk-${dayOf(now)}`, bias = now1.plan?.bias ?? 0;
    if (vh >= 8 && (dry || !g.seen.includes(fid))) { const l = scenarios(zones(h4, px, 8), px, vol(h1), bias, nowS); if (l.length) { const t = fkText("Arany", px, bias, l, nowS); if (await say(fid, "hour", t, { fk: l })) await telegram(t, false).catch(() => false); } }
    for (const p of (g.plans ?? []).filter((x) => x.id.startsWith("fk-"))) for (const f of p.fk ?? []) { const k = `${p.id.replace("fk-", "fkhit-")}-${f.side}`; if (g.seen.includes(k) || nowS > f.until || !reached(f, r15.filter((x) => x.time >= f.at), px)) continue; const t = fkHitText("Arany", f, px); if (await say(k, "hour", t, { side: f.side })) await telegram(t, false).catch(() => false); } }
  const quiet = isNight(now), id = (x: { rule: { key: string; tf: Tf }; at: number }, s: number) => `${x.rule.key}|${x.rule.tf}|${s}|${x.at}`;
  if (!quiet || dry) {
    for (const x of (dry ? near.slice(0, 1) : near.filter((y) => y.far <= band)).slice(0, 3)) {
      if (!dry && g.seen.includes(`near-${id(x, x.hit.side)}`)) continue;
      const h = x.hit, rules = [{ rule: x.rule.key, tf: x.rule.tf }], v = votes(open, rules, h.side), code = weigh({ rules, side: h.side, entry: h.price, stop: h.stop, target: h.target, px: h.price, against: v.against.length, news: ex?.name ?? null, week: weekDir(d1, nowS) }), b = budget(set.limit, code.w, room), s = perDollar ? sizeFor(b.risk, Math.abs(h.price - h.stop), perDollar) : null;
      await say(`near-${id(x, h.side)}`, "near", nearText({ rules, side: h.side, entry: h.price, stop: h.stop, target: h.target, code, w: code.w, lot: s?.lot ?? 0, loss: s?.loss ?? 0, capped: b.capped, limit: set.limit, cur, balance: null, room, votes: v, ...argue({ side: h.side, entry: h.price, stop: h.stop, target: h.target, votes: v }, z), ...plan({ rules, side: h.side, entry: h.price, stop: h.stop, target: h.target }) }, px, x.at), { side: h.side });
    }
    for (const s of g.seen.filter((q) => q.startsWith("near-"))) {   // it was close on this very candle, and has gone three times as far
      const [rule, tf, sd, at] = s.slice(5).split("|"), side = Number(sd) as 1 | -1; if (Number(at) <= nowS || open.some((o) => o.strategy === rule && o.timeframe === tf)) continue;
      const x = near.find((y) => y.rule.key === rule && y.rule.tf === tf && y.hit.side === side); if (!x || x.far > 3 * band) await say(`left-${s.slice(5)}`, "left", leftText(rule, tf, side, px), { side });
    }
  }
  { const u = !quiet && m15.length && nowS - m15[m15.length - 1].time < 1800 ? bigBar(m15) : null; if (u) { const x = unusualText("arany", "GOLD", "15m", u); if (await say(`szok-${u.time}`, "hour", x)) await telegram(`⚡ ${x} Nem befektetési tanács.`, false).catch(() => false); } }   // an unusually large candle (lib/szokatlan.ts); to his Telegram too (Jan 1, Ádám: "nem mindig vagyok a laptopnál")
  const last = m15.at(-1); if (last && (dry || ((!quiet || own.length > 0) && nowS - last.time < 1800))) {   // one line per quarter-hour close; the picture of this minute travels in the same line, after the mark, and is rewritten every minute
    const bd = bandOf(m15), pb = bandOf(m15.slice(0, -1)), text = `${bandText(bd, last, pb ? place(pb, m15[m15.length - 2].close) : null, zn).text}${MARK}${JSON.stringify(now1)}`, id = `bar-${last.time}`;
    if (!(await say(id, "bar", text)) && !dry) await sb.rpc("coach_put", { token, id, data: { kind: "bar", text }, claim: false });
  }
  else if (last && !dry && nowS - last.time < 1800) {   // at night no line is written, but the picture of the minute is (Dec 31: the page stood at the price of 21:59); one row per quarter of an hour, the ones before are emptied so that they do not push the messages out of the window
    const id = `pic-${last.time}`, text = `<b>Arany</b>${MARK}${JSON.stringify(now1)}`;
    if (await say(id, "pic", text)) { for (const x of g.seen.filter((q) => /^pic-\d+$/.test(q) && Number(q.slice(4)) < last.time).sort((a, b) => Number(b.slice(4)) - Number(a.slice(4))).slice(0, 2)) await sb.rpc("coach_put", { token, id: x, data: { kind: "left" }, claim: false }); }
    else await sb.rpc("coach_put", { token, id, data: { kind: "pic", text }, claim: false });
  }
  const vh = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date(now))) % 24, slot = vh >= 20 ? 20 : vh >= 14 ? 14 : 8;   // the long view three times a day
  if (dry || !quiet) await say(`big-${new Date(now).toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" })}-${slot}`, "big", bigText(d1, px, tr, h4));
  if (!quiet && !dry) { const fresh: string[] = []; for (const x of wd.hot) if (await say(`wide-${x.key}`, "hour", `<b>Nagyobb idősík · arany ${px.toFixed(1).replace(".", ",")}</b>\n${x.text}`)) fresh.push(x.text); if (fresh.length) await telegram(`🔭 <b>Arany, nagyobb idősík · ${px.toFixed(1).replace(".", ",")}</b>\n${fresh.join("\n")}\n\nTény, nem jelzés. Nem befektetési tanács.`, false).catch(() => false); }   // something on the hourly, four-hour, daily or weekly chart that is worth a line of its own
  const H = Math.floor(nowS / 3600) * 3600; if (dry || (!quiet && nowS - H < 900)) { const n = near[0]; await say(`hour-${H}`, "hour", hourText({ px, names: TREND_NAMES, z, near: n ? { name: `${n.rule.name} (${TF[n.rule.tf]})`, side: n.hit.side, price: n.hit.price, close: n.at } : null }, nowS)); }
  return Response.json({ out });
}
