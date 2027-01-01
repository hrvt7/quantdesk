// Bitcoin gamma levels. With the scan token (pg_cron, hourly) it reads Deribit and stores the snapshot; without it, it hands out the newest levels.
import { createClient } from "@supabase/supabase-js";
import { snapshot } from "@/lib/gamma";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const preferredRegion = "fra1";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "", sent = req.headers.get("x-scan-token");
  if (sent != null) {
    if (!token || sent !== token) return new Response("unauthorized", { status: 401 });
    try { const { g, raw } = await snapshot(), { error } = await sb.rpc("gamma_write", { token, g, raw }); return Response.json({ ok: !error, n: g.n, error: error?.message }, { status: error ? 500 : 200 }); } catch (e) { return Response.json({ error: String(e).slice(0, 200) }, { status: 502 }); }
  }
  const { data, error } = await sb.rpc("gamma_read");
  return error ? Response.json({ error: "read" }, { status: 503, headers: { "cache-control": "no-store" } }) : Response.json(data, { headers: { "cache-control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300" } });
}
