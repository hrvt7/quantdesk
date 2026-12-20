// AI paper trader: every 15 min (pg_cron) it manages open paper trades on a virtual 100,000 account and lets the
// analyst decide, per instrument, whether to open a trade on 15m / 1h / 4h. Everything is logged so we can see
// later which setup and timeframe actually worked. Paper only: no broker, no orders.
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { KB } from "@/lib/kb";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { INSTRUMENTS, type Bar } from "@/lib/market";
import { detect, sma } from "@/lib/patterns";
import { history } from "@/lib/backtest";

export const runtime = "nodejs";
export const maxDuration = 60;
export const preferredRegion = "fra1";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const RISK = 0.005;                 // 0.5 % of equity per trade
const MAX_HOLD: Record<string, number> = { "15m": 16 * 900, "1h": 48 * 3600, "4h": 30 * 14400 }; // time exit in seconds

type PTrade = { id: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number; opened_at: string; status: string };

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

const TOOL: Anthropic.Tool = {
  name: "trade_decision",
  description: "Decide for this instrument right now. open_long / open_short only with a concrete, rule-based reason; otherwise wait.",
  input_schema: { type: "object", properties: {
    action: { type: "string", enum: ["open_long", "open_short", "wait"] },
    timeframe: { type: "string", enum: ["15m", "1h", "4h"], description: "The timeframe whose setup you trade (sets the time exit)." },
    setup: { type: "string", description: "Short name of the setup, e.g. 'IBS-visszafordulás', 'trendvonal-törés', 'CHoCH', 'előző napi csúcs kitörés', 'tartomány-visszapattanás'. Used to measure which setup works." },
    stop: { type: "number", description: "Stop price. At least 1 ATR of the chosen timeframe from the current price." },
    target: { type: "number", description: "Target price. At least 1.5 R." },
    confidence: { type: "integer", minimum: 0, maximum: 100 },
    reason: { type: "string", description: "2 mondat magyarul." } },
    required: ["action", "confidence", "reason"] },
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
  const writes: Record<string, unknown>[] = [];
  const decisions: Record<string, unknown>[] = [];
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_TRADER_MODEL || process.env.ANTHROPIC_REVIEW_MODEL || "claude-haiku-5-5";
  const client = key ? new Anthropic({ apiKey: key }) : null;

  for (const inst of INSTRUMENTS) {
    if (inst.key === "GOLD" && goldClosed()) continue;
    if (Date.now() - t0 > 45000) break;
    const [m15, h1, h4] = await Promise.all([history(inst.binance, "15m", 300), history(inst.binance, "1h", 300), history(inst.binance, "4h", 260)]);
    const c15 = m15.slice(0, -1), c1 = h1.slice(0, -1), c4 = h4.slice(0, -1);
    const price = m15.at(-1)!.close;

    // 1) manage open paper trades with the 15m bars since entry
    for (const t of (open ?? []) as PTrade[]) {
      if (t.symbol !== inst.key) continue;
      const since = Math.floor(new Date(t.opened_at).getTime() / 1000);
      const side = t.side === "buy" ? 1 : -1;
      let exit: number | null = null, why = "";
      for (const b of c15.filter((x) => x.time >= since)) {
        if (side > 0 ? b.low <= t.stop : b.high >= t.stop) { exit = t.stop; why = "stop"; break; }
        if (side > 0 ? b.high >= t.target : b.low <= t.target) { exit = t.target; why = "cél"; break; }
      }
      if (exit === null && Date.now() / 1000 - since > MAX_HOLD[t.timeframe]) { exit = price; why = "időkorlát"; }
      if (exit !== null) {
        const pnl = side * (exit - t.entry) * t.qty;
        const r = (side * (exit - t.entry)) / Math.abs(t.entry - t.stop);
        balance += pnl;
        writes.push({ ...t, closed_at: new Date().toISOString(), exit, pnl: +pnl.toFixed(2), r: +r.toFixed(3), status: "lezárt", exit_reason: why });
        t.status = "lezárt";
      }
    }
    if (((open ?? []) as PTrade[]).some((t) => t.symbol === inst.key && t.status === "nyitott")) continue; // one trade per instrument
    if (!client) continue;

    // 2) ask the analyst
    const ctx = { instrument: inst.key, feed: inst.sub, price, now: new Date().toISOString(), account_equity: Math.round(balance),
      tf15m: summary(c15, 60, inst.digits), tf1h: summary(c1, 48, inst.digits), tf4h: summary(c4, 30, inst.digits) };
    let d: { action?: string; timeframe?: string; setup?: string; stop?: number; target?: number; confidence?: number; reason?: string } = {};
    try {
      const r = await client.messages.create({ model, max_tokens: 900, system: KB, tools: [TOOL], tool_choice: { type: "tool", name: "trade_decision" },
        messages: [{ role: "user", content: `Demószámlán kereskedsz (virtuális pénz), a cél kideríteni, melyik setup és idősík működik. Nézd meg a 15 perces, 1 órás és 4 órás adatokat, és döntsd el, nyitsz-e most pozíciót. Rövid, akár pár órás kötés is lehet. Legyél szelektív, de ha tiszta, szabály szerinti setupot látsz, lépj be. Adatok: ${JSON.stringify(ctx)}` }] });
      d = ((r.content.find((b) => b.type === "tool_use") as Anthropic.ToolUseBlock | undefined)?.input ?? {}) as typeof d;
    } catch (e) { d = { action: "wait", confidence: 0, reason: `hiba: ${String(e).slice(0, 200)}` }; }

    const tf = d.timeframe ?? "1h";
    const a = atr(tf === "15m" ? c15 : tf === "4h" ? c4 : c1);
    let action = d.action ?? "wait";
    const side = action === "open_long" ? 1 : action === "open_short" ? -1 : 0;
    let stop = Number(d.stop), target = Number(d.target);
    if (side) {
      // guard rails: stop on the right side and at least 1 ATR away, target at least 1.5 R
      if (!(side * (price - stop) > 0)) stop = price - side * a;
      if (Math.abs(price - stop) < a) stop = price - side * a;
      const risk = Math.abs(price - stop);
      if (!(side * (target - price) >= 1.5 * risk)) target = price + side * 2 * risk;
      const qty = (balance * RISK) / risk;
      writes.push({ id: `${inst.key}-${Date.now()}`, symbol: inst.key, timeframe: tf, side: side > 0 ? "buy" : "sell", qty: +qty.toFixed(6),
        entry: price, stop: +stop.toFixed(inst.digits), target: +target.toFixed(inst.digits), opened_at: new Date().toISOString(),
        status: "nyitott", confidence: d.confidence ?? 0, reason: `${d.setup ?? ""}: ${d.reason ?? ""}`.trim(), model });
    } else action = "wait";
    decisions.push({ symbol: inst.key, timeframe: tf, bar_time: new Date(c15.at(-1)!.time * 1000).toISOString(), action: side ? `${action} · ${d.setup ?? ""}` : "vár",
      confidence: d.confidence ?? 0, reason: d.reason ?? "", price, model });
  }

  const { error } = await sb.rpc("paper_write", { token, payload: { trades: writes, decisions, balance: +balance.toFixed(2) } });
  return Response.json({ trades: writes.length, decisions: decisions.length, balance: Math.round(balance), error: error?.message ?? null, ms: Date.now() - t0 });
}
