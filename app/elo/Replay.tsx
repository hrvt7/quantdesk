"use client";
// A closed trade of the account played again over the chart, in step with the voice that explains it. Clearly marked, so nobody takes it for the live price.
import { useEffect, useRef, useState } from "react";
import { barOpen } from "@/lib/hours";
import type { Bar } from "@/lib/market";
import { eur, mkt } from "@/lib/elo/en";
import { TF_S, cut, dayName, lasted, type Replay as R } from "@/lib/elo/replay";
import { openPnl, type ShowData } from "@/lib/elo/show";
import type { TvChart } from "@/lib/elo/tvchart";

/** The closed trade whose turn it is, with its candles: the newest first, then further back, then again from the newest. */
export function useReplay(d: ShowData | null, on: boolean, turn: number): R | null {
  const list = on ? (d?.trades ?? []).filter((t) => t.closed_at && t.symbol === "GOLD" && TF_S[t.timeframe]).sort((a, b) => b.closed_at!.localeCompare(a.closed_at!)).slice(0, 12) : [], t = list.length ? list[turn % list.length] : null, [r, setR] = useState<R | null>(null), id = t?.id;
  useEffect(() => { let off = false; setR(null); if (!t) return; fetch(`/api/elo/replay?id=${encodeURIComponent(t.id)}${t.id.startsWith("A2-") ? "&acc=ai2k" : ""}`).then((x) => (x.ok ? x.json() : null)).then((b: Bar[] | null) => { if (!off && Array.isArray(b)) setR(cut(t, b.filter((x) => barOpen("GOLD", x.time, TF_S[t.timeframe])))); }).catch(() => null); return () => { off = true; }; }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return r;
}
export function Replay({ r, ms, fx, tall }: { r: R; ms: number; fx: number; tall: boolean }) {
  const box = useRef<HTMLDivElement>(null), [st, setSt] = useState<{ p: number; pnl: number | null; end: boolean }>({ p: 0, pnl: null, end: false }), { t } = r;
  useEffect(() => {
    let off = false, tv: TvChart | null = null, iv: ReturnType<typeof setInterval> | null = null; const sec = TF_S[t.timeframe], live = { ...t, closed_at: null, upnl: 0 };
    import("@/lib/elo/tvchart").then(({ TvChart: C }) => {
      if (off || !box.current) return; const c = (tv = new C(box.current, tall)), shown = r.bars.slice(0, r.from + 1).map((b) => ({ ...b })), t0 = performance.now(); let at = r.from, sub = 4, entered = false, done = false;
      c.auto = true; c.show([], []); c.set(shown, t.symbol, sec, true);
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / ms); setSt((x) => ({ ...x, p }));
        if (!entered) { if (p < 0.12) return; entered = true; c.trades([live], fx); c.live(); }
        if (done) return; const n = r.to - r.from + 1, want = r.from + ((Math.min(p, 0.68) - 0.12) / 0.56) * n; let px = shown[shown.length - 1].close;
        // each candle grows in four moves: open, one end, the other end, close
        while (!done && at + sub / 4 < want + 0.001) {
          if (sub === 4) { at++; sub = 0; if (at > r.to) { at = r.to; sub = 4; break; } const b = r.bars[at]; shown.push({ ...b, high: b.open, low: b.open, close: b.open }); c.follow(); }
          const b = r.bars[at], L = shown[shown.length - 1], up = b.close >= b.open, path = [up ? b.low : b.high, up ? b.high : b.low, b.close]; sub++; px = at === r.to && sub >= 3 ? t.exit! : path[Math.min(2, sub - 1)]; L.close = px; L.high = Math.max(L.high, px); L.low = Math.min(L.low, px); c.tick(); if (at === r.to && sub >= 3) done = true;
        }
        if (p >= 0.68 || done) { done = true; const L = shown[shown.length - 1]; L.close = t.exit!; L.high = Math.max(L.high, t.exit!); L.low = Math.min(L.low, t.exit!); c.tick(); } if (done) { setSt({ p, pnl: Number(t.pnl), end: true }); return; } setSt({ p, pnl: openPnl(t, px, fx), end: false });
      };
      iv = setInterval(step, 60);
    });
    return () => { off = true; if (iv) clearInterval(iv); tv?.dispose(); };
  }, [r, ms, fx, tall, t]);
  return <div className="rpl" role="img" aria-label={`Replay of a closed trade: ${mkt(t.symbol)} ${t.side === "buy" ? "long" : "short"}, ${eur(Number(t.pnl), true)}`}>
    <div className="rpl-h"><p><b>Replay</b>{dayName(t.opened_at)}, {t.timeframe === "15m" ? "15m" : t.timeframe.toUpperCase()} chart<span>Our own closed trade, not the live price</span></p>{st.pnl != null && <strong className={st.pnl >= 0 ? "up" : "dn"}><small>{st.end ? `Closed after ${lasted(t)}` : "Running"}</small>{eur(st.pnl, true)}</strong>}</div>
    <div className="rpl-b" ref={box} /><i aria-hidden="true" style={{ transform: `scaleX(${st.p})` }} /></div>;
}
