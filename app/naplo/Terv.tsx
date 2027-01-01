"use client";
import { createContext, useContext } from "react";
import type { Now } from "@/lib/coach";
import { WORD, findPlan, type Found, type Terv as T, type Wall } from "@/lib/terv";
import { useNotes } from "./figyelo";
import { n1, p0, priced, unitOf } from "@/lib/szam";

/** The plan (Jan 1, Ádám: "ne a jelzésbe írja bele, mert mire végigolvasom, nem is tudom megnyitni a pozíciót", then "inkább ide, az élő elemzés … felugró ablakba"): shown in the live analysis window of the market cards.
 *  which side the larger trends favour, the hourly close that opens either side, the levels after it, and what speaks for and against the next rule signal. Levels of the past, not a tested rule. */
/** The Coach's newest picture per market, for the market cards. */
export const Kepek = createContext<Record<string, Now>>({});
export { WORD, findPlan };
export function usePlan(k: string): Found { const kepek = useContext(Kepek), { notes } = useNotes(); return findPlan(k, kepek, notes); }
/** tr: the 1 hour, 4 hour and daily trend of the card, said as plain facts where the market has no plan (the stocks). */
export function Rovid({ k, px, tr }: { k: string; px?: number; tr?: number[] }) {
  const f = usePlan(k), w = (x: number) => (x > 0 ? "emelkedik" : x < 0 ? "esik" : "oldalaz");
  if (!f) return <div className="vd"><p><b>Nincs terv</b><span>{tr ? `a napi trend ${w(tr[2])}, a 4 órás ${w(tr[1])}; szinteket ehhez a piachoz nem számolok` : "ehhez a piachoz nem számolok szinteket"}</span></p></div>;
  return priced(k, () => { const t = f.plan, p = px && Math.abs(px / f.px - 1) < 0.015 ? px : f.px, lo = t.dn?.lo ?? null, hi = t.up?.hi ?? null, at = lo != null && hi != null ? Math.max(0, Math.min(1, (p - lo) / (hi - lo || 1))) : hi == null ? 0.9 : 0.1;
    return <div className="vd"><p><b className={t.bias > 0 ? "up" : t.bias < 0 ? "dn" : ""}>{WORD(t.bias)}</b><span>{t.bias ? `a napi és a heti trend ${t.bias > 0 ? "emelkedik" : "esik"}` : "a napi és a heti trend nem egyezik"}</span></p>
      <span className="pfb" style={{ "--at": `${at * 100}%` } as React.CSSProperties} role="img" aria-label={`Eladási oldal ${lo != null ? n1(lo) : "nincs"} alatt, vételi oldal ${hi != null ? n1(hi) : "nincs"} fölött`}><i /><span>{lo != null ? `${n1(lo)} alatt` : "nincs szint"}</span><span>{hi != null ? `${n1(hi)} fölött` : "nincs szint"}</span></span></div>; });
}
const rg = (w: Wall) => (p0(w.lo) === p0(w.hi) ? p0(w.lo) : `${p0(w.lo)}–${p0(w.hi)}`);
export default function Terv({ t, px, m }: { t: T; px: number; m: string }) {
  return priced(m, () => {
    const dir = (x: number) => (x > 0 ? "emelkedik" : "esik"), why = t.bias ? `A napi és a heti trend is ${dir(t.bias)}${t.trends[1] === t.bias ? ", a 4 órás is" : ""}.${t.trends[0] === -t.bias ? " Az órás most ellene megy." : ""}` : "A napi és a heti trend nem egyezik, a nagy kép egyik oldalt sem segíti.";
    const col = (s: 1 | -1) => { const w = s > 0 ? t.up : t.dn, g = s > 0 ? t.upGoals : t.dnGoals, edge = w && (s > 0 ? w.hi : w.lo), d = (p: number) => `${n1(Math.abs(p - px))}${unitOf(m)}`;
      return <div className={s > 0 ? "up" : "dn"}><h3>{s > 0 ? "Vételi oldal" : "Eladási oldal"}</h3>{edge != null ? <dl><div><dt>Órás zárás {s > 0 ? "fölötte" : "alatta"}</dt><dd>{n1(edge)}</dd><dd>{s * (edge - px) > 0 ? d(edge) : "megvan"}</dd></div>{g.map((p, i) => <div key={i}><dt>{i + 1}. szint utána</dt><dd>{n1(p)}</dd><dd>{d(p)}</dd></div>)}</dl> : <p className="few">{s > 0 ? "Fölfelé" : "Lefelé"} nincs közeli ismert szint.</p>}</div>; };
    const f = t.near;
    return <section className="kp1" aria-label="Terv"><header><h2>Terv</h2><strong className={t.bias > 0 ? "up" : t.bias < 0 ? "dn" : ""}>{WORD(t.bias)}</strong></header>
      <p className="kpy">{why}</p>
      <div className="kpw">{col(-1)}{col(1)}</div>
      <ul className="kpo">{t.dn && <li>Támasz {rg(t.dn)}: {t.dn.what.slice(0, 4).join(", ")}.</li>}{t.up && <li>Ellenállás {rg(t.up)}: {t.up.what.slice(0, 4).join(", ")}.</li>}{t.dn && t.up && <li>{n1(t.dn.lo)} és {n1(t.up.hi)} között nincs eldöntve az irány.</li>}{t.bias !== 0 && t.flip != null && <li>A napi trend {n1(t.flip)} {t.bias < 0 ? "fölötti" : "alatti"} napi zárásnál fordulna.</li>}</ul>
      {f && <dl className="kpn"><div><dt>A következő szabályjel a terv szerint</dt><dd>{f.name}, {f.side > 0 ? "vétel" : "eladás"} {n1(f.price)}-nál</dd></div>{f.pro.length > 0 && <div className="up"><dt>Mellette</dt>{f.pro.map((x, i) => <dd key={i}>{x}</dd>)}</div>}{f.con.length > 0 && <div className="dn"><dt>Ellene</dt>{f.con.map((x, i) => <dd key={i}>{x}</dd>)}</div>}</dl>}
      <small className="kpx">A múlt szintjei. A szint áttörése önmagában a mérésben nem volt nyerő belépő: tájékoztat, a jelek súlyán nem változtat. Óránként újraszámolja.</small></section>;
  });
}
