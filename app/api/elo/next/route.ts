// The levels the AI trader of the public account is waiting for, from the same candles that the rules are traded on. Shared for 15 seconds.
import type { NextView } from "@/lib/elo/near";
import { accountOf } from "@/lib/elo/accounts";
import { goldNext } from "@/lib/elo/nextload";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try { const body: Record<string, NextView> = { GOLD: await goldNext(undefined, accountOf(new URL(req.url).searchParams.get("acc")).id) }; return Response.json(body, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } }); }
  catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
}
