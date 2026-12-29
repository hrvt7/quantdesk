// Live readings of the markets for the journal. Public market data only: no account, no trades, no AI.
// With the scan token (pg_cron, every minute) it reads the exchanges, writes the notes and settles the self-check; without it, it hands out what is stored.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { events } from "@/lib/elemzes";
import { readAll } from "@/lib/elemzes-adat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const preferredRegion = "fra1";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "", sent = req.headers.get("x-scan-token");
  if (sent != null) {
    if (!token || sent !== token) return new Response("unauthorized", { status: 401 });
    const t0 = Date.now(), { notes, failed } = await readAll(t0), { data, error } = await sb.rpc("elemzes_write", { token, rows: notes.map((n) => ({ k: n.k, px: n.px, note: n, ev: n.shut ? [] : events(n) })) });
    return Response.json({ ok: !error, n: data ?? 0, failed, error: error?.message, ms: Date.now() - t0 }, { status: error ? 500 : 200 });
  }
  const { data, error } = await sb.rpc("elemzes_read");
  return error ? Response.json({ error: "read" }, { status: 503, headers: { "cache-control": "no-store" } }) : Response.json(data, { headers: { "cache-control": "public, max-age=15, s-maxage=20, stale-while-revalidate=20" } });
}
