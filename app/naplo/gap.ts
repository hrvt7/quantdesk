import { useEffect, useRef, useState } from "react";
import { loadBars, type Bar, type TF } from "@/lib/market";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";

/** How far the broker's price is from the one we draw. From the broker's own quote when the trading program sends it, otherwise from the fills. */
const raw = new Map<string, { p: number; at: number }>(), all = new Map<string, number[]>(), quoted = new Map<string, number>();
const read = (k: string) => { try { return Number(localStorage.getItem(k) ?? 0) || 0; } catch { return 0; } }, keep = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* private mode */ } };
export const heard = (key: string, p: number) => raw.set(key, { p, at: Date.now() });
export type Quotes = { at: string; px?: Record<string, number> } | null;
export function useGap(key: string, trades: J.Trade[], sync: Quotes): number {
  const [gap, setGap] = useState(0), fills = useRef(trades); fills.current = trades; const busy = trades.length, slot = `naplo.gap.${key}`, minute = !P.isFx(P.inst(key)!);
  const px = sync?.px ? Object.entries(sync.px).find(([s]) => J.marketOf(s) === key)?.[1] : undefined, at = sync?.at ?? "";
  useEffect(() => {
    let stop = false; setGap(read(slot)); if (!minute) return;
    const go = () => { if (Date.now() - (quoted.get(key) ?? 0) < 600000) return; const own = fills.current.filter((t) => J.marketOf(t.sym) === key); if (own.length) loadBars(P.inst(key)!.binance, "1m" as TF, 1000).then((b: Bar[]) => { const g = J.brokerGap(own, b); if (!stop && g != null) { setGap(g); keep(slot, g); } }).catch(() => {}); };
    go(); const t = setInterval(go, 300000); return () => { stop = true; clearInterval(t); };
  }, [key, slot, busy, minute]);
  useEffect(() => {
    const r = raw.get(key), now = Date.now(); if (!px || !r || now - r.at > 3000 || Math.abs(now - Date.parse(at)) > 6000) return;
    const l = [...(all.get(key) ?? []), px - r.p].slice(-15); all.set(key, l); if (l.length < 3) return; quoted.set(key, now); const g = [...l].sort((a, z) => a - z)[l.length >> 1]; setGap((x) => (Math.abs(x - g) < 0.00002 * px ? x : g)); keep(slot, g);
  }, [px, at, key, slot]);
  return gap;
}
