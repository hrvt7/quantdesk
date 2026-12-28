"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadBars, type Bar } from "@/lib/market";
import { after, KINDS, kindOf, turns, type Item } from "@/lib/hirek";
import * as P from "@/lib/piacok";
import { loudOn, ring } from "./Szintor";

const hhmm = (t: number) => new Date(t).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
/** The running news story next to the chart: what matters first, and what the price did after it. */
export default function Hirek({ k, now }: { k: string; now: number }) {
  const inst = P.inst(k)!, [d, setD] = useState<{ at: number; topic: string; items: Item[] } | null>(null), [bad, setBad] = useState(false), [open, setOpen] = useState(false), [all, setAll] = useState(false), [bars, setBars] = useState<Bar[]>([]), told = useRef<number | null>(null);
  useEffect(() => {
    let stop = false; const load = () => { if (document.visibilityState !== "visible" && !loudOn()) return; fetch("/api/hirek").then((r) => (r.ok ? r.json() : Promise.reject())).then((x) => { if (!stop) { setD(x); setBad(false); } }).catch(() => { if (!stop) setBad(true); }); };
    load(); const t = setInterval(load, 120000); document.addEventListener("visibilitychange", load); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, []);
  useEffect(() => { let stop = false; const load = () => loadBars(inst.binance, "5m", 300).then((b) => { if (!stop) setBars(b); }).catch(() => {}); load(); const t = setInterval(load, 300000); return () => { stop = true; clearInterval(t); }; }, [inst]);
  const tn = useMemo(() => turns(d?.items ?? []), [d]), top = tn[0], fresh = top && now - top.at < 36e5 ? top : null;
  useEffect(() => { if (!d) return; const t = top?.at ?? 0; if (told.current == null) { told.current = t; return; } if (!top || t <= told.current) return; told.current = t; if (loudOn() && now - t < 36e5) ring(false, `${d.topic}. ${KINDS[top.kind].loud}.`); }, [d, top]);   // eslint-disable-line react-hooks/exhaustive-deps -- once per news load
  if (!d) return bad ? <div className="hir"><p className="few">A hírfolyam most nem érhető el, két percenként újra próbálom.</p></div> : null;
  const rows = d.items.map((x) => ({ ...x, kind: kindOf(x.title) })), key = rows.filter((x) => x.kind), list = (all ? rows : key).slice(0, all ? 40 : 12), late = now - d.at > 6e5;
  const num = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("hu-HU", { minimumFractionDigits: Math.min(2, inst.digits), maximumFractionDigits: Math.min(2, inst.digits) })}`;
  const last = key[0] ?? rows[0];
  return <section className={`hir${fresh ? " uj" : ""}`} aria-label={`Hírek: ${d.topic}`}>
    <button className="hih" aria-expanded={open} onClick={() => setOpen(!open)}><b>{d.topic}</b><span role="status">{fresh ? `${hhmm(fresh.at)} ${KINDS[fresh.kind].loud}: ${fresh.sources.join(", ")}` : last ? `${hhmm(last.at)} ${last.title}` : "Az elmúlt napban nem jött hír."}</span><i>{open ? "Bezár" : "Hírek"}</i></button>
    {open && <><div className="sg tabs" role="tablist" aria-label="Hírek szűrése">{([[false, "Ami számíthat"], [true, "Mind"]] as const).map(([v, l]) => <button key={l} role="tab" aria-selected={all === v} aria-pressed={all === v} onClick={() => setAll(v)}>{l}</button>)}</div>
      {list.length ? <ul>{list.map((x) => { const m = x.kind ? after(bars, x.at, now) : null; return <li key={x.url}><time>{hhmm(x.at)}</time><div>{x.kind && <em>{KINDS[x.kind].label}</em>}<a href={x.url} target="_blank" rel="noopener noreferrer nofollow">{x.title}</a><small>{x.source}{m != null && ` · ${inst.label} utána 15 perccel: ${num(m)}`}</small></div></li>; })}</ul> : <p className="few">Új csapásról, válaszról vagy tárgyalásról most nincs hír.</p>}
      <p className="few">{late || bad ? `Utoljára ${hhmm(d.at)}-kor frissült. ` : ""}Ismert szerkesztőségek címei, szavak alapján válogatva. 5–15 percet késhetnek, az ár gyakran előbb mozdul. Az ármozgás nem biztos, hogy a hír miatt volt.</p></>}
  </section>;
}
