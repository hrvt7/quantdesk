// Reads the candles and the account, and says what the AI trader is waiting for on gold. Used by the page (app/api/elo/next) and by the channel posts.
import { createClient } from "@supabase/supabase-js";
import { fourTrends } from "../earlyrange";
import { marketOpen } from "../hours";
import { loadBars, type Bar, type TF } from "../market";
import { SUPABASE_KEY, SUPABASE_URL } from "../supabase";
import type { NextView } from "./near";
import { goldTriggers, nextView } from "./next";
import { AI2K, ai2kStopped } from "../ai2k";
import { SHOW_ID, SHOW_RULES, dayStopped } from "./show";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }), OKX = "OKX:XAU-USDT-SWAP";
const day = (t: number | string) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Vienna" });
export async function goldNext(now = Date.now() / 1000, acc = SHOW_ID): Promise<NextView> {
  const shut = (b: Bar[], sec: number) => b.filter((x) => x.time + sec <= now);
  const { data, error } = await sb.from("scalp_trades").select("account,strategy,symbol,timeframe,closed_at,r,pnl").in("account", [acc, "lab"]).in("strategy", SHOW_RULES.map((r) => r.strategy)).eq("symbol", "GOLD").or(`closed_at.is.null,closed_at.gte.${new Date(Date.now() - (acc === AI2K ? 8 * 24 : 26) * 3600e3).toISOString()}`).order("closed_at");
  if (error) throw error;
  const mine = data.filter((x) => x.account === acc), bal = acc === AI2K ? Number((await sb.from("paper_account").select("balance").eq("id", acc).single()).data?.balance ?? 0) : 0, stopped = acc === AI2K ? !!ai2kStopped(mine.filter((x) => x.closed_at).map((x) => ({ closed_at: x.closed_at, pnl: Number(x.pnl) })), bal, now * 1000) : dayStopped(mine.filter((x) => x.closed_at && day(x.closed_at) === day(Date.now())).map((x) => Number(x.r)));
  // a rule that still has its last trade open in the lab gives no new signal
  const facts = (k: string) => ({ held: mine.some((x) => x.symbol === k && !x.closed_at), stopped, busy: data.filter((x) => x.account === "lab" && x.symbol === k && !x.closed_at && SHOW_RULES.some((r) => r.strategy === x.strategy && r.symbol === k && r.tf === x.timeframe)).map((x) => String(x.strategy)) });
  const gold = async () => { if (!marketOpen("GOLD", now)) return []; const [a, h, h4, d] = await Promise.all([loadBars(OKX, "15m", 300), loadBars(OKX, "1h", 600), loadBars(OKX, "4h" as TF, 500), loadBars(OKX, "1Dutc" as TF, 300)]); return goldTriggers(shut(a, 900), shut(h, 3600).slice(-299), fourTrends(h, h4, d, (Math.floor(now / 900) + 1) * 900), now); };
  const late: NextView = { list: [], note: "Prices are late. I read the levels again in a moment." }, g = await gold().then((x) => nextView("GOLD", x, facts("GOLD"), now), () => late);
  return g;
}
