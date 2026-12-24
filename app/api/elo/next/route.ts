// The levels the AI trader of the public account is waiting for, from the same candles that the rules are traded on. Shared for 15 seconds.
import type { NextView } from "@/lib/elo/near";
import { accountOf } from "@/lib/elo/accounts";
import { goldNext } from "@/lib/elo/nextload";
import { deskOf } from "@/lib/elo/deskload";
import { AI2K, MAX_RISK } from "@/lib/ai2k";
import { SHOW_RISK } from "@/lib/elo/show";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
export async function GET(req: Request) {
  try {
    const a = accountOf(new URL(req.url).searchParams.get("acc")), [v, desk] = await Promise.all([goldNext(undefined, a.id), deskOf(sb, a, a.eur * (a.id === AI2K ? MAX_RISK : SHOW_RISK)).catch(() => undefined)]), body: Record<string, NextView> = { GOLD: { ...v, ...(desk ? { desk } : {}) } };
    return Response.json(body, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } }); }
  catch { return Response.json({ error: "unavailable" }, { status: 503 }); }
}
