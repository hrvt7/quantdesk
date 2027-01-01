// Theme watch. With the scan token (pg_cron, after the New York close) it reads the funds and stores the list; once a month it also sends the three strongest to his private Telegram. Without the token it hands out the stored list.
import { createClient } from "@supabase/supabase-js";
import { telegram } from "@/lib/alerts";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { readThemes, themesText } from "@/lib/temak";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
export const preferredRegion = "fra1";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "", sent = req.headers.get("x-scan-token");
  if (sent != null) {
    if (!token || sent !== token) return new Response("unauthorized", { status: 401 });
    try {
      const t = await readThemes(Date.now()), { data, error } = await sb.rpc("temak_write", { token, d: t }); if (error) throw new Error(error.message);
      const first = data === true, told = first ? await telegram(themesText(t), false).catch(() => false) : false;   // data: this is the first list of a new month
      return Response.json({ ok: true, day: t.day, top: t.top.map((x) => x.s), failed: t.failed, first, told });
    } catch (e) { return Response.json({ error: String(e).slice(0, 200) }, { status: 502 }); }
  }
  const { data, error } = await sb.rpc("temak_read");
  return error ? Response.json({ error: "read" }, { status: 503, headers: { "cache-control": "no-store" } }) : Response.json(data, { headers: { "cache-control": "public, max-age=300, s-maxage=900, stale-while-revalidate=900" } });
}
