"use client";
// The strip under the chart: gold's three sessions, the dollar, US rates and what the account has done today.
import { useEffect, useState } from "react";
import { isOpen, type DayView } from "@/lib/elo/day";
import { eur } from "@/lib/elo/en";
import { openPnl, type ShowData } from "@/lib/elo/show";

const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const vday = (t: string | number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Vienna" });
const pct = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(2)}%`, tone = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : "");
export function useDay(air: boolean) {
  const [v, setV] = useState<DayView | null>(null);
  useEffect(() => { let off = false; const get = () => fetch("/api/elo/day").then((r) => (r.ok ? r.json() : null)).then((x) => { if (!off && x?.sessions) setV(x); }).catch(() => null); get(); const iv = setInterval(() => { if (!document.hidden || air) get(); }, 60e3); return () => { off = true; clearInterval(iv); }; }, [air]);
  return v;
}
/** The same day in one thin line for the stream: how far gold moved up or down in each session, the dollar and the yield. */
export function DayLine({ v, now, say }: { v: DayView; now: number; say: boolean }) {
  const t = now / 1000;
  return <p className="dl" data-say={say || undefined} aria-label="Gold's day"><span>Gold today</span>
    {v.sessions.map((s) => <span key={s.name} data-on={isOpen(s, t) || undefined}>{s.name}{s.range == null || t < s.from ? <i>from {hm(s.from)}</i> : <b className={tone(s.move!)}>{s.move! < 0 ? "−" : "+"}${Math.abs(s.move!).toFixed(Math.abs(s.move!) < 10 ? 1 : 0)}</b>}</span>)}
    {v.dollar != null && <span className="o">Dollar<b className={tone(v.dollar)}>{pct(v.dollar)}</b></span>}{v.rate && <span className="o">US 10Y<b>{v.rate.y.toFixed(2)}%</b></span>}</p>;
}
export function Day({ v, d, now, px, say }: { v: DayView; d: ShowData | null; now: number; px: number | null; say: boolean }) {
  const t = now / 1000, today = vday(now), tr = d?.trades ?? [], opened = tr.filter((x) => vday(x.opened_at) === today).length, passed = (d?.notes ?? []).filter((n) => n.kind === "döntés" && Number(n.weight) === 0 && vday(n.ts) === today).length;
  const pnl = tr.reduce((a, x) => a + (x.closed_at ? (vday(x.closed_at) === today ? Number(x.pnl) : 0) : x.symbol === "GOLD" && px != null ? openPnl(x, px, d!.fx) : Number(x.upnl ?? 0)), 0);
  return <div className="dy" data-say={say || undefined} role="group" aria-label="Gold's day">
    {v.sessions.map((s) => { const on = isOpen(s, t), w = on ? Math.min(100, ((t - s.from) / (s.to - s.from)) * 100) : t >= s.to ? 100 : 0; return <div key={s.name} data-on={on || undefined}><p>{s.name}<span>{on ? `until ${hm(s.to)}` : t < s.from ? `from ${hm(s.from)}` : "closed"}</span></p>
      <strong>{s.range == null || t < s.from ? "–" : <>${s.range.toFixed(s.range < 10 ? 1 : 0)}<em className={tone(s.move!)}>{s.move! < 0 ? "−" : "+"}${Math.abs(s.move!).toFixed(Math.abs(s.move!) < 10 ? 1 : 0)}</em></>}</strong><i><u style={{ width: `${w}%` }} /></i></div>; })}
    {v.dollar != null && <div><p>Dollar<span>vs euro</span></p><strong className={tone(v.dollar)}>{pct(v.dollar)}</strong></div>}
    {v.rate && <div><p>US 10Y yield<span>{new Date(`${v.rate.day}T12:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></p><strong>{v.rate.y.toFixed(2)}%<em>{v.rate.ch < 0 ? "−" : "+"}{Math.abs(v.rate.ch).toFixed(2)}</em></strong></div>}
    <div className="td"><p>Today<span>{opened + passed ? `${opened + passed} signal${opened + passed > 1 ? "s" : ""}, ${opened} trade${opened === 1 ? "" : "s"}` : "no signal yet"}</span></p><strong className={tone(Math.round(pnl))}>{eur(pnl, Math.round(pnl) !== 0)}</strong></div>
  </div>;
}
