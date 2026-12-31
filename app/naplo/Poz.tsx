"use client";
import type { Now } from "@/lib/coach";
import { n1, priced } from "@/lib/szam";

/** His open gold positions from the connected MT5 account, with the plan for each (Dec 31, Ádám: only his real positions belong here, not the lab's). */
const n2 = (x: number) => x.toLocaleString("hu-HU", { maximumFractionDigits: 2, useGrouping: false }), n0 = (x: number) => Math.round(Math.abs(x)).toLocaleString("hu-HU");
export default function Poz({ now, price }: { now: Now; price?: number | null }) {
  const own = now.own ?? [], px = price && Math.abs(price / now.px - 1) < 0.015 ? price : now.px;
  return priced(now.m ?? "GOLD", () => <section className="cd poz" aria-label="Nyitott pozícióid"><header><h2>Nyitott pozíciód</h2><small>{new Date(now.at * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" })}</small></header>
    {own.map((o, i) => { const pl = px ? o.side * (px - o.avg) * o.lots * o.perDollar : 0; return <article key={i} className={o.side > 0 ? "lng" : "sht"}>
      <header><p><b>{o.side > 0 ? "Vétel" : "Eladás"}</b> {n2(o.lots)} lot, {n1(o.avg)}</p><strong className={o.side * (px - o.avg) >= 0 ? "plus" : "minus"}>{o.perDollar ? <>{pl >= 0 ? "+" : "−"}{n0(pl)} {o.cur}</> : <>{o.side * (px - o.avg) >= 0 ? "+" : "−"}{n1(Math.abs(px - o.avg))} $ <small>az árban</small></>}</strong></header>
      <ol className="pls" aria-label="Célok">{o.steps.map((s, k) => <li key={k} className={k < o.hits ? "ok" : k === o.hits ? "nx" : ""}><b>{n1(s)}</b><span>{k < o.hits ? "megvan" : k < 2 ? "20 % ki" : "stop húzás"}</span></li>)}</ol>
      <ul className="cnl">{o.lines.map((t, k) => { const [a, ...r] = t.split(": "); return <li key={k}>{r.length ? <><b>{a}:</b> {r.join(": ")}</> : t}</li>; })}</ul></article>; })}
  </section>);
}
