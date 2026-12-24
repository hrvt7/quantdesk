"use client";
// The broker's real positions on the Alpaca paper account as rows for the account pages: hand trades are marked „Kézi”, a trade of ours whose closing order is still waiting „zárásra vár”.
import { useEffect, useMemo, useState } from "react";
import type { BrokerView } from "@/lib/manual";
import { marketOpen } from "@/lib/hours";
import { NAMES } from "@/lib/names";
import { useLivePositions } from "@/lib/ticks";

export type BrokerRow = { id: string; account: string; symbol: string; strategy: string; timeframe: string; side: string; entry: number; stop: number; init_stop: null; target: null; targets: null; qty: number; remaining: null; realized: null; mark: number; upnl: number; upnl_r: null; status: string;
  exit: number | null; pnl: number | null; r: null; exit_reason: null; opened_at: string; closed_at: string | null; label: string };
const sym = (s: string) => (/^(BTC|ETH)USD$/.test(s) ? s.slice(0, 3) : s), ETF: Record<string, string> = { GLD: "GOLD", SLV: "SILVER" };
type Ours = { id: string; symbol: string; side: string; qty: number; strategy?: string };
/** open: our open rows on this account. Returns the positions beyond them, the closed hand trades, and the ids that we have closed but the broker has not yet. */
export function useAlpaca(on: boolean, open: Ours[] | null) {
  const lp = useLivePositions(on), [v, setV] = useState<BrokerView | null>(null);
  useEffect(() => { if (!on) return; let off = false; const get = () => fetch("/api/alpaca").then((r) => (r.ok ? r.json() : null)).then((x) => { if (!off && x?.open) setV(x); }).catch(() => null); get(); const iv = setInterval(get, 60e3); return () => { off = true; clearInterval(iv); }; }, [on]);
  return useMemo(() => {
    const base = { account: "alpaca", timeframe: "", init_stop: null, target: null, targets: null, remaining: null, realized: null, upnl_r: null, r: null, exit_reason: null } as const;
    const extra: BrokerRow[] = !on || !open ? [] : (lp ?? []).flatMap((p) => {
      const s = sym(p.symbol), mine = open.filter((t) => t.symbol === s || t.symbol === p.symbol || t.symbol === ETF[p.symbol]), q = p.qty - (mine.some((t) => t.symbol === ETF[p.symbol] && t.symbol !== p.symbol) ? p.qty : mine.reduce((a, t) => a + (t.side === "buy" ? 1 : -1) * Number(t.qty), 0)); if (Math.abs(q) <= Math.abs(p.qty) * 0.005) return [];
      const o = v?.open.find((x) => x.symbol === p.symbol), ours = !mine.length && o?.ours ? o.ours : null, st = ours?.split("-")[1] ?? "", note = o?.closing ? (marketOpen(s, Date.now() / 1000) ? "zárása folyamatban" : "zárásra vár, nyitáskor teljesül") : "a brókernél még nyitva";
      return [{ ...base, id: `br-${p.symbol}`, symbol: s, strategy: ours ? st : "kezi", side: q > 0 ? "buy" : "sell", entry: p.entry, stop: p.entry, qty: Math.abs(q), mark: p.price, upnl: (p.pnl * q) / p.qty, status: "nyitott", exit: null, pnl: null, opened_at: o?.since ?? "", closed_at: null, label: ours ? `${NAMES[st] ?? "Rendszer"}, ${note}` : `Kézi${mine.length ? ", közös átlagár a rendszerével" : ""}` }];
    });
    const hand: BrokerRow[] = !on ? [] : (v?.hand ?? []).map((h) => ({ ...base, id: h.id, symbol: sym(h.symbol), strategy: "kezi", side: h.side, entry: h.entry, stop: h.entry, qty: h.qty, mark: h.exit, upnl: h.pnl, status: "lezárt", exit: h.exit, pnl: h.pnl, opened_at: h.opened_at, closed_at: h.closed_at, label: "Kézi" }));
    return { extra, hand, waiting: new Set(on && lp ? (v?.open ?? []).filter((x) => x.ours && lp.some((p) => p.symbol === x.symbol) && !(open ?? []).some((t) => t.id === x.ours)).map((x) => x.ours!) : []) };
  }, [on, lp, v, open]);
}
