"use client";
import { useState } from "react";
import type { Now } from "@/lib/coach";
import { readMine, type Mine } from "@/lib/poz";

/** His open gold positions as the Coach sees them, and a line to type one in from an account that is not connected (Dec 31, Ádám: "be tudom neki írni, hogy a nyitott pozíción"). */
const n1 = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }), n2 = (x: number) => x.toLocaleString("hu-HU", { maximumFractionDigits: 2, useGrouping: false }), n0 = (x: number) => Math.round(Math.abs(x)).toLocaleString("hu-HU");
export default function Poz({ now, price, set, save }: { now?: Now | null; price?: number | null; set: object; save: (id: string, n: object) => Promise<boolean> }) {
  const mine = (set as { mine?: Mine[] }).mine ?? [], [x, setX] = useState(""), [m, setM] = useState(""), [busy, setBusy] = useState(false), own = now?.own ?? [], px = price && now && Math.abs(price - now.px) < 60 ? price : now?.px;
  const put = async (l: Mine[], ok: string) => { setBusy(true); const good = await save("0", { ...set, mine: l }); setBusy(false); setM(good ? ok : "Nem sikerült menteni, próbáld újra."); return good; };
  const add = async (e: React.FormEvent) => { e.preventDefault(); let i = 0; const s = Math.floor(Date.now() / 1000), l = readMine(x, () => `${s}${i++}`); if (!l) return setM("Ezt nem értem. Így írd: short 2 lot 3560,15 stop 3570,5"); if (mine.length + l.length > 12) return setM("Legfeljebb 12 pozíciót tudok követni."); if (await put([...mine, ...l], "Megvan, egy percen belül átnézem.")) setX(""); };
  return <section className="cd poz" aria-label="Nyitott pozícióid"><header><h2>Nyitott pozíciód</h2>{own.length > 0 && now && <small>{new Date(now.at * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" })}</small>}</header>
    {own.map((o, i) => { const pl = px ? o.side * (px - o.avg) * o.lots * o.perDollar : 0; return <article key={i} className={o.side > 0 ? "lng" : "sht"}>
      <header><p><b>{o.side > 0 ? "Vétel" : "Eladás"}</b> {n2(o.lots)} lot, {n1(o.avg)}{o.src === "sajat" && <small> beírt</small>}</p><strong className={pl >= 0 ? "plus" : "minus"}>{pl >= 0 ? "+" : "−"}{n0(pl)} {o.cur}</strong></header>
      <ol className="pls" aria-label="Célok">{o.steps.map((s, k) => <li key={k} className={k < o.hits ? "ok" : k === o.hits ? "nx" : ""}><b>{n1(s)}</b><span>{k < o.hits ? "megvan" : k < 2 ? "20 % ki" : "stop húzás"}</span></li>)}</ol>
      <ul className="cnl">{o.lines.map((t, k) => { const [a, ...r] = t.split(": "); return <li key={k}>{r.length ? <><b>{a}:</b> {r.join(": ")}</> : t}</li>; })}</ul></article>; })}
    {!own.length && <p className="few">{mine.length ? "Átnézem, egy percen belül itt lesz." : now?.mt5 ? "Most nincs nyitott aranypozíciód." : "Írd be, mid van nyitva, és onnantól követem. Az új demószámlád pozícióit magától látja majd, ha be van kötve."}</p>}
    <form onSubmit={add}><label htmlFor="pozi">Pozíció beírása</label><div><input id="pozi" value={x} onChange={(e) => setX(e.target.value)} placeholder="short 2 lot 3560,15 stop 3570,5" autoComplete="off" enterKeyHint="send" /><button className="gh" disabled={busy || !x.trim()}>Beírom</button></div><p role="status" className="few">{m}</p></form>
    {mine.length > 0 && <ul className="pml" aria-label="Beírt pozíciók">{mine.map((p) => <li key={p.id}><span>{p.side > 0 ? "Vétel" : "Eladás"} {n2(p.lots)} lot, {n1(p.entry)}{p.stop ? `, stop ${n1(p.stop)}` : ", nincs stop"}</span><button className="ln" disabled={busy} onClick={() => put(mine.filter((q) => q.id !== p.id), "Levettem.")}>Lezártam</button></li>)}</ul>}
  </section>;
}
