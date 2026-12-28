"use client";
import { useState } from "react";
import { lotFor, lossAt } from "@/lib/lot";
import { worth } from "@/lib/prop";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";

const n = (s: string) => +s.replace(/\s/g, "").replace(",", "."), hu = (x: number, d = 2) => x.toLocaleString("hu-HU", { maximumFractionDigits: d }), eur = (x: number) => `${Math.round(x).toLocaleString("hu-HU")} ${J.unit.s}`;
/** Stop distance in, lot out: sized to the trader's own limit per trade, with what his usual size would cost at the same stop. */
export default function Lot({ k, trades, risk }: { k: string; trades: J.Trade[]; risk: number }) {
  const inst = P.inst(k)!, [d, setD] = useState(""), mine = trades.filter((t) => J.marketOf(t.sym) === k), sym = mine[0]?.sym, w = sym ? worth(trades, sym) : null;
  const last = J.closed(mine).filter((t) => t.lots > 0).slice(-1)[0], fee = last ? Math.abs(last.fee ?? 0) / last.lots : 0, dist = n(d), r = w ? lotFor(risk, dist, w, fee) : null, usual = last && w && dist > 0 ? lossAt(last.lots, dist, w, fee) : null;
  return <section className="lot" aria-label={`Lotkalkulátor: ${inst.label}`}>
    <h3>Lot a határodhoz · {inst.label}</h3>
    {!w ? <p className="few">Ezen a piacon még nincs lezárt kötésed, abból tudnám, mennyit ér egy lot. Az első után itt számolok.</p> : <>
      <label>Stop távolsága az árban<input inputMode="decimal" placeholder={inst.digits > 3 ? "pl. 0,0015" : "pl. 5"} value={d} onChange={(e) => setD(e.target.value)} /></label>
      <p className="lor" role="status">{!d ? <span>Írd be, milyen messze lesz a stop a belépőtől.</span> : !r ? <span>Ezt a számot nem értem.</span> : r.lot >= 0.01 ? <><b>{hu(r.lot)} lot</b><span>ezzel a bukó legfeljebb {eur(r.loss)}, a határod {eur(risk)}</span></> : <><b>Túl messze van</b><span>a legkisebb lottal is több lenne a bukó, mint {eur(risk)}</span></>}</p>
      {usual != null && r && last.lots > r.lot && <p className="few">A legutóbbi méreteddel ({hu(last.lots)} lot) ugyanez a stop <b>{eur(usual)}</b> bukó lenne, díjjal együtt.</p>}</>}
  </section>;
}
