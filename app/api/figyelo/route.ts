// The watch over some thirty markets for the journal. Public market data only: no account, no trades, no AI, no message.
// With the scan token (pg_cron) it reads the markets and stores the notes; without it, it hands out what is stored.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { WATCH } from "@/lib/figyelolista";
import { readMarkets } from "@/lib/figyelo-piac";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
export const preferredRegion = "fra1";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "", sent = req.headers.get("x-scan-token");
  if (sent != null) {
    if (!token || sent !== token) return new Response("unauthorized", { status: 401 });
    const t0 = Date.now(), { notes, failed } = await readMarkets(WATCH, Math.floor(t0 / 1000)), { data, error } = await sb.rpc("piacfigyelo_write", { token, rows: notes });
    return Response.json({ ok: !error, n: data ?? 0, failed, error: error?.message, ms: Date.now() - t0 }, { status: error ? 500 : 200 });
  }
  const { data, error } = await sb.rpc("piacfigyelo_read");
  return error ? Response.json({ error: "read" }, { status: 503, headers: { "cache-control": "no-store" } }) : Response.json(data, { headers: { "cache-control": "public, max-age=30, s-maxage=60, stale-while-revalidate=60" } });
}
