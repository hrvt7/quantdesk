"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type * as J from "@/lib/naplo";
import { ElemzesResz, useElemzes } from "./Elemzes";
import { useGap, type Quotes } from "./gap";
import GammaResz from "./GammaResz";
import Reszlet from "./Piackartya";
import Terv, { usePlan } from "./Terv";

export type Piac = { key: string; label: string; digits: number; px: number; ch: number; tr: number[]; move: ReturnType<typeof J.movement>; typ: number; shut: boolean };
/** Everything behind a market card in one window (Jan 1 audit: the card itself says one thing, the rest is here, each part named by its horizon): the plan, the reading of these minutes, the score with the timeframes, the next release and the newest headline. */
export default function Reszletek({ m, trades, sync, now, close }: { m: Piac; trades: J.Trade[]; sync: Quotes; now: number; close: () => void }) {
  const box = useRef<HTMLButtonElement>(null), feed = useElemzes(), { gap } = useGap(m.key, trades, sync), plan = usePlan(m.key), d = m.digits > 3 ? 4 : m.digits, p = (x: number) => (x + gap).toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d });
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (x: KeyboardEvent) => { if (x.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; was?.focus?.(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return createPortal(<div className="nj ovp"><div className="ov mid" onClick={(x) => x.target === x.currentTarget && close()}><div className="asw" role="dialog" aria-modal="true" aria-label={`Részletek, ${m.label}`}>
    <header><div><small>Részletek · {p(m.px)}{m.shut ? " · zárva" : ` · ${m.ch < 0 ? "−" : "+"}${Math.abs(m.ch).toFixed(2).replace(".", ",")}%`}</small><h2>{m.label}</h2></div><button ref={box} className="gh" onClick={close}>Bezár</button></header>
    {plan ? <Terv t={plan.plan} px={Math.abs((m.px + gap) / plan.px - 1) < 0.015 ? m.px + gap : plan.px} m={m.key} /> : <p className="few">Ehhez a piachoz nincs terv: a nagy irányt és a döntő szinteket 34 piacra számolom.</p>}
    <ElemzesResz k={m.key} feed={feed} gap={gap} trades={trades} />
    {m.key === "BTC" && <GammaResz px={m.px + gap} />}
    <section><h3>Pontszám és idősíkok: merre mozog most</h3><Reszlet k={m.key} n={0} now={now} st={{ tr: m.tr, ch: m.ch, typ: m.typ, ratio: m.move?.ratio ?? null, shut: m.shut }} /></section>
    <p className="few">A pontszám fele az irány négy idősíkon, fele az, mekkorát ment 24 óra alatt a szokásoshoz képest. Minden szám gyertyákból és a naptárból számolva. Háttér, nem belépőjel.</p>
  </div></div></div>, document.body);
}
