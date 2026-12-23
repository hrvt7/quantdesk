"use client";
// Liquidations on the Bitcoin chart: each one a bubble at its price that swells and bursts.
import { useEffect, useState } from "react";
import { onLiq, usd } from "@/lib/elo/liq";
type B = { id: number; x: number; y: number; r: number; long: boolean; t: string };
export function Bubbles({ yOf }: { yOf: (p: number) => number | null }) {
  const [b, setB] = useState<B[]>([]);
  useEffect(() => { let n = 0; return onLiq((l) => { if (l.usd < 1000) return; const y = yOf(l.px); if (y == null || y < 10) return; const id = ++n, r = Math.max(15, Math.min(50, 11 + Math.sqrt(l.usd) / 16)); setB((x) => [...x.slice(-13), { id, x: 12 + ((id * 29) % 72), y, r, long: l.long, t: usd(l.usd) }]); setTimeout(() => setB((x) => x.filter((q) => q.id !== id)), 3600); }); }, [yOf]);
  return <div className="bub" aria-hidden="true">{b.map((q) => <i key={q.id} data-long={q.long} style={{ left: `${q.x}%`, top: q.y, width: q.r * 2, height: q.r * 2 }}>{q.r > 23 && q.t}</i>)}</div>;
}
