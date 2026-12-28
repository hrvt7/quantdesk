import { useEffect, useRef, useState } from "react";
import { loadBars, type Bar, type TF } from "@/lib/market";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";

/** How far the broker's price is from the one we draw. From the broker's own quote when the trading program sends it, otherwise from the fills. */
const raw = new Map<string, { p: number; at: number }>(), all = new Map<string, number[]>(), quoted = new Map<string, number>(), last = new Map<string, string>();
const read = (k: string) => { try { return Number(localStorage.getItem(k) ?? 0) || 0; } catch { return 0; } }, keep = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* private mode */ } };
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
    let stop = false; setGap(read(slot) || read(`naplo.gap.${key}`)); setLive(null); first.current = !read(slot); if (!minute) return;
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
