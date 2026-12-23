// The levels the AI trader of the public account is waiting for, from the same candles that the rules are traded on. Shared for 15 seconds.
import { createClient } from "@supabase/supabase-js";
import { fourTrends } from "@/lib/earlyrange";
import type { NextView } from "@/lib/elo/near";
import { nextView, goldTriggers } from "@/lib/elo/next";
import { SHOW_ID, SHOW_RULES, dayStopped } from "@/lib/elo/show";
import { marketOpen } from "@/lib/hours";
import { loadBars, type Bar, type TF } from "@/lib/market";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }), OKX = "OKX:XAU-USDT-SWAP";
const day = (t: number | string) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Vienna" });

export async function GET() {
  const now = Date.now() / 1000, shut = (b: Bar[], sec: number) => b.filter((x) => x.time + sec <= now);
  try {
    const { data, error } = await sb.from("scalp_trades").select("account,strategy,symbol,timeframe,closed_at,r").in("account", [SHOW_ID, "lab"]).in("strategy", SHOW_RULES.map((r) => r.strategy)).eq("symbol", "GOLD").or(`closed_at.is.null,closed_at.gte.${new Date(Date.now() - 26 * 3600e3).toISOString()}`).order("closed_at");
    if (error) throw error;
    const mine = data.filter((x) => x.account === SHOW_ID), stopped = dayStopped(mine.filter((x) => x.closed_at && day(x.closed_at) === day(Date.now())).map((x) => Number(x.r)));
    // a rule that still has its last trade open in the lab gives no new signal
    const facts = (k: string) => ({ held: mine.some((x) => x.symbol === k && !x.closed_at), stopped, busy: data.filter((x) => x.account === "lab" && x.symbol === k && !x.closed_at && SHOW_RULES.some((r) => r.strategy === x.strategy && r.symbol === k && r.tf === x.timeframe)).map((x) => String(x.strategy)) });
    const gold = async () => { if (!marketOpen("GOLD", now)) return []; const [a, h, h4, d] = await Promise.all([loadBars(OKX, "15m", 300), loadBars(OKX, "1h", 600), loadBars(OKX, "4h" as TF, 500), loadBars(OKX, "1Dutc" as TF, 300)]); return goldTriggers(shut(a, 900), shut(h, 3600).slice(-299), fourTrends(h, h4, d, (Math.floor(now / 900) + 1) * 900), now); };
    const late: NextView = { list: [], note: "Prices are late. I read the levels again in a moment." }, g = await gold().then((x) => nextView("GOLD", x, facts("GOLD"), now), () => late);
    const body: Record<string, NextView> = { GOLD: g };
    return Response.json(body, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } });
  } catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
}
