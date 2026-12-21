// Signal watcher: runs every 15 min (Supabase pg_cron -> this URL). Finds new closed-bar signals with the
// deterministic detector, asks the AI to review each new one, logs everything, and scores old signals.
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { KB } from "@/lib/kb";
import { SUPABASE_KEY, SUPABASE_URL, type Signal } from "@/lib/supabase";
import { INSTRUMENTS, type Bar, type TF } from "@/lib/market";
import { detect, ibsSignals } from "@/lib/patterns";
import { history, runBacktest, type Rule } from "@/lib/backtest";

export const runtime = "nodejs";
export const maxDuration = 60;
export const preferredRegion = "fra1";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const RULE: Record<string, Rule> = { Trendvonal: "trendline", CHoCH: "choch", "Háromszög": "triangle" };
const FRESH_BARS = 2; // only signals on the last 2 closed bars count as "new"

function atr(b: Bar[], i: number, n = 14) {
  let s = 0;
  for (let k = i - n + 1; k <= i; k++) { const pc = b[k - 1].close; s += Math.max(b[k].high - b[k].low, Math.abs(b[k].high - pc), Math.abs(b[k].low - pc)); }
  return s / n;
}

type Cand = { symbol: string; tf: TF; pattern: string; side: 1 | -1; t: number; bars: Bar[]; entry: number; stop: number; target: number | null; tested: boolean; rule: Rule };

async function candidates(lookback: number): Promise<{ list: Cand[]; bars: Record<string, Bar[]> }> {
  const list: Cand[] = [];
  const cache: Record<string, Bar[]> = {};
  const d = new Date(), wd = d.getUTCDay(), hr = d.getUTCHours();
  const goldClosed = wd === 6 || (wd === 0 && hr < 22) || (wd === 5 && hr >= 22);
  for (const inst of INSTRUMENTS) {
    if (["GOLD", "SILVER", "EURUSD"].includes(inst.key) && goldClosed) continue; // gold market closed at the weekend
    // 4h structural patterns (hypothesis level: positive on gold, not yet significant)
    let b4: Bar[];
    try { b4 = (await history(inst.binance, "4h", 400)).slice(0, -1); } catch { continue; }   // drop the forming bar; skip a market whose data fails
    cache[`${inst.key}:4h`] = b4;
    const det = detect(b4);
    for (const s of det.sigs) {
      if (!(s.pattern in RULE) || s.t < b4.length - lookback) continue;
      const a = atr(b4, s.t);
      const sw = det.swings.filter((x) => x.i < s.t && x.type === (s.side > 0 ? "L" : "H")).pop();
      let stop = sw ? sw.value : s.price - s.side * a;
      if (s.side > 0) stop = Math.min(stop, s.price - a); else stop = Math.max(stop, s.price + a);
      const risk = Math.abs(s.price - stop);
      list.push({ symbol: inst.key, tf: "4h", pattern: s.pattern, side: s.side, t: s.t, bars: b4, entry: s.price, stop, target: s.price + s.side * 2 * risk, tested: false, rule: RULE[s.pattern] });
    }
    // daily IBS (tested rule; passed on gold, failed on BTC/ETH -> only gold counts as tested)
    const bd = (await history(inst.binance, "1d", 260).catch(() => [] as Bar[])).slice(0, -1);
    if (bd.length < 30) continue;
    cache[`${inst.key}:1d`] = bd;
    const last = bd[bd.length - 1];
    const ib = ibsSignals(bd).out.at(-1);
    if (ib && ib.kind === "buy" && ib.time === last.time) {
      const a = atr(bd, bd.length - 1);
      list.push({ symbol: inst.key, tf: "1d", pattern: "IBS", side: 1, t: bd.length - 1, bars: bd, entry: last.close, stop: last.close - 4 * a, target: null, tested: inst.key === "GOLD", rule: "ibs" });
    }
  }
  return { list, bars: cache };
}

async function review(c: Cand, stats: unknown) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { decision: "nincs AI", confidence: 0, reason: "Nincs API-kulcs.", model: null };
  const model = process.env.ANTHROPIC_REVIEW_MODEL || process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const client = new Anthropic({ apiKey: key });
  const candles = c.bars.slice(-80).map((b) => [b.time, b.open, b.high, b.low, b.close]);
  const prompt = `Új gépi jelzés érkezett. Döntsd el profi kereskedőként, hogy érdemes-e megkötni.
Jelzés: ${c.pattern} · ${c.symbol} · ${c.tf} · ${c.side > 0 ? "VÉTEL" : "ELADÁS"} · belépő ${c.entry} · stop ${c.stop.toFixed(2)} · cél ${c.target ? c.target.toFixed(2) : "IBS > 0,50 kiszállás"}
Kategória: ${c.tested ? "tesztelt szabály" : "hipotézis / teszteletlen"}
Gyors visszateszt ugyanerre a szabályra ezen a piacon: ${JSON.stringify(stats)}
Utolsó 80 gyertya [idő, nyitó, csúcs, mélypont, záró]: ${JSON.stringify(candles)}

Válaszolj KIZÁRÓLAG egy JSON-objektummal, más szöveg nélkül:
{"decision":"vétel"|"eladás"|"kihagy","confidence":0-100,"reason":"2-3 mondat magyarul: miért, mi a kockázat, mi érvényteleníti"}`;
  const tool: Anthropic.Tool = { name: "decide", description: "Record the trade decision.", input_schema: { type: "object", properties: {
    decision: { type: "string", enum: ["vétel", "eladás", "kihagy"] }, confidence: { type: "integer", minimum: 0, maximum: 100 },
    reason: { type: "string", description: "2-3 mondat magyarul: miért, mi a kockázat, mi érvényteleníti." } }, required: ["decision", "confidence", "reason"] } };
  try {
    const r = await client.messages.create({ model, max_tokens: 1200, system: KB, tools: [tool], tool_choice: { type: "tool", name: "decide" },
      messages: [{ role: "user", content: prompt.replace(/Válaszolj KIZÁRÓLAG[\s\S]*$/, "A döntést a decide eszközzel rögzítsd.") }] });
    const u = r.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const j = (u?.input ?? {}) as { decision?: string; confidence?: number; reason?: string };
    return { decision: j.decision ?? "kihagy", confidence: Number(j.confidence) || 0, reason: j.reason ?? "", model };
  } catch (e) {
    return { decision: "hiba", confidence: 0, reason: String(e).slice(0, 300), model };
  }
}

// Score open signals: which came first, stop or target (IBS: stop or IBS > 0.5 close).
async function score(token: string, bars: Record<string, Bar[]>) {
  const { data } = await sb.from("signals").select("*").eq("status", "nyitott").not("dedupe", "is", null).limit(50);
  let closed = 0;
  for (const s of (data ?? []) as (Signal & { timeframe: string; pattern: string })[]) {
    const b = bars[`${s.symbol}:${s.timeframe}`];
    if (!b || s.entry == null || s.stop == null) continue;
    const t0 = Math.floor(new Date(s.ts).getTime() / 1000);
    const after = b.filter((x) => x.time > t0);
    const side = s.side === "buy" ? 1 : -1;
    const risk = Math.abs(s.entry - s.stop);
    let outcome: string | null = null, r = 0;
    for (const x of after) {
      if (side > 0 ? x.low <= s.stop : x.high >= s.stop) { outcome = "stop"; r = -1; break; }
      if (s.target != null && (side > 0 ? x.high >= s.target : x.low <= s.target)) { outcome = "cél"; r = Math.abs(s.target - s.entry) / risk; break; }
      if (s.target == null) { const ibs = x.high !== x.low ? (x.close - x.low) / (x.high - x.low) : 0.5; if (ibs > 0.5) { outcome = "IBS kiszállás"; r = (side * (x.close - s.entry)) / risk; break; } }
    }
    if (!outcome && after.length >= 60) { const x = after[59]; outcome = "időkorlát"; r = (side * (x.close - s.entry)) / risk; }
    if (outcome) { await sb.rpc("close_signal", { token, sid: s.id, outcome, r: +r.toFixed(3) }); closed++; }
  }
  return closed;
}

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "";
  const given = req.headers.get("x-scan-token") || new URL(req.url).searchParams.get("token");
  if (!token || given !== token) return new Response("unauthorized", { status: 401 });
  const started = Date.now();
  const lookback = Math.min(Math.max(Number(new URL(req.url).searchParams.get("lookback")) || FRESH_BARS, 1), 60);
  const { list, bars } = await candidates(lookback);
  let added = 0;
  const btCache: Record<string, unknown> = {};
  for (const c of list) {
    if (Date.now() - started > 50000) break; // stay inside the function time limit; the rest comes next run
    const dedupe = `${c.symbol}:${c.tf}:${c.pattern}:${c.side}:${c.bars[c.t].time}`;
    const { data: exists } = await sb.from("signals").select("id").eq("dedupe", dedupe).maybeSingle();
    if (exists) continue;
    let stats: unknown = btCache[`${c.symbol}:${c.tf}:${c.rule}`] ?? null;
    if (!stats) try {
      const inst = INSTRUMENTS.find((i) => i.key === c.symbol)!;
      const hb = await history(inst.binance, c.tf, 2000);
      const bt = runBacktest(hb, c.rule);
      stats = { trades: bt.trades, mean_r: bt.mean_r, win_rate: bt.win_rate, random_entry_mean_r: bt.random_entry_mean_r, p_vs_random: bt.p_vs_random, first_half: bt.first_half_mean_r, second_half: bt.second_half_mean_r };
      btCache[`${c.symbol}:${c.tf}:${c.rule}`] = stats;
    } catch { stats = null; }
    const ai = await review(c, stats);
    const { error } = await sb.rpc("ingest_signal", { token, payload: {
      ts: new Date((c.bars[c.t].time + (c.tf === "4h" ? 14400 : 86400)) * 1000).toISOString(),
      origin: c.tested ? "rule" : "pattern", source_name: `${c.pattern} · ${c.tf}`, symbol: c.symbol, side: c.side > 0 ? "buy" : "sell",
      entry: +c.entry.toFixed(2), stop: +c.stop.toFixed(2), target: c.target ? +c.target.toFixed(2) : "", tested: c.tested,
      note: ai.reason, dedupe, timeframe: c.tf, pattern: c.pattern, ai_decision: ai.decision, ai_confidence: ai.confidence, ai_reason: ai.reason, ai_model: ai.model, backtest: stats,
    } });
    if (!error) added++;
  }
  const closed = await score(token, bars);
  await sb.rpc("scan_heartbeat", { token, info: { candidates: list.length, added, closed, ms: Date.now() - started } });
  return Response.json({ candidates: list.length, added, closed, ms: Date.now() - started });
}
