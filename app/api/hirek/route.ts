// Headlines of the running story for the journal. Shared cache, so the source is asked at most about once in two minutes however many screens are open.
import { merge, parseFeed, TOPIC, type Item } from "@/lib/hirek";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
const ask = async (q: string, hl: string, gl: string, ceid: string, hu: boolean): Promise<Item[] | null> => {
  try { const r = await fetch(`https://news.google.com/rss/search?${new URLSearchParams({ q, hl, gl, ceid })}`, { cache: "no-store", signal: AbortSignal.timeout(10000) }); return r.ok ? parseFeed(await r.text(), hu) : null; } catch { return null; }
};
export async function GET() {
  const [en, hu] = await Promise.all([ask(TOPIC.en, "en-US", "US", "US:en", false), ask(TOPIC.hu, "hu", "HU", "HU:hu", true)]), ok = !!(en || hu);
  return Response.json({ at: Date.now(), ok, topic: TOPIC.name, items: merge([en ?? [], hu ?? []]) }, { status: ok ? 200 : 503, headers: { "cache-control": ok ? "public, max-age=30, s-maxage=100, stale-while-revalidate=30" : "public, s-maxage=60" } });
}
