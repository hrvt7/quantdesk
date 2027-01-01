"use client";
import { useEffect, useState } from "react";
import type { Temak as T } from "@/lib/temak";

const pc = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(0)}%`, cl = (x: number) => (x >= 0 ? "up" : "dn");
/** The strongest US share themes of the last half year, the known companies behind them and today's headlines. What to look at, not what to buy (lib/temak.ts). */
export default function Temak() {
  const [t, set] = useState<T | null | undefined>(undefined);
  useEffect(() => { let stop = false; fetch("/api/temak").then((r) => (r.ok ? r.json() : null)).then((x: T | null) => { if (!stop) set(x?.top ? x : null); }).catch(() => { if (!stop) set(null); }); return () => { stop = true; }; }, []);
  return <section className="cd" aria-label="Részvénytémák"><div className="pfh"><h2>Részvénytémák</h2>{t && <p className="few">{new Date(`${t.day}T12:00:00Z`).toLocaleDateString("hu-HU", { month: "long", day: "numeric", timeZone: "UTC" })} záró · S&amp;P 500 fél év alatt {pc(t.spy.m6)}</p>}</div>
    {!t ? <p className="few">{t === undefined ? "Betöltés…" : "A témák most nem érhetők el."}</p> : <>
      <ul className="tml">{t.top.map((x) => <li key={x.s}><details><summary><span className="nm">{x.rank}. {x.name}<small>{x.was == null ? "új a listán" : x.was === x.rank ? "egy hónapja is itt állt" : `egy hónapja a ${x.was}. helyen`}</small></span><span className="px"><b className={cl(x.p.m6)}>{pc(x.p.m6)}</b><small>fél év</small></span><span className="px"><b className={cl(x.p.m1)}>{pc(x.p.m1)}</b><small>egy hónap</small></span></summary>
        <table><thead><tr><th>Ismert cég</th><th>Fél év</th><th>Egy hónap</th><th>Éves csúcstól</th></tr></thead><tbody>{x.co.map((c) => <tr key={c.s}><td>{c.s}</td><td className={cl(c.m6)}>{pc(c.m6)}</td><td className={cl(c.m1)}>{pc(c.m1)}</td><td>{c.high > -0.5 ? "csúcson" : pc(c.high)}</td></tr>)}</tbody></table>
        {x.news.length > 0 && <ul className="tmn">{x.news.map((n) => <li key={n.u}><a href={n.u} target="_blank" rel="noopener noreferrer nofollow" lang="en">{n.t}</a><small>{n.src}</small></li>)}</ul>}
        <p className="few">A téma mérőszáma a {x.s} nevű alap.</p></details></li>)}</ul>
      <p className="few">Mit érdemes megnézni, nem vételi jel. Lemértem: a három legerősebb téma havi követése 20 év alatt évi 9,7%-ot hozott, az S&amp;P 500 10,5%-ot, nagyobb esésekkel.</p></>}
  </section>;
}
