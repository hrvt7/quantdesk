import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { KB } from "@/lib/kb";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { history, runBacktest, type Rule } from "@/lib/backtest";
import { INSTRUMENTS, type TF } from "@/lib/market";
import { addAlert } from "@/lib/alerts";
import { upcoming } from "@/lib/macro";

export const runtime = "nodejs";
export const maxDuration = 120;
export const preferredRegion = "fra1";

const TOOLS: Anthropic.Tool[] = [
  {
    name: "set_chart",
    description: "Switch one chart window to an instrument and timeframe.",
    input_schema: { type: "object", properties: {
      window: { type: "integer", minimum: 0, maximum: 3, description: "Window index (0 = main)." },
      instrument: { type: "string", enum: ["GOLD", "SILVER", "EURUSD", "BTC", "ETH", "NVDA", "V", "ANT"] },
      timeframe: { type: "string", enum: ["15m", "1h", "4h", "1d"] } }, required: ["window", "instrument", "timeframe"] },
  },
  {
    name: "set_layout",
    description: "Show 1 or 4 chart windows.",
    input_schema: { type: "object", properties: { windows: { type: "integer", enum: [1, 4] } }, required: ["windows"] },
  },
  {
    name: "draw_line",
    description: "Draw a straight line (trendline, channel edge) between two points on one window. Times are unix seconds of candles in the context.",
    input_schema: { type: "object", properties: {
      window: { type: "integer", minimum: 0, maximum: 3 }, t1: { type: "integer" }, p1: { type: "number" }, t2: { type: "integer" }, p2: { type: "number" },
      label: { type: "string" }, color: { type: "string", enum: ["gold", "green", "red", "blue", "white"] } }, required: ["window", "t1", "p1", "t2", "p2", "label"] },
  },
  {
    name: "draw_level",
    description: "Draw a horizontal price level (support, resistance, entry, stop, target) on one window.",
    input_schema: { type: "object", properties: {
      window: { type: "integer", minimum: 0, maximum: 3 }, price: { type: "number" }, label: { type: "string" },
      color: { type: "string", enum: ["gold", "green", "red", "blue", "white"] } }, required: ["window", "price", "label"] },
  },
  {
    name: "clear_drawings",
    description: "Remove your own drawings from one window.",
    input_schema: { type: "object", properties: { window: { type: "integer", minimum: 0, maximum: 3 } }, required: ["window"] },
  },
  {
    name: "run_backtest",
    description: "Run a quick backtest of one rule on up to ~3000 candles of live-feed history (rule trades vs. random entries with the same count/direction, ATR stop, R target, costs). Use it to check an idea before calling a signal. Not preregistered: screening only.",
    input_schema: { type: "object", properties: {
      instrument: { type: "string", enum: ["GOLD", "SILVER", "EURUSD", "BTC", "ETH"] }, timeframe: { type: "string", enum: ["15m", "1h", "4h", "1d"] },
      rule: { type: "string", enum: ["ibs", "trendline", "choch", "bos", "triangle", "prevday_breakout", "absorption"] },
      bars: { type: "integer", minimum: 300, maximum: 3000 }, stop_atr: { type: "number" }, rr: { type: "number" } }, required: ["instrument", "timeframe", "rule"] },
  },
  {
    name: "post_signal",
    description: "Post a trade idea card to the signal feed. tested=true ONLY when it comes from a rule that passed the preregistered test (IBS on approved markets, 200-day hedge). Never places an order.",
    input_schema: { type: "object", properties: {
      instrument: { type: "string", enum: ["GOLD", "SILVER", "EURUSD", "BTC", "ETH"] }, side: { type: "string", enum: ["buy", "sell"] },
      entry: { type: "number" }, stop: { type: "number" }, target: { type: "number" },
      category: { type: "string", enum: ["tesztelt", "hipotézis", "vélemény"] }, reason: { type: "string" } },
      required: ["instrument", "side", "entry", "stop", "target", "category", "reason"] },
  },
  {
    name: "add_alert",
    description: "Set a price alert: when the instrument touches this price, the user gets a Telegram message. Use for key levels the user wants to watch (or you suggest and the user agrees). Direction is decided automatically from the current price.",
    input_schema: { type: "object", properties: {
      instrument: { type: "string", enum: ["GOLD", "SILVER", "EURUSD", "BTC", "ETH", "NVDA", "V", "ANT"] }, price: { type: "number" },
      note: { type: "string", description: "Short Hungarian note shown in the Telegram message, e.g. why the level matters." } },
      required: ["instrument", "price"] },
  },
];

async function snapshot() {
  try {
    const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const [sys, sig, pos, hb, al] = await Promise.all([
      sb.from("systems").select("name,state,basis,cadence,note").order("sort"),
      sb.from("signals").select("ts,origin,source_name,symbol,side,entry,stop,target,status,tested").order("ts", { ascending: false }).limit(15),
      sb.from("positions").select("account,system_id,symbol,side,volume,entry,sl,tp,pnl").limit(30),
      sb.from("heartbeat").select("*"),
      sb.from("alerts").select("id,symbol,price,direction,note,status,triggered_at").order("created_at", { ascending: false }).limit(20),
    ]);
    // the demo accounts: balances, open trades and the closed record per strategy (so the analyst sees what the dashboard shows)
    const [acc, st, pt] = await Promise.all([
      sb.from("paper_account").select("id,balance,start_balance").in("id", ["ai", "scalp", "eur500", "eur500x"]),
      sb.from("scalp_trades").select("account,strategy,symbol,timeframe,side,entry,stop,target,targets,tp_hit,qty,pnl,r,status,exit_reason,opened_at,closed_at").in("account", ["lab", "eur500", "eur500x"]).order("opened_at", { ascending: false }).limit(400),
      sb.from("paper_trades").select("symbol,timeframe,side,entry,stop,targets,tp_hit,qty,pnl,r,status,exit_reason,opened_at,closed_at,reason").order("opened_at", { ascending: false }).limit(40),
    ]);
    const rows = st.data ?? [];
    const perStrategy: Record<string, { n: number; wins: number; net_usd: number; avg_r: number }> = {};
    rows.filter((t) => t.status === "lezárt").forEach((t) => { const k = `${t.account}:${t.strategy}:${t.timeframe}`; const o = (perStrategy[k] ??= { n: 0, wins: 0, net_usd: 0, avg_r: 0 }); o.n++; if (Number(t.pnl) > 0) o.wins++; o.net_usd += Number(t.pnl); o.avg_r += (Number(t.r) - o.avg_r) / o.n; });
    const accounts = { note: "ai = 100 000 $ AI-demó (paper_trades); scalp = stratégia-labor 100 000 $ (account lab); eur500 = 500 € számla 0,5% kockázat; eur500x = 500 € agresszív (arany 2%, kripto max 0,5%, 3 lépcsős cél). Egyenleg USD-ben, csak lezárt kötésekkel; költségek: IC Markets spread/jutalék/éjszakai díj.", balances: acc.data,
      open_trades: rows.filter((t) => t.status === "nyitott"), last_closed: rows.filter((t) => t.status === "lezárt").slice(0, 25), closed_by_strategy: perStrategy, ai_demo_trades: pt.data };
    return JSON.stringify({ accounts, systems: sys.data, recent_signals: sig.data, open_positions: pos.data, heartbeat: hb.data, price_alerts: al.data, macro_calendar_utc: upcoming(Date.now(), 8) });
  } catch {
    return "{}";
  }
}

export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return Response.json({ text: "Az elemző még nincs bekapcsolva: hiányzik az ANTHROPIC_API_KEY a Vercel-projekt beállításaiból. Ha beírod, azonnal működik.", actions: [] }, { status: 200 });
  }
  const body = (await req.json()) as { messages: { role: "user" | "assistant"; content: string }[]; context: unknown };
  const client = new Anthropic({ apiKey: key });
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const system = `${KB}\n\n# Élő állapot (Supabase)\n${await snapshot()}\n\n# Nyitott ablakok (böngészőből, most)\n${JSON.stringify(body.context).slice(0, 60000)}\n\nMost: ${new Date().toISOString()}`;

  const msgs: Anthropic.MessageParam[] = body.messages.slice(-16).map((m) => ({ role: m.role, content: m.content }));
  const actions: { name: string; input: unknown }[] = [];
  let text = "";
  for (let step = 0; step < 8; step++) {
    const r = await client.messages.create({ model, max_tokens: 2000, system, tools: TOOLS, messages: msgs });
    const uses = r.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    text += r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n");
    if (!uses.length || r.stop_reason !== "tool_use") break;
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const u of uses) {
      if (u.name === "run_backtest") {
        const a = u.input as { instrument: string; timeframe: TF; rule: Rule; bars?: number; stop_atr?: number; rr?: number };
        try {
          const inst = INSTRUMENTS.find((i) => i.key === a.instrument) ?? INSTRUMENTS[0];
          const bars = await history(inst.binance, a.timeframe, Math.min(a.bars ?? 2000, 3000));
          const res = runBacktest(bars, a.rule, { stopAtr: a.stop_atr, rr: a.rr });
          actions.push({ name: "backtest_result", input: { ...a, ...res } });
          results.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(res) });
        } catch (e) {
          results.push({ type: "tool_result", tool_use_id: u.id, content: `hiba: ${String(e)}`, is_error: true });
        }
      } else if (u.name === "add_alert") {
        const a = u.input as { instrument: string; price: number; note?: string };
        try {
          const res = await addAlert(a.instrument, Number(a.price), String(a.note ?? "").slice(0, 200), "AI elemző");
          actions.push({ name: "alert_added", input: res });
          results.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(res) });
        } catch (e) {
          results.push({ type: "tool_result", tool_use_id: u.id, content: `hiba: ${String(e)}`, is_error: true });
        }
      } else {
        actions.push({ name: u.name, input: u.input });
        results.push({ type: "tool_result", tool_use_id: u.id, content: "kész, megjelent a felületen" });
      }
    }
    msgs.push({ role: "assistant", content: r.content });
    msgs.push({ role: "user", content: results });
  }
  return Response.json({ text: text.trim(), actions });
}
