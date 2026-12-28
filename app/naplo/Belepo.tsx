"use client";
import { useMemo, useState } from "react";
import * as B from "@/lib/belepo";
import * as J from "@/lib/naplo";

type Save = (id: string, n: object) => Promise<boolean>;
type P = { notes: Record<string, J.Note>; set: J.Settings; save: Save; now: number };
const eur = (x: number) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${J.unit.s}`, tone = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : "");
const at = (t: string) => new Date(t).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
export function WhyPick({ set, value, pick, off }: { set: J.Settings; value?: string; pick: (v: string | undefined) => void; off?: boolean }) {
  const l = B.setupsOf(set), all = value && !l.includes(value) ? [...l, value] : l;
  return <div className="pk">{all.map((k) => <button type="button" key={k} disabled={off} aria-pressed={value === k} onClick={() => pick(value === k ? undefined : k)}>{k}</button>)}</div>;
}
/** Asks for the reason of one unmarked entry at a time, answered with one tap. fresh: on the chart, only what is open or was opened in the last hour. */
export function Miert({ trades, notes, set, save, now, fresh }: P & { trades: J.Trade[]; fresh?: boolean }) {
  const [done, setDone] = useState<string[]>([]), [skip, setSkip] = useState<string[]>([]), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  const wait = useMemo(() => B.entries(trades).filter((e) => !B.whyOf(e, notes)).reverse(), [trades, notes]), left = wait.filter((e) => !done.includes(e.id) && !skip.includes(e.id) && (!fresh || !e.closed || now - Date.parse(e.open) < 36e5)), e = left[0]; if (!e) return null;
  const mark = async (why: string | undefined) => { if (!why || busy) return; setBusy(true); setBad(false); let ok = true; const whyAt = new Date().toISOString(); for (const id of e.ids) ok = (await save(id, { ...notes[id], why, whyAt })) && ok; if (ok) setDone((x) => [...x, e.id]); else setBad(true); setBusy(false); };
  return <section className="cd why" aria-label="Miért léptél be?"><header><h2>Miért léptél be?</h2><p>{e.sym} {e.side === "buy" ? "vétel" : "eladás"} {e.lots.toLocaleString("hu-HU", { maximumFractionDigits: 2 })}, {at(e.open)}{e.closed && <b className={tone(e.net)}> {eur(e.net)}</b>}</p><button className="ln" onClick={() => setSkip((x) => [...x, e.id])}>Kihagyom</button></header>
    <WhyPick set={set} pick={mark} off={busy} />{(bad || left.length > 1) && <p className="few" role="status">{bad ? "Nem sikerült menteni, próbáld újra." : `Még ${left.length - 1} vár jelölésre.`}</p>}</section>;
}
const SAY = (r: B.Line) => (r.verdict === "keves" ? `kevés, ${J.NEED.some} alatt még semmit nem mutat` : r.verdict === "gyulik" ? `gyűlik, még ${J.NEED.enough - r.n} kell az ítélethez` : r.verdict === "hozza" ? "hozza a pénzt" : r.verdict === "viszi" ? "viszi a pénzt" : r.need ? `még nem dönthető el, nagyjából ${r.need} belépő kellene hozzá` : "nem látszik benne sem plusz, sem mínusz");
export function Belepok({ list, own, notes, set, save, now }: P & { list: J.Trade[]; own: J.Trade[] }) {
  const t = useMemo(() => B.table(B.entries(list), notes), [list, notes]), max = Math.max(1, ...t.rows.map((r) => Math.abs(r.net))), l = B.setupsOf(set), [x, setX] = useState(""), [m, setM] = useState(""), top = t.rows.find((r) => r.verdict === "hozza"), low = [...t.rows].reverse().find((r) => r.verdict === "viszi");
  const put = async (v: string[] | null) => { if (!v) return setM("Ez már szerepel, túl hosszú, vagy betelt a lista."); if (await save("0", { ...set, setups: v })) { setX(""); setM("Elmentve."); } else setM("Nem sikerült menteni, próbáld újra."); };
  return <><Miert trades={own} notes={notes} set={set} save={save} now={now} />
    <section className="cd"><header><h2>Melyik belépőd hozza a pénzt</h2><small>díjak után, {t.marked} megjelölt a {t.all} lezárt belépőből</small></header>
      {t.rows.length ? <><p className="big">{top ? `${top.k}: ez hozza a pénzt, ${top.n} belépőből ${eur(top.net)}.` : "Még egyik belépőről sem mondható ki, hogy hozza a pénzt."}{low && <small>{low.k}: ez viszi, {low.n} belépőből {eur(low.net)}.</small>}</p>
        <ul className="bel">{t.rows.map((r) => <li key={r.k} className={r.verdict === "keves" ? "thin" : ""}><b>{r.k}</b><em className={tone(r.net)}>{eur(r.net)}</em><span>{r.n} belépő, {r.wins} nyerő, átlag {eur(r.avg)}{r.late > 0 && `, ${r.late} utólag jelölve`}</span><span>{SAY(r)}</span><i className={tone(r.net)} style={{ width: `${(Math.abs(r.net) / max) * 100}%` }} /></li>)}</ul></>
        : <p className="few">Itt fog látszani, melyik belépőfajta termel. Jelöld meg egy kattintással, miért léptél be, a többit a kötésekből számolom.</p>}
      <p className="few">Több egymás utáni kattintás ugyanabba az irányba, öt percen belül, egy belépőnek számít. Ha már az eredmény ismeretében jelölsz, könnyű szépíteni, ezért írom ki, hány ilyen van.</p></section>
    <section className="cd"><header><h2>A belépőid listája</h2></header><ul className="bll">{l.map((k) => <li key={k}>{k}{l.length > 1 && <button className="ln" aria-label={`${k} törlése a listáról`} onClick={() => put(l.filter((y) => y !== k))}>Levétel</button>}</li>)}</ul>
      <form className="bln" onSubmit={(e) => { e.preventDefault(); put(B.added(l, x)); }}><input aria-label="Új belépőfajta neve" placeholder="Új fajta neve" maxLength={B.LONG} value={x} onChange={(e) => setX(e.target.value)} /><button className="gh">Hozzáadás</button><small role="status">{m}</small></form><p className="few">Ha leveszel egyet, a régi jelölések megmaradnak.</p></section></>;
}
