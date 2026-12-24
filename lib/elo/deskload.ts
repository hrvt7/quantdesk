// Reads what the shadow desk needs. Every failure means "no quote", never an exception: nothing that trades may depend on it.
import type { SupabaseClient } from "@supabase/supabase-js";
import { spreadLimit, type Call, type Desk, type Spread, type Verdict } from "./desk";
import type { Account } from "./accounts";
import { goldSpread } from "./spot";

export async function deskSpread(sb: SupabaseClient): Promise<Spread> {
  try { const [v, ref] = await Promise.all([goldSpread(), sb.rpc("spread_ref", { sym: "GOLD" })]), r = ref.data as { n?: number; median?: number | null } | null; return { v, limit: spreadLimit(r?.median == null ? null : Number(r.median), Number(r?.n ?? 0)) }; }
  catch { return { v: null, limit: spreadLimit(null, 0) }; }
}
const FRESH = 15 * 60e3;
/** The desk of a page: the spread now, the money at risk per trade, and the last decision while it is younger than 15 minutes. */
export async function deskOf(sb: SupabaseClient, a: Account, risk: number): Promise<Desk> {
  const [s, n] = await Promise.all([deskSpread(sb), sb.from("elo_notes").select("ts,side,title,body,data").eq("kind", "döntés").eq("symbol", "GOLD").eq("data->>lang", a.lang).gte("ts", new Date(Date.now() - FRESH).toISOString()).order("ts", { ascending: false }).limit(1)]);
  const x = n.data?.[0], call: Call = x && Number(x.data?.weight) > 0 ? "TRADE" : "REJECT";
  return { spread: s.v, limit: s.limit, risk, last: x ? { call, side: x.side === "sell" ? -1 : 1, at: Date.parse(x.ts), why: String(x.body), shadow: (x.data?.shadow as Verdict | undefined) ?? null } : null };
}
