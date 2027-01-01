"use client";
import { useEffect, useState } from "react";
import type { Now, Row } from "@/lib/coach";
import { n1, p0, priced } from "@/lib/szam";
import { parts } from "./Uzenetek";
import { WORD } from "./Terv";

/** The Coach's picture in groups (Dec 31, Ádám: "minden jobban átlátható legyen, meg olyan infókat, amik összefüggnek, egy helyen lássam"): where the price is and which close decides; which way the trends point; what is still coming. */
const cap = (x: number) => Math.max(0, Math.min(1, x)), TR = ["Órás", "4 órás", "Napi", "Heti"];
const span = (r: Row) => (r.to != null && p0(r.to) !== p0(r.p) ? `${p0(Math.min(r.p, r.to))}–${p0(Math.max(r.p, r.to))}` : p0(r.p)), hm = (s: number) => new Date(s * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
const NAME: Record<string, string> = { BTC: "Bitcoin", ETH: "Ethereum", SILVER: "Ezüst", EURUSD: "EUR/USD" };
export default function Kep({ now, price, big }: { now: Now; price?: number | null; big?: string | null }) {
  const [t, setT] = useState(() => Math.floor(Date.now() / 1000)); useEffect(() => { const i = setInterval(() => setT(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(i); }, []);
  const px = price && Math.abs(price / now.px - 1) < 0.015 ? price : now.px, b = now.bars ?? [], left = 900 - (t % 900), hour = b.length > 4 ? px - b[b.length - 5][3] : 0, bd = now.band, at = bd ? cap((px - bd.lo) / (bd.hi - bd.lo || 1)) : 0.5, N = 26, old = t - now.at > 240;
  const lo = Math.min(px, ...b.map((x) => x[2])), hi = Math.max(px, ...b.map((x) => x[1])), y = (p: number) => 56 - ((p - lo) / (hi - lo || 1)) * 52, tv = now.plan ?? null, tr = now.trends ?? [], up = tr.filter((x) => x > 0).length, dn = tr.filter((x) => x < 0).length;
  const big1 = big && big.replace(/^<b>.*<\/b>\n/, "").replace(/\n/g, "\n\n");
  const next = (s: 1 | -1) => (s > 0 ? now.rows.filter((r) => r.kind === "ceil" && r.p > (bd?.hi ?? px)).at(-1) : now.rows.find((r) => r.kind === "floor" && r.p < (bd?.lo ?? px))), near = now.lines.find((l) => l.startsWith("Legközelebbi szabály: "))?.slice(22);
  const way = (s: 1 | -1) => { const a = bd && (s > 0 ? bd.bodyHi : bd.bodyLo), z = bd && (s > 0 ? bd.hi : bd.lo), g = next(s), d = (p: number) => { const x = s * (p - px); return x > 0 ? `${n1(x)} $` : "átlépte"; };
    return <div className={s > 0 ? "up" : "dn"}><h3>{s > 0 ? "Fölfelé" : "Lefelé"}</h3><dl>{a != null && z != null && <><div><dt>Első jel</dt><dd>{n1(a)}</dd><dd>{d(a)}</dd></div><div><dt>Megerősítés</dt><dd>{n1(z)}</dd><dd>{d(z)}</dd></div></>}<div><dt>{s > 0 ? "Plafon" : "Padló"}</dt><dd>{g ? span(g) : "nincs"}</dd><dd>{g ? `${n1(Math.abs(g.p - px))} $` : ""}</dd></div></dl></div>; };
  return priced(now.m ?? "GOLD", () => <>
    <section className="kp1" aria-label="Ár és sáv"><header><div><h2>{NAME[now.m ?? ""] ?? "Arany"}</h2><strong>{n1(px)}</strong><p className={hour >= 0 ? "up" : "dn"}>{hour >= 0 ? "↑" : "↓"} {n1(Math.abs(hour))} $ egy óra alatt</p></div>
      <svg viewBox={`0 0 ${b.length * 7 || 7} 60`} role="img" aria-label="Az utolsó hét óra negyedórás gyertyái">{b.map((x, i) => <g key={i} className={x[3] >= x[0] ? "up" : "dn"} opacity={0.35 + (0.65 * i) / b.length}><line x1={i * 7 + 3.5} x2={i * 7 + 3.5} y1={y(x[1])} y2={y(x[2])} strokeWidth="1" /><line x1={i * 7 + 3.5} x2={i * 7 + 3.5} y1={y(Math.max(x[0], x[3]))} y2={y(Math.min(x[0], x[3])) + 0.8} strokeWidth="4.4" strokeLinecap="round" /></g>)}</svg></header>
      {bd ? <><div className="tk" role="img" aria-label={`A sáv ${n1(bd.lo)} és ${n1(bd.hi)} között, az ár ${Math.round(at * 100)} százaléknál`}>{Array.from({ length: N }, (_, i) => { const p = (i + 0.5) / N, me = Math.abs(p - at) <= 0.5 / N + 1e-9; return <i key={i} className={me ? "me" : p < 0.34 ? "dn" : p > 0.66 ? "up" : ""} style={{ opacity: me ? 1 : 0.25 + 0.65 * Math.exp(-((p - at) ** 2) / 0.02) }} />; })}</div><p className="kpe"><span>{n1(bd.lo)}</span><span>{px < bd.lo ? "a negyedórás sáv alatt" : px > bd.hi ? "a negyedórás sáv fölött" : "negyedórás sáv"}</span><span>{n1(bd.hi)}</span></p></> : <p className="few">Most nincs szűk sáv, az ár mozgásban van.</p>}
      <div className="kpw">{way(-1)}{way(1)}</div>
      {now.shut ? <footer><p><span>A piac zárva</span></p><small>A kép és a terv az utolsó nyitott óra szerinti.</small></footer> : <footer><p><span>Zárásig</span><b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</b></p><div className="sg15" aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <i key={i} className={i < Math.ceil((900 - left) / 60) ? "on" : ""} />)}</div><small>{old ? `Nem frissül, utolsó: ${hm(now.at)}` : "Csak a negyedórás zárás számít."}</small></footer>}
      <details><summary>Minden szint</summary><ol className="lad">{now.rows.map((r, i) => <li key={i} className={r.kind}><strong>{r.to != null ? span(r) : n1(r.p)}</strong><span>{r.what}</span><em>{r.kind === "px" ? "" : `${r.p >= px ? "+" : "−"}${n1(Math.abs(r.p - px))} $`}</em></li>)}</ol></details></section>
    <section className="kp1" aria-label="Irány"><header><h2>Irány</h2>{tv ? <strong className={tv.bias > 0 ? "up" : tv.bias < 0 ? "dn" : ""}>{WORD(tv.bias)}</strong> : <strong className={up > dn ? "up" : dn > up ? "dn" : ""}>{up > dn ? "Bika" : dn > up ? "Medve" : "Vegyes"}</strong>}</header>
      {tv && <p className="kpy">{tv.bias ? `A napi és a heti trend ${tv.bias > 0 ? "emelkedik" : "esik"}.` : "A napi és a heti trend nem egyezik."}{tv.dn && ` Órás zárás ${n1(tv.dn.lo)} alatt az eladási oldalt nyitja`}{tv.dn && tv.up ? "," : tv.dn ? "." : ""}{tv.up && ` ${tv.dn ? "" : "Órás zárás "}${n1(tv.up.hi)} fölött a vételit.`}</p>}
      <ul className="kpt">{tr.map((x, i) => <li key={i} className={x > 0 ? "up" : x < 0 ? "dn" : ""}><b>{x > 0 ? "↑" : x < 0 ? "↓" : "–"}</b><span>{TR[i]}</span></li>)}</ul>
      {big1 && <details><summary>A nagy kép bővebben</summary><p className="kpb">{parts(big1).map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <span key={i}>{x.t}</span>))}</p></details>}</section>
    {now.wide && now.wide.rows.length > 0 && <section className="kp1" aria-label="Nagyobb idősíkok"><header><h2>Nagyobb idősíkok</h2></header>
      <ul className="kpf">{now.wide.rows.map((r) => <li key={r.name}><span>{r.name}</span><b className={r.change >= 0 ? "up" : "dn"}>{r.change >= 0 ? "+" : "−"}{n1(Math.abs(r.change))} $</b><div className="kpr" role="img" aria-label={`A ${r.name.toLowerCase()} sávja ${n1(r.lo)} és ${n1(r.hi)} között, az ár ${Math.round(r.at * 100)} százaléknál`}><i style={{ left: `${cap(r.at) * 100}%` }} /></div><small><span>{n1(r.lo)}</span><span>{n1(r.hi)}</span></small></li>)}</ul>
      {now.wide.notes.length > 0 ? <ul className="kpo">{now.wide.notes.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="few">Az órás, a 4 órás, a napi és a heti charton most nincs kiemelkedő dolog.</p>}</section>}
    {(near || now.soon) && <section className="kp1" aria-label="Ami jöhet"><header><h2>Ami jöhet</h2></header><dl className="kpn">{now.soon && <div><dt>Nagy adat</dt><dd>{now.soon}</dd></div>}{near && <div><dt>Következő szabályjel</dt><dd>{near}</dd></div>}</dl></section>}
  </>);
}
