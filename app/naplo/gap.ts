import { useEffect, useRef, useState } from "react";
import { loadBars, SPOT_IX, spotNow, type Bar, type TF } from "@/lib/market";
import { barOpen } from "@/lib/hours";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";

/** How far the broker's price is from the one we draw. From the broker's own quote when the trading program sends it, otherwise from the fills. */
const raw = new Map<string, { p: number; at: number }>(), all = new Map<string, number[]>(), quoted = new Map<string, number>(), last = new Map<string, string>();
const read = (k: string) => { try { return Number(localStorage.getItem(k) ?? 0) || 0; } catch { return 0; } }, keep = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* private mode */ } };
// Without a quote from his own trading program the difference is measured against spot (Dec 31, audit: the pages stood on a difference remembered from the afternoon, three markets on none):
// the exchange's dollar index minus the price we draw, at the same moment. Shared by every pane, asked at most every 15 seconds.
const OURS: Record<string, string> = { GOLD: "okx:XAU-USDT-SWAP", SILVER: "okx:XAG-USDT-SWAP", BTC: "bin:BTCUSDT", ETH: "bin:ETHUSDT" }, basis = new Map<string, { at: number; v: Promise<{ g: number; px: number } | null> }>();
const json = async (u: string) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
async function ours(src: string): Promise<number> {
  if (src.startsWith("okx:")) { const d = ((await json(`https://www.okx.com/api/v5/market/ticker?instId=${src.slice(4)}`)) as { data: { bidPx: string; askPx: string }[] }).data[0]; return (Number(d.bidPx) + Number(d.askPx)) / 2; }
  const d = (await json(`https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=${src.slice(4)}`)) as { bidPrice: string; askPrice: string }; return (Number(d.bidPrice) + Number(d.askPrice)) / 2;
}
/** Spot minus the price we draw, and that price; null when it cannot be measured (closed market, no answer). */
export function spotGap(key: string): Promise<{ g: number; px: number } | null> {
  const old = basis.get(key); if (old && Date.now() - old.at < 15000) return old.v;
  const v = (async () => {
    try {
      if (key === "EURUSD") { const [j, d] = await Promise.all([json("/api/spot") as Promise<{ EURUSD: number | null }>, json("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT") as Promise<{ price: string }>]); return j.EURUSD == null ? null : { g: -j.EURUSD, px: Number(d.price) }; }
      if (!OURS[key]) return null; const [s, o] = await Promise.all([spotNow(key), ours(OURS[key])]); return s != null && o > 0 && Math.abs(s / o - 1) < 0.012 ? { g: s - o, px: o } : null;
    } catch { return null; }
  })();
  basis.set(key, { at: Date.now(), v }); return v;
}
/** The same candles, each moved so that it stands as far from spot as the newest one does: after adding today's difference, older highs and lows are where the broker had them. ix: the spot candles of the same timeframe. */
export function evened(b: Bar[], ix: Bar[]): Bar[] {
  const at = new Map(ix.map((x) => [x.time, x.close])), d: (number | null)[] = b.map((x) => { const c = at.get(x.time); return c != null && Math.abs(c / x.close - 1) < 0.012 ? x.close - c : null; });
  let now: number | null = null; for (let i = b.length - 2; i >= 0 && now == null; i--) now = d[i];
  if (now == null || d.filter((x) => x != null).length < b.length / 2) return b;
  return b.map((x, i) => { const g = d[i]; if (g == null || i === b.length - 1) return x; const k = g - now!; return { ...x, open: x.open - k, high: x.high - k, low: x.low - k, close: x.close - k }; });
}
/** The newest n candles of a market in which its broker trades, evened against spot where it has one: nights, weekends and holidays of gold and silver are left out. */
export const loadEven = async (key: string, src: string, tf: TF, n: number): Promise<Bar[]> => {
  const sec = tf === "1h" ? 3600 : 300, now = Math.floor(Date.now() / 1000 / sec) * sec; let all = 0; for (let open = 0; open < n && all < 2000; all++) if (barOpen(key, now - all * sec, sec)) open++;
  const [b, ix] = await Promise.all([loadBars(src, tf, all), SPOT_IX[key] ? loadBars(SPOT_IX[key], tf, all).catch(() => [] as Bar[]) : ([] as Bar[])]); return evened(b, ix).filter((x) => barOpen(key, x.time, sec));
};
export const hasSpot = (key: string) => key === "EURUSD" || key in SPOT_IX;
export const heard = (key: string, p: number) => raw.set(key, { p, at: Date.now() });
export type Quotes = { at: string; px?: Record<string, number> } | null;
const mid = (l: number[]) => [...l].sort((a, z) => a - z)[l.length >> 1];
/** The steady offset moves only when the two prices have really drifted apart: a level has to stay the same number while the price wobbles. */
export const steady = (old: number, l: number[], px: number): number => (l.length >= 45 && Math.abs(mid(l) - old) > 0.0002 * px ? mid(l) : old);
/** gap: for candles, levels and everything already drawn, rarely changes. live: for the price of this very moment, follows the broker. */
export function useGap(key: string, trades: J.Trade[], sync: Quotes): { gap: number; live: number } {
  const [gap, setGap] = useState(0), [live, setLive] = useState<number | null>(null), fills = useRef(trades), first = useRef(true); fills.current = trades; const busy = trades.length, slot = `naplo.gap2.${key}`, minute = !P.isFx(P.inst(key)!);
  const px = sync?.px ? Object.entries(sync.px).find(([s]) => J.marketOf(s) === key)?.[1] : undefined, at = sync?.at ?? "";
  useEffect(() => {
    let stop = false; setGap(read(slot) || read(`naplo.gap.${key}`)); setLive(null); first.current = !read(slot);
    if (hasSpot(key)) {   // spot is the measure while the trading program is silent; its own quote takes over in the effect below
      const l: number[] = [], ask = () => { if (document.visibilityState === "hidden" || Date.now() - (quoted.get(key) ?? 0) < 600000) return; spotGap(key).then((x) => { if (stop || !x || Date.now() - (quoted.get(key) ?? 0) < 600000) return; l.push(x.g); if (l.length > 9) l.shift(); const v = mid(l.slice(-3)); setLive(v); setGap((g) => { const n = first.current || Math.abs(v - g) > 0.0002 * x.px ? v : g; first.current = false; if (n !== g) keep(slot, n); return n; }); }); };
      ask(); const t = setInterval(ask, 20000); document.addEventListener("visibilitychange", ask); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", ask); };
    }
    if (!minute) return;
    const go = () => { if (Date.now() - (quoted.get(key) ?? 0) < 600000) return; const own = fills.current.filter((t) => J.marketOf(t.sym) === key); if (own.length) loadBars(P.inst(key)!.binance, "1m" as TF, 1000).then((b: Bar[]) => { const g = J.brokerGap(own, b), c = b[b.length - 1]?.close ?? 0; if (stop || g == null || Date.now() - (quoted.get(key) ?? 0) < 600000) return; setLive(null); setGap((x) => { const v = first.current || Math.abs(g - x) > 0.0002 * c ? g : x; first.current = false; keep(slot, v); return v; }); }).catch(() => {}); };
    go(); const t = setInterval(go, 300000); return () => { stop = true; clearInterval(t); };
  }, [key, slot, busy, minute]);
  useEffect(() => {
    const r = raw.get(key), now = Date.now(); if (!px || !r || now - r.at > 3000 || Math.abs(now - Date.parse(at)) > 6000) return;
    const l = last.get(key) === at ? all.get(key) ?? [] : [...(all.get(key) ?? []), px - r.p].slice(-90); last.set(key, at); all.set(key, l);   // several panes share one list, a quote counts once
    if (l.length < 3) return; quoted.set(key, now); setLive(mid(l.slice(-5)));
    const v = first.current && l.length >= 9 ? mid(l) : steady(gap, l, px); if (v !== gap) { first.current = false; setGap(v); keep(slot, v); }
  }, [px, at, key, slot]);   // eslint-disable-line react-hooks/exhaustive-deps -- once per quote
  return { gap, live: live ?? gap };
}
