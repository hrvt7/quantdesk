// The share picture of one own position. The journal's key comes in the body, and the trade is read from the store by it: the picture can only show what was really traded.
import { createClient } from "@supabase/supabase-js";
import { loadBetween, loadMinutes } from "@/lib/market";
import { fit, frame, group, positions } from "@/lib/kartya";
import { shareCard } from "@/lib/kartya-kep";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const no = (status: number, error: string) => Response.json({ error }, { status });
export async function POST(req: Request) {
  let q: { token?: unknown; id?: unknown }; try { q = await req.json(); } catch { return no(400, "bad"); }
  if (typeof q.token !== "string" || typeof q.id !== "string" || q.token.length > 200 || q.id.length > 80) return no(400, "bad");
  const { data, error } = await createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } }).rpc("naplo_data", { token: q.token });
  if (error) return no(502, "store"); if (!data || data.error) return no(401, "login");
  const p = positions(J.fromStart(data.trades as J.Trade[])).find((x) => x.id === q.id), inst = p && P.inst(p.key); if (!p) return no(404, "none"); if (!inst || inst.stock) return no(422, "no candles");
  const f = frame(p); let raw;
  try { raw = f.sec === 60 ? await loadMinutes(inst.binance, f.from, f.to, 4) : group(await loadBetween(inst.binance, f.from, f.to), f.sec); } catch { return no(502, "candles"); }
  const bars = fit(p, raw.filter((b) => b.time >= f.from && b.time <= f.to), f.sec); if (bars.length < 12) return no(422, "no candles");
  const sync = data.sync as { cur?: string; demo?: boolean } | null;
  return new Response(await shareCard(p, bars, f.sec, sync?.cur ?? "EUR", sync?.demo !== false), { headers: { "content-type": "image/png", "cache-control": "private, no-store" } });
}
