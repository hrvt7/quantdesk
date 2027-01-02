// Headlines for the AI opinion, asked only when there is a signal to judge. Same feeds and newsrooms as the news panel of the journal (lib/hirek.ts).
import { merge, ownQueries, parseFeed, SHARED, type Feed } from "@/lib/hirek";
import { heads, type Head } from "@/lib/velemeny";
const kept = new Map<string, { at: number; l: Head[] | null }>();
export async function headsFor(m: string, name: string, now: number): Promise<Head[] | null> {
  const was = kept.get(m); if (was && now - was.at < 3 * 6e4) return was.l;
  const ask = async (q: string, hl: string, gl: string, ceid: string, hu: boolean, feed: Feed) => { try { const r = await fetch(`https://news.google.com/rss/search?${new URLSearchParams({ q, hl, gl, ceid })}`, { signal: AbortSignal.timeout(7000) }); return r.ok ? parseFeed(await r.text(), hu, feed, now) : null; } catch { return null; } };
  const [en, hu] = ownQueries(m, name, m === "EURUSD" ? "deviza" : "kripto"), got = await Promise.all([ask(en, "en-US", "US", "US:en", false, "piac"), ask(hu, "hu", "HU", "HU:hu", true, "piac"), ...SHARED.map((s) => ask(s.q, s.hl, s.gl, s.ceid, s.hu, s.feed))]);
  const l = got.some(Boolean) ? heads(merge(got.map((x) => x ?? [])), now) : null; kept.set(m, { at: now, l }); return l;
}
/** World events and central banks only, for the geopolitical picture. */
export async function worldNews(now: number) {
  const got = await Promise.all(SHARED.map(async (s) => { try { const r = await fetch(`https://news.google.com/rss/search?${new URLSearchParams({ q: s.q, hl: s.hl, gl: s.gl, ceid: s.ceid })}`, { signal: AbortSignal.timeout(7000) }); return r.ok ? parseFeed(await r.text(), s.hu, s.feed, now) : null; } catch { return null; } }));
  return got.some(Boolean) ? merge(got.map((x) => x ?? [])) : null;
}
