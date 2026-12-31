"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as J from "@/lib/naplo";
import type { MacroEvent } from "@/lib/macro";

/** The calendar as a time line (Dec 31, Ádám: small cards hang from the days, a click makes them bigger; news and the day's result of the account together). Days without anything are only a tick on the ruler. */
export type Day = { d: string; net: number | null; pct: number | null; trades: J.Trade[]; ev: MacroEvent[] };
const add = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** Every day from the first closed trade (at least a week back) to the last known event. pct: the day's net result against the balance the day began with. */
export function days(ts: J.Trade[], ev: MacroEvent[], today: string, balance: number | null): Day[] {
  const by = new Map<string, J.Trade[]>(); for (const t of J.closed(ts)) { const k = J.dayOf(t.close!); by.set(k, [...(by.get(k) ?? []), t]); }
  const evs = new Map<string, MacroEvent[]>(); for (const e of ev) { const k = J.dayOf(e.at); evs.set(k, [...(evs.get(k) ?? []), e]); }
  const first = [add(today, -7), ...by.keys()].sort()[0], last = [add(today, 14), ...evs.keys()].sort().at(-1)!, all: Day[] = []; for (let d = first; d <= last; d = add(d, 1)) { const t = by.get(d) ?? []; all.push({ d, trades: t, net: t.length ? t.reduce((a, x) => a + J.net(x), 0) : null, pct: null, ev: (evs.get(d) ?? []).sort((a, b) => a.at.localeCompare(b.at)) }); }
  let bal = balance; for (let i = all.length - 1; i >= 0 && bal !== null; i--) if (all[i].net !== null) { bal -= all[i].net!; all[i].pct = bal > 0 ? (all[i].net! / bal) * 100 : null; } return all;
}
const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("hu-HU", o), hm = (iso: string) => new Date(iso).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
const money = (x: number, d = 0) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(x).toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d })} ${J.unit.s}`, pc = (x: number) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(x).toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const till = (s: number) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return s < 0 ? "megjelent" : d ? `${d} nap ${h} óra múlva` : h ? `${h} óra ${m} perc múlva` : `${m} perc múlva`; };
export default function Idovonal({ trades, events, now, balance, setOpen }: { trades: J.Trade[]; events: MacroEvent[]; now: number; balance: number | null; setOpen: (id: string) => void }) {
  const today = J.dayOf(new Date(now).toISOString()), [hi, setHi] = useState(false), [sel, setSel] = useState<string | null>(null), box = useRef<HTMLDivElement>(null), here = useRef<HTMLLIElement>(null), [month, setMonth] = useState(today.slice(0, 7));
  const list = useMemo(() => days(trades, events.filter((e) => !hi || e.impact === "magas"), today, balance), [trades, events, hi, today, balance]);
  const home = (smooth: boolean) => { const b = box.current, h = here.current; if (b && h && b.scrollWidth > b.clientWidth) b.scrollTo({ left: h.offsetLeft - Math.min(180, b.clientWidth / 4), behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" }); };
  useEffect(() => { home(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = () => { const b = box.current; if (!b) return; const x = b.scrollLeft + 120, li = [...b.querySelectorAll<HTMLElement>("li[data-d]")].find((e) => e.offsetLeft + e.offsetWidth > x); if (li) setMonth(li.dataset.d!.slice(0, 7)); };
  const go = (s: number) => box.current?.scrollBy({ left: s * box.current.clientWidth * 0.7, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const m = list.filter((x) => x.d.startsWith(month) && x.net !== null), sum = m.reduce((a, x) => a + x.net!, 0), plus = m.filter((x) => x.net! > 0).length, minus = m.filter((x) => x.net! < 0).length; let k = -1;
  return <section className="idv">
    <header><div><h2>{day(`${month}-15`, { year: "numeric", month: "long" })}</h2>{m.length ? <p><b className={sum >= 0 ? "up" : "dn"}>{money(sum)}</b> · {plus} pluszos, {minus} mínuszos nap</p> : <p>Ebben a hónapban még nincs lezárt kötés</p>}</div>
      <div className="idc"><label className="ck"><input type="checkbox" checked={hi} onChange={(e) => setHi(e.target.checked)} /> csak a nagy hírek</label><button className="gh" onClick={() => go(-1)} aria-label="Korábbi napok">‹</button><button className="gh" onClick={() => home(true)}>Ma</button><button className="gh" onClick={() => go(1)} aria-label="Későbbi napok">›</button></div></header>
    <div className="idb" ref={box} onScroll={onScroll} tabIndex={0} aria-label="Idővonal, vízszintesen görgethető"><ol>{list.map((x) => {
      const has = x.net !== null || x.ev.length > 0 || x.d === today, big = x.ev.some((e) => e.impact === "magas"), on = sel === x.d; if (has) k++;
      const tone = x.net !== null ? (x.net >= 0 ? "up" : "dn") : big ? "hi" : x.ev.length ? "mid" : "", next = x.ev.find((e) => Date.parse(e.at) > now) ?? x.ev[0];
      return <li key={x.d} data-d={x.d} ref={x.d === today ? here : undefined} className={`${has ? `has ${tone} l${k % 3}` : ""} ${x.d === today ? "ma" : ""} ${on ? "on" : ""}`}>
        <time dateTime={x.d}>{has ? <><b>{x.d === today ? "Ma" : day(x.d, { month: "short", day: "numeric" })}</b><small>{day(x.d, { weekday: "short" })}</small></> : <i />}</time>
        {has && <div className="idk"><button aria-expanded={on} onClick={() => setSel(on ? null : x.d)}>
          {x.net !== null ? <><strong>{money(x.net)}</strong><span>{x.pct !== null && <em>{pc(x.pct)}</em>} {x.trades.length} kötés</span></> : x.d === today ? <><strong>Ma</strong><span>még nincs lezárt kötés</span></> : null}
          {!on && next && <span className="nw"><b>{next.name}</b>{hm(next.at)}{x.ev.length > 1 && ` · még ${x.ev.length - 1}`}</span>}</button>
          {on && <div className="ido">{x.ev.length > 0 && <ul>{x.ev.map((e) => <li key={e.key}><b>{e.name}</b><span>{hm(e.at)} · {e.impact === "magas" ? "nagy hatás" : "közepes hatás"} · {till((Date.parse(e.at) - now) / 1000)}</span></li>)}</ul>}
            {x.trades.length > 0 && <ul className="tr">{x.trades.map((t) => <li key={t.id}><button className="ln" onClick={() => setOpen(t.id)}><span>{t.sym} {t.side === "buy" ? "vétel" : "eladás"} · {hm(t.close!)}</span><em className={J.net(t) >= 0 ? "up" : "dn"}>{money(J.net(t))}</em></button></li>)}</ul>}
            {!x.ev.length && !x.trades.length && <p>Nincs hír, és még nincs lezárt kötés.</p>}</div>}</div>}
      </li>; })}</ol></div>
    <p className="few">Kattints egy napra, és kinyílik. Zöld és piros: a számla aznapi eredménye. Arany: nagy hatású hír. Hír előtt két órával és utána egy órával a robotok sem nyitnak. Magyar idő szerint.</p>
  </section>;
}
