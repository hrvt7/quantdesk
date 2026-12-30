// AI paper trader: every 15 min (pg_cron) it manages open paper trades on a virtual 100,000 account and lets the
// analyst decide, per instrument, whether to open a trade on 15m / 1h / 4h. Everything is logged so we can see
// later which setup and timeframe actually worked. Paper only: no broker, no orders.
import { MIN_R, rejectIdea } from "@/lib/guard";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { KB } from "@/lib/kb";
import { MIND, MIND_FIELDS, argument, desk, unargued } from "@/lib/mind";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { INSTRUMENTS, STOCKS, type Bar } from "@/lib/market";
import { stockBars } from "@/lib/stocks";
import { detect, sma } from "@/lib/patterns";
import { freshSetup } from "@/lib/setup";
import { chochBreakout, history } from "@/lib/backtest";
import { absorptionSignals, volumeProfile } from "@/lib/orderflow";
import { SIX_FROM } from "@/lib/jelzes";
import { telegram } from "@/lib/alerts";
import { blackout, offHours, upcoming } from "@/lib/macro";
import { COST_MAX, costShare, riskFor, slipCost, tradeCost, usedMargin } from "@/lib/costs";
import { sizePosition } from "@/lib/broker";
import { OWN_HOLD, ownRecent, ownRule, type OwnSignal } from "@/lib/own";
import { marketOpen, realRules, stopFill } from "@/lib/hours";

export const runtime = "nodejs";
export const maxDuration = 60;
export const preferredRegion = "fra1";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const RISK = 0.02;                  // 2 % of equity per trade (aggressive demo, Dec 20; was 0.5 %)
const MAX_HOLD: Record<string, number> = { "15m": 16 * 900, "1h": 48 * 3600, "4h": 30 * 14400 }; // time exit in seconds

type PTrade = { id: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; init_stop: number | null; target: number; targets: number[] | null; tp_hit: number; remaining: number; realized: number; opened_at: string; status: string };

function goldClosed(now = new Date()) {
  const d = now.getUTCDay(), h = now.getUTCHours();
  return d === 6 || (d === 0 && h < 22) || (d === 5 && h >= 22);
}

function atr(b: Bar[], n = 14) {
  let s = 0;
  for (let k = b.length - n; k < b.length; k++) { const pc = b[k - 1].close; s += Math.max(b[k].high - b[k].low, Math.abs(b[k].high - pc), Math.abs(b[k].low - pc)); }
  return s / n;
}

function summary(b: Bar[], keep: number, digits: number) {
  const det = detect(b);
  const s200 = sma(b.map((x) => x.close), 200).at(-1);
  return {
    last_close: b.at(-1)!.close, atr14: +atr(b).toFixed(digits), sma200: s200 ? +s200.toFixed(digits) : null, structure: det.structure,
    swings: det.swings.slice(-6).map((s) => [s.type, s.time, +s.value.toFixed(digits)]),
    recent_pattern_signals: det.sigs.slice(-3).map((s) => [s.pattern, s.side > 0 ? "up" : "down", s.time]),
    candles: b.slice(-keep).map((x) => [x.time, +x.open.toFixed(digits), +x.high.toFixed(digits), +x.low.toFixed(digits), +x.close.toFixed(digits)]),
  };
}

// Chart levels beyond the price: confirmed swing highs above (resistances) and swing lows below (supports), 1h + 4h.
function levels(price: number, sets: Bar[][], digits: number) {
  const up = new Set<number>(), dn = new Set<number>();
  for (const b of sets) {
    const d = detect(b);
    const all = [...d.swings];
    // add older swings too: scan the whole series with the same 3-bar rule
    for (let i = 3; i < b.length - 3; i++) {
      const hi = [1, 2, 3].every((k) => b[i].high > b[i - k].high && b[i].high > b[i + k].high);
      const lo = [1, 2, 3].every((k) => b[i].low < b[i - k].low && b[i].low < b[i + k].low);
      if (hi) all.push({ i, time: b[i].time, value: b[i].high, type: "H" });
      if (lo) all.push({ i, time: b[i].time, value: b[i].low, type: "L" });
    }
    for (const s of all) { if (s.value > price) up.add(+s.value.toFixed(digits)); else dn.add(+s.value.toFixed(digits)); }
  }
  return { resistances_above: [...up].sort((a, b) => a - b).slice(0, 8), supports_below: [...dn].sort((a, b) => b - a).slice(0, 8) };
}

const TOOL: Anthropic.Tool = {
  name: "trade_decision",
  description: "Decide for this instrument right now. open_long / open_short only with a concrete, rule-based reason; otherwise wait.",
  input_schema: { type: "object", properties: {
    ...MIND_FIELDS,   // written down before the action, in this order
    action: { type: "string", enum: ["open_long", "open_short", "wait"] },
    timeframe: { type: "string", enum: ["15m", "1h", "4h"], description: "The timeframe whose setup you trade (sets the time exit)." },
    setup: { type: "string", description: "Short name of the setup, e.g. 'IBS-visszafordulás', 'trendvonal-törés', 'CHoCH', 'előző napi csúcs kitörés', 'tartomány-visszapattanás'. Used to measure which setup works." },
    broken_level: { type: "number", description: "Required when the setup or the reason refers to a break (BOS, CHoCH, trendline, triangle or level break): the exact price level that was broken. The last CLOSED candle of the chosen timeframe must be beyond it, otherwise the trade is rejected. Omit when nothing was broken." },
    stop: { type: "number", description: "Stop price. At least 1 ATR of the chosen timeframe from the current price." },
    targets: { type: "array", items: { type: "number" }, minItems: 1, maxItems: 4,
      description: "1-4 scaled take-profit prices in order (nearest first), placed AT real chart levels from the given resistances/supports. Every target must be at least 1 R (entry-stop distance) from the price, nearer ones are dropped and a trade without any is rejected. Equal parts are closed at each; after the first target the stop moves to entry." },
    confidence: { type: "integer", minimum: 0, maximum: 100 },
    reason: { type: "string", description: "2 mondat magyarul." } },
    required: ["context", "thesis", "against", "invalidation", "action", "confidence", "reason"] },
};

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "";
  if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const t0 = Date.now();
  const [{ data: acc }, { data: open }] = await Promise.all([
    sb.from("paper_account").select("*").eq("id", "ai").single(),
    sb.from("paper_trades").select("*").eq("status", "nyitott"),
  ]);
  let balance = Number(acc?.balance ?? 100000);
  // margin in use on the AI account; a broker would refuse a new order beyond the free margin
  let usedAI = usedMargin(((open ?? []) as PTrade[]).map((t) => ({ symbol: t.symbol, qty: t.qty, entry: t.entry, remaining: t.remaining })));
  // broker-valid lots, at most 30 % of the account as margin per trade, and no trade when half the planned size does not fit (lib/broker.ts)
  const refused: Record<string, number> = {};
  const size = (sym: string, risk: number, price: number) => {
    const z = sizePosition({ symbol: sym, equity: balance, riskPct: riskFor(sym, RISK), entry: price, stop: price - risk, usedMargin: usedAI });
    if (!z.ok) { refused[`${sym}:${z.reason}`] = (refused[`${sym}:${z.reason}`] ?? 0) + 1; return 0; }
    usedAI += usedMargin([{ symbol: sym, qty: z.volume, entry: price }]);
    return z.volume;
  };
  const writes: Record<string, unknown>[] = [], marks: Record<string, unknown>[] = [];
  const decisions: Record<string, unknown>[] = [];
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_TRADER_MODEL || process.env.ANTHROPIC_REVIEW_MODEL || "claude-haiku-5-5";
  const client = key ? new Anthropic({ apiKey: key }) : null;

  let quiet = 0;   // markets where nothing new happened, so the AI was not asked
  const hasOpen = (sym: string) => ((open ?? []) as PTrade[]).some((t) => t.symbol === sym && t.status === "nyitott");
  for (const inst of [...INSTRUMENTS, ...STOCKS]) {
    if (["GOLD", "SILVER", "EURUSD"].includes(inst.key) && goldClosed()) continue;   // metals and forex: weekend close
    if (Date.now() - t0 > 45000) break;
    let m15: Bar[], h1: Bar[], h4: Bar[];
    if (inst.stock) {
      try { m15 = await stockBars(inst.stock, "15m", 300); } catch { continue; }
      // US market closed (no fresh bar) and nothing open to manage → skip
      if (!m15.length || (Date.now() / 1000 - m15.at(-1)!.time > 40 * 60 && !hasOpen(inst.key))) continue;
      h1 = m15; h4 = m15;
    } else {
      // one market's data error must not stop the whole run (it did for silver before Dec 21)
      try { [m15, h1, h4] = await Promise.all([history(inst.binance, "15m", 300), history(inst.binance, "1h", 300), history(inst.binance, "4h", 260)]); } catch { continue; }
    }
    const c15 = m15.slice(0, -1), c1 = h1.slice(0, -1), c4 = h4.slice(0, -1);
    const price = m15.at(-1)!.close;

    // 1) manage open paper trades: scaled exits, stop to breakeven after the first target
    for (const t of (open ?? []) as PTrade[]) {
      if (t.symbol !== inst.key || t.status !== "nyitott") continue;
      const since = Math.floor(new Date(t.opened_at).getTime() / 1000);
      const side = t.side === "buy" ? 1 : -1;
      const tg = (t.targets && t.targets.length ? t.targets : [t.target]).map(Number);
      const risk0 = Math.abs(t.entry - Number(t.init_stop ?? t.stop));
      // deterministic replay from the entry on every run (never re-apply the breakeven stop to bars before the first target)
      let stop = Number(t.init_stop ?? t.stop), hit = 0, rem = 1, realized = 0, exitPx = price;
      const part = 1 / tg.length;
      let closedWhy = "", mktRem = 1;   // mktRem: the part that left by a market order (stop, time limit)
      const real1 = realRules(t.opened_at);   // newer trades: only bars of the open market, gaps through the stop fill at the open
      for (const b of c15.filter((x) => x.time >= since && (!real1 || marketOpen(t.symbol, x.time)))) {
        if (side > 0 ? b.low <= stop : b.high >= stop) { const px = real1 ? stopFill(side, stop, b.open) : stop; realized += side * (px - t.entry) * t.qty * rem; mktRem = rem; rem = 0; exitPx = px; closedWhy = hit ? `stop belépőn (${hit}/${tg.length} cél után)` : "stop"; break; }
        while (hit < tg.length && (side > 0 ? b.high >= tg[hit] : b.low <= tg[hit])) {
          const f = hit === tg.length - 1 ? rem : part;
          realized += side * (tg[hit] - t.entry) * t.qty * f; rem -= f; hit++;
          stop = t.entry;                                   // breakeven after the first target
        }
        if (rem <= 1e-9) { mktRem = 0; exitPx = tg[tg.length - 1]; closedWhy = `mind a ${tg.length} cél`; break; }
      }
      if (!closedWhy && rem > 0 && Date.now() / 1000 - since > (ownRule(String((t as { reason?: string }).reason ?? "").split(":")[0]) ? OWN_HOLD : MAX_HOLD[t.timeframe]) && (!real1 || marketOpen(t.symbol, Date.now() / 1000))) {
        realized += side * (price - t.entry) * t.qty * rem; mktRem = rem; rem = 0; closedWhy = `időkorlát (${hit}/${tg.length} cél)`;
      }
      if (!closedWhy && rem > 0) {
        // live mark on the newest 15m price (unrealized incl. estimated costs) so open trades are visible in the database
        const up = realized + side * (price - t.entry) * t.qty * rem - tradeCost(t.symbol, Number(t.entry), Number(t.qty), since, Math.floor(Date.now() / 1000), side).total - (real1 ? slipCost(t.symbol, Number(t.entry), Number(t.qty), 1 + rem) : 0);
        marks.push({ id: t.id, mark: +price.toFixed(inst.digits), upnl: +up.toFixed(2), upnl_r: +(up / (risk0 * t.qty)).toFixed(3) });
      }
      const changed = closedWhy || hit !== (Number(t.tp_hit) || 0);
      if (!changed) continue;
      const done = rem <= 1e-9;
      // costs as at the broker (spread, commission, overnight financing), booked when the trade is closed
      const cost = done ? tradeCost(t.symbol, Number(t.entry), Number(t.qty), since, Math.floor(Date.now() / 1000), side).total + (real1 ? slipCost(t.symbol, Number(t.entry), Number(t.qty), 1 + mktRem) : 0) : 0;
      const prevRealized = Number(t.realized) || 0;
      balance += realized - prevRealized - cost;
      if (done) usedAI -= usedMargin([{ symbol: t.symbol, qty: t.qty, entry: t.entry }]);
      writes.push({ ...t, stop, tp_hit: hit, remaining: +Math.max(rem, 0).toFixed(4), realized: +realized.toFixed(2), targets: tg,
        ...(done ? { closed_at: new Date().toISOString(), exit: +exitPx.toFixed(6), pnl: +(realized - cost).toFixed(2), r: +((realized - cost) / (risk0 * t.qty)).toFixed(3), status: "lezárt", exit_reason: closedWhy } : {}) });
      t.status = done ? "lezárt" : "nyitott";
    }
    // macro blackout: no new positions 2 h before → 1 h after a high-impact event (open ones are still managed above)
    if (blackout(inst.key)) continue;
    if (offHours(inst.key)) continue;   // trading hours 8:00–22:00 Vienna (Dec 21), BTC any time (Dec 23); open positions are still managed
    // 1b) rule system: orderflow absorption at HVN on 15m (BTC, ETH). Own slot, independent of the AI's trade.
    const isOF = (t: PTrade) => t.id.startsWith("OF-");
    if (!["GOLD", "SILVER", "EURUSD"].includes(inst.key) && !((open ?? []) as PTrade[]).some((t) => isOF(t) && t.symbol === inst.key && t.status === "nyitott")) {
      const sig = absorptionSignals(c15).at(-1);
      if (sig && sig.time === c15.at(-1)!.time) {
        const side = sig.side, a15 = atr(c15);
        let stop = sig.stop;
        if (!(side * (price - stop) > 0) || Math.abs(price - stop) < 0.5 * a15) stop = price - side * Math.max(0.5 * a15, Math.abs(price - stop));
        const risk = Math.abs(price - stop);
        const prof = volumeProfile(c15.slice(-200));
        let tg = (prof?.hvns ?? []).map((n) => n.price).filter((x) => side * (x - price) >= 1 * risk).sort((x, y) => side * (x - y)).slice(0, 3);
        if (!tg.length) tg = [price + side * 1.5 * risk, price + side * 2.5 * risk];
        const qty = size(inst.key, risk, price);
        if (qty > 0) writes.push({ id: `OF-${inst.key}-${Date.now()}`, symbol: inst.key, timeframe: "15m", side: side > 0 ? "buy" : "sell", qty: +qty.toFixed(6),
          entry: price, stop: +stop.toFixed(inst.digits), init_stop: +stop.toFixed(inst.digits), target: +tg[tg.length - 1].toFixed(inst.digits),
          targets: tg.map((x) => +x.toFixed(inst.digits)), tp_hit: 0, remaining: 1, realized: 0, opened_at: new Date().toISOString(), status: "nyitott", confidence: 0,
          reason: `Orderflow abszorpció 15p: ${side > 0 ? "erős eladói" : "erős vevői"} delta (z=${sig.z}) a ${sig.level.toFixed(inst.digits)} HVN-en, az ár nem követte. Hipotézis, nincs tesztelt éle.`, model: "szabály: orderflow" });
        decisions.push({ symbol: inst.key, timeframe: "15m", bar_time: new Date(sig.time * 1000).toISOString(), action: `${side > 0 ? "open_long" : "open_short"} · Orderflow abszorpció`,
          confidence: 0, reason: `Szabály: abszorpció a ${sig.level.toFixed(inst.digits)} HVN-en (delta z=${sig.z}).`, price, model: "szabály: orderflow" });
      }
    }
    // 1c) rule system: the ETH demo setup as a fixed rule (CHoCH, then trendline/triangle breakout the same way) on 15m, every market
    const isSB = (t: PTrade) => t.id.startsWith("SB-");
    const fresh = Date.now() / 1000 - c15.at(-1)!.time < 40 * 60;
    if (fresh && !((open ?? []) as PTrade[]).some((t) => isSB(t) && t.symbol === inst.key && t.status === "nyitott")) {
      const sig = chochBreakout(c15).at(-1);
      if (sig && sig.time === c15.at(-1)!.time) {
        const side = sig.side, a15 = atr(c15);
        const stop = price - side * a15;                       // same as the backtest: 1 ATR stop
        const risk = Math.abs(price - stop);
        const lv = levels(price, [c15, c1], inst.digits);
        let tg = (side > 0 ? lv.resistances_above : lv.supports_below).filter((x) => side * (x - price) >= risk).slice(0, 3);
        if (!tg.length) tg = [price + side * 1.5 * risk, price + side * 2 * risk];
        // Dec 26 (Ádám): not worth it when the expected cost is more than a fifth of the risk; logged, no message
        const dear = costShare(inst.key, price, stop), qty = dear > COST_MAX ? 0 : size(inst.key, risk, price);
        if (qty > 0) writes.push({ id: `SB-${inst.key}-${Date.now()}`, symbol: inst.key, timeframe: "15m", side: side > 0 ? "buy" : "sell", qty: +qty.toFixed(6),
          entry: price, stop: +stop.toFixed(inst.digits), init_stop: +stop.toFixed(inst.digits), target: +tg[tg.length - 1].toFixed(inst.digits),
          targets: tg.map((x) => +x.toFixed(inst.digits)), tp_hit: 0, remaining: 1, realized: 0, opened_at: new Date().toISOString(), status: "nyitott", confidence: 0,
          reason: `Szerkezet-kitörés 15p: CHoCH ${side > 0 ? "fel" : "le"}, majd ${sig.pattern.toLowerCase()}-kitörés ugyanarra. Hipotézis, a gyors teszt kriptón negatív volt.`, model: "szabály: szerkezet-kitörés" });
        decisions.push({ symbol: inst.key, timeframe: "15m", bar_time: new Date(sig.time * 1000).toISOString(), action: dear > COST_MAX ? "vár" : `${side > 0 ? "open_long" : "open_short"} · Szerkezet-kitörés`,
          confidence: 0, reason: dear > COST_MAX ? `Szerkezet-kitörés kihagyva: a várható díj a kockázat ${Math.round(dear * 100)} %-a, a határ ${COST_MAX * 100} %.` : `Szabály: CHoCH + ${sig.pattern} ugyanabba az irányba.`, price, model: "szabály: szerkezet-kitörés" });
      }
    }
    if (inst.stock) continue;                                   // the AI analyst trades crypto only (API budget)
    if (((open ?? []) as PTrade[]).some((t) => !isOF(t) && !isSB(t) && t.symbol === inst.key && t.status === "nyitott")) continue; // one AI trade per instrument
    if (!client) continue;
    // Dec 22: the paid model is asked only when the code sees a fresh break or a rejection at a level. Replay on its first 379 decisions:
    // 148 calls instead of 379 (−61 %); 16 of the 26 trades it opened would still have been asked about.
    // Dec 24: our own two gold rules (lib/own.ts, not proven) are shown to the analyst; a signal on the hour that just closed wakes it up
    let own: OwnSignal[] = [];
    if (inst.key === "GOLD") { try { own = ownRecent((await history(inst.binance, "1h", 1000)).filter((x) => x.time <= c1.at(-1)!.time)); } catch { own = []; } }
    const ownNow = own.filter((x) => x.bar === c1.at(-1)!.time);
    const ownWake = ownNow.length > 0 && Date.now() / 1000 - (ownNow[0].bar + 3600) < 900;
    if (!ownWake && !freshSetup({ "15m": c15, "1h": c1, "4h": c4 })) { quiet++; continue; }

    // 2) ask the analyst
    // beside the candles: hours, relative volume, the daily picture, costs and what is already open (lib/mind.ts)
    let d1: Bar[] = [];
    try { d1 = (await history(inst.binance, (inst.binance.startsWith("OKX:") ? "1Dutc" : "1d") as "1d", 60)).filter((x) => x.time + 86400 <= Date.now() / 1000); } catch { d1 = []; }
    const openNow = [...((open ?? []) as PTrade[]).filter((t) => t.status === "nyitott"), ...(writes as PTrade[]).filter((w) => w.status === "nyitott" && !((open ?? []) as PTrade[]).some((t) => t.id === w.id))];
    const ctx = { instrument: inst.key, feed: inst.sub, price, now: new Date().toISOString(), account_equity: Math.round(balance),
      desk: desk({ symbol: inst.key, price, digits: inst.digits, now: Date.now() / 1000, m15: c15, h1: c1, d1, atr: { "15m": atr(c15), "1h": atr(c1), "4h": atr(c4) }, open: openNow }),
      levels: levels(price, [c1, c4], inst.digits),
      ...(inst.key === "GOLD" ? { own_rules: { note: "Két saját, kódból számolt szabály 1 órás aranyon, 2015-2026 között díjakkal mérve: HRVT Lépcső átlag +0,15R (526 kötés), HRVT Második esély +0,14R (593 kötés). Pluszosak, de NEM bizonyítottak. Ha fresh=true, beléphetsz rá a jel irányába: setup = pontosan a szabály neve, timeframe = 1h; a stopot és a célokat (3R, 5R) a kód adja. fresh=false jelre ne lépj be, csak tájékoztató. Szabálynevet csak friss jelnél írj.",
        signals_last_24h: own.map((x) => ({ rule: x.rule, side: x.side > 0 ? "long" : "short", candle: x.bar, price: +x.entry.toFixed(inst.digits), stop: +x.stop.toFixed(inst.digits), fresh: ownNow.includes(x) })) } } : {}),
      tf15m: summary(c15, 60, inst.digits), tf1h: summary(c1, 48, inst.digits), tf4h: summary(c4, 30, inst.digits) };
    let d: { action?: string; timeframe?: string; setup?: string; broken_level?: number; stop?: number; targets?: number[]; confidence?: number; reason?: string; context?: string; thesis?: string; against?: string; invalidation?: string } = {};
    try {
      const r = await client.messages.create({ model, max_tokens: 1600, system: [{ type: "text", text: KB }, { type: "text", text: MIND, cache_control: { type: "ephemeral" } }], tools: [TOOL], tool_choice: { type: "tool", name: "trade_decision" },
        messages: [{ role: "user", content: `Demószámlán kereskedsz (virtuális pénz), a cél kideríteni, melyik setup és idősík működik. Nézd meg a 15 perces, 1 órás és 4 órás adatokat, és döntsd el, nyitsz-e most pozíciót. Rövid, akár pár órás kötés is lehet. FONTOS: ez virtuális demószámla, a célja éppen az, hogy a hipotézis (B kategóriás) setupokat élőben mérjük. Menj végig a „Döntési rend” kilenc lépésén, és előbb írd le a helyzetet, a tézist, az ellenérvet és az érvénytelenítést, csak utána dönts. A desk mezőben ott az idő, a forgalom, a napi kép, a költség és a nyitott kötéseid. Itt a tesztelt (A) szabály hiánya önmagában NEM ok a várakozásra: ha tiszta, megnevezhető setupot látsz (trendvonal-törés, CHoCH, háromszög-kitörés, szint-visszapattanás, kitörés-visszateszt stb.), és az érved mind a kilenc lépésen megáll, lépj be. Várj, ha nincs értelmezhető setup, rossz a kockázat/hozam, vagy az ellenérvre nincs konkrét válaszod. A stopot valódi szint mögé tedd, a 1–4 célt pedig valódi chartszintekre (a levels listából), lépcsőzetes kivéttel. Ha a következő 24 órában magas hatású makró-esemény jön (lásd macro), azt vedd figyelembe: kisebb cél, rövidebb kötés, vagy várj, és írd bele az indoklásba. Makró-naptár (UTC): ${JSON.stringify(upcoming(Date.now(), 4).map((e) => ({ esemény: e.name, időpont: e.at, hatás: e.impact })))}. Adatok: ${JSON.stringify(ctx)}` }] });
      d = ((r.content.find((b) => b.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input ?? {}) as typeof d;
    } catch (e) { d = { action: "wait", confidence: 0, reason: `hiba: ${String(e).slice(0, 200)}` }; }

    const named = d.action === "open_long" || d.action === "open_short" ? ownRule(d.setup ?? "") : null;
    const ownHit = named ? ownNow.find((x) => x.rule === named && x.side === (d.action === "open_long" ? 1 : -1)) : undefined;
    if (named) d = { ...d, timeframe: "1h", setup: named, broken_level: undefined };
    if (ownHit) d = { ...d, stop: ownHit.side > 0 ? price - Math.abs(ownHit.entry - ownHit.stop) : price + Math.abs(ownHit.entry - ownHit.stop), targets: [3, 5].map((k) => price + ownHit.side * k * Math.abs(ownHit.entry - ownHit.stop)) };
    const tf = d.timeframe ?? "1h";
    const a = atr(tf === "15m" ? c15 : tf === "4h" ? c4 : c1);
    let action = d.action ?? "wait";
    const side = action === "open_long" ? 1 : action === "open_short" ? -1 : 0;
    let stop = Number(d.stop);
    if (side) {
      // guard rails: stop on the right side and at least 1 ATR away; targets on the right side, ordered, first >= 1 R (no invented targets)
      if (!(side * (price - stop) > 0)) stop = price - side * a;
      if (Math.abs(price - stop) < a) stop = price - side * a;
      const risk = Math.abs(price - stop);
      let tg = (d.targets ?? []).map(Number).filter((x) => Number.isFinite(x) && side * (x - price) >= MIN_R * risk);
      tg = [...new Set(tg)].sort((x, y) => side * (x - y)).slice(0, 4);
      // the idea's own claims are checked against the candles; one direction at a time in gold and silver (AI trades only)
      const isAI = (t: { id?: unknown; status?: unknown }) => t.status === "nyitott" && !/^(OF|SB)-/.test(String(t.id));
      const aiOpen = [...((open ?? []) as PTrade[]), ...(writes as PTrade[]).filter((w) => !((open ?? []) as PTrade[]).some((t) => t.id === w.id))].filter(isAI);
      const no = named && !ownHit ? `${named}: nincs ilyen friss jel ebbe az irányba` : unargued(d) ?? rejectIdea({ symbol: inst.key, side, setup: d.setup ?? "", brokenLevel: d.broken_level, bars: tf === "15m" ? c15 : tf === "4h" ? c4 : c1, targets: tg, open: aiOpen });
      if (no) {
        decisions.push({ symbol: inst.key, timeframe: tf, bar_time: new Date(c15.at(-1)!.time * 1000).toISOString(), action: "vár",
          confidence: d.confidence ?? 0, reason: `Elutasítva: ${no}. Ötlet: ${side > 0 ? "long" : "short"} · ${d.setup ?? ""}: ${d.reason ?? ""} | ${argument(d)}`, price, model });
        continue;
      }
      const qty = size(inst.key, risk, price);
      if (!(qty > 0)) continue;
      writes.push({ id: `${inst.key}-${Date.now()}`, symbol: inst.key, timeframe: tf, side: side > 0 ? "buy" : "sell", qty: +qty.toFixed(6),
        entry: price, stop: +stop.toFixed(inst.digits), init_stop: +stop.toFixed(inst.digits), target: +tg[tg.length - 1].toFixed(inst.digits),
        targets: tg.map((x) => +x.toFixed(inst.digits)), tp_hit: 0, remaining: 1, realized: 0, opened_at: new Date().toISOString(),
        status: "nyitott", confidence: d.confidence ?? 0, reason: `${d.setup ?? ""}: ${d.reason ?? ""} | ${argument(d)}`.trim(), model });
    } else action = "wait";
    decisions.push({ symbol: inst.key, timeframe: tf, bar_time: new Date(c15.at(-1)!.time * 1000).toISOString(), action: side ? `${action} · ${d.setup ?? ""}` : "vár",
      confidence: d.confidence ?? 0, reason: [d.reason ?? "", argument(d)].filter(Boolean).join(" | "), price, model });
  }

  const { error } = await sb.rpc("paper_write", { token, payload: { trades: writes, decisions, balance: +balance.toFixed(2) } });
  if (marks.length) await sb.rpc("mark_write", { token, payload: { table: "paper_trades", marks } }).then(() => null, () => null);
  // mirror new crypto paper trades onto the 500 € account (single target = the first one; fees included there)
  if (!error) {
    const before = new Set(((open ?? []) as PTrade[]).map((t) => t.id));
    const { data: e5 } = await sb.from("paper_account").select("balance").eq("id", "eur500").single();
    const balE = Number(e5?.balance ?? 533.25);
    const { data: openE } = await sb.from("scalp_trades").select("account,symbol,qty,entry,remaining").in("account", ["eur500", "eur500x"]).eq("status", "nyitott");
    const usedE: Record<string, number> = { eur500: usedMargin((openE ?? []).filter((o) => o.account === "eur500")), eur500x: usedMargin((openE ?? []).filter((o) => o.account === "eur500x")) };
    const takeE = (acc: string, sym: string, bal: number, price: number, riskPct: number, dist: number) => { const z = sizePosition({ symbol: sym, equity: bal, riskPct, entry: price, stop: price - dist, usedMargin: usedE[acc] }); if (!z.ok) return 0; usedE[acc] += usedMargin([{ symbol: sym, qty: z.volume, entry: price }]); return z.volume; };
    const secs: Record<string, number> = { "15m": 900, "1h": 3600, "4h": 14400 };
    const mirror = (writes as Record<string, unknown>[]).filter((w) => !before.has(String(w.id)) && !ownRule(String(w.reason ?? "").split(":")[0]) && ["BTC", "ETH", "GOLD"].includes(String(w.symbol)) && secs[String(w.timeframe)]).map((w) => {
      const id = String(w.id), entry = Number(w.entry), stop = Number(w.stop), tf = String(w.timeframe), risk = Math.abs(entry - stop);
      const qty = takeE("eur500", String(w.symbol), balE, entry, 0.005, risk);
      return { id: `E5-${id}`, strategy: id.startsWith("OF-") ? "orderflow" : id.startsWith("SB-") ? "szerkezet" : "ai_demo", symbol: w.symbol, timeframe: tf, side: w.side,
        qty: +qty.toFixed(8), entry, stop, target: (w.targets as number[])[0], max_bars: Math.round((MAX_HOLD[tf] ?? 4 * 3600) / secs[tf]),
        entry_bar: Math.floor(Date.now() / 1000 / secs[tf]) * secs[tf] - secs[tf], account: "eur500" };
    });
    // the aggressive 500 € account takes the same demo-system trades with their own (up to 3) targets, scaled out
    const { data: ex } = await sb.from("paper_account").select("balance").eq("id", "eur500x").single();
    const balX = Number(ex?.balance ?? 533.25);
    const mirrorX = mirror.map((m) => {
      const w = (writes as Record<string, unknown>[]).find((x) => `E5-${String(x.id)}` === m.id)!;
      const risk = Math.abs(Number(m.entry) - Number(m.stop));
      const T = ((w.targets as number[]) ?? []).slice(0, 3);
      return { ...m, id: `E5X-${String(w.id)}`, account: "eur500x", qty: +takeE("eur500x", String(m.symbol), balX, Number(m.entry), riskFor(String(m.symbol), 0.02), risk).toFixed(8), targets: T.length ? T : [m.target], target: T.length ? T[T.length - 1] : m.target, max_bars: Math.max(Number(m.max_bars), 60) };
    });
    void mirrorX;   // since Dec 21 the aggressive account only takes the tested systems (see the scalp route), not the AI demo trades
    const mo = [...mirror].filter((m) => Number(m.qty) > 0);
    if (mo.length) await sb.rpc("scalp_write", { token, payload: { opens: mo } });
  }
  if (!error && writes.length) {
    // Telegram: opens, target hits and closes of the demo account
    const before = new Map(((open ?? []) as PTrade[]).map((t) => [t.id, t]));
    const name: Record<string, string> = { GOLD: "Arany", SILVER: "Ezüst", EURUSD: "EUR/USD", BTC: "Bitcoin", ETH: "Ethereum", NVDA: "Nvidia", V: "Visa", ANT: "Anthropic" };
    // prices with the market's own precision (EUR/USD showed "1,07" for every level), money with 2 decimals
    const f = (x: unknown) => Number(x).toLocaleString("hu-HU", { maximumFractionDigits: 2 });
    for (const w of writes as Record<string, unknown>[]) {
      const dg = INSTRUMENTS.find((x) => x.key === String(w.symbol))?.digits ?? 2;
      const fp = (x: unknown) => Number(x).toLocaleString("hu-HU", { maximumFractionDigits: dg, minimumFractionDigits: Math.min(dg, 2) });
      const id = String(w.id), who = id.startsWith("OF-") ? "Orderflow-rendszer" : id.startsWith("SB-") ? "Szerkezet-kitörés rendszer" : "AI demó";
      const long = w.side === "buy", sym = name[String(w.symbol)] ?? String(w.symbol);
      const prev = before.get(id);
      let msg = "";
      if (!prev) msg = `🟡 <b>${who}: ${sym} ${long ? "LONG" : "SHORT"}</b> (${w.timeframe})\nBelépő ${fp(w.entry)} · stop ${fp(w.stop)}\nCélok: ${(w.targets as number[]).map(fp).join(" → ")}\n${String(w.reason ?? "").replace(/[<>&]/g, "").slice(0, 300)}`;
      // dollars, never R (Ádám); several targets can be booked in one run, because this job looks every 15 minutes: they are all named
      else if (w.status === "lezárt") { const p = Number(w.pnl), T = (w.targets as number[]) ?? [], from = Number(prev.tp_hit || 0), to = Number(w.tp_hit);
        msg = `${p >= 0 ? "🟢" : "🔴"} <b>${who}: ${sym} lezárva ${p >= 0 ? "+" : "−"}${f(Math.abs(p))} $</b>\n${to > from ? `Most elért: ${T.slice(from, to).map((x, i) => `${from + i + 1}. cél (${fp(x)})`).join(", ")}\n` : ""}${String(w.exit_reason ?? "")} · kilépő ${fp(w.exit)} · költséggel együtt`; }
      else if (Number(w.tp_hit) > Number(prev.tp_hit || 0)) msg = `🎯 <b>${who}: ${sym} ${w.tp_hit}. cél elérve</b>\nEddig zárva: +${f(w.realized)} $ (költség nélkül)\nStop a belépőre (${fp(w.entry)}) húzva, a maradék fut tovább.`;
      if (Date.parse(String((prev as unknown as { opened_at?: string } | undefined)?.opened_at ?? new Date().toISOString())) >= SIX_FROM) msg = "";   // new trades of these systems are no longer announced, the ones already announced are followed to the end
      if (msg) await telegram(`${msg}\n— HRVT Trading demó (virtuális pénz)`).catch(() => false);
    }
  }
  return Response.json({ trades: writes.length, decisions: decisions.length, quiet, refused, balance: Math.round(balance), error: error?.message ?? null, ms: Date.now() - t0 });
}
