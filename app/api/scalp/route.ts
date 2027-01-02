// Micro-trading lab, every minute (pg_cron): manages and opens scalps for 6 strategies on BTC/ETH 1m and 5m,
// on a separate virtual 100k account. Fees are booked per trade. Also runs the price-alert check.
import { watch } from "@/lib/figyelo";
import { DEFAULTS, type Settings } from "@/lib/naplo";
import { alarm, guard, type Prop, type Sync } from "@/lib/prop";
import type { Trade } from "@/lib/naplo";
import { AI2K, ai2kSignals } from "@/lib/ai2k";
import { goldGap } from "@/lib/elo/spot";
import { onSpot, ownPx } from "@/lib/elo/en";
import { gapNotes, withGap } from "@/lib/elo/gaps";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { loadBars, type Bar, type TF } from "@/lib/market";
import { stockBars, stockRange } from "@/lib/stocks";
import { eqTable, eq3Table, flipTable, supTable } from "@/lib/egyensuly";
import { ketTable } from "@/lib/ketindex";
import { DOVY, directions, nyOf, replay, waiting } from "@/lib/dovy";
import { IDEAS, noiseReplay, NOISE, noiseNow, sameVolume } from "@/lib/noiseband";
import { VARIANTS, tightTable, wickReplay } from "@/lib/wicktheory";
import { intoWick } from "@/lib/kanocba";
import { LIQ, latestLiq } from "@/lib/liq";
import { fundingRate, okxPositioning, topTrader } from "@/lib/deriv";
import { bybitOI, bybitRatio } from "@/lib/bybit";
import { paperCryptoBuy, paperBracket, paperClose, paperFlatten, paperOrder, paperOrders, realExit } from "@/lib/alpaca";
import { FX, tdSeries } from "@/lib/twelvedata";
import { FX_MORE, FX_PAIRS } from "@/lib/market";
import { CANDLE_RISK, isCandle } from "@/lib/candles";
import { EARLY, TREND_NAMES, agree, earlyRange, fourTrends } from "@/lib/earlyrange";
import { CONF, CONF_MARKETS, confluence, trailStop } from "@/lib/confluence";
import { FAR, FRONT, filled, frontOrders } from "@/lib/frontrun";
import { goldDay, NR7, nr7Signal } from "@/lib/nr7";
import { ST, above200, goldBars, stNow } from "@/lib/supertrend";
import { B20, B20LOW, b20Entry, b20Exit } from "@/lib/btcbreak";
import { BIG, BIG_ALL, BIG_EXTRA, bigEntry } from "@/lib/bigcandle";
import { MX_ALL, MX_COINS, MX_RULES, mxEntry, mxExit, mxNervous } from "@/lib/macross";
import { PUSH, push16 } from "@/lib/push16";
import { BK3, breakThree } from "@/lib/breakthree";
import { turnedBack } from "@/lib/fordulo";
import { KV, KV_EARLY, KV_FULL, KV_HALF, kvText, mixBars, twoShift } from "@/lib/ketvaltas";
import { HAND_LEAD, HAND_RULES, handSignals, nowText, offText, readyText, type Hand } from "@/lib/handsignal";
import { FLOOR, floorSignal } from "@/lib/floor";
import { TOLL, tollDay, tollSignals, tollTime } from "@/lib/toll";
import { goldTrend, TT, GP, pauseEntry, pauseState, pauseStop } from "@/lib/goldpause";
import { runRebound } from "@/lib/rebound";
import { robotMsg, type RobotEvent } from "@/lib/robotmsg";
import { bigMove, isNyOpen, minedHourly, prevDayBreak, type Mined } from "@/lib/mined";
import { ownHourly } from "@/lib/own";
import { ALL_RULES, SHOW_ID, pickShow, placeOf } from "@/lib/elo/show";
import { SCALPS, earlyExit, prepare, signal, type ScalpKey } from "@/lib/scalp";
import { checkAlerts, telegram } from "@/lib/alerts";
import { CHASE, emaChase } from "@/lib/elszaladt";
import { KG, KQ, sweepGap, sweepQuarter } from "@/lib/kisopres";
import { live as oteLive, OQ, OTE, reached as oteReached } from "@/lib/ote";
import { fill as vhFill, orders as vhOrders, VH, type Order as VhOrder } from "@/lib/visszahuzas";
import { EARLY2, EARLY2_RISK, levels as earlyLevels, touch as earlyTouch, type EarlyLevels } from "@/lib/elobb";
import { BTC_FROM, BTC_SET, btcText, endText, isNight, JEL_FROM, jelText, leftover, nightRule, turnText, nasText, NEW_LINE, OWN_MSG, pays, SIX_FROM, twin, winLine, type Jel } from "@/lib/jelzes";
import { MACRO, blackout, fmtHu, offHours } from "@/lib/macro";
import { regimeSeries } from "@/lib/regime";
import { UNIVERSE } from "@/lib/universe";
import { lastPrices, loadWeekly, refreshStocks, scanWeekly, settleWeekly } from "@/lib/weekly";
import { freeQty, riskFor, slipCost, tradeCost, usedMargin } from "@/lib/costs";
import { sizePosition } from "@/lib/broker";
import { closingSoon, barOpen, kindOf, marketOpen, realRules, stockCloseMin, stopFill, traded, tradeLimit } from "@/lib/hours";
import { wayOf } from "@/lib/elo/desk";
import { FX_MAX_AGE_S, convActive, quoteUsd, type Rates } from "@/lib/fx";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 55;

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const RISK = 0.0025;
const RISK_E = 0.005;  // the 500 € account: 0.5 % per trade, same signals as the lab   // 0.25 % of the lab account per scalp
const SYMS = [{ key: "BTC", bin: "BTCUSDT", d: 1 }, { key: "ETH", bin: "ETHUSDT", d: 2 }, { key: "GOLD", bin: "OKX:XAU-USDT-SWAP", d: 2 }, { key: "SILVER", bin: "OKX:XAG-USDT-SWAP", d: 3 }, { key: "EURUSD", bin: "EURUSDT", d: 5 },
  // US shares (Alpaca IEX bars), lab only for now: 15m and 1h, opened only while the US market is open
  { key: "NVDA", bin: "", stock: "NVDA", d: 2 }, { key: "V", bin: "", stock: "V", d: 2 }, { key: "ANT", bin: "", stock: "ANT", d: 2 }, { key: "QQQ", bin: "", stock: "QQQ", d: 2 },
  ...FX_PAIRS.map((x) => ({ key: x.key, bin: x.binance, d: x.digits }))] as { key: string; bin: string; d: number; stock?: string }[];
const STOCK_TF = new Set(["15m", "1h"]);
// forex pairs (Twelve Data, hourly table): 1h / 4h / 1d only, and a few minutes after the bar close, once the collector has stored it
const FXK = new Set(FX_PAIRS.map((x) => x.key));
const FX_TF = new Set(["1h", "4h", "1d"]);
const fxLag = (tf: string) => (tf === "1d" ? 420 : 240);
const GOLD_OKX_FROM = Date.parse("2026-12-21T08:00:00Z");   // gold trades opened before this were priced on PAXG
/** Regular US session (9:30–16:00 New York time, Mon–Fri). */
function usOpen(now = new Date()) {
  const ny = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const d = ny.getDay(), m = ny.getHours() * 60 + ny.getMinutes();
  return d >= 1 && d <= 5 && m >= 570 && m < 960;
}
const loadOf = (s: { bin: string; stock?: string }, tf: string, n: number): Promise<Bar[]> =>
  // shares: regular session only, as in the backtests (IEX also sends thin pre-market and after-hours bars)
  s.stock ? stockBars(s.stock, tf as "1m" | "15m" | "1h" | "4h", tf === "1m" ? 400 : Math.ceil(n * 1.6)).then((b) => b.filter((x) => barOpen(s.stock!, x.time, SEC[tf])).slice(-n)) : loadBars(s.bin, tf as unknown as TF, n);
// One run asks for the same candles many times (gold's hourly ones in nine rules): each market and timeframe is loaded once per run, a shorter list is cut from a longer one (Dec 31 audit).
/** Candles to ask for so that 300 traded ones are left: the exchange candles of gold, silver and EUR/USD hold closed hours too. */
const span = (s: { key: string; bin: string; stock?: string }) => (s.stock || s.bin.startsWith("FX:") || kindOf(s.key) === "crypto" ? 300 : 700);
const memo = new Map<string, { n: number; p: Promise<Bar[]> }>();
const barsOf = (s: { bin: string; stock?: string }, tf: string, n: number): Promise<Bar[]> => {
  const k = `${s.stock ?? s.bin}|${tf}`, old = memo.get(k); if (old && old.n >= n) return old.p.then((b) => b.slice(-n));
  const p = loadOf(s, tf, n); memo.set(k, { n, p }); p.catch(() => { if (memo.get(k)?.p === p) memo.delete(k); }); return p.then((b) => b.slice());
};
const SEC: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const TFS = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;
const OPEN_TF = new Set<string>(["15m", "1h", "4h", "1d"]);   // 1m and 5m stopped Dec 20 (fees > moves); their trades are archived
const earlyCache = new Map<string, EarlyLevels>();
const oteCache: { slot: string; list: ReturnType<typeof oteLive>; old: Bar[] } = { slot: "", list: [], old: [] };
const vhCache: { slot: number; list: VhOrder[] } = { slot: 0, list: [] };
const MAX_LEV = 3;                         // notional at most 3× the lab balance

// gold trades only while the real (spot/futures) gold market is open: PAXG trades 24/7 but barely moves at weekends
function goldClosed(now = new Date()) {
  const d = now.getUTCDay(), h = now.getUTCHours();
  return d === 6 || (d === 0 && h < 22) || (d === 5 && h >= 22);
}

// Demo only: the 500 € accounts may use up to 2× the margin a broker would allow, so trades are not skipped
// while other positions are open (more data). Live trading must use 1.
// The aggressive 500 € account is run "as if live" since Dec 21: only the systems that held up in the tests,
// never two opposite positions on one market, and one position per system per market.
//  toptrader BTC/ETH short (+0.45R / +0.37R), funding BTC (+0.20R long, +0.11R short),
//  double top/bottom BTC 15m with the 4h EMA50 slope as trend filter (+0.195R, 308 trades, both halves +).
//  gold (PAXG test, 4h trend filter): RSI divergence 15m (+0.16R), FVG retest 4h (+0.145R) and 15m (+0.07R, 580 trades).
// Dec 21 walk-forward (same TS code, Jan 2025 – Aug 2026 to choose, Sep–Nov 2026 untouched holdout): kept the cells that were positive
// in both halves before and in the holdout. fvg and rsi_div on gold did not hold in the TS version (fvg 4h −0.10R before), so they are out.
//  double_top BTC 15m +0.13 → +0.23R (79) · turtle55 GOLD 1h +0.30 → +0.29R (50) · donchian GOLD 4h +0.28 → +0.17R (32) · rsi2 GOLD 15m +0.06 → +0.08R (181)
// Dec 21 (2): post-mortem of 99k test trades → pairs positive in both halves before AND in the Sep–Nov 2026 holdout (near-zero ones left out)
//  double_top GOLD 1h +0.19 → +0.80R (19) · fib_pullback BTC 1h +0.06 → +0.22R (38) · rsi2 GOLD 1h +0.07 → +0.02R (51) · orb GOLD 15m +0.08 → +0.08R (42)
// Dec 22 (Ádám): only the five candidates that passed the full backtest with the broker's costs (131k trades, 663 cells) are left; the lists above are history.
//  day_range GOLD 15m +0.109R (581) · orb GOLD 15m +0.103R (556) · flag GOLD 1h +0.320R (145) · double_top BTC 15m +0.150R (369) · orb_ny QQQ 15m +0.115R (601, own block below)
const X_ALLOW: Record<string, string[]> = { day_range: ["GOLD:15m"], orb: ["GOLD:15m"], flag: ["GOLD:1h"], double_top: ["BTC:15m"], orb_ny: ["QQQ:15m"] };
// these two carry their own closing time (day_range: 21:00 Berlin), so the 60-bar minimum does not apply
const X_OWN_EXIT = new Set(["day_range", "orb"]);
// the first 90 minutes after the weekly gold reopen (Sun 22:00 UTC) are thin and gappy: the as-if-live account waits
const goldFresh = (now = new Date()) => now.getUTCDay() === 0 && now.getUTCHours() >= 22 && (now.getUTCHours() - 22) * 60 + now.getUTCMinutes() < 90;
// Dec 22: the 14–18 gold window is gone. The candidates were tested over the whole 8–22 day and the window cut off most of their trades:
// outside it day_range made +0.104R (490 of 581 trades) and flag +0.417R (112 of 145).
const xAllowed = (st: string, sym: string, tf: string) => (X_ALLOW[st] ?? []).some((k) => k === sym || k === `${sym}:${tf}`);

// funding thresholds = 10th / 90th percentile of Binance USDⓈ-M funding, Jan 2025 – Nov 2026
const FUNDING = [
  { key: "BTC", bin: "BTCUSDT", lo: -0.00002, hi: 0.0001, long: true, short: true },
  { key: "ETH", bin: "ETHUSDT", lo: -0.000031, hi: 0.0001, long: true, short: false },
];
// eur500x strategy trades opened after the switch close 1/4 at the first target and 3/8 at each of the next two; everything else in equal parts
const X_SPLIT_FROM = Date.parse("2026-12-21T16:45:00Z");
// this lab rule is priced as micro Nasdaq futures, not as a share CFD (research/2026-12-27/hataridos-dij)
const asFuture = (o: { strategy: string }) => o.strategy === NOISE.key;
const openT = (o: { opened_at?: string; entry_bar: number }) => (o.opened_at ? Math.floor(Date.parse(o.opened_at) / 1000) : Number(o.entry_bar));
const splitOf = (o: { id: string; account: string; opened_at?: string }, parts: number) =>
  o.account === "eur500x" && parts === 3 && o.id.startsWith("E5X-") && !o.id.startsWith("E5X-FR-") && !o.id.startsWith("E5X-TT-") && Date.parse(String(o.opened_at ?? 0)) >= X_SPLIT_FROM
    ? [0.25, 0.375, 0.375] : Array(parts).fill(1 / parts);
// retired on Dec 21 (no new trades; open ones run out): clearly negative live and in the 2-year backtest
// vwap_revert (live −20R, 18 % winners), asian_sweep (backtest −0.4R/trade), 15m channel breakouts (negative with every filter)
const RETIRED = (st: string, tf: string) => st === "vwap_revert" || st === "asian_sweep" || ((st === "donchian" || st === "turtle55") && tf === "15m");
type Open = { id: string; account: string; remaining?: number | null; realized?: number | null; targets?: number[] | null; init_stop?: number | null; tp_hit?: number; strategy: ScalpKey; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number; max_bars: number; entry_bar: number; regime?: string | null; opened_at?: string };

export async function GET(req: Request) {
  memo.clear();
  const token = process.env.SCAN_TOKEN || "";
  if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const t0 = Date.now();
  if (new URL(req.url).searchParams.get("funding")) return Response.json({ funding: await Promise.all(FUNDING.map((f) => fundingRate(f.bin).catch((e) => String(e)))), top: await Promise.all((["BTC", "ETH"] as const).map(async (k) => { const x = await topTrader(k).catch(() => [] as number[]); const h = [...x.slice(1, 721)].sort((a, b) => a - b); return { k, n: x.length, now: x[0], p90: h[Math.floor(0.9 * h.length)] }; })) });
  // the Nasdaq checklist (lib/dovy.ts) on candles it has never seen: ?dovy=2025-06-18 gives every trade from that day until today; nothing is written
  { const day = new URL(req.url).searchParams.get("dovy"); if (day) { const from = Date.parse(day) / 1000, to = Math.floor(t0 / 300000) * 300 - 1200;
    const b = await stockRange("QQQ", "5m", from - 200 * 86400, to, "sip").catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    const opens = new Map<string, number>(); for (const c of b) { const n = nyOf(c.time); if (n.min === 570) opens.set(new Date(c.time * 1000).toISOString().slice(0, 10), c.open); }
    return Response.json({ bars: b.length, first: b[0]?.time, trades: replay(b, directions(b)).filter((x) => x.time >= from).map((x) => [new Date(x.time * 1000).toISOString().slice(0, 16), x.side, +x.r.toFixed(2), x.poc ? 1 : 0, +x.entry.toFixed(2), opens.get(new Date(x.time * 1000).toISOString().slice(0, 10)) ?? null]) }); } }
  // back to the news price or the open, QQQ 1m (lib/egyensuly.ts), a quarter at a time: ?eq=2016-01 -> sums per variant, &day=2026-08-12 -> that day's trades; nothing is opened
  { const w = new URL(req.url).searchParams.get("eq"), one = new URL(req.url).searchParams.get("day"); if (w) { const from = Date.parse(`${w}-01`) / 1000, d = new Date(from * 1000); d.setUTCMonth(d.getUTCMonth() + 3); const to = Math.min(d.getTime() / 1000, Math.floor(t0 / 60000) * 60 - 1200);
    const b = await stockRange("QQQ", "1m", from - 30 * 86400, to, "sip").catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    const r = (new URL(req.url).searchParams.has("flip") ? flipTable : new URL(req.url).searchParams.has("sup") ? supTable : new URL(req.url).searchParams.has("three") ? eq3Table : eqTable)(b, nyOf, from), f = (q: object) => Object.values(q).map((e) => +(e as number).toFixed(3));
    return Response.json({ eq: w, bars: b.length, last: b.at(-1)?.time, v: { ...Object.fromEntries(Object.entries(r.v).map(([k, c]) => [k, f(c)])), veletlen: f(r.rnd) }, day: one ? r.all.filter((x) => new Date(x.t * 1000).toISOString().startsWith(one)) : undefined }); } }
  // two indices that disagree at a new extreme (lib/ketindex.ts), half a year at a time: ?ket=2016-01&with=DIA -> sums per variant, nothing is opened
  { const w = new URL(req.url).searchParams.get("ket"), y = new URL(req.url).searchParams.get("with") ?? "DIA"; if (w && /^[A-Z]{1,5}$/.test(y)) { const from = Date.parse(`${w}-01`) / 1000, d = new Date(from * 1000); d.setUTCMonth(d.getUTCMonth() + 6); const to = Math.min(d.getTime() / 1000, Math.floor(t0 / 300000) * 300 - 1200);
    const b = await Promise.all(["QQQ", y].map((q) => stockRange(q, "5m", from, to, "sip"))).catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    const ids = new Map<string, number>(), clock = (t: number) => { const k = nyOf(t); if (k.min < 570 || k.min >= 960) return null; if (!ids.has(k.day)) ids.set(k.day, ids.size); return { day: ids.get(k.day)!, min: k.min }; };
    return Response.json({ ket: w, with: y, bars: b.map((q) => q.length), v: Object.fromEntries(Object.entries(ketTable(b[0], b[1], clock, 0.0001, 0.0001)).map(([k, c]) => [k, c.map((q) => Object.values(q).map((e) => +e.toFixed(3)))])) }); } }
  // the same signal with a stop that is a fraction of the average range (research/2026-12-26/szoros-stop): ?tight=2016-01 -> sums per cell for half a year
  { const w = new URL(req.url).searchParams.get("tight"); if (w) { const from = Date.parse(`${w}-01`) / 1000, d = new Date(from * 1000); d.setUTCMonth(d.getUTCMonth() + 6); const to = Math.min(d.getTime() / 1000, Math.floor(t0 / 60000) * 60 - 1200);
    const b = await stockRange("QQQ", "1m", from - 40 * 86400, to, "sip").catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    return Response.json({ tight: w, bars: b.length, v: Object.fromEntries(Object.entries(tightTable(b, 0.0001, from)).map(([k, v]) => [k, v.map((x) => +x.toFixed(3))])) }); } }
  // days that run away from their open (lib/noiseband.ts) on fresh candles: ?noise=QQQ -> every closed trade since June 18, 2025 per idea, nothing is opened
  { const w = new URL(req.url).searchParams.get("noise"); if (w && /^[A-Z]{1,5}$/.test(w)) { const start = Date.parse(new URL(req.url).searchParams.get("from") ?? "2025-06-18") / 1000, end = Date.parse(new URL(req.url).searchParams.get("to") ?? "2100-01-01") / 1000;
    const b = await stockRange(w, "5m", start - 45 * 86400, Math.min(end, Math.floor(t0 / 300000) * 300 - 1200), "sip").catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    return Response.json({ noise: w, bars: b.length, last: b.at(-1)?.time, v: Object.fromEntries(IDEAS.map(([n, o]) => [n, noiseReplay(b, { ...o, cost: 0.0001 }).filter((x) => x.time >= start).map((x) => [x.time, x.side, +x.r.toFixed(3), +x.g.toFixed(3)])])) }); } }
  // "Trade Into the Wick" (lib/kanocba.ts), half a year of QQQ 1m candles at a time: ?into=2016-01 -> sums per cell, nothing is opened
  { const w = new URL(req.url).searchParams.get("into"); if (w) { const from = Date.parse(`${w}-01`) / 1000, d = new Date(from * 1000); d.setUTCMonth(d.getUTCMonth() + 6); const to = Math.min(d.getTime() / 1000, Math.floor(t0 / 60000) * 60 - 1200);
    const b = await stockRange("QQQ", "1m", from - 6 * 86400, to, "sip").catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    const r = intoWick(b, nyOf, 0.000041, from); return Response.json({ into: w, bars: b.length, last: b.at(-1)?.time, magnet: r.magnet, v: Object.fromEntries(Object.entries(r.v).map(([k, q]) => [k, q.map((x) => +x.toFixed(3))])) }); } }
  // the wick theory as its author says it (lib/wicktheory.ts), half a year of QQQ 1m candles at a time: ?wick=2016-01 -> per variant [name, n, wins, sum R, sum R², sum R before costs]
  { const w = new URL(req.url).searchParams.get("wick"); if (w) { const from = Date.parse(`${w}-01`) / 1000, d = new Date(from * 1000); d.setUTCMonth(d.getUTCMonth() + 6); const to = Math.min(d.getTime() / 1000, Math.floor(t0 / 60000) * 60 - 1200);
    const b = await stockRange("QQQ", "1m", from - 6 * 86400, to, "sip").catch((e) => String(e)); if (typeof b === "string") return Response.json({ error: b });
    return Response.json({ w, bars: b.length, last: b.at(-1)?.time, v: VARIANTS.map(([n, o]) => { const r = wickReplay(b, { ...o, cost: 0.0001 }).filter((x) => x.time >= from); return [n, r.length, r.filter((x) => x.r > 0).length, +r.reduce((q, x) => q + x.r, 0).toFixed(3), +r.reduce((q, x) => q + x.r * x.r, 0).toFixed(3), +r.reduce((q, x) => q + x.g, 0).toFixed(3)]; }) }); } }
  // Bybit open interest + long/short account ratio history (1h), paged back as far as Bybit gives or the time allows
  if (new URL(req.url).searchParams.get("bybitfill")) {
    const out: Record<string, unknown> = {};
    for (const sym of ["BTC", "ETH"]) {
      for (const kind of ["oi", "ratio"] as const) {
        let cur: string | undefined, n = 0, oldest = 0, err = "";
        for (let k = 0; k < 120 && Date.now() - t0 < 55000; k++) {
          const res = await (kind === "oi" ? bybitOI(sym, cur) : bybitRatio(sym, cur)).catch((e) => { err = String(e); return null; });
          if (!res || !res.rows.length) break;
          const { data } = await sb.rpc("bybit_write", { token, rows: res.rows }); n += Number(data ?? 0);
          oldest = res.rows[res.rows.length - 1].t; cur = res.cursor; if (!cur) break;
        }
        out[`${sym}_${kind}`] = { n, oldest: oldest ? new Date(oldest * 1000).toISOString() : null, err };
      }
    }
    return Response.json(out);
  }
  // Twelve Data 1h history: ?fx1h=0 / ?fx1h=1 (≈ 7 months per pair)
  const fx1 = new URL(req.url).searchParams.get("fx1h");
  if (fx1 !== null) {
    const out: Record<string, unknown> = {};
    for (const x of FX_PAIRS.slice(+fx1 * 5, +fx1 * 5 + 5)) {
      const sym = x.binance.slice(3);
      try { const rows = await tdSeries(sym, "1h", 5000); const { data, error } = await sb.rpc("fx_write", { token, rows }); out[sym] = error ? error.message : { n: data, from: new Date(rows[0].t * 1000).toISOString().slice(0, 13) }; }
      catch (e) { out[sym] = String(e).slice(0, 120); }
    }
    return Response.json(out);
  }
  // the journal's extra pairs: ?fxmore=0…3 with &tf=1h or 1d, five pairs a call
  const fxm = new URL(req.url).searchParams.get("fxmore");
  if (fxm !== null) {
    const out: Record<string, unknown> = {}, tf = new URL(req.url).searchParams.get("tf") === "1d" ? "1d" : "1h";
    for (const x of FX_MORE.slice(+fxm * 5, +fxm * 5 + 5)) {
      const sym = x.binance.slice(3);
      try { const rows = await tdSeries(sym, tf, 5000); const { data, error } = await sb.rpc("fx_write", { token, rows }); out[sym] = error ? error.message : { n: data, from: new Date(rows[0].t * 1000).toISOString().slice(0, 10) }; }
      catch (e) { out[sym] = String(e).slice(0, 120); }
    }
    return Response.json(out);
  }
  // Twelve Data daily history into fx_bars: ?fxfill=0 (first 6 pairs) / ?fxfill=1 (the rest), 8 requests/minute on the free tier
  const fxq = new URL(req.url).searchParams.get("fxfill");
  if (fxq !== null) {
    const out: Record<string, unknown> = {};
    for (const sym of FX.slice(+fxq * 6, +fxq * 6 + 6)) {
      try { const rows = await tdSeries(sym, "1d", 5000); const { data, error } = await sb.rpc("fx_write", { token, rows }); out[sym] = error ? error.message : { n: data, from: new Date(rows[0].t * 1000).toISOString().slice(0, 10) }; }
      catch (e) { out[sym] = String(e).slice(0, 120); }
    }
    return Response.json(out);
  }
  // Alpaca paper: order history (read only), and closing named positions that have no row of ours (?alpflat=GLD,SLV)
  if (new URL(req.url).searchParams.get("alporders")) return Response.json((await paperOrders("all")).map((o) => [o.submitted_at.slice(5, 19), o.symbol, o.side, o.type, o.status, o.qty, o.filled_qty, o.filled_avg_price, o.stop_price ?? o.limit_price, o.filled_at?.slice(5, 19) ?? null, o.client_order_id.startsWith("ALP-") ? o.client_order_id : ""]));
  const flat = new URL(req.url).searchParams.get("alpflat");
  if (flat) { const out: Record<string, unknown> = {}; for (const k of flat.split(",").filter((x) => /^[A-Z]{1,5}$/.test(x))) out[k] = await paperFlatten(k).catch((e) => String(e)); return Response.json(out); }
  // is the Alpaca key a paper-trading key? (status only)
  if (new URL(req.url).searchParams.get("alpaca")) {
    const r = await fetch("https://paper-api.alpaca.markets/v2/account", { headers: { "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "", "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "" }, cache: "no-store" });
    const j = r.ok ? ((await r.json()) as { status?: string; currency?: string; equity?: string; shorting_enabled?: boolean; fractional_trading?: boolean }) : null;
    const pr = await fetch("https://paper-api.alpaca.markets/v2/positions", { headers: { "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "", "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "" }, cache: "no-store" }).catch(() => null);
    const pos = pr?.ok ? ((await pr.json()) as { symbol: string; qty: string; side: string; avg_entry_price: string; current_price: string; unrealized_pl: string; market_value: string }[]).map((x) => ({ s: x.symbol, q: x.qty, side: x.side, entry: x.avg_entry_price, px: x.current_price, upl: x.unrealized_pl, mv: x.market_value })) : null;
    const jj = j as { cash?: string; last_equity?: string; buying_power?: string } | null;
    return Response.json({ paper: r.status, status: j?.status, equity: j?.equity, last_equity: jj?.last_equity, cash: jj?.cash, bp: jj?.buying_power, shorting: j?.shorting_enabled, fractional: j?.fractional_trading, positions: pos });
  }
  // one-off backfill: page back through everything OKX still has (about a day)
  if (new URL(req.url).searchParams.get("liqfill")) {
    let n = 0;
    for (const m of LIQ) {
      let after: string | undefined;
      for (let k = 0; k < 60 && Date.now() - t0 < 50000; k++) {
        const rows = await latestLiq(m, after).catch(() => []); if (!rows.length) break;
        const { data } = await sb.rpc("liq_write", { token, rows }); n += Number(data ?? 0); after = String(rows[rows.length - 1].ts);
      }
    }
    return Response.json({ inserted: n });
  }
  const alerts = await checkAlerts().catch((e) => ({ error: String(e) }));
  // what the FTMO robot on his Mac has done since the last minute, to his private chat
  { const { data: ev } = await sb.rpc("robot_events_take", { token }); for (const e of (ev ?? []) as RobotEvent[]) await telegram(robotMsg(e)).catch(() => false); }
  // the ten-coin rebound portfolio (virtual), on its own: a fault here must not stop the rest
  // exam guard: warns in his private chat before a loss limit of the prop account is reached; silent when the terminal has not reported for ten minutes
  try {
    const { data: ps } = await sb.rpc("prop_state", { token }), s = ps as { trades: Trade[]; set: (Partial<Settings> & { prop?: Prop }) | null; sync: (Sync & { cur?: string }) | null; sent: string | null } | null, p = s?.set?.prop;
    if (s?.sync && p?.tell && p.start > 0 && Date.now() - Date.parse(s.sync.at) < 600e3) { const a = alarm(guard(p, s.sync, s.trades, Date.now()), s.sent, Date.now(), s.sync.cur === "EUR" || !s.sync.cur ? "€" : s.sync.cur); if (a.text && (await telegram(a.text).catch(() => false))) await sb.rpc("prop_state", { token, mark: a.mark }); }
    // live watch: a hand trade opened in the last quarter of an hour that breaks one of his own rules
    if (s?.set?.watch) { const { data: seen, error } = await sb.rpc("watch_seen", { token }); const w = error ? null : watch(s.trades, { ...DEFAULTS, ...s.set }, seen as string | null, Date.now(), s.sync?.cur === "EUR" || !s.sync?.cur ? "€" : s.sync.cur); if (w && (await telegram(w.text).catch(() => false))) await sb.rpc("watch_seen", { token, mark: w.seen }); }
  } catch { /* the scan goes on without it */ }
  const rebound = await runRebound(sb, token, telegram).catch((e) => ({ error: String(e).slice(0, 200) }));
  // macro heads-up on Telegram, once, 60 minutes before each event (this route runs every minute)
  for (const e of MACRO) {
    const left = Date.parse(e.at) - Date.now();
    if (left <= 60 * 60e3 && left > 59 * 60e3)
      await telegram(`📅 <b>1 óra múlva: ${e.name}</b> (${fmtHu(e.at)})\nHatás: ${e.impact}. A 500 €-s számlák és a demó-rendszerek −2 órától +1 óráig nem nyitnak új kötést; a labor fut tovább, hogy mérjük a hatását.`).catch(() => false);
  }
  const [{ data: acc }, { data: accE }, { data: accX }, { data: open }] = await Promise.all([
    sb.from("paper_account").select("balance").eq("id", "scalp").single(),
    sb.from("paper_account").select("balance").eq("id", "eur500").single(),
    sb.from("paper_account").select("balance").eq("id", "eur500x").single(),
    sb.from("scalp_trades").select("*").eq("status", "nyitott"),
  ]);
  const bal = Number(acc?.balance ?? 100000), balE = Number(accE?.balance ?? 533.25), balX = Number(accX?.balance ?? 533.25);
  const opens: Record<string, unknown>[] = [], closes: Record<string, unknown>[] = [], progress: Record<string, unknown>[] = [], marks: Record<string, unknown>[] = [];
  // quote-currency rates (USD/JPY …) from the hourly forex table, for sizing and booking pairs not quoted in USD
  const rates: Rates = {}, rejected: Record<string, number> = {};
  const no = (why: string) => { rejected[why] = (rejected[why] ?? 0) + 1; return 0; };
  { const t = Math.floor(Date.now() / 1000);
    const { data: fr } = await sb.from("fx_bars").select("symbol,t,c").eq("tf", "1h").in("symbol", ["USD/JPY", "USD/CAD", "USD/CHF", "USD/MXN"]).gte("t", t - 2 * FX_MAX_AGE_S).order("t", { ascending: false }).limit(60);
    for (const r of (fr ?? []) as { symbol: string; t: number; c: number }[]) { const k = r.symbol.replace("/", ""); if (!rates[k]) rates[k] = { rate: Number(r.c), t: Math.min(t, Number(r.t) + 3600) }; } }
  /** Quote → USD factor of a trade row: 1 for trades opened before the conversion went live (they keep their old booking). */
  const cvOf = (o: { symbol: string; opened_at?: string }, px: number) => (convActive(Date.parse(String(o.opened_at ?? 0))) ? quoteUsd(o.symbol, px, rates, Math.floor(Date.now() / 1000)) : 1);
  /** Slippage of a trade; the Alpaca rows already carry the broker's real fills. */
  const slip = (o: Open, fills: number) => (o.account !== "alpaca" && realRules(o.opened_at) ? slipCost(o.symbol, Number(o.entry), Number(o.qty), fills) : 0);
  // only the live accounts are managed; archived experiments stay frozen as they were
  const LIVE = new Set(["lab", "labx", "eur500", "eur500x", "alpaca", SHOW_ID, AI2K]);
  // margin in use per account, kept up to date as this run opens trades (a broker refuses orders beyond free margin)
  // labx (Dec 26, Ádám: "minden stratégia a laborban nyithasson több kötést is"): a new signal of a rule whose earlier trade is still open. Same size and exits, only measured;
  // kept on its own account so that the lab's one-at-a-time record, the public account, the 500 € accounts, Alpaca and the tickets see exactly what they saw before
  const used: Record<string, number> = Object.fromEntries([...LIVE].map((a) => [a, usedMargin(((open ?? []) as Open[]).filter((o) => o.account === a))]));
  // the 500 € accounts take only what the broker would: valid lots, at most 30 % of the account as margin per trade, no crumbs (lib/broker.ts)
  const take = (acc: string, sym: string, bal: number, price: number, riskPct: number, dist: number) => {
    const z = sizePosition({ symbol: sym, equity: bal, riskPct, entry: price, stop: price - dist, usedMargin: used[acc] ?? 0, rates, convert: convActive() });
    if (!z.ok) return no(`${acc}:${z.reason}`);
    used[acc] = (used[acc] ?? 0) + usedMargin([{ symbol: sym, qty: z.volume, entry: price }]);
    return z.volume;
  };
  const nowS = Math.floor(Date.now() / 1000);
  // eur500x positions (open now plus opened in this run): no opposite trade on a market, one per system per market
  const xPos = ((open ?? []) as Open[]).filter((o) => o.account === "eur500x").map((o) => ({ strategy: String(o.strategy), symbol: o.symbol, side: o.side }));
  // daily stop on eur500x: once today's (Vienna) closed trades reach -3R, or three losses in a row, no new trade until tomorrow
  const vDay = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Vienna" })); vDay.setHours(0, 0, 0, 0);
  const vOff = Date.now() - new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Vienna" })).getTime();
  const { data: xToday } = await sb.from("scalp_trades").select("r,closed_at").eq("account", "eur500x").neq("status", "nyitott").gte("closed_at", new Date(vDay.getTime() + vOff).toISOString()).order("closed_at");
  const xR = ((xToday ?? []) as { r: number | null }[]).map((x) => Number(x.r ?? 0));
  let xStreak = 0; for (const r of xR) xStreak = r < 0 ? xStreak + 1 : 0;
  const xStop = xR.reduce((a, b) => a + b, 0) <= -3 || xStreak >= 3;
  const xOk = (st: string, sym: string, side: string) => {
    if (xStop) return false;
    if (xPos.some((o) => o.symbol === sym && (o.side !== side || o.strategy === st))) return false;
    xPos.push({ strategy: st, symbol: sym, side }); return true;
  };
  // 4h EMA50 slope (last closed 4h bar vs 5 bars earlier), the trend filter the pattern tests used
  const htCache = new Map<string, number>();
  const htTrend = async (bin: string) => {
    if (htCache.has(bin)) return htCache.get(bin)!;
    const b4 = (await loadBars(bin, "4h" as TF, 120).catch(() => [] as Bar[])).filter((b) => b.time + 14400 <= nowS);
    let e = b4[0]?.close ?? 0; const k = 2 / 51, es: number[] = [];
    for (const b of b4) { e = b.close * k + e * (1 - k); es.push(e); }
    const v = es.length > 60 ? Math.sign(es[es.length - 1] - es[es.length - 6]) : 0;
    htCache.set(bin, v); return v;
  };

  // forex collector (Twelve Data free tier: 8/min, 800/day): hourly bars at :02 (5 pairs) and :03 (4 pairs), daily bars at 00:04 / 00:05 UTC
  {
    const m = Math.floor((nowS % 3600) / 60), h = Math.floor((nowS % 86400) / 3600);
    const batch = m === 2 ? FX_PAIRS.slice(0, 5) : m === 3 ? FX_PAIRS.slice(5) : [];
    const dbatch = h === 0 && m === 4 ? FX_PAIRS.slice(0, 5) : h === 0 && m === 5 ? FX_PAIRS.slice(5) : [];
    // the journal's extra pairs at :06–:09, only while forex trades; with the nine above about 675 requests on a full day
    if (m >= 6 && m <= 9 && marketOpen("EURUSD", nowS - 3600)) batch.push(...FX_MORE.slice((m - 6) * 5, (m - 6) * 5 + 5));
    if (h === 0 && m >= 10 && m <= 13) dbatch.push(...FX_MORE.slice((m - 10) * 5, (m - 10) * 5 + 5));
    const rows = (await Promise.all([...batch.map((x) => tdSeries(x.binance.slice(3), "1h", 3).catch(() => [])), ...dbatch.map((x) => tdSeries(x.binance.slice(3), "1d", 3).catch(() => []))])).flat();
    if (rows.length) await sb.rpc("fx_write", { token, rows }).then(() => null, () => null);
  }
  // weekly stock scanner: daily bars refreshed after the US close (22:00–22:21 UTC Tue–Sat, 5 symbols a minute),
  // scan of the finished week on Saturday 07:00 UTC → stock_signals + Telegram; forward results settled at the same time
  {
    const d = new Date(nowS * 1000), m = d.getUTCMinutes(), h = d.getUTCHours(), wd = d.getUTCDay();
    if (h === 22 && wd >= 2 && wd <= 6 && m * 5 < UNIVERSE.length)
      await refreshStocks(sb, token, UNIVERSE.slice(m * 5, m * 5 + 5), new Date((nowS - 12 * 86400) * 1000).toISOString().slice(0, 10)).catch(() => 0);
    if ((wd === 6 && h === 7 && m === 0) || new URL(req.url).searchParams.get("weekly")) {
      try {
        const { sigs, n } = await scanWeekly(sb, token);
        const done = await settleWeekly(sb, await loadWeekly(sb));
        if (done.length) await sb.rpc("stock_signal_settle", { token, rows: done });
        const many = sigs.length > 10;
        const show = [...sigs].sort((a, b) => (b.k === "w_rsidiv" ? 1 : 0) - (a.k === "w_rsidiv" ? 1 : 0) || b.q - a.q).slice(0, many ? 5 : sigs.length);
        const px = await lastPrices([...new Set(show.map((x) => x.s))]);
        const f = (v: number) => v.toFixed(2);
        const lines = show.map((x) => `• <b>${x.s}</b> — ${x.note}\n   most ${px[x.s] ? f(px[x.s]) : "–"} · péntek ${f(x.e)} · stop ${f(x.st)} · cél ${f(x.tg)}`);
        const tot = done.reduce((a, b) => a + b.r, 0);
        const res = done.length ? `\n\nLezárt korábbi jelek: ${done.length} db, összesen ${tot >= 0 ? "+" : ""}${tot.toFixed(1)}R` : "";
        const head = many
          ? `<b>Piaci szintű jel-hét:</b> ${sigs.length} jel ${n} papíron, a piac nagy része egyszerre fordult. Ez lényegében egy fogadás a piac emelkedésére, nem ${sigs.length} külön kötés.\nA legerősebb 5:\n`
          : sigs.length ? "" : "Ezen a héten nincs jel.";
        if (nowS * 1000 < SIX_FROM) await telegram(`📈 <b>Heti részvényszkenner</b> (${n} papír, lezárt hét)\n${head}${lines.join("\n")}${many ? "\n\nAz összes jel a dashboardon (Heti részvényszkenner)." : ""}${res}\n\nVisszateszt 2016–2026: heti kalapács +0,18R, heti RSI-divergencia +0,21R jelenként. Mérés hétfő nyitástól, max. 13 hét. Demó, nem befektetési tanács.`).catch(() => false);
        if (new URL(req.url).searchParams.get("weekly")) return Response.json({ sigs, done });
      } catch (e) { if (new URL(req.url).searchParams.get("weekly")) return Response.json({ error: String(e) }); }
    }
  }
  // liquidation collector: OKX keeps only ~1 day, so every minute the newest page per market is stored (duplicates are ignored)
  {
    const rows = (await Promise.all(LIQ.map((m) => latestLiq(m).catch(() => [])))).flat();
    if (rows.length) await sb.rpc("liq_write", { token, rows }).then(() => null, () => null);
  }
  // liquidated USD per closed bar for the liquidation-cascade system (needs at least two days of collected data)
  const liqCache = new Map<string, { t: number; l: number; s: number }[]>();
  const liqBars = async (sym: string, sec: number) => {
    const k = `${sym}:${sec}`; if (liqCache.has(k)) return liqCache.get(k)!;
    const { data } = await sb.rpc("liq_buckets", { sym, bucket: sec, since: new Date((nowS - 7 * 86400) * 1000).toISOString() });
    const v = ((data ?? []) as { t: number; long_usd: number; short_usd: number }[]).map((r) => ({ t: Number(r.t), l: Number(r.long_usd), s: Number(r.short_usd) }));
    liqCache.set(k, v); return v;
  };
  const { data: liqFirst } = await sb.from("liquidations").select("ts").order("ts", { ascending: true }).limit(1);
  const liqSince = liqFirst?.[0]?.ts ? Date.parse(liqFirst[0].ts) / 1000 : nowS;

  // closed trades of a rule in the lab and how many won, for the private messages
  const tally = async (rule: string, tf: string | null, sym: string): Promise<[number, number] | undefined> => {
    const q = () => { const x = sb.from("scalp_trades").select("id", { count: "exact", head: true }).in("account", ["lab", "labx"]).eq("symbol", sym).eq("strategy", rule).not("closed_at", "is", null); return tf ? x.eq("timeframe", tf) : x; };
    const [a, b] = await Promise.all([q(), q().gt("pnl", 0)]); return a.error || b.error ? undefined : [a.count ?? 0, b.count ?? 0];
  };
  const fresh = async (text: string, rule: string, tf: string) => `${NEW_LINE}\n${text}\n${winLine(rule, tf, await tally(rule, null, "GOLD").catch(() => undefined))}`;
  // live management, every minute on 1-minute bars, like a broker would: stop, targets and time limit
  // are checked against the last closed 1m bar, so exits are booked within a minute of happening
  {
    const syms = [...new Set(((open ?? []) as Open[]).map((o) => o.symbol))];
    const last = new Map<string, Bar>();
    await Promise.all(syms.map((k) => { const sy = SYMS.find((x) => x.key === k) ?? [...MX_COINS, ...BIG_EXTRA].find((x) => x.key === k); return sy ? barsOf(sy, "1m", 5).catch(() => []) : null; }));   // all at once; the loop below finds them ready
    for (const k of syms) {
      const sy = SYMS.find((x) => x.key === k) ?? [...MX_COINS, ...BIG_EXTRA].find((x) => x.key === k); if (!sy) continue;
      // stored forex has hourly candles only: the last CLOSED one is used, whose high and low are complete (Jan 1: the forming one was a single snapshot, stops were found an hour late and filled 0.2R beyond their price on average)
      const b1 = (await barsOf(sy, "1m", 5).catch(() => [] as Bar[])).filter((b) => b.time + (sy.bin.startsWith("FX:") ? 3600 : 60) <= nowS);
      if (b1.length) last.set(k, b1[b1.length - 1]);
      // gold trades opened on PAXG prices before the switch keep being managed on PAXG
      if (k === "GOLD") { const p1 = (await loadBars("PAXGUSDT", "1m" as unknown as TF, 5).catch(() => [] as Bar[])).filter((b) => b.time + 60 <= nowS); if (p1.length) last.set("GOLD_PAXG", p1[p1.length - 1]); }
    }
    // the public accounts' gold trades: minute candles in the frame of the announced prices, so a target or stop is reached when the broker's price reaches it (ownPx)
    const pub = ((open ?? []) as Open[]).filter((o) => (o.account === SHOW_ID || o.account === AI2K) && onSpot(o)), gapNow = pub.length ? await goldGap().catch(() => null) : null;
    const own = new Map(gapNow == null ? [] : withGap(pub, (await sb.from("elo_notes").select("id,data").in("id", pub.flatMap((o) => gapNotes(o.id)))).data).map((o) => [o.id, o] as const));
    if (pub.length && gapNow == null) no("manage:no_spot_gap");
    for (const o of ((open ?? []) as Open[]).filter((x) => LIVE.has(x.account))) {
      const b0 = last.get(o.symbol === "GOLD" && Date.parse(String((o as unknown as { opened_at: string }).opened_at)) < GOLD_OKX_FROM ? "GOLD_PAXG" : o.symbol), sec = SEC[o.timeframe], d = [...SYMS, ...MX_COINS, ...BIG_EXTRA].find((x) => x.key === o.symbol)?.d ?? 2;
      const mineAt = own.get(o.id), sh = (v: number) => (mineAt && gapNow != null ? ownPx(mineAt, v, gapNow) : v), b = b0 && mineAt ? { ...b0, open: sh(b0.open), high: sh(b0.high), low: sh(b0.low), close: sh(b0.close) } : b0;
      if (!b || !sec || b.time < Number(o.entry_bar) + sec) continue;            // the trade opened at the signal bar's close
      const side = o.side === "buy" ? 1 : -1, qty = Number(o.qty), entry = Number(o.entry), init = Number(o.init_stop ?? o.stop);
      const cv = cvOf(o, b.close); if (cv === null) { no("manage:no_fx_rate"); continue; }
      const risk = Math.abs(entry - init) || 1, T = (o.targets ?? []).map(Number), parts = T.length;
      let stop = Number(o.stop), hit = Number(o.tp_hit ?? 0), rem = Number(o.remaining ?? 1), real = Number(o.realized ?? 0), exit: number | null = null, why = "";
      const real1 = realRules(o.opened_at);
      if (real1 && !marketOpen(o.symbol, b.time)) continue;   // the broker is closed: nothing can fill
      if ((o.strategy as string) === ST.key) { /* leaves only on the hourly close, below */ }
      else if (side > 0 ? b.low <= stop : b.high >= stop) { exit = real1 ? stopFill(side, stop, b.open) : stop; why = hit ? `stop belépőn (${hit}/${parts} cél után)` : "stop"; }
      else if (parts) {
        while (hit < parts && (side > 0 ? b.high >= T[hit] : b.low <= T[hit])) { const fr = splitOf(o, parts)[hit]; real += cv * side * (T[hit] - entry) * qty * fr; rem -= fr; hit++; if (hit === 1) stop = entry; }
        if (hit >= parts) { exit = T[parts - 1]; why = `mind a ${parts} cél`; rem = 0; }
      } else if (side > 0 ? b.high >= Number(o.target) : b.low <= Number(o.target)) { exit = Number(o.target); why = "cél"; }
      // time limit: real bars, as in the backtests; shares leave 3 minutes early, so an exit at the session close still fills that day
      if (exit === null && b.time + (FXK.has(o.symbol) ? 3600 : 60) + (real1 && SYMS.find((x) => x.key === o.symbol)?.stock ? 180 : 0) >= tradeLimit(o, sec)) { exit = b.close; why = parts ? `időkorlát (${hit}/${parts} cél)` : "időkorlát"; }
      if (exit === null) {
        // live mark (unrealized result incl. estimated costs) so open positions are visible in the database
        const up = real + cv * (side * (b.close - entry) * qty * Math.max(rem, 0) - (asFuture(o) ? NOISE.cost * entry * qty : tradeCost(o.symbol, entry, qty, openT(o), b.time + 60, side, o.account === "alpaca" ? "alpaca" : "ic").total + slip(o, 1 + Math.max(rem, 0))));
        marks.push({ id: o.id, mark: +b.close.toFixed(d), upnl: +up.toFixed(2), upnl_r: +(up / (risk * qty * cv)).toFixed(3), ...wayOf(b, side, entry, risk, o.opened_at) });
        if (hit !== Number(o.tp_hit ?? 0)) progress.push({ id: o.id, stop: +stop.toFixed(d), tp_hit: hit, remaining: +rem.toFixed(4), realized: +real.toFixed(2) });
        continue;
      }
      const gross = real + cv * side * (exit - entry) * qty * Math.max(rem, 0), fee = cv * (asFuture(o) ? NOISE.cost * entry * qty : tradeCost(o.symbol, entry, qty, openT(o), b.time + 60, side, o.account === "alpaca" ? "alpaca" : "ic").total + slip(o, 1 + (/^(cél|mind a)/.test(why) ? 0 : Math.max(rem, 0)))), pnl = gross - fee;
      closes.push({ id: o.id, exit: +exit.toFixed(d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (risk * qty * cv)).toFixed(3), exit_reason: why, ...(parts ? { tp_hit: hit } : {}) });
    }
    // Alpaca rows: show the broker's own live price and P/L (24/5 overnight quotes), not our IEX bars, which stand still outside market hours
    if (marks.some((m) => String(m.id).startsWith("ALP-"))) {
      const pr = await fetch("https://paper-api.alpaca.markets/v2/positions", { headers: { "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "", "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "" }, cache: "no-store" }).catch(() => null);
      const pos = pr?.ok ? ((await pr.json()) as { symbol: string; current_price: string; unrealized_pl: string }[]) : [];
      for (const m of marks) {
        if (!String(m.id).startsWith("ALP-")) continue;
        const o = ((open ?? []) as Open[]).find((x) => x.id === m.id), ps = o && (o.symbol === "GOLD" ? "GLD" : o.symbol === "SILVER" ? "SLV" : o.symbol), p = o && pos.find((x) => x.symbol === ps || x.symbol === `${o.symbol}USD`);
        if (!o || !p) continue;
        const risk = Math.abs(Number(o.entry) - Number(o.init_stop ?? o.stop)) || 1, up = Number(p.unrealized_pl);
        if (ps === o.symbol) m.mark = Number(p.current_price); m.upnl = +up.toFixed(2); m.upnl_r = +(up / (risk * Number(o.qty))).toFixed(3);
      }
    }
  }

  // the candles of every market and timeframe that is due now, asked for at once: one after the other they took the run past its time at the top of the hour
  await Promise.all(TFS.flatMap((tf) => SYMS.map((s) => { const sec = SEC[tf], fx = FXK.has(s.key), since = nowS - Math.floor(nowS / sec) * sec - (fx ? fxLag(tf) : 0);
    return (fx && !FX_TF.has(tf)) || since < 0 || since >= 90 || (s.stock && !STOCK_TF.has(tf)) || (!OPEN_TF.has(tf) && !((open ?? []) as Open[]).some((o) => o.symbol === s.key && o.timeframe === tf)) ? null : barsOf(s, tf, span(s)).catch(() => []); })));
  for (const tf of TFS) for (const s of SYMS) {
    const sec = SEC[tf];
    const lag = FXK.has(s.key) ? fxLag(tf) : 0;
    if (FXK.has(s.key) && !FX_TF.has(tf)) continue;
    { const since = nowS - Math.floor(nowS / sec) * sec - lag; if (since < 0 || since >= 90) continue; }   // work on a timeframe only right after its bar closed
    if (Date.now() - t0 > 24000) break;
    if (!OPEN_TF.has(tf) && !((open ?? []) as Open[]).some((o) => o.symbol === s.key && o.timeframe === tf)) continue;
    if (s.stock && !STOCK_TF.has(tf)) continue;
    const raw: Bar[] = await barsOf(s, tf, span(s)).catch(() => []);
    const bars = traded(s.key, raw.filter((b) => b.time + sec <= nowS), sec).slice(-300);           // closed bars only, and only those in which the broker trades
    if (bars.length < 220) continue;
    const p = prepare(bars);
    const idx = new Map(bars.map((b, i) => [b.time, i]));
    const mine = ((open ?? []) as Open[]).filter((o) => LIVE.has(o.account) && o.symbol === s.key && o.timeframe === tf);
    // rule-based early exit (e.g. RSI(2) back over 50): only meaningful on the strategy's own closed bar
    for (const o of mine) {
      if (closes.some((c) => c.id === o.id) || (o.targets && o.targets.length)) continue;
      const side = o.side === "buy" ? 1 : -1, j = bars.length - 1;
      if (bars[j].time <= Number(o.entry_bar) || !earlyExit(o.strategy, p, j, side as 1 | -1)) continue;
      const qty = Number(o.qty), entry = Number(o.entry), risk = Math.abs(entry - Number(o.stop)), exit = bars[j].close;
      const cv = cvOf(o, exit); if (cv === null) { no("manage:no_fx_rate"); continue; }
      const gross = cv * side * (exit - entry) * qty * Number(o.remaining ?? 1) + Number(o.realized ?? 0), fee = cv * (tradeCost(s.key, entry, qty, openT(o), nowS, side, o.account === "alpaca" ? "alpaca" : "ic").total + slip(o, 1 + Number(o.remaining ?? 1))), pnl = gross - fee;
      closes.push({ id: o.id, exit: +exit.toFixed(s.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (risk * qty * cv)).toFixed(3), exit_reason: "szabály-kilépés" });
    }
    // combined decision: the stop follows the best 4h close since the entry (recomputed from the bars, so a missed run cannot lose a step)
    for (const o of mine) {
      if ((o.strategy as string) !== CONF.key || closes.some((c) => c.id === o.id)) continue;
      const cl = bars.filter((b) => b.time > Number(o.entry_bar)).map((b) => b.close); if (!cl.length) continue;
      const stop = +trailStop(o.side === "buy" ? 1 : -1, Number(o.entry), Number(o.init_stop ?? o.stop), Number(o.stop), cl).toFixed(s.d);
      if (stop !== Number(o.stop)) progress.push({ id: o.id, stop, tp_hit: 0, remaining: 1, realized: 0 });
    }
    // open: signal on the last closed bar, one position per strategy/market/timeframe
    const i = bars.length - 1;
    const regime = regimeSeries(bars)[i];   // recorded on every trade, so results can be split by market state later
    if (!OPEN_TF.has(tf) || nowS - (bars[i].time + sec) - lag > 90) continue;
    if ((s.key === "GOLD" || s.key === "SILVER" || s.key === "EURUSD" || FXK.has(s.key)) && goldClosed()) continue;
    if (s.stock && !usOpen()) continue;   // shares: new trades only in the regular US session   // forex keeps the same weekend hours              // no new gold trades while the real gold market is closed   // no new 1m trades; don't trade old bars
    // liquidation cascade (lab only, measured live from Dec 21): an extreme wave of forced closes on the last closed bar → fade it
    if (LIQ.some((m) => m.key === s.key) && (tf === "15m" || tf === "1h") && nowS - liqSince > 2 * 86400 && !mine.some((o) => (o.strategy as string) === "liq_cascade" && Number(o.entry_bar) >= bars[i].time - sec)) {
      const lb = await liqBars(s.key, sec), A = p.a[i], bt = bars[i].time;
      const cur = lb.find((x) => x.t === bt), hist = lb.filter((x) => x.t < bt);
      if (cur && hist.length >= 96 && A > 0) {
        const pct = (arr: number[], q: number) => { const z = [...arr].sort((x, y) => x - y); return z[Math.floor(q * (z.length - 1))] ?? Infinity; };
        const L = hist.map((x) => x.l), S = hist.map((x) => x.s), entry = bars[i].close;
        const side = cur.l >= Math.max(pct(L, 0.95), 3 * pct(L, 0.5)) && cur.l > cur.s ? 1 : cur.s >= Math.max(pct(S, 0.95), 3 * pct(S, 0.5)) && cur.s > cur.l ? -1 : 0;
        if (side) {
          const stop = side > 0 ? bars[i].low - 0.3 * A : bars[i].high + 0.3 * A, risk = Math.abs(entry - stop);
          if (risk > 0.0003 * entry) opens.push({ id: `LQ-${s.key}-${tf}-${bt}`, strategy: "liq_cascade", symbol: s.key, timeframe: tf, side: side > 0 ? "buy" : "sell",
            qty: +Math.min((bal * RISK) / risk, (bal * MAX_LEV) / entry, freeQty(s.key, bal, entry, 0)).toFixed(6), entry, stop: +stop.toFixed(s.d), target: +(entry + side * 2 * risk).toFixed(s.d),
            max_bars: 24, entry_bar: bt, account: mine.some((o) => o.account === "lab" && (o.strategy as string) === "liq_cascade") ? "labx" : "lab", regime: `likvidáció long ${Math.round(cur.l)} / short ${Math.round(cur.s)} USD` });
        }
      }
    }
    // combined decision on 4h bars (Dec 23, lab only: +0.038R in the backtest, not proven)
    if (tf === "4h" && CONF_MARKETS.has(s.key)) {
      const more = mine.some((o) => o.account === "lab" && (o.strategy as string) === CONF.key && !closes.some((c) => c.id === o.id)), g0 = confluence(bars, sec, s.key), g = g0 && more && confluence(bars.slice(0, -1), sec, s.key)?.side === g0.side ? null : g0, entry = bars[i].close, cvC = convActive() ? quoteUsd(s.key, entry, rates, nowS) : 1;
      if (g && cvC === null) no("lab:no_fx_rate");
      if (g && cvC !== null) {
        const risk = Math.abs(entry - g.stop), qty = Math.min((bal * RISK) / (risk * cvC), (bal * MAX_LEV) / (entry * cvC), freeQty(s.key, bal, entry * cvC, 0));
        opens.push({ id: `CF-${s.key}-${bars[i].time}`, strategy: CONF.key, symbol: s.key, timeframe: tf, side: g.side > 0 ? "buy" : "sell", qty: +qty.toFixed(6), entry, stop: +g.stop.toFixed(s.d),
          target: +g.target.toFixed(s.d), max_bars: g.maxBars, entry_bar: bars[i].time, account: more ? "labx" : "lab", regime: g.note });
      }
    }
    // early entry inside gold's night range, with 3 of 4 trends (Dec 23, lab only: +0.13R in the backtest, not proven)
    if (tf === "15m" && s.key === "GOLD" && !mine.some((o) => o.account === "lab" && (o.strategy as string) === EARLY.key && !closes.some((c) => c.id === o.id))) {
      const e = earlyRange(bars);
      if (e) {
        const hist = await Promise.all([loadBars(s.bin, "1h" as TF, 600), loadBars(s.bin, "4h" as TF, 500), loadBars(s.bin, "1Dutc" as TF, 300)]).catch(() => null);
        const tr = hist ? fourTrends(hist[0], hist[1], hist[2], bars[i].time + sec) : null, risk = Math.abs(e.entry - e.stop);
        if (!tr) no("lab:early_range_no_trend_data");
        else if (agree(tr, e.side) < 3) no("lab:early_range_trend");
        else opens.push({ id: `ER-GOLD-${e.day}`, strategy: EARLY.key, symbol: s.key, timeframe: tf, side: e.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK) / risk, (bal * MAX_LEV) / e.entry, freeQty(s.key, bal, e.entry, 0)).toFixed(6),
          entry: e.entry, stop: +e.stop.toFixed(s.d), target: +e.target.toFixed(s.d), max_bars: e.maxBars, entry_bar: bars[i].time, account: "lab",
          regime: `éjszakai sáv ${e.lo.toFixed(1)}–${e.hi.toFixed(1)}, trend: ${TREND_NAMES.map((n, q) => `${n} ${tr[q] > 0 ? "fel" : tr[q] < 0 ? "le" : "–"}`).join(", ")}` });
      }
    }
    for (const st of SCALPS) {
      if (RETIRED(st.key, tf)) continue;
      if (st.key === "day_range" && s.key !== "GOLD") continue;   // tested on gold only (Dec 22)
      if (st.key === "rsi_div" && tf !== "1h") continue;   // Dec 23 (Ádám): in the lab only on 1h, the one timeframe where gold was positive in both periods (73 trades in 11 years, not proven)
      const more = mine.some((o) => o.account === "lab" && o.strategy === st.key && !closes.some((c) => c.id === o.id));
      const sig = signal(st.key, p, i); if (!sig) continue;
      if (more && signal(st.key, p, i - 1)?.side === sig.side) continue;   // the same signal still standing from the candle before is not a new one
      const entry = bars[i].close, risk = Math.abs(entry - sig.stop);
      if (!(risk > 0.0003 * entry)) continue;   // stop inside the spread/noise (e.g. quiet weekend PAXG): not a tradable setup
      // the lab measures every signal, so it is only capped per trade; the 500 € accounts below respect total free margin
      const cvL = convActive() ? quoteUsd(s.key, entry, rates, nowS) : 1; if (cvL === null) { no("lab:no_fx_rate"); continue; }
      const qty = Math.min((bal * RISK * (isCandle(st.key) ? CANDLE_RISK : 1)) / (risk * cvL), (bal * MAX_LEV) / (entry * cvL), freeQty(s.key, bal, entry * cvL, 0));
      opens.push({ id: `${st.key}-${s.key}-${tf}-${bars[i].time}`, strategy: st.key, symbol: s.key, timeframe: tf, side: sig.side > 0 ? "buy" : "sell",
        qty: +qty.toFixed(6), entry, stop: +sig.stop.toFixed(s.d), target: +sig.target.toFixed(s.d), max_bars: sig.maxBars, entry_bar: bars[i].time, account: more ? "labx" : "lab", regime });
      if (more || isCandle(st.key)) continue;   // candle patterns are measured in the lab only (all lost in the backtest)
      if (blackout(s.key)) continue;   // the "as if live" accounts sit out high-impact macro events (the lab above keeps measuring)
      // mirror on the 500 € account (sized from its own balance)
      const qE = take("eur500", s.key, balE, entry, RISK_E, risk);
      if (qE > 0) opens.push({ id: `E5-${st.key}-${s.key}-${tf}-${bars[i].time}`, strategy: st.key, symbol: s.key, timeframe: tf, side: sig.side > 0 ? "buy" : "sell",
        qty: +qE.toFixed(8), entry, stop: +sig.stop.toFixed(s.d), target: +sig.target.toFixed(s.d), max_bars: sig.maxBars, entry_bar: bars[i].time, account: "eur500", regime });
      // aggressive 500 € account: 15m, 1h, 4h and daily strategies, 2 % risk per trade, broker leverage limits, scaled exits
      if (balX > 20 && xAllowed(st.key, s.key, tf) && !((s.key === "GOLD" || s.key === "SILVER") && goldFresh()) && (st.key !== "double_top" || (await htTrend(s.bin)) === sig.side) && xOk(st.key, s.key, sig.side > 0 ? "buy" : "sell")) {
        const qX = take("eur500x", s.key, balX, entry, riskFor(s.key, 0.02), risk);   // 2 % on gold, capped on crypto
        // three targets, scaled exit (see splitOf)
        const sd = sig.side, oR = Math.abs(sig.target - entry) / risk;
        // from Dec 21 17:45: a quarter at 0.7R (stop to entry), 3/8 at 2R, 3/8 at 3R (or the strategy's own target if further)
        // backtest on the tested pairs: +0.109R/trade at 64 % winners vs +0.113R at 55 % with thirds at 1R/2R/3R
        const Rs = [0.7, 2, Math.max(3, oR)];
        const T = Rs.map((k) => +(entry + sd * k * risk).toFixed(s.d));
        if (qX > 0) opens.push({ id: `E5X-${st.key}-${s.key}-${tf}-${bars[i].time}`, strategy: st.key, symbol: s.key, timeframe: tf, side: sd > 0 ? "buy" : "sell",
          qty: +qX.toFixed(8), entry, stop: +sig.stop.toFixed(s.d), target: T[2], targets: T, max_bars: X_OWN_EXIT.has(st.key) ? sig.maxBars : Math.max(sig.maxBars, 60), entry_bar: bars[i].time, account: "eur500x", regime });
      }
    }
  }
  // funding-rate system (Dec 20 test on 2025–26 Binance data, 3×ATR stop, 2× target, max 72 h, after costs):
  // BTC long at very low funding +0.20R (210, both halves +), BTC short at very high +0.11R, ETH long at low +0.06R; ETH short failed, so it is off.
  // Checked in the first two minutes after each funding time (00/08/16 UTC); one trade per funding print.
  if (nowS % 28800 < 120) {
    for (const f of FUNDING) {
      const fr = await fundingRate(f.bin).catch(() => null);
      if (!fr || nowS - fr.time > 900) continue;
      const side = fr.rate <= f.lo && f.long ? 1 : fr.rate >= f.hi && f.short ? -1 : 0;
      if (!side || blackout(f.key)) continue;
      const h1 = (await loadBars(f.bin, "1h" as TF, 30).catch(() => [] as Bar[])).filter((b) => b.time + 3600 <= nowS);
      if (h1.length < 25) continue;
      const atr = (h1.slice(-24).reduce((a, b) => a + (b.high - b.low), 0) / 24) * 3, entry = h1[h1.length - 1].close;
      const stop = entry - side * atr, target = entry + side * 2 * atr, bar = h1[h1.length - 1].time, d = f.key === "BTC" ? 1 : 2;
      const base = { strategy: "funding", symbol: f.key, timeframe: "1h", side: side > 0 ? "buy" : "sell", entry, stop: +stop.toFixed(d), target: +target.toFixed(d), max_bars: 72, entry_bar: bar };
      const qL = Math.min((bal * RISK) / atr, freeQty(f.key, bal, entry, 0));
      opens.push({ ...base, id: `FR-${f.key}-${fr.time}`, qty: +qL.toFixed(6), account: "lab", regime: `funding ${(fr.rate * 100).toFixed(4)}%` });
      const qE = take("eur500", f.key, balE, entry, RISK_E, atr);
      if (qE > 0) opens.push({ ...base, id: `E5-FR-${f.key}-${fr.time}`, qty: +qE.toFixed(8), account: "eur500" });
      const qX = xAllowed("funding", f.key, "1h") && xOk("funding", f.key, base.side) ? take("eur500x", f.key, balX, entry, riskFor(f.key, 0.02), atr) : 0;
      const T = [1, 1.5, 2].map((k) => +(entry + side * k * atr).toFixed(d));
      if (qX > 0) opens.push({ ...base, id: `E5X-FR-${f.key}-${fr.time}`, qty: +qX.toFixed(8), account: "eur500x", targets: T, target: T[2] });
    }
  }
  // top-trader positioning (Dec 20 test, Binance metrics Dec 2025 – Nov 2026, rolling 30-day 90th percentile, 3×ATR stop, 2× target, 72 h):
  // when the biggest accounts are unusually long, short: BTC +0.45R (82 trades), ETH +0.37R (85), both halves positive.
  // The long mirror (top traders unusually short) lost, so it is off. Live data: OKX top-trader long/short ratio, checked hourly.
  // Bybit refuses cloud addresses (Vercel too): its history was pulled once from the user's machine for the Dec 21 test; live uses OKX
  // positioning systems (Dec 21 test on Bybit 1h data, Jan 2025 – Nov 2026, 3×ATR stop, 2× target, 72 h, after costs; live on OKX data):
  //  oi_follow: open interest up into the 30-day top 10% over 24 h while price fell >1% → short with it (ETH +0.28R, both halves +, holdout +0.70R)
  //  crowd_long: share of accounts long in its 30-day top 10% → short (BTC +0.08R → holdout +0.57R; ETH +0.13R → +0.46R)
  //  oi_capit: open interest down into the bottom 10% while price fell >1% → long (BTC +0.13R both halves, holdout ±0)
  if (nowS % 3600 < 120) {
    for (const k of ["BTC", "ETH"] as const) {
      const pos = await okxPositioning(k).catch(() => null);
      if (!pos || pos.oi.length < 600) continue;
      const bin = k === "BTC" ? "BTCUSDT" : "ETHUSDT";
      const h1 = (await loadBars(bin, "1h" as TF, 30).catch(() => [] as Bar[])).filter((b) => b.time + 3600 <= nowS);
      if (h1.length < 26) continue;
      const atr = (h1.slice(-24).reduce((a, b) => a + (b.high - b.low), 0) / 24) * 3, entry = h1[h1.length - 1].close, d = k === "BTC" ? 1 : 2, bar = h1[h1.length - 1].time;
      const pc = entry / h1[h1.length - 25].close - 1;
      const ch = pos.oi.slice(0, pos.oi.length - 24).map((x, i) => x.v / pos.oi[i + 24].v - 1);   // 24h OI change, newest first
      const pct = (a: number[], q: number) => { const z = [...a].sort((x, y) => x - y); return z[Math.floor(q * (z.length - 1))]; };
      const hist = ch.slice(1), now = ch[0], rNow = pos.ratio[0]?.v, rHist = pos.ratio.slice(1).map((x) => x.v);
      const want: { st: string; side: 1 | -1; why: string }[] = [];
      if (now >= pct(hist, 0.9) && pc < -0.01) want.push({ st: "oi_follow", side: -1, why: `OI 24 ó ${(now * 100).toFixed(1)}%, ár ${(pc * 100).toFixed(1)}%` });
      if (k === "BTC" && now <= pct(hist, 0.1) && pc < -0.01) want.push({ st: "oi_capit", side: 1, why: `OI 24 ó ${(now * 100).toFixed(1)}%, ár ${(pc * 100).toFixed(1)}%` });
      if (rNow != null && rHist.length > 500 && rNow >= pct(rHist, 0.9)) want.push({ st: "crowd_long", side: -1, why: `long/short számlaarány ${rNow.toFixed(2)} (30 napos 90%: ${pct(rHist, 0.9).toFixed(2)})` });
      for (const w of want) {
        if (((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === w.st && o.symbol === k) || blackout(k)) continue;
        opens.push({ id: `${w.st.toUpperCase()}-${k}-${bar}`, strategy: w.st, symbol: k, timeframe: "1h", side: w.side > 0 ? "buy" : "sell", entry, stop: +(entry - w.side * atr).toFixed(d), target: +(entry + w.side * 2 * atr).toFixed(d),
          max_bars: 72, entry_bar: bar, qty: +Math.min((bal * RISK) / atr, freeQty(k, bal, entry, 0)).toFixed(6), account: "lab", regime: w.why });
      }
    }
  }
  if (nowS % 3600 < 120) {
    for (const k of ["BTC", "ETH"] as const) {
      if (((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === "toptrader" && o.symbol === k)) continue;
      const ser = await topTrader(k).catch(() => [] as number[]);
      if (ser.length < 500) continue;
      const now = ser[0], hist = [...ser.slice(1, 721)].sort((x, y) => x - y), p90 = hist[Math.floor(0.9 * hist.length)];
      if (!(now >= p90) || blackout(k)) continue;
      const bin = k === "BTC" ? "BTCUSDT" : "ETHUSDT";
      const h1 = (await loadBars(bin, "1h" as TF, 30).catch(() => [] as Bar[])).filter((b) => b.time + 3600 <= nowS);
      if (h1.length < 25) continue;
      const atr = (h1.slice(-24).reduce((a, b) => a + (b.high - b.low), 0) / 24) * 3, entry = h1[h1.length - 1].close, d = k === "BTC" ? 1 : 2, bar = h1[h1.length - 1].time;
      const base = { strategy: "toptrader", symbol: k, timeframe: "1h", side: "sell", entry, stop: +(entry + atr).toFixed(d), target: +(entry - 2 * atr).toFixed(d), max_bars: 72, entry_bar: bar };
      opens.push({ ...base, id: `TT-${k}-${bar}`, qty: +Math.min((bal * RISK) / atr, freeQty(k, bal, entry, 0)).toFixed(6), account: "lab", regime: `top-trader arány ${now.toFixed(2)} (30 napos 90%: ${p90.toFixed(2)})` });
      const qE = take("eur500", k, balE, entry, RISK_E, atr);
      if (qE > 0) opens.push({ ...base, id: `E5-TT-${k}-${bar}`, qty: +qE.toFixed(8), account: "eur500" });
      const qX = xAllowed("toptrader", k, "1h") && xOk("toptrader", k, "sell") ? take("eur500x", k, balX, entry, riskFor(k, 0.02), atr) : 0;
      const T = [1, 1.5, 2].map((m) => +(entry - m * atr).toFixed(d));
      if (qX > 0) opens.push({ ...base, id: `E5X-TT-${k}-${bar}`, qty: +qX.toFixed(8), account: "eur500x", targets: T, target: T[2] });
    }
  }
  // QQQ 15m New York opening-range breakout (Dec 21 test, 2022–2026 SIP bars, 0.02% cost): range = the 9:30–9:45 NY bar,
  // entry on the first 15m close beyond it before 12:00 NY, only in the direction of the daily trend (previous close vs 20-day SMA),
  // stop at the other side of the range, 2R target, out at 16:00 NY: +0.115R/trade over 601 trades, PF 1.28, every period positive.
  {
    const ny = (t: number) => { const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t * 1000));
      const g = (k: string) => p.find((x) => x.type === k)?.value ?? "0"; return { day: `${g("year")}-${g("month")}-${g("day")}`, min: +g("hour") * 60 + +g("minute") }; };
    const n = ny(nowS);
    // two variants, same 9:30–9:45 range: orb_ny enters on 15m closes, orb_ny5 on 5m closes (2025–26 test: +0.03R vs +0.09R, not yet proven)
    for (const V of [{ key: "orb_ny", tf: "15m" as const, sec: 900, id: "ORBNY" }, { key: "orb_ny5", tf: "5m" as const, sec: 300, id: "ORBNY5" }]) {
      if (!(usOpen() && n.min >= 9 * 60 + 45 && n.min <= 12 * 60 + 2 && nowS % V.sec < 120)) continue;
      const b = (await stockBars("QQQ", V.tf, V.tf === "5m" ? 200 : 80).catch(() => [] as Bar[])).filter((x) => x.time + V.sec <= nowS);
      const today = b.filter((x) => { const m = ny(x.time); return m.day === n.day && m.min >= 570 && m.min < 960; });
      const rb = today.filter((x) => ny(x.time).min < 585), after = today.filter((x) => ny(x.time).min >= 585), last = after[after.length - 1];
      if (!rb.length || ny(rb[0].time).min !== 570 || rb.length !== 900 / V.sec || !last) continue;
      const hi = Math.max(...rb.map((x) => x.high)), lo = Math.min(...rb.map((x) => x.low));
      if (nowS - (last.time + V.sec) >= 180 || ny(last.time).min >= 720 || after.findIndex((x) => x.close > hi || x.close < lo) !== after.length - 1) continue;
      const side = last.close > hi ? 1 : -1;
      const { data: dd } = await sb.from("stock_daily").select("t,c").eq("symbol", "QQQ").order("t", { ascending: false }).limit(30);
      const cl = ((dd ?? []) as { t: number; c: number }[]).filter((r) => ny(Number(r.t)).day < n.day).map((r) => Number(r.c));
      if (cl.length < 20) continue;
      const sma = cl.slice(0, 20).reduce((a, x) => a + x, 0) / 20, up = cl[0] > sma;
      if ((side > 0) !== up) continue;
      const entry = last.close, stop = side > 0 ? lo : hi, risk = Math.abs(entry - stop);
      if (!(risk > 0.0003 * entry)) continue;
      opens.push({ id: `${V.id}-QQQ-${n.day}`, strategy: V.key, symbol: "QQQ", timeframe: V.tf, side: side > 0 ? "buy" : "sell",
        qty: +Math.min((bal * RISK) / risk, freeQty("QQQ", bal, entry, 0)).toFixed(4), entry, stop: +stop.toFixed(2), target: +(entry + side * 2 * risk).toFixed(2),
        max_bars: Math.max(1, Math.round((stockCloseMin(n.day) - ny(last.time).min) / (V.sec / 60)) - 1), entry_bar: last.time, account: "lab",
        regime: `sáv ${lo.toFixed(2)}–${hi.toFixed(2)}, napi trend ${up ? "fel" : "le"} (20 napos átlag ${sma.toFixed(2)})` });
      // aggressive 500 € account: the 15m variant only, one exit at 2R and out at 16:00 New York, as tested
      if (balX > 20 && xAllowed(V.key, "QQQ", V.tf) && !blackout("QQQ") && xOk(V.key, "QQQ", side > 0 ? "buy" : "sell")) {
        const qX = take("eur500x", "QQQ", balX, entry, riskFor("QQQ", 0.02), risk);
        if (qX > 0) opens.push({ ...opens[opens.length - 1], id: `E5X-${V.id}-QQQ-${n.day}`, qty: +qX.toFixed(8), account: "eur500x" });
      }
    }
  }
  // "Dovy listája" on QQQ (lib/dovy.ts), lab only, a tenth of the risk: a limit order at the edge of the gap, watched on 1m candles, 9:35 to 12:00 New York.
  // Candles of all US exchanges up to 16 minutes ago, one exchange (IEX) for the rest; the test had all exchanges throughout.
  try {
    const slot = Math.floor(nowS / 60) * 60 - 60, c = Math.floor(slot / 300) * 300, n = nyOf(slot);   // the minute that has just closed, and the candle it belongs to
    if (n.min >= DOVY.from + 5 && n.min < DOVY.to && marketOpen("QQQ", slot)) {
      const cut = Math.floor((nowS - 960) / 300) * 300, [hours, old, fresh, m1] = await Promise.all([stockRange("QQQ", "1h", nowS - 200 * 86400, Math.floor((nowS - 960) / 3600) * 3600, "sip"), stockRange("QQQ", "5m", nowS - 6 * 86400, cut, "sip"), stockRange("QQQ", "5m", cut, c, "iex"), stockRange("QQQ", "1m", slot, slot + 60, "iex")]);
      const b5 = [...old.filter((x) => x.time < cut), ...fresh], dir = directions(hours, n.day).get(n.day) ?? 0, m = m1.find((x) => x.time === slot);
      const mine = ((open ?? []) as Open[]).some((o) => (o.strategy as string) === DOVY.key && !closes.some((x) => x.id === o.id));
      if (b5.at(-1)?.time !== c - 300) no("lab:dovy_no_data");
      else if (!mine && m) {
        const hit = waiting(b5, n.day, dir).filter((x) => (x.side > 0 ? m.low <= x.limit : m.high >= x.limit)).at(-1);
        if (hit) {
          const { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("strategy", DOVY.key).gte("opened_at", new Date((nowS - 8 * 3600) * 1000).toISOString()); if (e) throw e;
          const id = `DOVY-QQQ-${hit.id}`, px = hit.side > 0 ? Math.min(m.open, hit.limit) : Math.max(m.open, hit.limit), k = hit.side * (px - hit.stop);
          if (k > 0 && was!.length < 2 && !was!.some((w) => w.id === id))
            opens.push({ id, strategy: DOVY.key, symbol: "QQQ", timeframe: "5m", side: hit.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * DOVY.risk) / k, freeQty("QQQ", bal, px, 0)).toFixed(4), entry: +px.toFixed(2), stop: +hit.stop.toFixed(2), target: +(px + hit.side * DOVY.target * k).toFixed(2),
              max_bars: Math.max(1, Math.round((stockCloseMin(n.day) - nyOf(c - 300).min) / 5) - 1), entry_bar: c - 300, account: "lab", regime: `irány ${dir > 0 ? "fel" : "le"}, kiszúrás és visszateszt a résnél; a legforgalmasabb ár (${hit.poc.toFixed(2)}) ${hit.overPoc ? "átvitte" : "nem vitte át"}${(hit.side > 0 ? m.low <= hit.stop : m.high >= hit.stop) ? "; a belépő perc a stop árát is érte" : ""}` });
        }
      }
    }
  } catch (e) { no(`lab:dovy ${String(e).slice(0, 80)}`); }
  // "Nasdaq zajsáv" on QQQ (lib/noiseband.ts, idea O1), lab only, a tenth of the risk: every half hour from 10:00 to 15:30 New York, at the open of the next minute as in the test;
  // a second look one minute later in case a run was missed. The stop and the close of the session are watched every minute above.
  try {
    const slot = Math.floor(nowS / 60) * 60 - 60, c = slot - (nyOf(slot).min % 30) * 60, n = nyOf(c);
    if (slot - c <= 60 && n.min >= 600 && n.min <= 930 && n.min < stockCloseMin(n.day) && marketOpen("QQQ", c)) {
      const cut = Math.floor((nowS - 960) / 300) * 300, [old, today, m1] = await Promise.all([stockRange("QQQ", "5m", c - 32 * 86400, cut, "sip"), stockRange("QQQ", "5m", c - (n.min - 570) * 60, c, "iex"), stockRange("QQQ", "1m", c, c + 60, "iex")]);
      const b5 = sameVolume(old, today, cut), m = m1.find((x) => x.time === c), w = b5.at(-1)?.time === c - 300 && m ? noiseNow(b5) : null;
      if (!w || !m) no("lab:noise_no_data");
      else {
        const px = m.open, mine = ((open ?? []) as Open[]).find((o) => (o.strategy as string) === NOISE.key && !closes.some((x) => x.id === o.id)); let held = !!mine;
        if (mine && Number(mine.entry_bar) < c - 300 && w.leave(mine.side === "buy" ? 1 : -1)) {
          const side = mine.side === "buy" ? 1 : -1, qty = Number(mine.qty), e0 = Number(mine.entry), k = Math.abs(e0 - Number(mine.init_stop ?? mine.stop)), gross = side * (px - e0) * qty, fee = NOISE.cost * e0 * qty, pnl = gross - fee;
          closes.push({ id: mine.id, exit: +px.toFixed(2), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (k * qty)).toFixed(3), exit_reason: NOISE.exit }); held = false;
        }
        if (!held && w.sig) {
          const id = `NOISE-QQQ-${c}`, { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e;
          if (!was!.length) opens.push({ id, strategy: NOISE.key, symbol: "QQQ", timeframe: "5m", side: w.sig > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * NOISE.risk) / w.dist, freeQty("QQQ", bal, px, 0)).toFixed(4), entry: +px.toFixed(2), stop: +(px - w.sig * w.dist).toFixed(2), target: +Math.max(0.01, px + w.sig * 200 * w.dist).toFixed(2),
            max_bars: Math.max(1, Math.round((stockCloseMin(n.day) - nyOf(c - 300).min) / 5) - 1), entry_bar: c - 300, account: "lab", regime: `${w.sig > 0 ? "a szokásos sáv fölött" : "a szokásos sáv alatt"} (${w.dn.toFixed(2)}–${w.up.toFixed(2)}), a nap átlagára ${w.vw.toFixed(2)}; határidős díjjal számolva` });
        }
      }
    }
  } catch (e) { no(`lab:noise ${String(e).slice(0, 80)}`); }
  // two lab-only measurements on gold (Dec 23, Ádám): entries just before the level, and the gold rules with far targets (lib/frontrun.ts)
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, slot = Math.floor(nowS / 60) * 60 - 60, c = Math.floor(slot / 900) * 900;   // the minute that has just closed, and the candle it belongs to
    const [m1, b15, h1] = await Promise.all([barsOf(g, "1m", 5), barsOf(g, "15m", 300), barsOf(g, "1h", 300)]), b = m1.find((x) => x.time === slot), lab = ((open ?? []) as Open[]).filter((o) => o.account === "lab" && !closes.some((x) => x.id === o.id));
    const hit = !b || !marketOpen("GOLD", slot) ? [] : frontOrders(b15.filter((x) => x.time < c), h1.filter((x) => x.time + 3600 <= c), c).filter((f) => filled(f, b) && !lab.some((o) => (o.strategy as string) === FRONT.key && o.id.startsWith(`FRT-${f.rule}-`)));
    if (hit.length) {
      const { data: was, error: e } = await sb.from("scalp_trades").select("id").in("id", hit.map((f) => f.id)); if (e) throw e;
      for (const f of hit.filter((x) => !was!.some((w) => w.id === x.id))) {
        const e0 = f.trigger, k = Math.abs(e0 - f.stop), T = [3, 5].map((n) => +(e0 + f.side * n * k).toFixed(g.d));
        opens.push({ id: f.id, strategy: FRONT.key, symbol: "GOLD", timeframe: f.tf, side: f.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK) / k, (bal * MAX_LEV) / e0, freeQty("GOLD", bal, e0, 0)).toFixed(6), entry: +e0.toFixed(g.d), stop: +f.stop.toFixed(g.d), target: T[1], targets: T,
          max_bars: f.maxBars, entry_bar: slot + 60 - SEC[f.tf], account: "lab", regime: `${f.rule}: szint ${f.level.toFixed(1)}, belépő előtte ${Math.abs(f.level - e0).toFixed(1)} $` });
      }
    }
    for (const o of opens.filter((x) => x.account === "lab" && ALL_RULES.some((q) => q.symbol === "GOLD" && q.strategy === x.strategy && q.symbol === x.symbol && q.tf === x.timeframe))) {
      const key = `${o.strategy}${FAR}`; if (lab.some((x) => (x.strategy as string) === key)) continue;
      const e0 = Number(o.entry), k = Math.abs(e0 - Number(o.stop)), sd = o.side === "buy" ? 1 : -1, T = [3, 5].map((n) => +(e0 + sd * n * k).toFixed(g.d));
      opens.push({ ...o, id: `X35-${o.id}`, strategy: key, target: T[1], targets: T });
    }
  } catch (e) { no(`lab:front_run ${String(e).slice(0, 80)}`); }
  // rules found in the data, lab only (lib/mined.ts): hourly ones right after the hour, the afternoon move at 9:30 New York
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, H = Math.floor(nowS / 3600) * 3600, Q = Math.floor(nowS / 900) * 900, F = Math.floor(nowS / 14400) * 14400, found: (Mined & { tf: "15m" | "1h" | "4h"; at: number; old?: boolean })[] = [], fresh = (now: Mined[], before: () => Mined[]) => { const q = now.length ? before() : []; return now.map((x) => ({ ...x, old: q.some((y) => y.key === x.key && y.side === x.side) })); };   // old: the signal already stood on the candle before
    if (nowS - F < 90) { const h = (await barsOf(g, "4h", 120)).filter((x) => x.time + 14400 <= F); found.push(...fresh(prevDayBreak(h), () => prevDayBreak(h.slice(0, -1))).map((x) => ({ ...x, tf: "4h" as const, at: F - 14400 }))); }
    if (nowS - H < 90 && marketOpen("GOLD", H - 60)) { const h = (await barsOf(g, "1h", 1500)).filter((x) => x.time + 3600 <= H); if (h.at(-1)?.time === H - 3600) found.push(...fresh([...minedHourly(h), ...ownHourly(h)], () => [...minedHourly(h.slice(0, -1)), ...ownHourly(h.slice(0, -1))]).map((x) => ({ ...x, tf: "1h" as const, at: H - 3600 }))); }
    if (nowS - Q < 90 && isNyOpen(Q)) found.push(...bigMove((await barsOf(g, "15m", 3300)).filter((x) => x.time + 900 <= Q), Q).map((x) => ({ ...x, tf: "15m" as const, at: Q - 900 })));
    const have = ((open ?? []) as Open[]).filter((o) => o.account === "lab" && !closes.some((x) => x.id === o.id)), ids = found.map((x) => `MN-${x.key}-${x.at}`), { data: was } = ids.length ? await sb.from("scalp_trades").select("id").in("id", ids) : { data: [] };
    for (const x of found) {
      const id = `MN-${x.key}-${x.at}`, k = Math.abs(x.entry - x.stop); const more = have.some((o) => (o.strategy as string) === x.key); if ((more && x.old) || was?.some((w) => w.id === id) || opens.some((o) => o.id === id)) continue;
      const T = x.targets.map((v) => +v.toFixed(g.d));
      opens.push({ id, strategy: x.key, symbol: "GOLD", timeframe: x.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: T[T.length - 1], ...(T.length > 1 ? { targets: T } : {}), max_bars: x.maxBars, entry_bar: x.at, account: more ? "labx" : "lab", regime: x.note });
    }
  } catch (e) { no(`lab:mined ${String(e).slice(0, 80)}`); }
  // NR7 (lib/nr7.ts), lab only, a tenth of the risk: one trade a day at most, at the level itself
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, slot = Math.floor(nowS / 60) * 60 - 60, c = Math.floor(slot / 900) * 900, id = `NR7-GOLD-${goldDay(slot)}`, busy = ((open ?? []) as Open[]).some((o) => (o.strategy as string) === NR7.key && !closes.some((x) => x.id === o.id));
    const { data: was, error: e } = busy ? { data: [], error: null } : await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e;
    if (!busy && !was!.length) {
      const [h1, b15, m1] = await Promise.all([barsOf(g, "1h", 500), barsOf(g, "15m", 100), barsOf(g, "1m", 20)]), x = nr7Signal(h1, b15, m1, slot);
      if (x) { const k = Math.abs(x.entry - x.stop);
        opens.push({ id, strategy: NR7.key, symbol: "GOLD", timeframe: "15m", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * NR7.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: +x.entry.toFixed(g.d), stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: x.maxBars, entry_bar: c - 900, account: "lab", regime: `tegnap volt a legszűkebb nap a hétből: ${x.lo.toFixed(1)}–${x.hi.toFixed(1)}` }); }
    }
  } catch (e) { no(`lab:nr7 ${String(e).slice(0, 80)}`); }
  // the toll (lib/toll.ts), lab only, a tenth of the risk: gold on 1m candles, 9–11 New York, one trade a day, filled at the level itself
  { const slot = Math.floor(nowS / 60) * 60 - 60; if (tollTime(slot) && marketOpen("GOLD", slot)) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, day = tollDay(slot), b = (await barsOf(g, "1m", TOLL.need)).filter((x) => x.time <= slot);
    if (b.at(-1)?.time !== slot) no("lab:toll_no_data");
    else { const found = tollSignals(b).map((x, q) => ({ ...x, q, id: `TOLL-GOLD-${day}${q ? `-${x.at}-${x.side > 0 ? "b" : "s"}` : ""}` })).filter((x) => slot - x.at <= 60), { data: was, error: e } = found.length ? await sb.from("scalp_trades").select("id").in("id", found.map((x) => x.id)) : { data: [], error: null }; if (e) throw e;   // a missed minute is made up once, never later
      for (const x of found) { if (was!.some((w) => w.id === x.id)) continue; const k = Math.abs(x.entry - x.stop), T = x.targets.map((v) => +v.toFixed(g.d));
        opens.push({ id: x.id, strategy: TOLL.key, symbol: "GOLD", timeframe: "1m", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * TOLL.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: +x.entry.toFixed(g.d), stop: +x.stop.toFixed(g.d), target: T[1], targets: T,
          max_bars: x.maxBars, entry_bar: x.at, account: x.q ? "labx" : "lab", regime: `${x.q ? `a nap ${x.q + 1}. jele; ` : ""}a vám kanócának vége (${x.toll.toFixed(1)}) áttörve${x.doubtful ? "; a belépő perc a stop árát is érte" : ""}${slot > x.at ? "; egy perccel később rögzítve" : ""}` }); } }
  } catch (e) { no(`lab:toll ${String(e).slice(0, 80)}`); } }
  // the morning floor break (lib/floor.ts), lab only, a tenth of the risk: gold on 1m candles, 8–11 Vienna
  { const slot = Math.floor(nowS / 60) * 60 - 60, h = Number(new Date(slot * 1000).toLocaleString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hourCycle: "h23" })); if (h >= FLOOR.from && h < FLOOR.to && marketOpen("GOLD", slot)) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, [m1, hr] = await Promise.all([barsOf(g, "1m", FLOOR.need), barsOf(g, "1h", FLOOR.hours)]), all = m1.filter((x) => x.time <= slot && marketOpen("GOLD", x.time)), h1 = goldBars(hr);
    if (all.at(-1)?.time !== slot) no("lab:floor_no_data");
    else for (const kind of FLOOR.kinds) for (const at of [slot - 60, slot]) {   // a missed minute is made up once, never later
      const x = floorSignal(all.filter((q) => q.time <= at), h1.filter((q) => q.time + 3600 <= at + 60), kind); if (!x) continue;
      const id = `${kind.id}-GOLD-${at}`, { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e; if (was!.length) continue; const k = Math.abs(x.entry - x.stop);
      opens.push({ id, strategy: kind.key, symbol: "GOLD", timeframe: "1m", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * FLOOR.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: +x.entry.toFixed(g.d), stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
        max_bars: FLOOR.maxBars, entry_bar: at, account: "lab", regime: `${x.side < 0 ? "letört padló" : "áttört tető"}: ${x.level.toFixed(1)}${at < slot ? "; egy perccel később rögzítve" : ""}` });
    }
  } catch (e) { no(`lab:floor ${String(e).slice(0, 80)}`); } }
  // Supertrend, long only (lib/supertrend.ts), right after the hour; the exit runs at any hour, also at the last close of the week
  try {
    const g = SYMS.find((x) => x.key === "GOLD")!, H = Math.floor(nowS / 3600) * 3600, held = ((open ?? []) as Open[]).find((o) => (o.strategy as string) === ST.key && !closes.some((x) => x.id === o.id));
    if (nowS - H < 90 && marketOpen("GOLD", H - 60)) {
      const h1 = goldBars((await barsOf(g, "1h", 1500)).filter((x) => x.time + 3600 <= H)), n = h1.at(-1)?.time === H - 3600 ? stNow(h1) : null, id = `ST-GOLD-${H - 3600}`;
      if (!n) no("lab:supertrend_no_data");
      else if (held && n.dir < 0 && Number(held.entry_bar) < H - 3600) {
        const qty = Number(held.qty), e0 = Number(held.entry), k = Math.abs(e0 - Number(held.init_stop ?? held.stop)), px = h1[h1.length - 1].close, gross = (px - e0) * qty, fee = tradeCost("GOLD", e0, qty, openT(held), nowS, 1, "ic").total + slip(held, 2), pnl = gross - fee;
        closes.push({ id: held.id, exit: +px.toFixed(g.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (k * qty)).toFixed(3), exit_reason: ST.exit });
      } else if (held) { if (Math.abs(n.line - Number(held.stop)) >= 0.1) progress.push({ id: held.id, stop: +n.line.toFixed(g.d), tp_hit: 0, remaining: 1, realized: 0 }); }
      else if (n.entry && !goldClosed() && !offHours("GOLD")) {
        const up = above200(await loadBars(g.bin, "1Dutc" as TF, 300), H - 3600), { price, stop } = n.entry, k = price - stop;
        if (up === null) no("lab:supertrend_no_200d"); else if (!up) no("lab:supertrend_below_200d");
        else opens.push({ id, strategy: ST.key, symbol: "GOLD", timeframe: "1h", side: "buy", qty: +Math.min((bal * RISK * ST.risk) / k, (bal * MAX_LEV) / price, freeQty("GOLD", bal, price, 0)).toFixed(6), entry: price, stop: +stop.toFixed(g.d), target: +(price + 50 * k).toFixed(g.d), max_bars: ST.maxBars, entry_bar: H - 3600, account: "lab", regime: "200 napos átlag fölött, a vonal felfelé fordult" });
      }
    }
  } catch (e) { no(`lab:supertrend ${String(e).slice(0, 80)}`); }
  // the 16-hour push (lib/push16.ts), lab only, a tenth of the risk: right after the hour, 8:00 to 20:00 Vienna; a new push while a trade is open goes to labx
  try {
    const H = Math.floor(nowS / 3600) * 3600, vh = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hourCycle: "h23" }).format(new Date(H * 1000)));
    if (nowS - H < 90 && vh >= 8 && vh <= 20 && marketOpen("GOLD", H - 60) && marketOpen("GOLD", H) && !goldClosed()) {
      const g = SYMS.find((x) => x.key === "GOLD")!, h1 = (await barsOf(g, "1h", 1500)).filter((x) => x.time + 3600 <= H), at = H - 3600, x = h1.at(-1)?.time === at ? push16(h1) : null, more = ((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === PUSH.key && !closes.some((c) => c.id === o.id));
      if (h1.at(-1)?.time !== at) no("lab:push16_no_data");
      else if (x && !(more && push16(goldBars(h1).slice(0, -1))?.side === x.side)) { const k = Math.abs(x.entry - x.stop);
        opens.push({ id: `P16-GOLD-${at}`, strategy: PUSH.key, symbol: "GOLD", timeframe: "1h", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * PUSH.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: PUSH.maxBars, entry_bar: at, account: more ? "labx" : "lab", regime: `16 óra alatt ${(x.size * 4).toFixed(1)} ATR ${x.side > 0 ? "fel" : "le"}` }); }
    }
  } catch (e) { no(`lab:push16 ${String(e).slice(0, 80)}`); }
  // a gold range break that held for three hourly closes, with the 1h and 4h averages (lib/breakthree.ts), lab only, a tenth of the risk: right after the hour, 8:00 to 22:00 Vienna; a second one while a trade is open goes to labx
  try {
    const H = Math.floor(nowS / 3600) * 3600, vh = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hourCycle: "h23" }).format(new Date(H * 1000)));
    if (nowS - H < 90 && vh >= 8 && vh < 22 && marketOpen("GOLD", H - 60) && marketOpen("GOLD", H) && !goldClosed()) {
      const g = SYMS.find((x) => x.key === "GOLD")!, h1 = goldBars((await barsOf(g, "1h", 1500)).filter((x) => x.time + 3600 <= H)), at = H - 3600, x = h1.at(-1)?.time === at ? breakThree(h1) : null, more = ((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === BK3.key && !closes.some((c) => c.id === o.id));
      if (h1.at(-1)?.time !== at || h1.length < 500) no("lab:break_three_no_data");
      else if (x) { const k = Math.abs(x.entry - x.stop);
        opens.push({ id: `BK3-GOLD-${at}`, strategy: BK3.key, symbol: "GOLD", timeframe: "1h", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * BK3.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: BK3.maxBars, entry_bar: at, account: more ? "labx" : "lab", regime: `három órás zárás ${x.level.toFixed(1)} ${x.side > 0 ? "fölött" : "alatt"}, az 1 és a 4 órás irány is ${x.side > 0 ? "emelkedő" : "eső"}` }); }
    }
  } catch (e) { no(`lab:break_three ${String(e).slice(0, 80)}`); }
  // two shifts, two 50 % pullbacks (lib/ketvaltas.ts), right after a 15m close: lab only, a tenth of the risk, 8:00 to 22:00 Vienna; the private message comes at any hour
  try {
    const Q = Math.floor(nowS / 900) * 900;
    if (nowS - Q < 150 && marketOpen("GOLD", Q - 60)) {
      const g = SYMS.find((x) => x.key === "GOLD")!, [h1, m15] = await Promise.all([barsOf(g, "1h", KV.need60), barsOf(g, "15m", KV.need15)]), b15 = m15.filter((x) => x.time + 900 <= Q && marketOpen("GOLD", x.time + 450));
      if (b15.at(-1)?.time !== Q - 900) no("lab:two_shift_no_data");
      else for (const x of twoShift(mixBars(goldBars(h1).filter((q) => q.time + 3600 <= Q), b15), Q).filter((q) => q.end === Q)) {
        const key = x.kind === "full" ? KV_FULL : x.kind === "early" ? KV_EARLY : KV_HALF, id = `KV${x.kind === "full" ? "F" : x.kind === "early" ? "E" : "H"}-GOLD-${x.shift}`, k = Math.abs(x.entry - x.stop);
        if (!offHours("GOLD") && !goldClosed()) {
          const { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e;
          const more = ((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === key && !closes.some((c) => c.id === o.id));
          if (!was!.length) opens.push({ id, strategy: key, symbol: "GOLD", timeframe: "15m", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * KV.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
            max_bars: KV.maxBars, entry_bar: x.time, account: more ? "labx" : "lab", regime: `4 órás váltás ${x.side > 0 ? "felfelé" : "lefelé"}, a mozgás ${x.low.toFixed(1)} és ${x.high.toFixed(1)} között${x.kind === "early" ? ", négy fordulójel együtt" : x.kind === "full" ? ", a 15 perces váltás és a kis 50 % is megvolt" : ", az ár a felénél"}` });
        }
        if (x.kind === "full") continue;   // measured only: the early one took over the message (Dec 31)
        const { data: first, error: e2 } = await sb.rpc("hand_note", { token, kind: "now", close_at: Q, rule: key, side: x.side }); if (e2) throw e2;
        if (first === true) await telegram(await fresh(kvText(x, await goldGap().catch(() => null)), key, "4h")).catch(() => false);
      }
      // an announced signal that made half of the way and now turns back (lib/fordulo.ts): one warning per trade
      if (b15.at(-1)?.time === Q - 900) for (const o of (open ?? []) as (Open & { opened_at: string; init_stop?: number })[]) {
        const st = String(o.strategy), at = Date.parse(o.opened_at); if (o.account !== "lab" || o.symbol !== "GOLD" || at < JEL_FROM || twin(st) || closes.some((c) => c.id === o.id) || !(pays(st, o.timeframe) || st === KV_HALF || (nightRule("lab", "GOLD", st, o.timeframe) && isNight(at))) || st === KV_FULL) continue;
        const side = o.side === "buy" ? 1 : -1, en = Number(o.entry), sl = Number(o.init_stop ?? o.stop), tg = Number(o.target); if (Math.abs(tg - en) > 20 * Math.abs(en - sl)) continue;
        const w = turnedBack(b15, { side, entry: en, stop: sl, target: tg, from: Math.floor(at / 1000 / 900) * 900 }); if (!w) continue;
        const { data: first, error: e3 } = await sb.rpc("hand_note", { token, kind: "off", close_at: Number(o.entry_bar), rule: `w_${o.timeframe}_${st}`.slice(0, 20), side }); if (e3) throw e3;
        if (first === true) await telegram(turnText({ rule: st, tf: o.timeframe, side, entry: en, stop: Number(o.stop), targets: [tg] }, w, nowS, await goldGap().catch(() => null))).catch(() => false);
      }
    }
  } catch (e) { no(`lab:two_shift ${String(e).slice(0, 80)}`); }
  // the price that ran away after a fresh 20/50 cross (lib/elszaladt.ts), right after a 15m and a 1h close: lab only, a tenth of the risk, 8:00 to 22:00 Vienna
  for (const [tf, sec] of [["15m", 900], ["1h", 3600]] as const) try {
    const Q = Math.floor(nowS / sec) * sec;
    if (nowS - Q < 150 && marketOpen("GOLD", Q - 60) && !offHours("GOLD") && !goldClosed()) {
      const g = SYMS.find((x) => x.key === "GOLD")!, b = (await barsOf(g, tf, CHASE.need)).filter((x) => x.time + sec <= Q && marketOpen("GOLD", x.time + sec / 2)), x = b.at(-1)?.time === Q - sec ? emaChase(b) : null, id = x ? `EC-GOLD-${tf}-${x.cross}` : "";
      if (b.at(-1)?.time !== Q - sec) no("lab:ema_chase_no_data");
      else if (x) {
        const { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e;
        const k = Math.abs(x.entry - x.stop), more = ((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === CHASE.key && o.timeframe === tf && !closes.some((c) => c.id === o.id));
        if (!was!.length) opens.push({ id, strategy: CHASE.key, symbol: "GOLD", timeframe: tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * CHASE.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: (CHASE.hours * 3600) / sec, entry_bar: Q - sec, account: more ? "labx" : "lab", regime: `a 20-as és az 50-es átlag friss kereszteződése után 4 ATR-nél messzebb zárt` });
      }
    }
  } catch (e) { no(`lab:ema_chase ${String(e).slice(0, 80)}`); }
  // a little before the breakout candle closes (lib/elobb.ts): looked at every minute, the levels are read once per candle
  if (marketOpen("GOLD", nowS - 60) && !offHours("GOLD") && !goldClosed()) for (const r of EARLY2) try {
    const Q = Math.floor(nowS / r.sec) * r.sec, slot = `${r.key}|${Q}`, id = `EL-${r.key}-${Q}`, g = SYMS.find((x) => x.key === "GOLD")!;
    if (nowS - Q < 60 || ((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === r.key && !closes.some((c) => c.id === o.id))) continue;
    let l = earlyCache.get(slot);
    if (!l) { const b = (await barsOf(g, r.tf, 150)).filter((x) => x.time + r.sec <= Q && marketOpen("GOLD", x.time + r.sec / 2)), v = earlyLevels(r, b); if (!v || (marketOpen("GOLD", Q - 60) && b.at(-1)?.time !== Q - r.sec)) { no(`lab:${r.key}_no_data`); continue; } if (earlyCache.size > 8) earlyCache.clear(); earlyCache.set(slot, (l = v)); }
    const m = (await barsOf(g, "1m", 5)).filter((x) => x.time + 60 <= nowS && x.time >= Q).at(-1), x = m && nowS - m.time < 180 ? earlyTouch(r, l, m) : null; if (!x) continue;
    const { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e; if (was!.length) continue;
    opens.push({ id, strategy: r.key, symbol: "GOLD", timeframe: r.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * EARLY2_RISK) / Math.abs(x.entry - x.stop), (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
      max_bars: r.maxBars, entry_bar: m!.time + 60 - r.sec, account: "lab", regime: `a gyertya zárása előtt, a ${x.level.toFixed(1)}-es szint közelében` });
  } catch (e) { no(`lab:${r.key} ${String(e).slice(0, 80)}`); }
  // a swept low, the turn and the gap on hourly gold (lib/kisopres.ts), right after the hour
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, H = Math.floor(nowS / 3600) * 3600, id = `KG-GOLD-${H - 3600}`;
    if (nowS - H < 180 && marketOpen("GOLD", H - 60) && !((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === KG.key && !closes.some((c) => c.id === o.id))) {
      const b = goldBars(await barsOf(g, "1h", 900)).filter((x) => x.time + 3600 <= H), x = b.at(-1)?.time === H - 3600 ? sweepGap(b) : null;
      if (b.at(-1)?.time !== H - 3600) no(`lab:${KG.key}_no_data`);
      if (x) { const { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e;
        if (!was!.length) opens.push({ id, strategy: KG.key, symbol: "GOLD", timeframe: KG.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * KG.risk) / Math.abs(x.entry - x.stop), (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: KG.maxBars, entry_bar: H - 3600, account: "lab", regime: `a ${x.level.toFixed(1)}-es szint kisöprése után, a résből` }); }
    }
  } catch (e) { no(`lab:${KG.key} ${String(e).slice(0, 80)}`); }
  // the same setup let in by a quarter-hour candle (KQ in lib/kisopres.ts), right after each quarter of an hour
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, Q = Math.floor(nowS / 900) * 900, H = Math.floor(Q / 3600) * 3600, id = `KQ-GOLD-${Q}`;
    if (nowS - Q < 180 && marketOpen("GOLD", Q - 60) && !((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === KQ.key && !closes.some((c) => c.id === o.id))) {
      const b = goldBars(await barsOf(g, "1h", 900)).filter((x) => x.time + 3600 <= H), q = (await barsOf(g, "15m", 300)).filter((x) => x.time + 900 <= Q && marketOpen("GOLD", x.time + 450)), x = b.at(-1)?.time === H - 3600 && q.at(-1)?.time === Q - 900 ? sweepQuarter(b, q) : null;
      if (b.at(-1)?.time !== H - 3600 || q.at(-1)?.time !== Q - 900) no(`lab:${KQ.key}_no_data`);
      if (x) { const { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e;
        if (!was!.length) opens.push({ id, strategy: KQ.key, symbol: "GOLD", timeframe: KQ.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * KQ.risk) / Math.abs(x.entry - x.stop), (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: KQ.maxBars, entry_bar: H - 3600, account: "lab", regime: `a ${x.level.toFixed(1)}-es szint kisöprése után, negyedórás gyertyára a résnél` }); }
    }
  } catch (e) { no(`lab:${KQ.key} ${String(e).slice(0, 80)}`); }
  // the deeper entry of the same setup (lib/ote.ts): a waiting limit order, looked at every minute; the finer candles are loaded only while a setup is young
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, H = Math.floor(nowS / 3600) * 3600, slot = `h${H}`;
    if (oteCache.slot !== slot) { const b = goldBars(await barsOf(g, "1h", 900)).filter((x) => x.time + 3600 <= H); if (b.at(-1)?.time === H - 3600) Object.assign(oteCache, { slot, list: oteLive(b), old: [] }); else { oteCache.slot = ""; oteCache.list = []; if (marketOpen("GOLD", H - 60) && nowS - H > 120) no(`lab:${OTE.key}_no_data`); } }
    if (oteCache.list.length) {
      const first = Math.min(...oteCache.list.map((x) => x.id)), all = !oteCache.old.length, got = (await barsOf(g, "5m", all ? Math.min(2400, Math.ceil((nowS - first) / 300) + 5) : 60)).filter((x) => marketOpen("GOLD", x.time + 150)), cut = got[0]?.time ?? Infinity, fine = all ? got : [...oteCache.old.filter((x) => x.time < cut), ...got]; oteCache.old = fine;
      for (const x of oteReached(oteCache.list, fine).filter((y) => nowS - y.filled < 600)) {
        const id = `OT-GOLD-${x.id}-${x.side > 0 ? "b" : "s"}`, { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e; if (was!.length) continue;
        const m = (await barsOf(g, "1m", 20)).find((y) => y.time >= x.filled && (x.side > 0 ? y.low <= x.entry : y.high >= x.entry)); if (!m) continue;
        opens.push({ id, strategy: OTE.key, symbol: "GOLD", timeframe: OTE.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * OTE.risk) / Math.abs(x.entry - x.stop), (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: +x.entry.toFixed(g.d), stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: OTE.maxBars, entry_bar: m.time + 60 - 3600, account: "lab", regime: `kisöprés ${x.low.toFixed(1)}-nál, mély visszahúzás a résbe` });
      }
      if (!((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === OQ.key && !closes.some((c) => c.id === o.id))) for (const x of oteReached(oteCache.list, fine, nowS).filter((y) => nowS - y.filled < 600).slice(0, 1)) {   // the same order, waiting for a rising quarter-hour candle (OQ)
        const id = `OQ-GOLD-${x.id}-${x.side > 0 ? "b" : "s"}`, { data: was, error: e } = await sb.from("scalp_trades").select("id").eq("id", id); if (e) throw e; if (was!.length) continue;
        opens.push({ id, strategy: OQ.key, symbol: "GOLD", timeframe: OQ.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * OQ.risk) / Math.abs(x.entry - x.stop), (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: +x.entry.toFixed(g.d), stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
          max_bars: OQ.maxBars, entry_bar: Math.floor(x.filled / 3600) * 3600 - 3600, account: "lab", regime: `kisöprés ${x.low.toFixed(1)}-nál, mély visszahúzás, negyedórás megerősítés` });
      }
    }
  } catch (e) { no(`lab:${OTE.key} ${String(e).slice(0, 80)}`); }
  // gold, half way back after a turn on 5m candles (lib/visszahuzas.ts): failed its strict test, runs silently to see what it does on the market of today
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, slot = Math.floor(nowS / 300) * 300, H = Math.floor(nowS / 3600) * 3600;
    if (vhCache.slot !== slot) { const [h, f] = await Promise.all([barsOf(g, "1h", 900), barsOf(g, "5m", 900)]), h1 = goldBars(h).filter((x) => x.time + 3600 <= H), m5 = f.filter((x) => x.time + 300 <= slot && marketOpen("GOLD", x.time + 150));
      if (h1.at(-1)?.time === H - 3600 && m5.at(-1)?.time === slot - 300) Object.assign(vhCache, { slot, list: vhOrders(h1, m5).filter((x) => x.at > slot - VH.wait) }); else { vhCache.list = []; if (marketOpen("GOLD", H - 60) && nowS - slot > 120) no(`lab:${VH.key}_no_data`); } }
    const list = vhCache.list.filter((x) => nowS < x.at + VH.wait + 120);
    if (list.length) {
      const m1 = (await barsOf(g, "1m", 140)).filter((x) => x.time + 60 <= nowS && marketOpen("GOLD", x.time)), { data: past, error: e } = await sb.from("scalp_trades").select("id,side,closed_at").eq("account", "lab").eq("strategy", VH.key).order("opened_at", { ascending: false }).limit(20); if (e) throw e;
      for (const side of [1, -1] as const) {   // one trade per side at a time; an order made while one was open does not count, as in the test
        const mine = (past ?? []).filter((p) => p.side === (side > 0 ? "buy" : "sell")); if (mine.some((p) => !p.closed_at)) continue; const free = Math.max(0, ...mine.map((p) => Date.parse(p.closed_at!) / 1000));
        for (const x of list.filter((y) => y.side === side && y.at > free)) {
          const m = vhFill(x, m1), id = `VH-GOLD-${x.at}-${side > 0 ? "b" : "s"}`; if (!m || nowS - m.time > 600 || mine.some((p) => p.id === id)) continue;
          opens.push({ id, strategy: VH.key, symbol: "GOLD", timeframe: VH.tf, side: side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * VH.risk) / Math.abs(x.entry - x.stop), (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: +x.entry.toFixed(g.d), stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
            max_bars: VH.maxBars, entry_bar: m.time + 60 - 3600, account: "lab", regime: `5 perces váltás után félúton, csak adatgyűjtés${(side > 0 ? m.low <= x.stop : m.high >= x.stop) ? "; a belépő perc a stop árát is érte" : ""}` }); break;
        }
      }
    }
  } catch (e) { no(`lab:${VH.key} ${String(e).slice(0, 80)}`); }
  // the two gold rules he may follow by hand (lib/handsignal.ts), to his private chat: a warning five minutes before the hourly close, then "now" or "it did not come"
  try {
    const H = Math.floor(nowS / 3600) * 3600, into = nowS - H, held = (rule: string) => ((open ?? []) as Open[]).some((o) => o.account === "lab" && (o.strategy as string) === rule && !closes.some((c) => c.id === o.id));
    const note = async (kind: "ready" | "now" | "off", close: number, rule: string, side: number) => { const { data, error: e } = await sb.rpc("hand_note", { token, kind, close_at: close, rule, side }); if (e) throw e; return data === true; };   // true only the first time
    if (into >= 3600 - HAND_LEAD && into < 3600 - HAND_LEAD + 60 && marketOpen("GOLD", H) && marketOpen("GOLD", H + 3600) && !goldClosed()) {
      const h = (await barsOf(SYMS.find((x) => x.key === "GOLD")!, "1h", 1500)).filter((x) => x.time <= H);
      if (h.at(-1)?.time !== H) no("hand:no_data");
      else for (const x of handSignals(h)) if (!held(x.rule) && await note("ready", H + 3600, x.rule, x.side)) await telegram(await fresh(readyText(x, H + 3600, await goldGap().catch(() => null)), x.rule, "1h")).catch(() => false);
    }
    if (into < 150) {
      for (const o of opens) if (o.account === "lab" && o.entry_bar === H - 3600 && HAND_RULES.includes(o.strategy as string)) {
        const x: Hand = { rule: o.strategy as Hand["rule"], side: o.side === "buy" ? 1 : -1, entry: Number(o.entry), stop: Number(o.stop), targets: (o.targets as number[] | undefined) ?? [Number(o.target)] };
        if (await note("now", H, x.rule, x.side)) await telegram(await fresh(nowText(x, H, await goldGap().catch(() => null)), x.rule, "1h")).catch(() => false);
      }
      if (into >= 60) { const { data: left, error: e } = await sb.rpc("hand_left", { token, close_at: H }); if (e) throw e; for (const x of (left ?? []) as { rule: Hand["rule"]; side: number }[]) if (await note("off", H, x.rule, x.side)) await telegram(offText(x, H)).catch(() => false); }   // a minute later, so that a late candle cannot call it off
    }
  } catch (e) { no(`hand ${String(e).slice(0, 80)}`); }
  // Bitcoin 20-day breakout (lib/btcbreak.ts), right after a 4h close, at any hour; the stop is watched every minute above
  for (const R of [B20, B20LOW]) try {
    const g = SYMS.find((x) => x.key === "BTC")!, F = Math.floor(nowS / 14400) * 14400;
    if (nowS - F < 90) {
      const h4 = (await barsOf(g, "4h", 900)).filter((x) => x.time + 14400 <= F), held = ((open ?? []) as Open[]).find((o) => (o.strategy as string) === R.key && !closes.some((x) => x.id === o.id)), at = F - 14400;
      if (h4.at(-1)?.time !== at) no(`lab:${R.key}_no_data`);
      else if (held) {
        const side = held.side === "buy" ? 1 : -1;
        if (b20Exit(h4, side, Number(held.entry_bar))) {
          const qty = Number(held.qty), e0 = Number(held.entry), k = Math.abs(e0 - Number(held.init_stop ?? held.stop)), px = h4[h4.length - 1].close, gross = side * (px - e0) * qty, fee = tradeCost("BTC", e0, qty, openT(held), nowS, side, "ic").total + slip(held, 2), pnl = gross - fee;
          closes.push({ id: held.id, exit: +px.toFixed(g.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (k * qty)).toFixed(3), exit_reason: B20.exit });
        }
      } else {
        const days = await loadBars(g.bin, "1d" as TF, 260), x = b20Entry(h4, days, R === B20LOW); if (days.length < 201) no(`lab:${R.key}_no_200d`);
        if (x) { const k = Math.abs(x.entry - x.stop);
          opens.push({ id: `${R === B20LOW ? "B20L" : "B20"}-BTC-${at}`, strategy: R.key, symbol: "BTC", timeframe: "4h", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * R.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("BTC", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +Math.max(1, x.entry + x.side * 50 * k).toFixed(g.d),
            max_bars: B20.maxBars, entry_bar: at, account: "lab", regime: `20 napos ${x.side > 0 ? "csúcs" : "mélypont"} (${x.level.toFixed(0)}) áttörve, a 200 napos átlag ${x.side > 0 && R === B20 ? "fölött" : "alatt"}` }); }
      }
    }
  } catch (e) { no(`lab:${R.key} ${String(e).slice(0, 80)}`); }
  // 20/200 average cross with the slow line (lib/macross.ts), bitcoin and six coins, right after a 15m close, at any hour as in the test; the stop is watched every minute above
  for (const M of MX_RULES) { const Q = Math.floor(nowS / M.sec) * M.sec, at = Q - M.sec;
    if (nowS - Q < 90) await Promise.all(MX_ALL.map(async (g) => { try {
      const b = (await barsOf(g, M.tf, 1000)).filter((x) => x.time + M.sec <= Q); if (b.at(-1)?.time !== at || b.length < 221) { no(`lab:${M.key}_no_data:${g.key}`); return; }
      const mineX = ((open ?? []) as Open[]).find((o) => (o.strategy as string) === M.key && o.symbol === g.key && !closes.some((x) => x.id === o.id));
      if (mineX) {
        const side = mineX.side === "buy" ? 1 : -1; if (!mxExit(b, side, Number(mineX.entry_bar))) return;
        const qty = Number(mineX.qty), e0 = Number(mineX.entry), k = Math.abs(e0 - Number(mineX.init_stop ?? mineX.stop)), px = b[b.length - 1].close, gross = side * (px - e0) * qty, fee = tradeCost(g.key, e0, qty, openT(mineX), nowS, side, "ic").total + slip(mineX, 2), pnl = gross - fee;
        closes.push({ id: mineX.id, exit: +px.toFixed(g.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (k * qty)).toFixed(3), exit_reason: M.exit });
      }
      const x = mxEntry(b, M.slow, M.late); if (!x) return;
      const nv = M.tf === "4h" || M.calm ? mxNervous(await barsOf(g, "1d", 400), nowS) : null;   // every 4h trade carries the state of the market, also in the unfiltered rule; on 15m the filtered one does
      if (M.calm && (!nv || nv.nervous)) { no(`lab:${M.key}_${nv ? "nervous" : "no_daily"}:${g.key}`); return; }
      const k = Math.abs(x.entry - x.stop);
      opens.push({ id: `${M.id}-${g.key}-${at}`, strategy: M.key, symbol: g.key, timeframe: M.tf, side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * M.risk) / k, (bal * MAX_LEV) / x.entry, freeQty(g.key, bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +Math.max(10 ** -g.d, x.entry + x.side * 200 * k).toFixed(g.d),
        max_bars: M.maxBars, entry_bar: at, account: "lab", regime: `a 20-as átlag ${x.side > 0 ? "felfelé" : "lefelé"} keresztezte a 200-ast${M.slow ? `, és ${x.waited ? `${x.waited} gyertyával később ` : ""}a lassú is ${x.side > 0 ? "emelkedik" : "esik"}` : ""}${nv ? `; ${nv.nervous ? "ideges" : "nem ideges"} piac (napi ATR ${nv.pct.toFixed(1)} %, az év napjainak ${Math.round(nv.rank * 100)} %-ánál nagyobb)` : ""}` });
    } catch (e) { no(`lab:${M.key} ${g.key} ${String(e).slice(0, 80)}`); } })); }
  // a big 4h candle on ten coins (lib/bigcandle.ts), lab only, right after a 4h close, at any hour as in the test; stop, target and time limit are watched every minute above
  { const Q = Math.floor(nowS / 14400) * 14400, at = Q - 14400;
    if (nowS - Q < 90) await Promise.all(BIG_ALL.map(async (g) => { try {
      if (((open ?? []) as Open[]).some((o) => (o.strategy as string) === BIG.key && o.symbol === g.key && !closes.some((x) => x.id === o.id))) return;
      const b = (await barsOf(g, "4h", 1000)).filter((x) => x.time + 14400 <= Q); if (b.at(-1)?.time !== at || b.length < 200) { no(`lab:big_no_data:${g.key}`); return; }
      const x = bigEntry(b); if (!x) return; const k = Math.abs(x.entry - x.stop);
      opens.push({ id: `BIG-${g.key}-${at}`, strategy: BIG.key, symbol: g.key, timeframe: "4h", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * BIG.risk) / k, (bal * MAX_LEV) / x.entry, freeQty(g.key, bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d),
        max_bars: BIG.maxBars, entry_bar: at, account: "lab", regime: `nagy ${x.side > 0 ? "emelkedő" : "eső"} négyórás gyertya, a teste ${x.body.toFixed(1)} ATR` });
    } catch (e) { no(`lab:big ${g.key} ${String(e).slice(0, 80)}`); } })); }
  // Ádám's gold trend follower that waits out the bounce (lib/goldpause.ts), right after a 4h close; the stop is moved here and watched every minute above
  try {
    const g = SYMS.find((x) => x.key === "GOLD")!, F = Math.floor(nowS / 14400) * 14400, at = F - 14400;
    if (nowS - F < 90 && marketOpen("GOLD", F - 60)) {
      const [h1, h4] = await Promise.all([barsOf(g, "1h", GP.hours), barsOf(g, "4h", GP.fours)]), p = pauseState(goldBars(h1.filter((x) => x.time + 3600 <= F)), F, h4.filter((x) => barOpen("GOLD", x.time, 14400) && x.time + 14400 <= F)), held = ((open ?? []) as Open[]).find((o) => (o.strategy as string) === GP.key && !closes.some((x) => x.id === o.id));
      if (!p) no("lab:trend_pause_no_data");
      else if (held) {
        const side = held.side === "buy" ? 1 : -1, e0 = Number(held.entry);
        if (p.trend !== side && at > Number(held.entry_bar)) {
          const qty = Number(held.qty), k = Math.abs(e0 - Number(held.init_stop ?? held.stop)), px = p.four[p.four.length - 1].close, gross = side * (px - e0) * qty, fee = tradeCost("GOLD", e0, qty, openT(held), nowS, side, "ic").total + slip(held, 2), pnl = gross - fee;
          closes.push({ id: held.id, exit: +px.toFixed(g.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (k * qty)).toFixed(3), exit_reason: GP.exit });
        } else { const st = pauseStop(p, side, e0, Number(held.entry_bar)); if (Math.abs(st - Number(held.stop)) >= 0.05) progress.push({ id: held.id, stop: +st.toFixed(g.d), tp_hit: 0, remaining: 1, realized: 0 }); }
      } else if (!goldClosed() && !offHours("GOLD")) {
        const x = pauseEntry(p), { data: was, error: e } = x ? await sb.from("scalp_trades").select("id").eq("strategy", GP.key).gte("closed_at", new Date(at * 1000).toISOString()).limit(1) : { data: [], error: null }; if (e) throw e;
        if (x && !was!.length && !closes.some((c) => String(c.id).startsWith("TP-GOLD-"))) { const k = Math.abs(x.entry - x.stop);   // not on the candle on which the last one was stopped
          opens.push({ id: `TP-GOLD-${at}`, strategy: GP.key, symbol: "GOLD", timeframe: "4h", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * GP.risk) / k, (bal * MAX_LEV) / x.entry, freeQty("GOLD", bal, x.entry, 0)).toFixed(6), entry: x.entry, stop: +x.stop.toFixed(g.d), target: +Math.max(1, x.entry + x.side * 50 * k).toFixed(g.d),
            max_bars: GP.maxBars, entry_bar: at, account: "lab", regime: `100 napos ${x.side > 0 ? "emelkedő" : "eső"} trend, zárás a kétnapos ${x.side > 0 ? "csúcs fölött" : "mélypont alatt"}` }); }
      }
    }
  } catch (e) { no(`lab:trend_pause ${String(e).slice(0, 80)}`); }
  // the Turtle breakout with the big trend only (lib/goldpause.ts), right after the hour, next to the original
  if (!goldClosed() && !offHours("GOLD")) try {
    const g = SYMS.find((x) => x.key === "GOLD")!, H = Math.floor(nowS / 3600) * 3600, busy = ((open ?? []) as Open[]).some((o) => (o.strategy as string) === TT.key && !closes.some((x) => x.id === o.id));
    if (!busy && nowS - H < 90 && marketOpen("GOLD", H - 60)) {
      const b = (await barsOf(g, "1h", 300)).filter((x) => x.time + 3600 <= H), i = b.length - 1, x = b[i]?.time === H - 3600 ? signal("turtle55", prepare(b), i) : null;
      if (x) {
        const [h1, h4] = await Promise.all([barsOf(g, "1h", GP.hours), barsOf(g, "4h", GP.fours)]), t = goldTrend(goldBars(h1), h4.filter((q) => barOpen("GOLD", q.time, 14400) && q.time + 14400 <= H), H), e0 = b[i].close, k = Math.abs(e0 - x.stop);
        if (t === null) no("lab:turtle55_trend_no_data"); else if (t !== x.side) no("lab:turtle55_trend_against");
        else if (k > 0.0003 * e0) opens.push({ id: `TT-GOLD-${H - 3600}`, strategy: TT.key, symbol: "GOLD", timeframe: "1h", side: x.side > 0 ? "buy" : "sell", qty: +Math.min((bal * RISK * TT.risk) / k, (bal * MAX_LEV) / e0, freeQty("GOLD", bal, e0, 0)).toFixed(6), entry: e0, stop: +x.stop.toFixed(g.d), target: +x.target.toFixed(g.d), max_bars: x.maxBars, entry_bar: H - 3600, account: "lab", regime: `a 100 napos ${t > 0 ? "emelkedő" : "eső"} trend irányába` });
      }
    }
  } catch (e) { no(`lab:turtle55_trend ${String(e).slice(0, 80)}`); }
  opens.splice(0, opens.length, ...opens.filter((o) => MX_RULES.some((m) => m.key === o.strategy) || o.strategy === BIG.key || !offHours(String(o.symbol)) || (isNight(nowS * 1000) && !goldClosed() && !closingSoon("GOLD", nowS) && nightRule(String(o.account), String(o.symbol), String(o.strategy), String(o.timeframe)))).filter((o) => marketOpen(String(o.symbol), nowS)));   // nothing opens on a closed market (Dec 26: 46 lab trades had opened on Christmas Day and after the early closes); no new positions 22:00–8:00 Vienna on any account, except BTC and, in the lab only, the two gold rules of lib/jelzes.ts NIGHT (open ones are still managed)
  // a signal that the AI trader has not picked up for five minutes means that it is down
  { const { data: late } = await sb.from("elo_notes").select("id,symbol").eq("kind", "jel").eq("done", false).lt("ts", new Date(Date.now() - 5 * 60e3).toISOString()).gt("ts", new Date(Date.now() - 6.5 * 60e3).toISOString()); if (late?.length) await telegram(`⚠️ Élő AI-kereskedő: ${late.map((x) => x.symbol).join(", ")} jelre 5 perce nem döntött, lehet, hogy leállt.`).then(() => null, () => null); }
  // the public account (lib/elo/show.ts): signals of its rules, proven and test, are handed to its AI trader (/api/elo/brain), which decides within a minute
  if (opens.some((o) => o.account === "lab" && ALL_RULES.some((q) => q.strategy === o.strategy && q.symbol === o.symbol && q.tf === o.timeframe))) {
    const held = ((open ?? []) as Open[]).filter((o) => o.account === SHOW_ID && !closes.some((c) => c.id === o.id)).map(placeOf);
    const go = pickShow(opens.filter((x) => x.account === "lab") as { id: string; strategy: string; symbol: string; timeframe: string; side: string }[], held, (k) => !!blackout(k) || (k === "GOLD" && goldFresh()));
    if (go.length) await sb.rpc("elo_write", { token, payload: { notes: go.map((o) => ({ id: `j-${o.id}`, kind: "jel", symbol: o.symbol, side: o.side, done: false, data: o })) } }).then(({ error: e }) => (e ? telegram(`⚠️ Élő számla: a jel nem ment át az AI-hoz (${e.message.slice(0, 100)})`).then(() => null, () => null) : null), () => null);
  }
  // the AI analyst's 2 000 € account (lib/ai2k.ts): the same five rules; it decides within a minute (/api/ai2k)
  { const go = blackout("GOLD") || goldFresh() ? [] : ai2kSignals(opens.filter((x) => x.account === "lab") as { id: string; strategy: string; symbol: string; timeframe: string; side: string }[]);
    if (go.length) await sb.rpc("elo_write", { token, payload: { notes: go.map((o) => ({ id: `j2-${o.id}`, kind: "jel2", symbol: o.symbol, side: o.side, done: false, data: o })) } }).then(({ error: e }) => (e ? telegram(`⚠️ AI 2000 €: a jel nem ment át (${e.message.slice(0, 100)})`).then(() => null, () => null) : null), () => null); }
  const { error } = await sb.rpc("scalp_write", { token, payload: { opens, closes, progress } });
  if (marks.length) await sb.rpc("mark_write", { token, payload: { table: "scalp_trades", marks } }).then(() => null, () => null);   // best effort, never blocks trading
  // Alpaca paper: the lab's share trades as real paper bracket orders (one position per share, whole shares), our manager mirrors them
  if (!error) {
    const held = new Set(((open ?? []) as Open[]).filter((o) => o.account === "alpaca" && !closes.some((c) => c.id === o.id)).flatMap((o) => [o.symbol, o.symbol === "GOLD" ? "GLD" : o.symbol === "SILVER" ? "SLV" : o.symbol]));
    const ap: Record<string, unknown>[] = [];
    // Dec 22 (Ádám): the Alpaca paper account is run as if it were his own live $100k account and takes only the candidate that passed
    // the backtest and can be traded there as tested: the QQQ opening-range breakout. The gold candidates are left out: GLD only trades in
    // US hours, and there they showed nothing (day_range −0.07R / 26, flag −0.04R / 27, orb +0.06R, t 1.35). Rules as on a live account:
    // one position per market, never an opposite one, daily stop at −3R or 3 losses in a row, 0.7 % risk per trade (≈$700), max $50k notional.
    // Gold and silver go through the GLD / SLV ETFs (levels scaled by the price ratio); no crypto (Dec 22: 0.25 % fee per side is 70–100 % of our risk, and no shorts);
    // forex has no Alpaca market; one exit at the final target (Alpaca brackets cannot split).
    const ALP_RISK = 700, AMAP: Record<string, string> = { GOLD: "GLD", SILVER: "SLV" };
    const aSym = (k: string) => AMAP[k] ?? k, isCrypto = (k: string) => k === "BTC" || k === "ETH";
    // Dec 22 14:20 (Ádám): on trial, NOT proven: the five share rules with 80+ backtest trades and the best averages after costs (all |t| < 0.8):
    // flag NVDA 1h +0.12R (81), turtle55 QQQ 1h +0.11R (115), inside_bar NVDA 1h +0.06R (146), macd_cross NVDA 1h +0.05R (131),
    // inside_bar QQQ 1h +0.05R (142). Review each after 30 closed trades.
    const A_ALLOW = new Set(["orb_ny:QQQ:15m", "flag:NVDA:1h", "turtle55:QQQ:1h", "inside_bar:NVDA:1h", "macd_cross:NVDA:1h", "inside_bar:QQQ:1h"]);
    let aStop = false;
    if (opens.some((x) => x.account === "lab" && A_ALLOW.has(`${x.strategy}:${x.symbol}:${x.timeframe}`))) {
      const v0 = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Vienna" })); v0.setHours(0, 0, 0, 0);
      const since = new Date(Date.now() - (new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Vienna" })).getTime() - v0.getTime())).toISOString();
      const { data: td } = await sb.from("scalp_trades").select("r,closed_at").eq("account", "alpaca").eq("status", "lezárt").gte("closed_at", since).order("closed_at");
      const rs = ((td ?? []) as { r: number }[]).map((t) => Number(t.r)); let streak = 0; for (const r of rs) streak = r < 0 ? streak + 1 : 0;
      aStop = rs.reduce((a2, b2) => a2 + b2, 0) <= -3 || streak >= 3;
    }
    const want = aStop ? [] : opens.filter((x) => x.account === "lab" && A_ALLOW.has(`${x.strategy}:${x.symbol}:${x.timeframe}`));
    // what the broker really holds counts too, so an unrecorded position can never be doubled or reversed
    if (want.length) { const pr = await fetch("https://paper-api.alpaca.markets/v2/positions", { headers: { "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "", "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "" }, cache: "no-store" }).catch(() => null);
      if (pr?.ok) for (const x of (await pr.json()) as { symbol: string }[]) held.add(x.symbol); else want.length = 0; }
    const etf = want.some((x) => AMAP[String(x.symbol)]) ? await lastPrices(["GLD", "SLV"]) : {};
    for (const o of want) {
      const sym = String(o.symbol), as = aSym(sym); if (held.has(sym) || held.has(as)) continue;   // one position per market, never an opposite one
      const k = AMAP[sym] ? (etf[as] ?? 0) / Number(o.entry) : 1; if (!k) continue;
      const entry = Number(o.entry) * k, stop = Number(o.stop) * k, dist = Math.abs(entry - stop); if (!dist) continue;
      const T = ((o.targets as number[] | null) ?? []).map(Number), target = T.length ? T[T.length - 1] : Number(o.target);
      const raw = Math.min(ALP_RISK / dist, 50000 / entry), q = isCrypto(sym) ? Math.floor(raw * 1e4) / 1e4 : Math.floor(raw); if (q <= 0) continue;
      const id = `ALP-${o.id}`, res = await (isCrypto(sym) ? paperCryptoBuy(id, sym, q) : paperBracket(id, as, o.side as "buy" | "sell", q, stop, target * k)).catch(() => null);
      // the row keeps the underlying's levels (our manager runs it on gold/silver bars); qty is in the Alpaca instrument
      if (res?.ok) { held.add(sym); held.add(as); ap.push({ ...o, id, qty: k === 1 ? q : q * k, target, targets: undefined, tp_hit: 0, remaining: 1, realized: 0, account: "alpaca", regime: `Alpaca papír: teljesítésre vár${as !== sym ? ` (${q} db ${as})` : ""}` }); }
    }
    for (const o of ((open ?? []) as Open[]).filter((x) => x.account === "alpaca" && String(x.regime ?? "").includes("vár"))) {
      const ord = await paperOrder(o.id).catch(() => null), f = Number(ord?.filled_avg_price);
      if (f > 0 && AMAP[o.symbol]) { await sb.rpc("alpaca_fill", { token, trade_id: o.id, fill: Number(o.entry), note: `Alpaca papír teljesítés: ${AMAP[o.symbol]} ${f}` }); continue; }
      if (f > 0) { const slip = ((f - Number(o.entry)) / Number(o.entry)) * 100 * (o.side === "buy" ? 1 : -1);
        await sb.rpc("alpaca_fill", { token, trade_id: o.id, fill: f, note: `Alpaca papír teljesítés ${f} (labor ${o.entry}, csúszás ${slip >= 0 ? "+" : ""}${slip.toFixed(3)}% a kárunkra)` }); }
    }
    for (const c of closes.filter((x) => String(x.id).startsWith("ALP-"))) {
      const o = ((open ?? []) as Open[]).find((x) => x.id === c.id); if (!o) continue;
      const pc = await paperClose(o.id, isCrypto(o.symbol) ? `${o.symbol}USD` : aSym(o.symbol)).catch((e) => ({ ok: false, status: 0, note: String(e).slice(0, 120) }));
      if (!pc.ok) await telegram(`⚠️ Alpaca papír: ${o.symbol} zárása nem sikerült (${pc.note}). A brókernél nyitva maradhatott.`).catch(() => false);
    }
    // Dec 22: `targets: null` made this insert fail silently since that morning, so real paper positions had no row. The key is left out now, and a failure is reported.
    if (ap.length) { const { error: ae } = await sb.rpc("scalp_write", { token, payload: { opens: ap } });
      if (ae) await telegram(`⚠️ Alpaca papír: ${ap.length} megbízás kiment, de a naplózás nem sikerült (${ae.message.slice(0, 120)}). Nézd meg az Alpacán.`).catch(() => false); }
  }
  // Alpaca paper: a closed row gets the broker's real exit price and time (a close sent outside market hours fills at the open)
  {
    const { data: pend } = await sb.from("scalp_trades").select("id,symbol,side,qty,closed_at,regime").eq("account", "alpaca").eq("status", "lezárt").not("regime", "ilike", "%valódi zárás%").not("regime", "ilike", "%pótolva a bróker%").order("closed_at", { ascending: false }).limit(10);
    for (const t of (pend ?? []) as { id: string; symbol: string; side: string; qty: number; closed_at: string }[]) {
      if (["GOLD", "SILVER", "BTC", "ETH"].includes(t.symbol)) continue;   // the row is kept in the underlying's price there
      try {
        const legs = (await paperOrder(t.id))?.legs ?? [], x = realExit(t, legs, []) ?? realExit(t, [], await paperOrders("all", [t.symbol]));
        if (x) await sb.rpc("alpaca_exit", { token, trade_id: t.id, fill: x.fill, filled_at: x.at });
      } catch { /* next minute */ }
    }
  }
  // private notices for every gold signal (lib/jelzes.ts): the lab's openings by rules that do not lose in the long test, 8:00 to 22:00 Vienna; one message per direction and minute
  if (!error) try {
    const once = async (rule: string, at: number, side: number) => { const { data, error: e } = await sb.rpc("hand_note", { token, kind: "now", close_at: at, rule: rule.slice(0, 20), side }); if (e) throw e; return data === true; };   // true only the first time
    const jel: Jel[] = [];
    for (const o of opens) if (o.account === "lab" && o.symbol === "GOLD" && !OWN_MSG.has(String(o.strategy)) && !twin(String(o.strategy)) && (pays(String(o.strategy), String(o.timeframe)) || (isNight(nowS * 1000) && nightRule("lab", "GOLD", String(o.strategy), String(o.timeframe))))) {
      const x: Jel = { rule: String(o.strategy), tf: String(o.timeframe), side: o.side === "buy" ? 1 : -1, entry: Number(o.entry), stop: Number(o.stop), targets: (o.targets as number[] | undefined)?.map(Number) ?? [Number(o.target)], night: !pays(String(o.strategy), String(o.timeframe)) };
      if (await once(`${x.tf}_${x.rule}`, Number(o.entry_bar), x.side)) jel.push({ ...x, live: await tally(x.rule, x.tf, "GOLD") });
    }
    const done = closes.flatMap((c) => { const o = ((open ?? []) as Open[]).find((x) => x.id === c.id); return o && o.account === "lab" && o.symbol === "GOLD" && !twin(String(o.strategy)) && (pays(String(o.strategy), o.timeframe) || (nightRule("lab", "GOLD", String(o.strategy), o.timeframe) && Date.parse(String((o as unknown as { opened_at: string }).opened_at)) >= BTC_FROM && isNight(Date.parse(String((o as unknown as { opened_at: string }).opened_at))))) && Date.parse(String((o as unknown as { opened_at: string }).opened_at)) >= JEL_FROM ? [{ rule: String(o.strategy), tf: o.timeframe, side: (o.side === "buy" ? 1 : -1) as 1 | -1, entry: Number(o.entry), exit: Number(c.exit), why: String(c.exit_reason), id: o.id, symbol: "GOLD", opened: Date.parse(String(o.opened_at)) }] : []; });
    const gap = jel.length ? await goldGap().catch(() => null) : null;
    for (const s of [1, -1] as const) { const l = jel.filter((x) => x.side === s); for (let i = 0; i < l.length; i += 6) await telegram(jelText(l.slice(i, i + 6), nowS, gap), isNight(nowS * 1000)).catch(() => false); }
    for (const o of opens) if (o.account === "lab" && pays(String(o.strategy), String(o.timeframe), String(o.symbol)) && o.symbol === "QQQ" && await once(`${o.timeframe}_${o.strategy}`, Number(o.entry_bar), o.side === "buy" ? 1 : -1)) await telegram(nasText({ side: o.side === "buy" ? 1 : -1, entry: Number(o.entry), stop: Number(o.stop), target: Number(o.target) }, nowS, await tally(String(o.strategy), String(o.timeframe), "QQQ"))).catch(() => false);
    // what the Coach follows too is closed by the Coach's message alone (lib/jelzes.ts leftover)
    const ended = async (list: typeof done, btc: boolean) => {
      if (!list.length) return; const { data: c, error: e } = await sb.rpc("coach_in", { token }), l = leftover(list, e || !Array.isArray(c?.seen) || !Array.isArray(c?.running) ? null : c, nowS * 1000);
      for (const f of l.finish) { const { data: ok, error: e2 } = await sb.rpc("coach_put", { token, id: `end-${f.id}`, data: { kind: "end", side: f.x.side, text: endText([f.x], nowS, btc) }, claim: true }); if (!e2 && ok === false) l.show.splice(l.show.indexOf(f.x), 1); }   // false: the Coach reported its ending in this very minute
      if (l.show.length) await telegram(endText(l.show, nowS, btc), true).catch(() => false);
    };
    await ended(done, false);
    // Bitcoin (lib/jelzes.ts BTC_SET): the same way, day and night; without a sound between 23:00 and 6:00 Vienna
    const isB = (o: { account?: unknown; symbol?: unknown; strategy?: unknown; timeframe?: unknown }) => o.account === "lab" && o.symbol === "BTC" && BTC_SET.has(`${o.strategy}|${o.timeframe}`), bj: Jel[] = [];
    for (const o of opens) if (isB(o)) {
      const x: Jel = { rule: String(o.strategy), tf: String(o.timeframe), side: o.side === "buy" ? 1 : -1, entry: Number(o.entry), stop: Number(o.stop), targets: [Number(o.target)] };
      if (await once(`btc_${x.tf}_${x.rule}`, Number(o.entry_bar), x.side)) bj.push({ ...x, live: await tally(x.rule, x.tf, "BTC") });
    }
    const vh = Number(new Date(nowS * 1000).toLocaleString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false })), quiet = vh >= 23 || vh < 6;
    for (const s of [1, -1] as const) { const l = bj.filter((x) => x.side === s); if (l.length) await telegram(btcText(l, nowS), quiet).catch(() => false); }
    const bd = closes.flatMap((c) => { const o = ((open ?? []) as Open[]).find((x) => x.id === c.id); return o && isB(o) && Date.parse(String((o as unknown as { opened_at: string }).opened_at)) >= BTC_FROM ? [{ rule: String(o.strategy), tf: o.timeframe, side: (o.side === "buy" ? 1 : -1) as 1 | -1, entry: Number(o.entry), exit: Number(c.exit), why: String(c.exit_reason), id: o.id, symbol: "BTC", opened: Date.parse(String(o.opened_at)) }] : []; });
    await ended(bd, true);
  } catch (e) { no(`jel ${String(e).slice(0, 80)}`); }
  // Trading212 follow alerts (real CFD account, entered by hand): a ticket on Telegram for every lab trade of the chosen strategies
  if (!error && (opens.length || closes.length)) {
    const { data: fc } = await sb.from("follow_config").select("*").eq("id", "t212").maybeSingle();
    if (fc?.active && (fc.strategies ?? []).length) {
      // entries are "strategy" (with the symbols list) or exact "strategy:SYMBOL:tf" pairs
      const want = (st: string, sym: string, tf?: string) => (tf && fc.strategies.includes(`${st}:${sym}:${tf}`)) || (fc.strategies.includes(st) && (!fc.symbols || fc.symbols.includes(sym)));
      const NAME: Record<string, string> = { BTC: "Bitcoin", ETH: "Ethereum", GOLD: "Arany (Gold)", SILVER: "Ezüst (Silver)", EURUSD: "EUR/USD", NVDA: "Nvidia", V: "Visa", ANT: "Anthropic" };
      const f = (x: number, d = 2) => x.toLocaleString("hu-HU", { maximumFractionDigits: d });
      // gold is entered at the broker in spot prices, our contract stands a few dollars away: the ticket prints spot (Dec 24)
      const gap = [...opens, ...closes].some((x) => String((x as { symbol?: string; id?: string }).symbol ?? x.id).includes("GOLD")) ? await goldGap().catch(() => null) : null, sp = (sym: string, x: number) => (sym === "GOLD" ? x - (gap ?? 0) : x);
      for (const o of opens.filter((x) => x.account === "lab" && nowS * 1000 < SIX_FROM && x.symbol !== "GOLD" && want(String(x.strategy), String(x.symbol), String(x.timeframe)))) {
        const e = Number(o.entry), st = Number(o.stop), tg = Number(o.target), risk = Math.abs(e - st), d = e < 5 ? 5 : e < 100 ? 3 : 2;
        const qty = (Number(fc.balance_usd) * Number(fc.risk)) / risk;
        await telegram(`🟦 <b>T212 jegy · ${o.side === "buy" ? "VÉTEL (long)" : "ELADÁS (short)"} ${NAME[String(o.symbol)] ?? o.symbol}</b>\n` +
          `Stratégia: ${o.strategy} · ${o.timeframe}\nDemó belépő: ${f(sp(String(o.symbol), e), d)} ${o.symbol === "GOLD" && gap == null ? "(határidős ár, a T212-é pár dollárral eltérhet)" : "(a T212 ára kicsit eltérhet)"}\n` +
          `Stop: ${f(sp(String(o.symbol), st), d)} (${f((risk / e) * 100, 2)}% a belépőtől)\nCél: ${f(sp(String(o.symbol), tg), d)} (${f((Math.abs(tg - e) / e) * 100, 2)}%)\n` +
          `Méret ${Math.round(Number(fc.risk) * 100)}% kockázattal: ${f(qty, 6)} egység ≈ ${f(qty * e, 0)} $ névérték — kerekíts a T212 legkisebb méretére.\n` +
          `Időkorlát: ${o.max_bars} gyertya. Demó kód: ${o.id}\n<i>Nem befektetési tanács.</i>`).catch(() => false);
      }
      for (const c of closes) {
        const o = ((open ?? []) as Open[]).find((x) => x.id === c.id);
        if (!o || o.account !== "lab" || !want(String(o.strategy), o.symbol, o.timeframe)) continue;
        const born = Date.parse(String((o as unknown as { opened_at: string }).opened_at)); if (born < Date.parse(fc.updated_at) || born >= SIX_FROM) continue;
        if (o.symbol === "GOLD" && Date.parse(String((o as unknown as { opened_at: string }).opened_at)) >= JEL_FROM) continue;   // lib/jelzes.ts reports it   // only trades alerted after switching on
        await telegram(`⬜ <b>T212 zárás · ${NAME[o.symbol] ?? o.symbol} ${o.side === "buy" ? "long" : "short"}</b>\nOk: ${c.exit_reason} · demó kilépő: ${f(sp(o.symbol, Number(c.exit)))} · eredmény ${Number(c.r) >= 0 ? "+" : ""}${Number(c.r).toFixed(2)}R\nZárd a pozíciót a T212-ben is. Demó kód: ${o.id}`).catch(() => false);
      }
    }
  }
  return Response.json({ opens: opens.length, closes: closes.length, alerts, rebound, error: error?.message ?? null, rejected, ms: Date.now() - t0 });
}
