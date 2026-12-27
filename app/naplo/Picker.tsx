"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as P from "@/lib/piacok";

let kept: P.Item[] | null = null;
const Up = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 14l6-6 6 6" /></svg>;
const Off = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>;

/** Which markets the trader follows, and in what order. Every change is kept at once. */
export default function Picker({ list, put, close }: { list: P.Pick[]; put: (l: P.Pick[]) => void; close: () => void }) {
  const [all, setAll] = useState<P.Item[] | null>(kept), [bad, setBad] = useState(false), [q, setQ] = useState(""), [g, setG] = useState<P.Group>("index"), [many, setMany] = useState(40), box = useRef<HTMLInputElement>(null);
  const load = () => { setBad(false); fetch("/api/piacok").then((r) => (r.ok ? r.json() : Promise.reject())).then((x: P.Item[]) => { if (x.length > 100) kept = x; setAll(x); }).catch(() => setBad(true)); };
  useEffect(() => { if (!kept) load(); if (window.matchMedia("(pointer:fine)").matches) box.current?.focus(); const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const hits = useMemo(() => (all ? P.search(all, q, g) : []), [all, q, g]), has = new Set(list.map(([k]) => k)), full = list.length >= P.MOST;
  const flip = (i: P.Item) => { if (has.has(i.k)) { if (list.length > 1) put(list.filter(([k]) => k !== i.k)); } else if (!full) put([...list, [i.k, i.d]]); };
  const lift = (n: number) => { const l = [...list]; [l[n - 1], l[n]] = [l[n], l[n - 1]]; put(l); };
  return <div className="ov" onClick={(e) => e.target === e.currentTarget && close()}><div className="dt pick" role="dialog" aria-modal="true" aria-label="Figyelt piacok">
    <header><h2>Figyelt piacok</h2><button className="gh" onClick={close}>Kész</button></header>
    <ol className="own">{list.map(([k], n) => { const i = P.inst(k)!; return <li key={k} className={n < 4 ? "top4" : ""}><span><b>{i.label}</b><small>{P.ticker(k)}</small></span><button className="ib" disabled={!n} aria-label={`${i.label} feljebb`} title="Feljebb" onClick={() => lift(n)}><Up /></button><button className="ib" disabled={list.length < 2} aria-label={`${i.label} levétele`} title="Levétel" onClick={() => put(list.filter(([x]) => x !== k))}><Off /></button></li>; })}</ol>
    <p className="few">Az első négy látszik az irányítópulton. {full ? `Tele van, ${P.MOST} piac fér ki. Vegyél le egyet, ha mást tennél fel.` : `Legfeljebb ${P.MOST} piacot figyelhetsz.`}</p>
    <input ref={box} type="search" placeholder="Keresés: Tesla, US100, olaj" aria-label="Piac keresése" value={q} onChange={(e) => { setQ(e.target.value); setMany(40); }} />
    {!q.trim() && <div className="sg" role="group" aria-label="Fajta">{P.GROUPS.map(([k, l]) => <button key={k} aria-pressed={g === k} onClick={() => { setG(k); setMany(40); }}>{l}</button>)}</div>}
    {bad ? <p className="er">A lista most nem jött le. <button className="ln" onClick={load}>Újra</button></p> : !all ? <p className="few">Lista betöltése…</p> : !hits.length ? <p className="few">Erre nincs árforrásunk. Próbáld a rövidítésével.</p> :
      <ul className="hits">{hits.slice(0, many).map((i) => { const on = has.has(i.k); return <li key={i.k}><button aria-pressed={on} disabled={!on && full} onClick={() => flip(i)}><span><b>{i.l}</b><small>{i.t}</small></span><em>{on ? "Figyeled" : "Hozzáadom"}</em></button></li>; })}</ul>}
    {hits.length > many && <button className="gh" onClick={() => setMany(many + 60)}>Még {Math.min(60, hits.length - many)}</button>}
  </div></div>;
}
