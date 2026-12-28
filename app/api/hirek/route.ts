// Headlines for one market of the journal. Each feed is kept for two minutes and shared between markets, so the source is asked rarely however many screens are open.
import { merge, ownQueries, parseFeed, SHARED, type Feed, type Item } from "@/lib/hirek";
import * as P from "@/lib/piacok";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
const ask = async (q: string, hl: string, gl: string, ceid: string, hu: boolean, feed: Feed): Promise<Item[] | null> => {
  try { const r = await fetch(`https://news.google.com/rss/search?${new URLSearchParams({ q, hl, gl, ceid })}`, { next: { revalidate: 120 }, signal: AbortSignal.timeout(10000) }); return r.ok ? parseFeed(await r.text(), hu, feed) : null; } catch { return null; }
};
export async function GET(req: Request) {
  const k = new URL(req.url).searchParams.get("k") ?? "GOLD", inst = /^[A-Za-z0-9:._-]{1,24}$/.test(k) ? P.inst(k) : null; if (!inst) return Response.json({ error: "market" }, { status: 400 });
  const kind = inst.stock ? "reszveny" : k.startsWith("i:") ? "index" : P.isFx(inst) ? "deviza" : "kripto", [en, hu] = ownQueries(k, inst.label, kind);
  const got = await Promise.all([ask(en, "en-US", "US", "US:en", false, "piac"), ask(hu, "hu", "HU", "HU:hu", true, "piac"), ...SHARED.map((s) => ask(s.q, s.hl, s.gl, s.ceid, s.hu, s.feed))]), ok = got.some(Boolean);
  return Response.json({ at: Date.now(), ok, label: inst.label, items: merge(got.map((x) => x ?? [])) }, { status: ok ? 200 : 503, headers: { "cache-control": ok ? "public, max-age=30, s-maxage=100, stale-while-revalidate=30" : "public, s-maxage=60" } });
}
