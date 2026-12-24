// The candles around one closed trade of the public account, for the replay on the stream.
import { createClient } from "@supabase/supabase-js";
import { barOpen } from "@/lib/hours";
import type { Bar } from "@/lib/market";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { accountOf } from "@/lib/elo/accounts";
import { TF_S } from "@/lib/elo/replay";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }), OKX: Record<string, string> = { "15m": "15m", "1h": "1H", "4h": "4H" };
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "", { data: t } = await sb.from("scalp_trades").select("symbol,timeframe,opened_at,closed_at").eq("account", accountOf(new URL(req.url).searchParams.get("acc")).id).eq("id", id).not("closed_at", "is", null).maybeSingle(), s = TF_S[t?.timeframe ?? ""];
  if (!t || t.symbol !== "GOLD" || !s) return Response.json({ error: "not found" }, { status: 404 });
  // 70 bars more than needed in front: the contract also trades while gold is closed, and those bars are dropped
  const a = Date.parse(t.opened_at) / 1000 - 130 * s, z = Date.parse(t.closed_at) / 1000 + 4 * s, m = new Map<number, Bar>(); let after = Math.ceil(z);
  try {
    for (let i = 0; i < 6 && after > a; i++) {
      const r = await fetch(`https://www.okx.com/api/v5/market/history-candles?instId=XAU-USDT-SWAP&bar=${OKX[t.timeframe]}&limit=100&after=${after * 1000}`, { cache: "no-store", signal: AbortSignal.timeout(8000) }), q = ((await r.json()).data ?? []) as string[][]; if (!q.length) break;
      for (const x of q) if (x[8] === "1") m.set(+x[0] / 1000, { time: +x[0] / 1000, open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5] }); after = +q[q.length - 1][0] / 1000;
    }
  } catch { /* what has arrived is used, or nothing */ }
  const bars = [...m.values()].sort((x, y) => x.time - y.time).filter((b) => barOpen("GOLD", b.time, s)); if (bars.length < 25) return Response.json({ error: "no candles" }, { status: 503 });
  return Response.json(bars, { headers: { "Cache-Control": `public, s-maxage=${Date.now() / 1000 > z + s ? 86400 : 60}` } });
}
