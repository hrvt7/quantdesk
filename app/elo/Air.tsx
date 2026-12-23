"use client";
// The picture that goes out on the stream (/elo?adas): the account, the AI's thoughts typed out one by one, and all markets along the bottom.
import { useEffect, useMemo, useRef, useState } from "react";
import type { Bar } from "@/lib/market";
import { onTicks } from "@/lib/ticks";
import { eur, fpx, mkt } from "@/lib/elo/en";
import { dayRef } from "@/lib/elo/events";
import { stat, type ShowData, type ShowNote } from "@/lib/elo/show";
import { Open, rate } from "./Desk";

const hm = (t: string | number) => new Date(t).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Thoughts({ notes }: { notes: ShowNote[] }) {
  const [i, setI] = useState(0), [n, setN] = useState(0), newest = notes[0]?.id, note = notes[i % Math.max(1, notes.length)];
  useEffect(() => { setI(0); }, [newest]);   // something new is said at once
  useEffect(() => {
    if (!note) return; const len = note.body.length; if (still()) { setN(len); } else setN(0); let k = 0;
    const type = still() ? null : setInterval(() => { k = Math.min(len, k + 1); setN(k); if (k === len && type) clearInterval(type); }, 34), next = setTimeout(() => setI((x) => (x + 1) % notes.length), len * 34 + 16000);
    return () => { if (type) clearInterval(type); clearTimeout(next); };
  }, [note?.id, i, notes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = !!note && n < note.body.length;
  return <div className="air-th"><header><h2>What the AI is thinking</h2><span className="eq" data-on={on} aria-hidden="true">{Array.from({ length: 9 }, (_, j) => <i key={j} style={{ animationDelay: `${-j * 0.37}s` }} />)}</span></header>
    {note ? <div className="th-now" data-on={on}><p><b>{note.title}</b><time>{hm(note.ts)}</time></p><span>{note.body.slice(0, n)}</span></div> : <div className="th-now"><span>Reading the market.</span></div>}
    {notes.length > 1 && <div className="th-bar" aria-hidden="true">{notes.map((x, j) => <i key={x.id} data-on={j === i % notes.length} />)}</div>}</div>;
}

export function Air({ d, equity, pct, up, px, now, market }: { d: ShowData | null; equity: number | null; pct: string; up: boolean; px: number | null; now: number; market: string }) {
  const o = (d?.trades ?? []).filter((t) => !t.closed_at), s = stat(d?.trades ?? []), last = d?.trades.find((x) => x.closed_at);
  // the last three market comments, the last news and the last decision, newest first
  const notes = useMemo(() => { const a = d?.notes ?? [], pick = [...a.filter((n) => n.kind === "gondolat" && n.symbol).slice(0, 3), ...a.filter((n) => n.kind === "gondolat" && !n.symbol).slice(0, 1), ...a.filter((n) => n.kind !== "gondolat").slice(0, 1)]; return pick.sort((x, y) => y.ts.localeCompare(x.ts)); }, [d]);
  return <div className="air">
    <div className="air-eq"><span>AI trader, virtual account</span><strong>{equity != null ? eur(equity) : "…"}</strong><em className={up ? "up" : "dn"}>{pct}</em><small>{s.n ? rate(s.n, s.wins) : "Started December 23 with €100,000"}</small></div>
    <div className="air-op">{o.length ? o.slice(0, 2).map((x) => <Open key={x.id} t={x} d={d!} px={px} market={market} />) : <p>No open position.{last ? ` Last trade: ${mkt(last.symbol)}, ${eur(Number(last.pnl), true)}.` : " Waiting for the next signal."}</p>}</div>
    <Thoughts notes={notes} />
    <p className="air-foot"><time>{now ? hm(now) : ""}</time>Virtual money, live prices. Not investment advice.</p>
  </div>;
}

/** Every market with its last 24 hours; prices flash as they tick. The percentage is today's change. */
export function Tape({ market, names, load }: { market: string; names: readonly (readonly [string, string])[]; load: (k: string) => Promise<Bar[]> }) {
  const [c, setC] = useState<Record<string, { s: number[]; ref: number }>>({}), [p, setP] = useState<Record<string, { v: number; f: number; n: number }>>({}), acc = useRef<Record<string, { v: number; f: number; n: number }>>({});
  useEffect(() => {
    let off = false; const get = () => names.forEach(([k]) => load(k).then((b) => { if (off || b.length < 2) return; setC((x) => ({ ...x, [k]: { s: b.slice(-97).map((q) => q.close), ref: dayRef(k, b, Date.now() / 1000) ?? b[0].close } })); acc.current[k] ??= { v: b[b.length - 1].close, f: 0, n: 0 }; if (k === "QQQ") acc.current[k].v = b[b.length - 1].close; }).catch(() => null));
    get(); const a = setInterval(get, 180e3), b = setInterval(() => setP({ ...acc.current }), 700);
    const un = onTicks((o) => { for (const [k, v] of Object.entries(o)) { const w = acc.current[k]; if (v && w && w.v !== v) acc.current[k] = { v, f: v > w.v ? 1 : -1, n: w.n + 1 }; } });
    return () => { off = true; clearInterval(a); clearInterval(b); un(); };
  }, [names, load]);
  return <div className="tape">{names.map(([k, n]) => { const b = c[k], q = p[k]; if (!b || !q) return <div key={k}><p>{n}</p><strong>…</strong></div>; const s = [...b.s.slice(0, -1), q.v], lo = Math.min(...s), hi = Math.max(...s), g = (q.v / b.ref - 1) * 100;
    return <div key={k} data-on={k === market} data-d={g < 0 ? -1 : 1}><p>{n}<span>{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)}%</span></p><strong key={q.n} data-f={q.f}>{fpx(k, q.v)}</strong><svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d={s.map((v, i) => `${i ? "L" : "M"}${((i / (s.length - 1)) * 100).toFixed(1)} ${(24 - ((v - lo) / (hi - lo || 1)) * 22).toFixed(1)}`).join("")} /></svg></div>; })}</div>;
}
