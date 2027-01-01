"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Note } from "@/lib/figyelo-piac";
import { GROUPS, WATCH, type Group, type Watch } from "@/lib/figyelolista";
import { marketOpen } from "@/lib/hours";
import { n1, priced } from "@/lib/szam";
import Terv from "./Terv";

/** The watch over some thirty markets (Jan 1, Ádám: "az US30-at nézzük akkor ugyanígy, és az összes többi releváns piacot"): one line each, the ones nearest to their deciding hourly close first, the whole plan on a tap. */
const BP = { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" } as const, hm = (s: number) => new Date(s * 1000).toLocaleTimeString("hu-HU", BP), IX = new Map(WATCH.filter((w) => w.ix).map((w) => [w.ix!, w.k])), TOP = 8;
type Line = { w: Watch; n: Note; px: number; lo: number | null; hi: number | null; rank: number; go: boolean };
export function lineOf(w: Watch, n: Note, live: number | undefined): Line {
  const px = live && Math.abs(live / n.px - 1) < 0.05 ? live : n.px, lo = n.plan.dn?.lo ?? null, hi = n.plan.up?.hi ?? null, b = n.plan.bias, go = !!n.brk && n.brk.held && n.brk.ago <= 3 && n.brk.s === b;   // go: it has just closed through a level in the direction of the large trend
  const d = (s: 1 | -1) => { const e = s > 0 ? hi : lo; return e == null ? 9 : Math.max(0, (s * (e - px)) / n.plan.adr); }, near = b ? d(b) : Math.min(d(1), d(-1)) + 1;
  return { w, n, px, lo, hi, go, rank: (n.shut ? 100 : 0) + (go ? -10 + n.brk!.ago : near) };
}
export default function Piacfigyelo() {
  const [notes, setNotes] = useState<Note[] | null>(null), [bad, setBad] = useState(false), [live, setLive] = useState<Record<string, number>>({}), [g, setG] = useState<Group | null>(null), [all, setAll] = useState(false), [open, setOpen] = useState<string | null>(null);
  useEffect(() => { let stop = false; const go = async () => { if (document.visibilityState === "hidden") return; try { const r = await fetch("/api/figyelo"), d = await r.json(); if (!stop) { if (r.ok && Array.isArray(d)) { setNotes(d); setBad(false); } else setBad(true); } } catch { if (!stop) setBad(true); } };
    go(); const t = setInterval(go, 60000); document.addEventListener("visibilitychange", go); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", go); }; }, []);
  // the exchange hands out all its dollar indices in one answer; currencies, US30, DAX and Nikkei keep the last hourly close
  useEffect(() => { let stop = false; const go = async () => { if (document.visibilityState === "hidden") return; try { const j = (await (await fetch("https://www.okx.com/api/v5/market/index-tickers?quoteCcy=USD", { cache: "no-store" })).json()) as { data?: { instId: string; idxPx: string }[] }, o: Record<string, number> = {}, t = Date.now() / 1000; for (const x of j.data ?? []) { const k = IX.get(x.instId); if (k && marketOpen(k, t) && Number(x.idxPx) > 0) o[k] = Number(x.idxPx); } if (!stop) setLive(o); } catch { /* the last close stays */ } };
    go(); const t = setInterval(go, 10000); return () => { stop = true; clearInterval(t); }; }, []);
  const lines = useMemo(() => { const m = new Map((notes ?? []).map((n) => [n.k, n])); return WATCH.flatMap((w) => { const n = m.get(w.k); return n ? [lineOf(w, n, live[w.k])] : []; }).sort((a, b) => a.rank - b.rank); }, [notes, live]);
  const list = lines.filter((x) => !g || x.w.g === g), shown = all || g ? list : list.slice(0, TOP), cur = lines.find((x) => x.w.k === open);
  return <section className="cd" aria-label="Piacfigyelő"><div className="pfh"><h2>Piacfigyelő</h2><div className="sg" role="group" aria-label="Melyik piacokat mutassa"><button aria-pressed={!g} onClick={() => setG(null)}>Mind</button>{GROUPS.map(([k, l]) => <button key={k} aria-pressed={g === k} onClick={() => setG(k)}>{l}</button>)}</div></div>
    {!lines.length ? <p className="few">{bad ? "A piacfigyelő most nem érhető el, percenként újra próbálom." : "Betöltés…"}</p> : <>
      <ul className="pfl">{shown.map((x) => priced(x.w.k, () => { const { n, px, lo, hi } = x, ch = (px / (n.px / (1 + n.ch / 100)) - 1) * 100, over = hi != null && px > hi ? 1 : lo != null && px < lo ? -1 : 0, b = n.plan.bias, at = lo != null && hi != null ? Math.max(0, Math.min(1, (px - lo) / (hi - lo || 1))) : hi == null ? 0.9 : 0.1;
        return <li key={x.w.k}><button className={n.shut ? "shut" : ""} onClick={() => setOpen(x.w.k)} aria-haspopup="dialog"><span className="nm">{x.w.l}<small>{x.w.t}{n.shut ? " · zárva" : ""}</small></span><span className="px">{n1(px)}<small className={ch >= 0 ? "up" : "dn"}>{ch >= 0 ? "+" : "−"}{Math.abs(ch).toFixed(2).replace(".", ",")}%</small></span><span className={`bs ${b > 0 ? "up" : b < 0 ? "dn" : ""}`}>{b > 0 ? "Vétel" : b < 0 ? "Eladás" : "Kivárás"}</span>
          <span className="pfb" style={{ "--at": `${at * 100}%` } as React.CSSProperties}><i /><span>{lo != null ? `${n1(lo)} alatt` : "nincs szint"}</span><span>{hi != null ? `${n1(hi)} fölött` : "nincs szint"}</span></span>
          <span className="st">{over ? `Most ${over > 0 ? "fölötte" : "alatta"}, az órás zárás dönt` : n.brk ? <><b className={n.brk.s > 0 ? "up" : "dn"}>{n.brk.s > 0 ? "Föl" : "Le"}tört</b> {hm(n.brk.t)}, {n1(n.brk.p)}{n.brk.held ? "" : ", visszajött"}</> : "Két szint között"}</span></button></li>; }))}</ul>
      {!g && list.length > TOP && <button className="gh" onClick={() => setAll(!all)}>{all ? "Csak az első nyolc" : `Mind a ${list.length} piac`}</button>}
      <p className="few">Elöl az áll, amelyik most tört át egy szintet a nagy trend irányába, utána az, amelyik a legközelebb van hozzá. A szintek a múltból jönnek. Lemértem: a szint áttörése után belépni önmagában veszteséges volt aranyon 15 év, Bitcoinon és Ethereumon 7 év alatt, a törések többsége visszajött. Ezért ez térkép, nem belépőjel, és értesítést nem küldök róla.</p></>}
    {cur && <Ablak x={cur} close={() => setOpen(null)} />}</section>;
}
function Ablak({ x, close }: { x: Line; close: () => void }) {
  const box = useRef<HTMLButtonElement>(null);
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; was?.focus?.(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return createPortal(<div className="nj ovp"><div className="ov mid" onClick={(e) => e.target === e.currentTarget && close()}><div className="asw" role="dialog" aria-modal="true" aria-label={`Terv, ${x.w.l}`}>
    <header><div><small>{x.w.t} · {x.n.shut ? "zárva, utolsó ár" : "most"} {priced(x.w.k, () => n1(x.px))}</small><h2>{x.w.l}</h2></div><button ref={box} className="gh" onClick={close}>Bezár</button></header>
    <Terv t={x.n.plan} px={x.px} m={x.w.k} /></div></div></div>, document.body);
}
