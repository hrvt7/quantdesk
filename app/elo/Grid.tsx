"use client";
// Four charts at once: either four markets, or one market on four timeframes. Each keeps itself up to date; a click opens it on the large chart.
import { useEffect, useRef, useState } from "react";
import { TF_SEC, type Bar, type TF } from "@/lib/market";
import { marketOpen } from "@/lib/hours";
import { onTicks } from "@/lib/ticks";
import { fpx, gapOf, mkt } from "@/lib/elo/en";
import { dayRef } from "@/lib/elo/events";
import type { Cell } from "@/lib/elo/plan";
import type { ShowData } from "@/lib/elo/show";
import type { TvChart } from "@/lib/elo/tvchart";

export type { Cell };
export type Load = (k: string, tf: TF, n: number) => Promise<Bar[]>;
const US = new Set(["QQQ", "NVDA", "V", "ANT"]), label = (tf: TF) => (tf === "1h" ? "1H" : tf === "4h" ? "4H" : tf);

function Mini({ c, i, d, load, open }: { c: Cell; i: number; d: ShowData | null; load: Load; open?: (c: Cell) => void }) {
  const box = useRef<HTMLDivElement>(null), tv = useRef<TvChart | null>(null), bars = useRef<Bar[]>([]), dr = useRef(d), [px, setPx] = useState<number | null>(null), [ref0, setRef0] = useState<number | null>(null), [bad, setBad] = useState(false), sec = TF_SEC[c.tf]; dr.current = d;
  useEffect(() => {
    let off = false, first = true; const paint = (fresh: boolean) => { tv.current?.set(bars.current, c.k, sec, fresh); tv.current?.trades(dr.current?.trades ?? [], dr.current?.fx ?? 1); };
    const get = async () => { const [b, b15] = await Promise.all([load(c.k, c.tf, 300), load(c.k, "15m", 300)]); if (off || !b.length) return; bars.current = b; setRef0(dayRef(c.k, b15, Date.now() / 1000)); setPx(b[b.length - 1].close); setBad(false); paint(first); first = false; };
    import("@/lib/elo/tvchart").then(({ TvChart: C }) => { if (off || !box.current) return; tv.current = new C(box.current, false, i + 1); tv.current.show(["sma200", "dc55"], []); get().catch(() => !off && setBad(true)); });
    const iv = setInterval(() => { if (!document.hidden || !open) get().catch(() => null); }, 30000);
    const un = onTicks((o) => { const p = o[c.k], b = bars.current; if (!p || !b.length) return; const slot = Math.floor(Date.now() / 1000 / sec) * sec, L = b[b.length - 1]; if (slot > L.time) { if (US.has(c.k)) return; b.push({ time: slot, open: p, high: p, low: p, close: p, volume: 0 }); } else { L.close = p; L.high = Math.max(L.high, p); L.low = Math.min(L.low, p); } setPx(p); tv.current?.tick(); });
    return () => { off = true; clearInterval(iv); un(); tv.current?.dispose(); tv.current = null; };
  }, [c.k, c.tf, sec, i, load]);
  useEffect(() => { if (bars.current.length) { tv.current?.set(bars.current, c.k, sec, false); tv.current?.trades(d?.trades ?? [], d?.fx ?? 1); } }, [d, c.k, sec]);
  const g = px != null && ref0 ? ((px - gapOf(c.k)) / (ref0 - gapOf(c.k)) - 1) * 100 : null, shut = !marketOpen(c.k, Date.now() / 1000), head = <><b>{mkt(c.k)}</b><i>{label(c.tf)}</i><strong>{px != null && (c.k !== "GOLD" || d) ? fpx(c.k, px) : bad ? "unavailable" : "…"}</strong>{shut ? <em>Closed</em> : g != null && <em className={g < 0 ? "dn" : "up"}>{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)}%</em>}</>;
  return <div className="g4">{open ? <button onClick={() => open(c)}>{head}</button> : <p>{head}</p>}<div ref={box} /></div>;
}
export default function Grid({ cells, d, load, open }: { cells: Cell[]; d: ShowData | null; load: Load; open?: (c: Cell) => void }) {
  return <div className="grid4" role="group" aria-label="Four live charts">{cells.map((c, i) => <Mini key={`${c.k}${c.tf}`} c={c} i={i} d={d} load={load} open={open} />)}</div>;
}
