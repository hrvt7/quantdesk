"use client";
import { useState } from "react";
import { fpx, mkt } from "@/lib/names";
import { eur } from "@/lib/elo/events";
import { SHOW_RULES, openPnl, reason, ruleOf, stat, type ShowData, type ShowTrade } from "@/lib/elo/show";

const num = (x: number, d = 2) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(d).replace(".", ",")}`;
const when = (s: string) => new Date(s).toLocaleString("hu-HU", { timeZone: "Europe/Vienna", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const live = (t: ShowTrade, d: ShowData, px: number | null, market: string) => (t.symbol === market && px != null ? openPnl(t, px, d.fx) : Number(t.upnl ?? 0));
const rate = (n: number, wins: number) => (n ? `${n} kötésből ${wins} nyerő (${Math.round((wins / n) * 100)}%)` : "még nincs lezárt kötés");

/** Where the price stands between the stop and the target. */
function Track({ t, px }: { t: ShowTrade; px: number }) {
  const w = (x: number) => Math.max(0, Math.min(100, ((x - t.stop) / (t.target - t.stop)) * 100)), a = w(t.entry), b = w(px);
  return <span className="ds-tr" aria-hidden="true"><i data-up={b >= a} style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }} /><u style={{ left: `${a}%` }} /><s style={{ left: `${b}%` }} /></span>;
}
function Open({ t, d, px, market }: { t: ShowTrade; d: ShowData; px: number | null; market: string }) {
  const p = live(t, d, px, market), at = t.symbol === market && px != null ? px : t.entry + ((t.side === "buy" ? 1 : -1) * p * d.fx) / t.qty;
  return <div className="ds-op"><b>{mkt(t.symbol)}, {t.side === "buy" ? "vétel" : "eladás"}</b><strong className={p >= 0 ? "up" : "dn"}>{eur(p, true)}</strong><span>{ruleOf(t)?.name}, belépő {fpx(t.symbol, t.entry)}</span><Track t={t} px={at} /><small><em>stop {fpx(t.symbol, t.stop)}</em><em>cél {fpx(t.symbol, t.target)}</em></small></div>;
}
const Closed = ({ t }: { t: ShowTrade }) => <li className="ds-cl"><b>{mkt(t.symbol)}, {t.side === "buy" ? "vétel" : "eladás"}</b><strong className={Number(t.pnl) > 0 ? "up" : "dn"}>{eur(Number(t.pnl), true)}</strong><span>{ruleOf(t)?.name}, {when(t.closed_at!)}</span><p>{reason(t)}</p></li>;

export function Account({ d, px, market, go }: { d: ShowData | null; px: number | null; market: string; go: (k: string) => void }) {
  if (!d) return <div className="ds"><p className="el-empty">A számla adatai most nem érhetők el.</p></div>;
  const o = d.trades.filter((t) => !t.closed_at), c = d.trades.filter((t) => t.closed_at), s = stat(d.trades);
  return <div className="ds" tabIndex={0}>
    <h3>Nyitott kötések</h3>
    {o.length ? o.map((t) => <button key={t.id} onClick={() => go(t.symbol)}><Open t={t} d={d} px={px} market={market} /></button>) : <p className="ds-n">Most nincs nyitott kötés. Az AI a hat szabály következő jelére vár.</p>}
    <h3>Lezárt kötések</h3>
    <p className="ds-n">{s.n ? `${rate(s.n, s.wins)}, összesen ${eur(s.pnl, true)}, a díjak után.` : "Még nincs. A számla december 23-án indult 100 000 euróról, és minden kötés itt marad, a veszteségesek is."}</p>
    {!!c.length && <ul>{c.map((t) => <Closed key={t.id} t={t} />)}</ul>}
    <h3>Az AI döntéseinek haszna</h3>
    <p className="ds-n">{d.ai.judged ? <><strong className={d.ai.r >= 0 ? "up" : "dn"}>{num(d.ai.r)}R</strong> {d.ai.judged} eldőlt jelből. Ennyivel hozott többet vagy kevesebbet, mint ha minden jelet teljes tétellel kötött volna. 1R az egy kötésen kockáztatott összeg.</> : "Még egyik jel sem dőlt el. Itt látszik majd, jobban dönt-e, mint ha minden jelet megkötne."}</p>
    {!!d.lessons.length && <><h3>A jegyzetfüzete</h3><ul className="ds-le">{d.lessons.map((x) => <li key={x}>{x}</li>)}</ul></>}
  </div>;
}

export function Rules({ d }: { d: ShowData | null }) {
  const [on, setOn] = useState<string | null>(null);
  return <div className="ds" tabIndex={0}><p className="ds-n">Ezekből a jelekből választ az AI. A visszateszt a múltat mutatja, élőben még egyik sem bizonyított.</p>
    {SHOW_RULES.map((r) => { const tr = (d?.trades ?? []).filter((t) => ruleOf(t)?.key === r.key), s = stat(tr), sel = on === r.key, c = tr.filter((t) => t.closed_at); return <section key={r.key} className="ds-ru" data-on={sel}>
      <button aria-expanded={sel} onClick={() => setOn(sel ? null : r.key)}><b>{r.name}</b><span>{mkt(r.symbol)}, {r.tf === "1h" ? "1 órás" : "15 perces"}</span><em>{s.n ? `Élőben: ${rate(s.n, s.wins)}, átlag ${num(s.avgR)}R` : "Élőben még nincs lezárt kötése"}</em></button>
      {sel && <div><p>{r.how}</p><p>Visszateszt: {r.bt[0]} kötés, átlag {num(r.bt[1])}R a díjak után.</p>{s.n > 0 && s.n < 30 && <p>Harminc kötés alatt ez még nem mond semmit.</p>}{!!c.length && <ul>{c.map((t) => <Closed key={t.id} t={t} />)}</ul>}</div>}
    </section>; })}</div>;
}

/** The right side of the picture that goes out on the stream. */
export function Air({ d, equity, pct, up, px, now, market }: { d: ShowData | null; equity: number | null; pct: string; up: boolean; px: number | null; now: number; market: string }) {
  const o = (d?.trades ?? []).filter((t) => !t.closed_at), s = stat(d?.trades ?? []), t = (d?.notes ?? []).slice(0, 3), last = d?.trades.find((x) => x.closed_at);
  return <div className="air">
    <div className="air-eq"><span>Az AI virtuális számlája</span><strong>{equity != null ? eur(equity) : "…"}</strong><em className={up ? "up" : "dn"}>{pct}</em><small>{s.n ? rate(s.n, s.wins) : "December 23-án indult, 100 000 euróról"}</small></div>
    <div className="air-op">{o.length ? o.slice(0, 2).map((x) => <Open key={x.id} t={x} d={d!} px={px} market={market} />) : <p>Most nincs nyitott kötés.{last ? ` Az utolsó: ${mkt(last.symbol)}, ${eur(Number(last.pnl), true)}.` : " A következő jelre vár."}</p>}</div>
    <div className="air-th"><h2>Mit gondol az AI?</h2><ol>{t.map((n) => <li key={n.id} data-k={n.kind}><p><b>{n.title}</b><time>{new Date(n.ts).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" })}</time></p><span>{n.body}</span></li>)}</ol></div>
    <p className="air-foot"><time>{now ? new Date(now).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }) : ""}</time>Virtuális pénz, élő piaci árak. Nem befektetési tanács.</p>
  </div>;
}
