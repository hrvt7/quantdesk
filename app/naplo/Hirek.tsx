"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MACRO } from "@/lib/macro";
import { loadBars, type Bar } from "@/lib/market";
import { after, KINDS, kindOf, turns, type Item } from "@/lib/hirek";
import * as P from "@/lib/piacok";
import { loudOn, ring } from "./Szintor";

const BP = { timeZone: "Europe/Budapest" } as const, hhmm = (t: number) => new Date(t).toLocaleTimeString("hu-HU", { ...BP, hour: "2-digit", minute: "2-digit" });
/** News of the market being looked at. Short by default, opens for more. */
export default function Hirek({ k, now }: { k: string; now: number }) {
  const inst = P.inst(k)!, [d, setD] = useState<{ at: number; items: Item[] } | null>(null), [bad, setBad] = useState(false), [open, setOpen] = useState(false), [all, setAll] = useState(false), [bars, setBars] = useState<Bar[]>([]), told = useRef<number | null>(null);
  useEffect(() => {
    let stop = false; setD(null); told.current = null; const load = () => { if (document.visibilityState !== "visible" && !loudOn()) return; fetch(`/api/hirek?k=${encodeURIComponent(k)}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((x) => { if (!stop) { setD(x); setBad(false); } }).catch(() => { if (!stop) setBad(true); }); };
    load(); const t = setInterval(load, 120000); document.addEventListener("visibilitychange", load); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, [k]);
  useEffect(() => { let stop = false; setBars([]); const load = () => loadBars(inst.binance, "5m", 300).then((b) => { if (!stop) setBars(b); }).catch(() => {}); load(); const t = setInterval(load, 300000); return () => { stop = true; clearInterval(t); }; }, [inst]);
  const tn = useMemo(() => turns(d?.items ?? []), [d]), top = tn[0], fresh = top && now - top.at < 36e5 ? top : null;
  useEffect(() => { if (!d) return; const t = top?.at ?? 0; if (told.current == null) { told.current = t; return; } if (!top || t <= told.current) return; told.current = t; if (loudOn() && now - t < 36e5) ring(false, `Hír. ${KINDS[top.kind].loud}.`); }, [d, top]);   // eslint-disable-line react-hooks/exhaustive-deps -- once per news load
  const rows = (d?.items ?? []).map((x) => ({ ...x, kind: kindOf(x.title, x.feed) })), key = rows.filter((x) => x.kind), list = (open && all ? rows : key).slice(0, open ? 30 : 3), late = d ? now - d.at > 6e5 : false;
  const num = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("hu-HU", { minimumFractionDigits: Math.min(2, inst.digits), maximumFractionDigits: Math.min(2, inst.digits) })}`;
  return <section className={`hir${fresh ? " uj" : ""}${open ? " op" : ""}`} aria-label={`Hírek: ${inst.label}`}>
    <header><h3>Hírek · {inst.label}</h3>{fresh && <p role="status">{hhmm(fresh.at)} {KINDS[fresh.kind].loud}: {fresh.sources.join(", ")}</p>}<button className="ln" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Kevesebb" : "Több hír"}</button></header>
    {open && <div className="sg tabs" role="tablist" aria-label="Hírek szűrése">{([[false, "Ami számíthat"], [true, "Mind"]] as const).map(([v, l]) => <button key={l} role="tab" aria-selected={all === v} aria-pressed={all === v} onClick={() => setAll(v)}>{l}</button>)}</div>}
    {!d ? <p className="few">{bad ? "A hírek most nem érhetők el, két percenként újra próbálom." : "Töltöm a híreket…"}</p> : list.length ? <ul className="hli">{list.map((x) => { const m = open && x.kind && x.kind !== "piac" ? after(bars, x.at, now) : null; return <li key={x.url}><time>{hhmm(x.at)}</time><div>{x.kind && <em>{KINDS[x.kind].label}</em>}<a href={x.url} target="_blank" rel="noopener noreferrer nofollow">{x.title}</a>{open && <small>{x.source}{m != null && ` · ${inst.label} utána 15 perccel: ${num(m)}`}</small>}</div></li>; })}</ul> : <p className="few">Az elmúlt napban nem jött ide tartozó hír.</p>}
    {open && <p className="few">{late || bad ? `Utoljára ${hhmm(d?.at ?? now)}-kor frissült. ` : ""}Ismert szerkesztőségek címei, szavak alapján válogatva: a piac saját hírei, a világ nagy eseményei és a jegybankok. 5–15 percet késhetnek, az ár gyakran előbb mozdul.</p>}
  </section>;
}

const day = (t: number) => new Date(t).toLocaleString("hu-HU", { ...BP, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const until = (ms: number) => { const m = Math.round(ms / 6e4); return m < 60 ? `${m} perc múlva` : m < 2880 ? `${Math.round(m / 60)} óra múlva` : `${Math.round(m / 1440)} nap múlva`; };
/** The dated releases and decisions that touch this market, the nearest first. */
export function Naptar({ k, now }: { k: string; now: number }) {
  const inst = P.inst(k)!, [open, setOpen] = useState(false), all = MACRO.filter((e) => Date.parse(e.at) > now - 36e5 && (e.hits.includes("*") || e.hits.includes(k))), ev = all.slice(0, open ? 12 : 3);
  return <section className="hir" aria-label={`Naptár: ${inst.label}`}>
    <header><h3>Naptár · {inst.label}</h3>{all.length > 3 && <button className="ln" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Kevesebb" : "Több"}</button>}</header>
    {ev.length ? <ul className="hev">{ev.map((e) => { const t = Date.parse(e.at); return <li key={e.key}><b>{e.name}</b><span>{day(t)}, {t > now ? until(t - now) : "most jött ki"}</span><i className={e.impact === "magas" ? "hi" : ""}>{e.impact === "magas" ? "nagy hatás" : "közepes hatás"}</i></li>; })}</ul> : <p className="few">Nincs közelgő adat, ami ide tartozik.</p>}
  </section>;
}
