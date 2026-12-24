// Who opened what on the Alpaca paper account, and the closed hand trades. Same openness as /api/live: paper positions and results, no account data, no keys. One broker request a minute at most.
import { paperFills } from "@/lib/alpaca";
import { handTrades } from "@/lib/manual";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!process.env.ALPACA_API_KEY_ID) return Response.json({ error: "no key" }, { status: 503 });
  try { const f = await paperFills("2026-12-20T00:00:00Z"); return Response.json(handTrades(f.fills, f.waiting), { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" } }); }
  catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
}
