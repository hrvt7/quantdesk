"use client";
import { useEffect, useMemo, useState } from "react";
import { loadMinutes } from "@/lib/market";
import { inst as instOf, isFx } from "@/lib/piacok";
import * as J from "@/lib/naplo";
import * as R from "@/lib/riport";

const COL = ["#3f9fc6", "#c9922b", "#a878d8"], KEY = "naplo.reach1", MOST = 60;
const eur = (x: number) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${J.unit.s}`, abs = (x: number) => `${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${J.unit.s}`, num = (x: number, d = 1) => x.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d }), tone = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : ""), pc = (x: number | null) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const at = (t: string | number) => new Date(t).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const Card = ({ t, sub, cls = "", children }: { t: string; sub?: React.ReactNode; cls?: string; children: React.ReactNode }) => <section className={`cd ${cls}`}><header><h2>{t}</h2>{sub && <small>{sub}</small>}</header>{children}</section>;

type Ser = { k: string; col: string; v: number[] };
/** Lines over the same steps, with the values under the finger. */
function Lines({ s, fmt, when, step, area, label }: { s: Ser[]; fmt: (x: number) => string; when: (i: number) => string; step?: boolean; area?: boolean; label: string }) {
  const [h, setH] = useState<number | null>(null), n = s[0].v.length, all = s.flatMap((x) => x.v), lo = Math.min(0, ...all), hi = Math.max(0, ...all), W = 600, H = 170, i = Math.min(h ?? n - 1, n - 1), x = (k: number) => (n > 1 ? (k / (n - 1)) * W : 0), y = (v: number) => H - 6 - ((v - lo) / (hi - lo || 1)) * (H - 12);
  const d = (v: number[]) => v.map((q, k) => (k ? (step ? `H${x(k).toFixed(1)}V${y(q).toFixed(1)}` : `L${x(k).toFixed(1)} ${y(q).toFixed(1)}`) : `M0 ${y(q).toFixed(1)}`)).join("");
  return <div className="rl"><p className="rlk">{s.map((q) => <span key={q.k}>{s.length > 1 && <i style={{ background: q.col }} />}{s.length > 1 && q.k} <b>{fmt(q.v[i])}</b></span>)}<small>{h == null ? "most" : when(i)}</small></p>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setH(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); }} onPointerLeave={() => setH(null)}>
      <line className="ze" x1="0" x2={W} y1={y(0)} y2={y(0)} vectorEffect="non-scaling-stroke" />{area && <path d={`${d(s[0].v)}V${y(0)}H0Z`} fill={s[0].col} opacity=".16" />}{s.map((q) => <path key={q.k} d={d(q.v)} fill="none" stroke={q.col} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}{h != null && <line className="cu" x1={x(i)} x2={x(i)} y1="0" y2={H} vectorEffect="non-scaling-stroke" />}</svg></div>;
}
function Money({ list }: { list: J.Trade[] }) {
  const m = R.money(list), lo = Math.min(0, m.net, m.win + m.loss), top = Math.max(m.win, 1) - lo, rows = [["Nyerők hoztak", 0, m.win, "up"], ["Bukók vittek", m.win + m.loss, m.win, "dn"], ["Díjak vittek", m.win + m.loss + m.fee, m.win + m.loss, "fe"], ["Ennyi maradt", Math.min(0, m.net), Math.max(0, m.net), "ne"]] as const, val = [m.win, m.loss, m.fee, m.net];
  return <Card t="Mi maradt a végén" sub={m.win > 0 ? (m.net > 0 ? `a nyerők pénzének ${pc(m.net / m.win)}-a` : "a nyerők nem fedezték a többit") : undefined} cls="w2"><ul className="mw">{rows.map(([k, a, z, c], i) => <li key={k}><span>{k}</span><div><i className={c} style={{ left: `${((a - lo) / top) * 100}%`, width: `${(Math.abs(z - a) / top) * 100}%` }} /></div><b className={i === 3 ? tone(m.net) : ""}>{eur(val[i])}</b></li>)}</ul></Card>;
}
function Sides({ list }: { list: J.Trade[] }) {
  const { buy: b, sell: s } = R.sides(list), rows: [string, number, number, string, string][] = [["Eredmény", b.net, s.net, eur(b.net), eur(s.net)], ["Kötés", b.n, s.n, String(b.n), String(s.n)], ["Nyerő arány", b.rate ?? 0, s.rate ?? 0, pc(b.rate), pc(s.rate)], ["Egy kötés átlaga", b.avg ?? 0, s.avg ?? 0, b.avg == null ? "–" : eur(b.avg), s.avg == null ? "–" : eur(s.avg)], ["Díj", b.fee, s.fee, abs(b.fee), abs(s.fee)]];
  return <Card t="Vétel és eladás" cls="w2"><div className="vef"><p><span><i style={{ background: COL[0] }} />Vétel</span><span>Eladás<i style={{ background: COL[1] }} /></span></p>{rows.map(([k, x, y, p, q]) => { const m = k === "Nyerő arány" ? 1 : Math.max(Math.abs(x), Math.abs(y)) || 1, neg = k !== "Díj"; return <div key={k}><b className={neg && x < 0 ? "dn" : ""}>{p}</b><div className="l"><i style={{ width: `${(Math.abs(x) / m) * 100}%`, background: COL[0] }} /></div><span>{k}</span><div><i style={{ width: `${(Math.abs(y) / m) * 100}%`, background: COL[1] }} /></div><b className={neg && y < 0 ? "dn" : ""}>{q}</b></div>; })}</div></Card>;
}
function Extremes({ list, setOpen }: { list: J.Trade[]; setOpen: (id: string) => void }) {
  const e = R.extremes(list)!, B = ({ t, k }: { t: J.Trade; k: string }) => <button onClick={() => setOpen(t.id)}><small>{k}</small><b className={tone(J.net(t))}>{eur(J.net(t))}</b><span>{t.sym} {t.side === "buy" ? "vétel" : "eladás"}, {at(t.close!)}</span></button>, S = ({ r, k, w }: { r: R.Run; k: string; w: string }) => <div><small>{k}</small><b>{r.n ? `${r.n} ${w}` : "–"}</b><span>{r.n ? `együtt ${eur(r.net)}` : "még nem volt"}</span></div>;
  return <Card t="Szélsőségek" cls="w2"><div className="sz"><B t={e.best} k="Legjobb kötés" /><B t={e.worst} k="Legrosszabb kötés" /><S r={e.win} k="Leghosszabb jó sorozat" w="nyerő" /><S r={e.lose} k="Leghosszabb rossz sorozat" w="bukó" /></div>{J.net(e.worst) < 0 && J.net(e.best) > 0 && <p className="few">{-J.net(e.worst) > J.net(e.best) ? "A legrosszabb kötésed többet vitt el, mint amennyit a legjobb hozott." : `A legrosszabb kötésed a legjobb ${pc(-J.net(e.worst) / J.net(e.best))}-át vitte el.`}</p>}</Card>;
}
function Markets({ list }: { list: J.Trade[] }) {
  const m = useMemo(() => R.markets(list), [list]), c = J.closed(list);
  return <Card t="Melyik piac hozta" sub="halmozva, díjak után" cls="w2"><Lines s={m.map((x, i) => ({ k: x.sym, col: COL[i], v: x.line }))} fmt={eur} when={(i) => (i ? at(c[i - 1].close!) : "az elején")} label={`Piaconként: ${m.map((x) => `${x.sym} ${eur(x.net)}`).join(", ")}`} />
    <div className="tw"><table><thead><tr><th>Piac</th><th>Kötés</th><th>Nyerő</th><th title="Ennyi eurót hozott minden elveszített euróra">Hányados</th><th>Díj</th><th>Eredmény</th></tr></thead><tbody>{m.map((x, i) => <tr key={x.sym}><td><i className="key" style={{ background: COL[i] }} />{x.sym}</td><td>{x.n}</td><td>{pc(x.rate)}</td><td>{x.pf == null ? "nincs bukó" : num(x.pf, 2)}</td><td>{abs(x.fee)}</td><td className={tone(x.net)}>{eur(x.net)}</td></tr>)}</tbody></table></div></Card>;
}
function Size({ list, balance }: { list: J.Trade[]; balance: number | null }) {
  const e = useMemo(() => (balance && balance > 0 ? R.exposure(list, balance) : null), [list, balance]); if (!e?.top) return null;
  return <Card t="Mekkorát nyitottál egyszerre" sub="a számlád hányszorosa" cls="w2"><p className="big">Csúcson {num(e.top.x)}× akkora volt nyitva, mint a számlád.<small>{at(e.top.t)}. Ekkora méretnél az ár egy százalékos mozgása a számla {num(e.top.x)} százaléka.</small></p><Lines s={[{ k: "méret", col: COL[0], v: e.line.map((x) => x.x) }]} fmt={(x) => `${num(x)}×`} when={(i) => at(e.line[i].t)} step area label={`Nyitott méret, legfeljebb ${num(e.top.x)}×`} />{e.skipped > 0 && <p className="few">{e.skipped} kötés kimaradt, mert azon a piacon még nem tudom, mennyit ér egy lot.</p>}</Card>;
}
function Below({ list }: { list: J.Trade[] }) {
  const b = useMemo(() => R.below(list), [list]), e = R.extremes(list)!; if (b.length < 2) return null;
  return <Card t="Mennyivel voltál a csúcsod alatt" sub="lezárt kötések után" cls="w2"><p className="big">{e.dd > 0 ? `A legnagyobb visszaesés ${abs(e.dd)}.` : "Még nem volt visszaesés."}{e.dd > 0 && e.recover != null && <small>{e.recover > 0 ? `Az eredményed ennek ${num(e.recover)}×.` : "Ezt még nem hoztad vissza."} A nyitott kötések közben elért mínusza nincs benne.</small>}</p><Lines s={[{ k: "visszaesés", col: "#d9655f", v: b.map((x) => x.v) }]} fmt={(x) => (x < 0 ? eur(x) : "a csúcson")} when={(i) => at(b[i].t)} area label={`Legnagyobb visszaesés ${abs(e.dd)}`} /></Card>;
}

const cache = (): Record<string, R.Reach> => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } }, ck = (t: J.Trade) => `${t.id}|${t.close}`;
/** Every trade as a line from its worst to its best moment, with a dot where it was closed. The trading program's report leaves this one empty. */
function Reach({ list, setOpen }: { list: J.Trade[]; setOpen: (id: string) => void }) {
  const last = useMemo(() => J.closed(list).slice(-MOST), [list]), ids = last.map(ck).join(), [r, setR] = useState<Record<string, R.Reach>>({}), [busy, setBusy] = useState(true), [bad, setBad] = useState(false), [on, setOn] = useState<string | null>(null);
  useEffect(() => {
    let stop = false; const c = cache(), have = () => Object.fromEntries(last.filter((t) => c[ck(t)]).map((t) => [t.id, c[ck(t)]])); setR(have()); setBusy(true); setBad(false);
    (async () => {
      for (const sym of new Set(last.map((t) => t.sym))) {
        const k = J.marketOf(sym), i = k ? instOf(k) : null, need = last.filter((t) => t.sym === sym && !c[ck(t)] && Date.parse(t.close!) - Date.parse(t.open) >= 60e3 && Date.parse(t.close!) - Date.parse(t.open) < 3 * 864e5); if (!i || isFx(i) || !need.length) continue;
        try { const b = []; for (const [a, z] of R.windows(need)) { b.push(...(await loadMinutes(i.binance, a, z))); if (stop) return; } for (const x of R.reach(list, b, sym)) { const t = last.find((q) => q.id === x.id); if (t) c[ck(t)] = x; } try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ } setR(have()); } catch { setBad(true); }
        if (stop) return;
      }
      if (!stop) setBusy(false);
    })();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  const show = last.filter((t) => r[t.id]), v = show.map((t) => r[t.id]), hi = Math.max(1, ...v.map((x) => x.up)), lo = Math.min(-1, ...v.map((x) => x.dn)), y = (x: number) => ((hi - x) / (hi - lo)) * 100, k = R.kept(v), sel = show.find((t) => t.id === on);
  return <Card t="Mennyit hoztál el abból, ami benne volt" sub={busy ? "számolom az árakból…" : `${show.length} kötés`} cls="w4">
    {v.length >= 3 ? <><p className="big">{k.share != null ? `A nyerőid a legjobb pillanatuk ${pc(k.share)}-át hozták el.` : "Ezek között még nincs nyerő."}<small>{k.share != null && `Ennyi maradt bent a kötések közben: ${abs(k.left)}. `}{k.ahead > 0 ? `${k.losses} bukóból ${k.ahead} előtte már szép pluszban járt.` : k.losses ? "A bukóid közül egyik sem járt előtte szép pluszban." : ""}</small></p>
      <div className="rr" role="group" aria-label="Kötések a legrosszabb és a legjobb pillanatukkal" onPointerLeave={() => setOn(null)}><u style={{ top: `${y(0)}%` }} />{show.map((t) => { const x = r[t.id]; return <button key={t.id} className={x.got >= 0 ? "up" : "dn"} aria-label={`${t.sym}, ${at(t.open)}: legjobbkor ${eur(x.up)}, legrosszabbkor ${eur(x.dn)}, zárva ${eur(x.got)}`} onPointerEnter={() => setOn(t.id)} onFocus={() => setOn(t.id)} onClick={() => setOpen(t.id)}><i style={{ top: `${y(x.up)}%`, height: `${y(x.dn) - y(x.up)}%` }} /><s style={{ top: `${y(x.got)}%` }} /></button>; })}</div>
      <p className="rrk">{sel ? <><b>{sel.sym} {sel.side === "buy" ? "vétel" : "eladás"}, {at(sel.open)}</b><span>legjobbkor {eur(r[sel.id].up)}</span><span>legrosszabbkor {eur(r[sel.id].dn)}</span><span>zárva <b className={tone(r[sel.id].got)}>{eur(r[sel.id].got)}</b></span></> : <span>A vonal a kötés útja a legrosszabbtól a legjobb pillanatig, a pötty az, ahol zártad. Vidd rá az ujjad vagy az egeret.</span>}</p></>
      : <p className="few">{busy ? "Lekérem a percenkénti árakat a kötéseidhez…" : bad ? "Az árak most nem érhetők el, próbáld meg később." : "Legalább három olyan kötés kell hozzá, ami egy percnél tovább volt nyitva."}</p>}
    <p className="few">Az utolsó {MOST} kötésből, díjak nélkül. Csak a kötésen belüli egész percekkel számol, ezért legalább ennyi volt, a valódi csúcs lehet nagyobb. Ami egy percen belül lezárult, kimarad{!busy && last.length > show.length ? `, itt összesen ${last.length - show.length} kötés` : ""}.</p></Card>;
}
export default function Riport({ list, balance, setOpen }: { list: J.Trade[]; balance: number | null; setOpen: (id: string) => void }) {
  if (!J.closed(list).length) return <p className="few">Ebben az időszakban nincs lezárt kötés.</p>;
  return <div className="g four rp"><Reach list={list} setOpen={setOpen} /><Money list={list} /><Extremes list={list} setOpen={setOpen} /><Sides list={list} /><Markets list={list} /><Size list={list} balance={balance} /><Below list={list} /></div>;
}
