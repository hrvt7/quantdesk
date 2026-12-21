import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { UNIVERSE } from "@/lib/universe";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

// Daily US stock history (Alpaca, split+dividend adjusted) into stock_daily. ?part=k processes UNIVERSE[k*15 .. k*15+15], ?from=YYYY-MM-DD
export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "";
  if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const u = new URL(req.url), part = +(u.searchParams.get("part") ?? 0), from = u.searchParams.get("from") ?? "2016-01-01";
  const feed = u.searchParams.get("feed") ?? "iex";
  // ?tf=15Min: intraday bars into stock_bars_15m (regular + extended hours as Alpaca gives them)
  const tf = u.searchParams.get("tf") ?? "1Day", rpc = tf === "15Min" ? "stock15_write" : tf === "1Min" ? "stock1_write" : "stock_write";
  const to = u.searchParams.get("to");
  // 1-minute bars: only the regular New York session is kept (9:30–16:00)
  const nyMin = (t: number) => { const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t * 1000)); return +(p.find((x) => x.type === "hour")?.value ?? 0) * 60 + +(p.find((x) => x.type === "minute")?.value ?? 0); };
  const key = process.env.ALPACA_API_KEY_ID ?? "", secret = process.env.ALPACA_API_SECRET_KEY ?? "";
  const syms = u.searchParams.get("syms")?.split(",") ?? UNIVERSE.slice(part * 15, part * 15 + 15), out: Record<string, unknown> = {};
  await Promise.all(syms.map(async (s) => {
    try {
      const rows: { s: string; t: number; o: number; h: number; l: number; c: number; v: number }[] = [];
      let pt: string | null = null;
      do {
        const q = new URLSearchParams({ timeframe: tf, start: from, limit: "10000", feed, adjustment: "all", sort: "asc", ...(to ? { end: to } : {}) });
        if (pt) q.set("page_token", pt);
        const r = await fetch(`https://data.alpaca.markets/v2/stocks/${encodeURIComponent(s)}/bars?${q}`, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
        if (!r.ok) throw new Error(`alpaca ${r.status}`);
        const j = (await r.json()) as { bars: { t: string; o: number; h: number; l: number; c: number; v: number }[] | null; next_page_token: string | null };
        for (const b of j.bars ?? []) { const t = Math.floor(Date.parse(b.t) / 1000); if (tf === "1Min") { const m = nyMin(t); if (m < 570 || m >= 960) continue; } rows.push({ s, t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v }); }
        pt = j.next_page_token;
      } while (pt);
      let n = 0;
      for (let i = 0; i < rows.length; i += 3000) { const { data, error } = await sb.rpc(rpc, { token, rows: rows.slice(i, i + 3000) }); if (error) throw new Error(error.message); n += Number(data ?? 0); }
      out[s] = { n, from: rows[0] ? new Date(rows[0].t * 1000).toISOString().slice(0, 10) : null };
    } catch (e) { out[s] = String(e); }
  }));
  return Response.json({ part, of: Math.ceil(UNIVERSE.length / 15), out });
}
