// The line about losing streaks under a signal, with the run the rule stands at in the lab (lib/sorozat.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import { luckLine, runNow, winOf } from "@/lib/sorozat";
export async function luckOf(sb: SupabaseClient, rule: string, m: string, tf: string, night = false): Promise<string> {
  const w = winOf(rule, m, tf, night); if (w === null) return "";
  const { data } = await sb.from("scalp_trades").select("r").eq("account", "lab").eq("symbol", m).eq("strategy", rule).eq("timeframe", tf).not("closed_at", "is", null).not("r", "is", null).order("closed_at", { ascending: false }).limit(60);
  return luckLine(w, runNow(((data ?? []) as { r: number | string }[]).map((x) => Number(x.r))));
}
