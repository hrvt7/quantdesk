"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { COLS, eur, FIVE, review, TFN, weekly, type Item, type Lab, type Review, type Sum, type Week } from "@/lib/attekinto";
import { traded } from "@/lib/hours";
import { loadBars, SPOT_IX, TF_SEC, type Bar, type TF } from "@/lib/market";
import { inst } from "@/lib/piacok";
import { supabase } from "@/lib/supabase";
import { n1, priced } from "@/lib/szam";

/** The daily review on the Coach page (Jan 1, Ádám: "ezt a backtestet helyettem tudná csinálni az AI Coach"): yesterday's closed signals, each one drawn on its candles; every announced rule over 7 and 30 days beside its long test. */
const MN = new Map(FIVE), hm = (ms: number) => new Date(ms).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" }), dayHu = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("hu-HU", { month: "long", day: "numeric", timeZone: "UTC" }), tone = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : "");
async function load(): Promise<Lab[]> {
  const all: Lab[] = [], from = new Date(Date.now() - 31 * 86400e3).toISOString();
  for (let p = 0; p < 6; p++) { const { data, error } = await supabase.from("scalp_trades").select(COLS).eq("account", "lab").in("symbol", FIVE.map(([k]) => k)).or(`closed_at.is.null,closed_at.gte.${from}`).order("opened_at", { ascending: false }).range(p * 1000, p * 1000 + 999); if (error) throw new Error(error.message); all.push(...(data as Lab[])); if (data.length < 1000) break; }
  return all;
}
const Tile = ({ t, s }: { t: string; s: Sum }) => <div><dt>{t}</dt><dd className={tone(s.eur)}>{s.n ? eur(s.eur) : "–"}</dd><dd>{s.n ? `${s.n} jel, ${s.win} nyerő` : "nem volt jel"}</dd></div>;
export default function Attekinto() {
  const [r, setR] = useState<Review | null>(null), [wk, setWk] = useState<Week | null>(null), [mine, setMine] = useState<{ m: string; sum: Sum }[]>([]), [bad, setBad] = useState(false), [on, setOn] = useState(false);
  useEffect(() => { let stop = false; const go = async () => { if (document.visibilityState === "hidden") return; try { const l = await load(); if (!stop) { const n = Date.now(), v = review(l, n); setR(v); setWk(weekly(l, n)); setMine(v.markets); setBad(false); } } catch { if (!stop) setBad(true); } }; go(); const t = setInterval(go, 300000); return () => { stop = true; clearInterval(t); }; }, []);
  if (!r) return <section className="kp1" aria-label="Napi áttekintő"><header><h2>Napi áttekintő</h2></header><p className="few">{bad ? "Most nem érem el a labor kötéseit, öt perc múlva újra próbálom." : "Betöltés…"}</p></section>;
  return <section className="kp1" aria-label="Napi áttekintő"><header><h2>Napi áttekintő</h2><button className="aib" onClick={() => setOn(true)} aria-haspopup="dialog">Megnyitom</button></header>
    <dl className="att"><Tile t={`Tegnap, ${dayHu(r.day)}`} s={r.sums.yest} /><Tile t="7 nap" s={r.sums.week} /><Tile t="30 nap" s={r.sums.month} /></dl>
    <ul className="atm" aria-label="Piaconként, 7 nap">{mine.map((x) => <li key={x.m}><span>{MN.get(x.m)}</span><b className={x.sum.n ? tone(x.sum.eur) : ""}>{x.sum.n ? eur(x.sum.eur) : "–"}</b><small>{x.sum.n ? `${x.sum.n} jel, ${x.sum.win} nyerő` : "7 nap alatt nem volt jel"}</small></li>)}</ul>
    <small className="kpx">A bejelentett szabályok lezárt jelei az öt piacon, 100 € kockázattal, költséggel.{r.since ? ` A számolás kezdete ${dayHu(r.since)}` : ""}{r.open ? ` Most ${r.open} jel fut.` : ""}</small>
    {on && <Ablak r={r} wk={wk} close={() => setOn(false)} />}</section>;
}
function Ablak({ r, wk, close }: { r: Review; wk: Week | null; close: () => void }) {
  const box = useRef<HTMLButtonElement>(null), top = useRef<HTMLDivElement>(null), [tab, setTab] = useState<"y" | "r" | "w">("y"), [mk, setMk] = useState<string | null>(null), [sel, setSel] = useState<Item | null>(null);
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; was?.focus?.(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const y = r.yest.filter((x) => !mk || x.m === mk), rules = r.rules.filter((x) => !mk || x.m === mk), few = rules.length > 0 && rules.every((x) => x.month.n < 30);
  return createPortal(<div className="nj ovp"><div className="ov mid" onClick={(e) => e.target === e.currentTarget && close()}><div ref={top} className="asw wide" role="dialog" aria-modal="true" aria-label="Napi áttekintő">
    <header><div><small>Napi áttekintő</small><h2>{tab === "y" ? `Tegnap, ${dayHu(r.day)}` : tab === "w" ? (wk ? `Múlt hét, ${dayHu(wk.from)} – ${dayHu(wk.to)}` : "Múlt hét") : "Szabályok, 7 és 30 nap"}</h2></div><button ref={box} className="gh" onClick={close}>Bezár</button></header>
    <div className="atf"><div className="sg" role="group" aria-label="Mit mutasson"><button aria-pressed={tab === "y"} onClick={() => setTab("y")}>Tegnapi jelek</button><button aria-pressed={tab === "r"} onClick={() => setTab("r")}>Szabályok</button><button aria-pressed={tab === "w"} onClick={() => setTab("w")}>Múlt hét</button></div>
      <div className="sg" role="group" aria-label="Piac"><button aria-pressed={!mk} onClick={() => setMk(null)}>Mind</button>{FIVE.map(([k, l]) => <button key={k} aria-pressed={mk === k} onClick={() => setMk(k)}>{l}</button>)}</div></div>
    {tab === "w" ? (!wk || !wk.all.n ? <p className="few">A múlt héten nem zárult bejelentett jel.{wk?.since ? ` A számolás kezdete ${dayHu(wk.since)}` : ""}</p> : <>
      <dl className="att"><div><dt>Eredmény</dt><dd className={tone(wk.all.eur)}>{eur(wk.all.eur)}</dd><dd>{wk.all.n} jel, {wk.all.win} nyerő</dd></div><div><dt>A hosszú tesztek alapján várható</dt><dd>{wk.hoped === null ? "–" : eur(wk.hoped)}</dd><dd>{wk.hoped === null ? "nincs mihez mérni" : `${wk.known} jelre számolva`}</dd></div><div><dt>Eltérés</dt><dd className={wk.hoped === null ? "" : tone(wk.all.eur - wk.hoped)}>{wk.hoped === null ? "–" : eur(wk.all.eur - wk.hoped)}</dd><dd>{wk.hoped === null ? "" : wk.all.eur >= wk.hoped ? "jobb a vártnál" : "gyengébb a vártnál"}</dd></div></dl>
      <div className="tw"><table><thead><tr><th>Piac</th><th>Jel</th><th>Nyerő</th><th>Eredmény</th></tr></thead><tbody>{wk.markets.filter((x) => !mk || x.m === mk).map((x) => <tr key={x.m}><td>{MN.get(x.m)}</td><td>{x.sum.n}</td><td>{x.sum.win}</td><td className={tone(x.sum.eur)}>{eur(x.sum.eur)}</td></tr>)}</tbody></table></div>
      {wk.best && <p className="few">Legjobb: {MN.get(wk.best.m)}, {wk.best.name} ({TFN[wk.best.tf] ?? wk.best.tf}) {eur(wk.best.week.eur)}.{wk.worst ? ` Leggyengébb: ${MN.get(wk.worst.m)}, ${wk.worst.name} (${TFN[wk.worst.tf] ?? wk.worst.tf}) ${eur(wk.worst.week.eur)}.` : ""}</p>}
      <p className="few">A „várható" az, amit ugyanezek a jelek a szabályok több éves tesztjének átlagával hoztak volna. {wk.all.n < 30 ? "Egy hét kevés jel: ebből még nem látszik, melyik szabály jó. " : ""}{wk.since ? `A számolás kezdete ${dayHu(wk.since)} ` : ""}Múltbeli eredmény, nem ígéret.</p></>) :
    tab === "y" ? <>{sel && <Rajz x={sel} />}
      {y.length ? <ul className="atl">{y.map((x, i) => priced(x.m, () => <li key={i}><button aria-pressed={x === sel} onClick={() => { setSel(x === sel ? null : x); top.current?.scrollTo({ top: 0 }); }}><span className="nm">{MN.get(x.m)} · {x.name}<small>{TFN[x.tf] ?? x.tf} · {x.side > 0 ? "vétel" : "eladás"} {n1(x.entry)} → {n1(x.exit)} · {hm(x.open)}–{hm(x.close)} · {x.why}</small></span><b className={tone(x.eur)}>{eur(x.eur)}</b></button></li>))}</ul> : <p className="few">Tegnap itt nem zárult bejelentett jel.</p>}
      <p className="few">Koppints egy jelre, és berajzolom a gyertyákra a belépőt, a stopot, a célt és a kiszállást. Napi öt perc elég: nézd meg, felismerted volna-e.</p></>
      : <>{rules.length ? <div className="tw"><table><thead><tr><th>Piac</th><th>Szabály</th><th>7 nap</th><th>30 nap</th><th>Kötésenként</th><th>Hosszú teszt</th><th>Állapot</th></tr></thead><tbody>{rules.map((x) => <tr key={`${x.m}${x.rule}${x.tf}`}><td>{MN.get(x.m)}</td><td>{x.name}<small> {TFN[x.tf] ?? x.tf}</small></td><td className={tone(x.week.eur)}>{x.week.n ? `${eur(x.week.eur)} (${x.week.n})` : "–"}</td><td className={tone(x.month.eur)}>{eur(x.month.eur)} ({x.month.n})</td><td>{eur(Math.round(x.month.eur / x.month.n))}</td><td>{x.ref == null ? "nincs" : eur(x.ref)}</td><td>{x.month.n < 30 ? "kevés adat" : x.fit?.verdict ?? "nincs mihez mérni"}</td></tr>)}</tbody></table></div> : <p className="few">Itt 30 nap alatt nem zárult bejelentett jel.</p>}
        <p className="few">Zárójelben a jelek száma. A „hosszú teszt" az a kötésenkénti átlag, amit a szabály több év adatán hozott. {few ? "Most minden sorban kevés az adat: 30 jel alatt egy szabály rossz vagy jó hete még nem mond róla semmit. " : ""}{r.since ? `A számolás kezdete ${dayHu(r.since)}, a javított szabályokkal; a korábbi laborkötések nincsenek benne. ` : ""}Múltbeli eredmény, nem ígéret.</p></>}
  </div></div></div>, document.body);
}
const hOf = (w: number) => Math.round(Math.max(240, Math.min(360, Math.max(320, w) * 0.46)));
/** One closed signal on its own candles. */
function Rajz({ x }: { x: Item }) {
  const [b, setB] = useState<Bar[] | null | "régi">(null), [w, setW] = useState(0), el = useRef<HTMLDivElement>(null), tf = (x.tf === "1m" ? "5m" : x.tf) as TF, sec = TF_SEC[tf];
  useEffect(() => { let stop = false; setB(null); loadBars(SPOT_IX[x.m] ?? inst(x.m)!.binance, tf, 500).then((l) => { if (stop) return; const t = traded(x.m, l, sec), i = t.findLastIndex((q) => q.time <= x.open / 1000 - sec * 0.5), j = t.findLastIndex((q) => q.time <= x.close / 1000); if (i < 5 || j < i) return setB("régi");
    const g = x.m === "EURUSD" ? t[i].close - x.entry : 0, w = t.slice(Math.max(0, i - 45), j + 9).map((q) => ({ ...q, open: q.open - g, high: q.high - g, low: q.low - g, close: q.close - g })); setB(w); }).catch(() => !stop && setB("régi")); return () => { stop = true; }; }, [x, tf, sec]);
  useEffect(() => { const e = el.current; if (!e) return; const o = new ResizeObserver(() => setW(Math.round(e.clientWidth))); o.observe(e); return () => o.disconnect(); }, []);
  const svg = useMemo(() => { if (!b || b === "régi" || !w) return null; const W = Math.max(320, w), H = hOf(w), R = 112, L = 8, T = 14, B = 26, tg = x.target != null && Math.abs(x.target - x.entry) < 8 * Math.abs(x.entry - x.stop) ? x.target : null, ps = [x.entry, x.stop, x.exit, ...(tg != null ? [tg] : [])], hi = Math.max(...b.map((q) => q.high), ...ps), lo = Math.min(...b.map((q) => q.low), ...ps), st = (W - L - R) / b.length;
    const X = (i: number) => L + (i + 0.5) * st, Y = (p: number) => T + ((hi - p) / (hi - lo || 1)) * (H - T - B), i0 = b.findLastIndex((q) => q.time <= x.open / 1000 - sec * 0.5), j0 = b.findLastIndex((q) => q.time <= x.close / 1000), f = (v: number) => v.toFixed(1);
    const line = (p: number, c: string, t: string) => <g key={t} className={c}><line x1={f(X(i0))} x2={W - R} y1={f(Y(p))} y2={f(Y(p))} /><text x={W - R + 6} y={f(Y(p) + 4.5)}>{t} {priced(x.m, () => n1(p))}</text></g>;
    return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${MN.get(x.m)}, ${x.name}: belépő, stop${tg != null ? ", cél" : ""} és kiszállás a gyertyákon`}>
      <rect x={f(X(i0) - st / 2)} y={T} width={f(X(j0) - X(i0) + st)} height={H - T - B} className="rz" />
      {b.map((q, i) => <g key={q.time} className={q.close >= q.open ? "u" : "d"}><line x1={f(X(i))} x2={f(X(i))} y1={f(Y(q.high))} y2={f(Y(q.low))} /><rect x={f(X(i) - st * 0.33)} y={f(Y(Math.max(q.open, q.close)))} width={f(st * 0.66)} height={f(Math.max(1.2, Math.abs(Y(q.open) - Y(q.close))))} /></g>)}
      {line(x.stop, "ls", "Stop")}{tg != null && line(tg, "lt", "Cél")}{line(x.entry, "le", x.side > 0 ? "Vétel" : "Eladás")}
      <circle cx={f(X(j0))} cy={f(Y(x.exit))} r="6" className={x.eur >= 0 ? "ku" : "kd"} /><text x={f(Math.min(W - R - 84, X(j0) + 10))} y={f(Y(x.exit) + (x.eur >= 0 === x.side > 0 ? -10 : 18))} className="kx">Ki: {eur(x.eur)}</text>
      {(W < 520 ? [0.16, 0.8] : [0.1, 0.5, 0.9]).map((k) => { const i = Math.round(k * (b.length - 1)); return <text key={k} x={f(X(i))} y={H - 8} textAnchor="middle">{new Date(b[i].time * 1000).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</text>; })}</svg>; }, [b, x, sec, w]);
  return <div ref={el} className="atr" style={{ height: hOf(w) }} aria-live="polite">{b === null ? <p className="few">Gyertyák betöltése…</p> : b === "régi" ? <p className="few">Ehhez a jelhez most nem tudom betölteni a gyertyákat.</p> : svg}</div>;
}
