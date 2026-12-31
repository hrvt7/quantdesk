// How far the exchange price the journal draws stands above the broker's spot price, for the markets the browser cannot measure itself (the bank's feed does not answer browsers).
// Public market data only: no account, no trades. Cached for a quarter of a minute.
import { eurGap } from "@/lib/elo/spot";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";

export async function GET() {
  const g = await eurGap().catch(() => null);
  return Response.json({ EURUSD: g }, { headers: { "cache-control": "public, max-age=15, s-maxage=15, stale-while-revalidate=30" } });
}
