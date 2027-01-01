"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { fourTrends } from "@/lib/earlyrange";
import { marketOpen, traded } from "@/lib/hours";
import { nearest, SEC, type Near, type Rule, type Tf } from "@/lib/kozel";
import { loadBars, type Bar, type TF } from "@/lib/market";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import { streakLimit, winOf } from "@/lib/sorozat";
import { groupOf, pastOf, STRATS, stratsFor, tfOf, type Strat } from "@/lib/strategiak";
import { supabase } from "@/lib/supabase";
import { useGap, type Quotes } from "./gap";
import raw from "./mintak.json";
import { draw, type Minta } from "./minta";

const MINTAK = raw as unknown as Record<string, Minta>, TFN: Record<Tf, string> = { "15m": "15 perces", "1h": "1 órás", "4h": "4 órás" };
const hhmm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" }), day = (t: number) => new Date(t * 1000).toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric" });
type Open = { symbol: string; strategy: string; timeframe: string; side: string; entry: number };
type Live = { px: number; near: Near[] };
const cache = new Map<string, Bar[]>();   // only the newest candles are asked for again
async function get(inst: string, tf: string, n: number): Promise<Bar[]> {
  const id = `${inst}|${tf}`, old = cache.get(id); if (old) { const x = await loadBars(inst, tf as TF, 6); if (x.length && old[old.length - 1].time >= x[0].time) { const v = [...old.filter((b) => b.time < x[0].time), ...x].slice(-n); cache.set(id, v); return v; } }
  const v = await loadBars(inst, tf as TF, n); if (!v.length) throw new Error("nincs ár"); cache.set(id, v); return v;
}
async function measure(key: string): Promise<Live> {
  const bin = P.inst(key)!.binance, m15 = traded(key, await get(bin, "15m", 600), 900), h1 = traded(key, await get(bin, "1h", 600), 3600), h4 = traded(key, await get(bin, "4h", 500), 14400), d1 = key === "GOLD" ? await get(bin, "1Dutc", 300) : [], c = m15[m15.length - 1];
  const rules = stratsFor(key).flatMap((s) => [tfOf(s, key), ...(s.twin ? [s.twin] : [])].map((tf): Rule => ({ key: s.key, tf, name: s.name, wait: "" })));
  return { px: c.close, near: nearest({ "15m": m15, "1h": h1, "4h": h4 }, d1.length ? fourTrends(h1, h4.slice(0, -1), d1, c.time + SEC["15m"]) : null, rules, P.inst(key)!.binance.startsWith("OKX:XAU") ? 0.015 : 0.03) };
}

/** The good rules in one place: a drawn example of each, and how far each is from its entry on the chosen market. */
export default function Strategiak({ keys, trades, now, sync, chart }: { keys: string[]; trades: J.Trade[]; now: number; sync: Quotes; chart: (k: string) => void }) {
  const list = useMemo(() => [...new Set(["GOLD", "BTC", ...keys])].filter((k) => P.inst(k) && !P.isFx(P.inst(k)!)), [keys]), ids = list.join();
  const [key, setKey] = useState("GOLD"), [live, setLive] = useState<Record<string, Live>>({}), [bad, setBad] = useState<string[]>([]), [open, setOpen] = useState<Open[]>([]), [sel, setSel] = useState<string | null>(null), [bare, setBare] = useState(false), [w, setW] = useState(0), box = useRef<HTMLDivElement>(null), top = useRef<HTMLElement>(null);
  const inst = P.inst(key)!, { gap, live: quote } = useGap(key, trades, sync), shut = !marketOpen(key, now / 1000), px = live[key]?.px ?? 0, num = (x: number, d = inst.digits) => x.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d }), dist = (x: number) => (px > 10000 ? `${num(x, 0)} $` : px > 500 ? `${num(x, 1)} $` : `${num(x)} $`), lv = (x: number) => num(x + gap, px > 10000 ? 0 : px > 500 ? 1 : inst.digits);
  useEffect(() => {
    let stop = false, busy = false; const all = [key, ...ids.split(",").filter((k) => k !== key)];
    const go = async () => {
      if (busy || document.visibilityState !== "visible") return; busy = true;
      supabase.from("scalp_trades").select("symbol,strategy,timeframe,side,entry").eq("account", "lab").is("closed_at", null).in("symbol", all).in("strategy", STRATS.map((s) => s.key)).then(({ data }) => { if (!stop && data) setOpen(data as Open[]); });
      for (const k of all) { if (stop) break; if (!marketOpen(k, Date.now() / 1000)) continue; try { const v = await measure(k); if (!stop) { setLive((x) => ({ ...x, [k]: v })); setBad((x) => x.filter((y) => y !== k)); } } catch { if (!stop) setBad((x) => (x.includes(k) ? x : [...x, k])); } }
      busy = false;
    };
    go(); const t = setInterval(go, 60000), q = setInterval(() => { if (document.visibilityState === "visible") loadBars(P.inst(key)!.binance, "1m" as TF, 1).then((b) => { if (!stop && b[0]) setLive((x) => (x[key] ? { ...x, [key]: { ...x[key], px: b[0].close } } : x)); }).catch(() => {}); }, 4000); document.addEventListener("visibilitychange", go);
    return () => { stop = true; clearInterval(t); clearInterval(q); document.removeEventListener("visibilitychange", go); };
  }, [key, ids]);
  useEffect(() => { const el = box.current; if (!el) return; const o = new ResizeObserver(() => setW(Math.round(el.clientWidth))); o.observe(el); return () => o.disconnect(); }, []);
  const rowsOf = (k: string) => { const p = live[k]?.px ?? 0; return stratsFor(k).map((s) => {
    const mine = (live[k]?.near ?? []).filter((x) => x.rule.key === s.key), run = (tf: string) => open.find((o) => o.symbol === k && o.strategy === s.key && o.timeframe === tf), free = mine.filter((x) => x.hit && !run(x.rule.tf)).sort((a, b) => Math.abs(a.hit!.price - p) - Math.abs(b.hit!.price - p))[0], tf = free?.rule.tf ?? tfOf(s, k);
    return { s, tf, g: groupOf(s, k), near: free ?? null, far: free ? Math.abs(free.hit!.price - p) : Infinity, run: free ? undefined : run(tf) }; }).sort((a, b) => (a.near ? 0 : a.run ? 1 : 2) - (b.near ? 0 : b.run ? 1 : 2) || a.far - b.far); };
  const rows = rowsOf(key), good = rows.filter((r) => r.g === "jo"), rest = rows.filter((r) => r.g !== "jo"), cur = rows.find((r) => r.s.key === sel) ?? good[0] ?? rows[0], first = good.find((r) => r.near), s: Strat = cur.s, m = MINTAK[s.key], past = pastOf(s, key), won = past?.win ?? winOf(s.key, key, tfOf(s, key)), longRun = won ? streakLimit(won / 100) : 0, hit = cur.near?.hit;
  const svg = useMemo(() => (w ? draw(m, w, !bare) : ""), [m, w, bare]);
  const pickRow = (k: string) => { setSel(k); setBare(false); if (window.innerWidth < 1000) setTimeout(() => top.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 40); };
  const toChart = () => { try { const v = JSON.parse(localStorage.getItem("naplo.ch.wins") ?? "[]") as { k: string; tf: string }[]; v[0] = { k: key, tf: cur.tf }; localStorage.setItem("naplo.ch.wins", JSON.stringify(v)); } catch { /* private mode */ } chart(key); };
  const row = (r: (typeof rows)[number]) => <li key={r.s.key}><button aria-pressed={r === cur} onClick={() => pickRow(r.s.key)} className={r.near ? (r.near.hit!.side > 0 ? "up" : "dn") : ""}><span><b>{r.s.name}</b><small>{TFN[r.tf]}</small></span><span className="stv">{shut ? <small>zárva</small> : r.near ? <><strong>{r.far < px * 0.00002 ? "most" : dist(r.far)}</strong><small>{r.near.hit!.side > 0 ? "vétel" : "eladás"}</small></> : r.run ? <small>már fut</small> : <small>{live[key] ? "most nincs közel" : "…"}</small>}</span></button></li>;
  return <div className="str">
    <section className="cd stf"><div className="sg mkts" role="group" aria-label="Piac">{list.map((k) => { const f = rowsOf(k).find((r) => r.g === "jo" && r.near), p = live[k]?.px; return <button key={k} aria-pressed={k === key} onClick={() => { setKey(k); setSel(null); }}>{P.inst(k)!.label}<small>{!marketOpen(k, now / 1000) ? "zárva" : !p ? (bad.includes(k) ? "nincs ár" : "…") : f ? `${num((f.far / p) * 100, 2)}%-ra` : "nincs közel"}</small></button>; })}</div>
      <p className="szs" role="status">{shut ? `${inst.label}: a piac zárva.` : !live[key] ? (bad.includes(key) ? "Most nem jön ár, mindjárt újrapróbálom." : "Számolom a távolságokat…") : first ? `Legközelebb: ${first.s.name}, ${first.near!.hit!.side > 0 ? "vétel" : "eladás"}, még ${dist(first.far)}.` : "Most egyik jó szabály sincs jel közelében."}</p>
      {!shut && live[key] && <p className="few">{inst.label} most: {num(px + quote, px > 10000 ? 0 : inst.digits)}. A gyertya zárása számít, nem az érintés.</p>}</section>
    <div className="stg">
      <section className="cd stl" aria-label="Szabályok"><ul>{good.map(row)}</ul>{!good.length && <p className="few">Ezen a piacon még egyik szabály sem bizonyított.</p>}{rest.length > 0 && <details key={key} open={!good.length}><summary>Itt nem bizonyított ({rest.length})</summary><ul>{rest.map(row)}</ul></details>}</section>
      <section className="cd std" ref={top}>
        <header><div><h2>{s.name}</h2><p>{s.idea}</p></div><button className="gh" aria-pressed={bare} onClick={() => setBare(!bare)}>{bare ? "Mutasd a rajzot" : "Rajz nélkül"}</button></header>
        <div className="stm" ref={box} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="few">A minta: {m.w}, {m.day} Valódi, nyerő jel, hogy a forma jól látsszon.</p>
        <div className={`stn ${hit && !shut ? (hit.side > 0 ? "up" : "dn") : ""}`}><h3>{inst.label}, {TFN[cur.tf]}, most</h3>
          {shut ? <p>A piac zárva.</p> : !live[key] ? <p>Számolom…</p> : hit ? <><p className="stb"><b>{hit.side > 0 ? "Vétel" : "Eladás"}</b>, ha a gyertya {SEC[cur.tf] > 3600 && day(cur.near!.at) !== day(now / 1000) ? `${day(cur.near!.at)} ` : ""}{hhmm(cur.near!.at)}-kor {lv(hit.price)} {hit.price >= px ? "fölött" : "alatt"} zár. Még <strong>{dist(cur.far)}</strong> kell.</p><p>Akkor a stop {lv(hit.stop)}, a cél {lv(hit.target)} körül lenne.</p></> : cur.run ? <p>Már fut a laborban: {cur.run.side === "buy" ? "vétel" : "eladás"}, belépő {lv(Number(cur.run.entry))}. Új jelet csak a zárása után ad.</p> : <p>{s.when ?? "Ezen a gyertyán nem alakulhat ki jel, vagy még nagyon messze van."}</p>}
          <button className="gh" onClick={toChart}>Megnyitom a chartot, rárajzolom</button></div>
        <ol>{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>
        <dl><div><dt className="dn">Stop</dt><dd>{s.stop}</dd></div><div><dt className="up">Cél</dt><dd>{s.target}</dd></div><div><dt>Hagyd ki</dt><dd>{s.skip}</dd></div>
          <div><dt>Hosszú teszt</dt><dd>{past ? `${inst.label}: ${past.n} kötés, ${won ? `100-ból ${won} nyert, ` : ""}${past.eur === 0 ? "nagyjából nulla" : `átlagban ${past.eur > 0 ? "+" : "−"}${Math.abs(past.eur)} €`} kötésenként, 100 € kockázattal.${past.n < 60 ? " Ez kevés kötés, még nem bizonyíték." : ""}` : `${inst.label}: ezen a piacon még nem teszteltük.`}</dd></div>
            {longRun ? <div><dt>Bukósorozat</dt><dd>Ilyen nyerési aránynál 100 kötésben akár {longRun} bukó is jöhet egymás után. Ennél hosszabbnál állj meg, és nézd át a szabályt.</dd></div> : null}</dl>
        <p className="few"><a className="ln" href="/oktato.html#kviz" target="_blank" rel="noreferrer">Kvíz: felismered rajz nélkül?</a></p>
      </section></div>
  </div>;
}
