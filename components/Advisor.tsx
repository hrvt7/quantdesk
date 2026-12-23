"use client";
import { useEffect, useMemo, useState } from "react";
import { ADVISOR_MARKETS, assess, dayScale, levelsOf, type Position } from "@/lib/advisor";
import { fourTrends, TREND_NAMES } from "@/lib/earlyrange";
import { MACRO, fmtHu } from "@/lib/macro";
import { INSTRUMENTS, loadBars, type Bar, type TF } from "@/lib/market";
import { mkt } from "@/lib/names";
import { supabase } from "@/lib/supabase";
import { onTicks } from "@/lib/ticks";

type Open = { id: string; who: string; side: string; entry: number; stop: number; target: number };
type Own = { side: "buy" | "sell"; entry: string; stop: string; target: string };
const num = (s: string) => Number(s.replace(/[\s\u00a0]/g, "").replace(",", "."));

const WHO: Record<string, string> = { eur500: "500€", eur500x: "500€ agr.", alpaca: "Alpaca", lab: "Labor" };

/** Facts for an open position: chance of target or stop first, trends, levels, news. No advice, no trading. */
export default function Advisor({ symbol }: { symbol: string }) {
  const [open, setOpen] = useState<Open[]>([]);
  const inst = INSTRUMENTS.find((x) => x.key === symbol), ok = ADVISOR_MARKETS.includes(symbol) && !!inst, dg = inst?.digits ?? 2;
  const [d, setD] = useState<{ k: string; m15: Bar[]; d1: Bar[]; tr: number[] } | null>(null), [px, setPx] = useState<number | null>(null), [err, setErr] = useState(false);
  const [pick, setPick] = useState("own"), [own, setOwn] = useState<Own>({ side: "buy", entry: "", stop: "", target: "" }), [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!ok || !inst) return; let off = false; setPx(null); setErr(false); setPick("own");
    try { const s = localStorage.getItem(`adv:${symbol}`); setOwn(s ? JSON.parse(s) : { side: "buy", entry: "", stop: "", target: "" }); } catch { /* private mode */ }
    const get = async () => {
      try {
        const day = inst.binance.startsWith("OKX:") ? ("1Dutc" as TF) : ("1d" as TF);
        const [m15, h1, h4, d1] = await Promise.all([loadBars(inst.binance, "15m", 300), loadBars(inst.binance, "1h", 600), loadBars(inst.binance, "4h", 500), loadBars(inst.binance, day, 300)]);
        if (off) return; const t = Date.now() / 1000; setNow(Date.now()); setErr(false);
        setD({ k: symbol, m15: m15.filter((b) => b.time + 900 <= t), d1, tr: fourTrends(h1, h4, d1, t, symbol) }); setPx((p) => p ?? m15[m15.length - 1].close);
      } catch { if (!off) setErr(true); }
    };
    get(); const iv = setInterval(get, 60000), un = onTicks((o) => { if (o[symbol]) setPx(o[symbol]); });
    return () => { off = true; clearInterval(iv); un(); };
  }, [symbol, ok, inst]);
  useEffect(() => {
    if (!ok) return; let off = false; setOpen([]);
    const get = async () => {
      const [s, a] = await Promise.all([
        supabase.from("scalp_trades").select("id,account,side,entry,stop,target").eq("status", "nyitott").eq("symbol", symbol).in("account", Object.keys(WHO)),
        supabase.from("paper_trades").select("id,side,entry,stop,target").eq("status", "nyitott").eq("symbol", symbol),
      ]);
      if (off || s.error || a.error) return;
      const row = (who: string) => (r: { id: string; side: string; entry: number; stop: number; target: number }): Open => ({ id: `${who}-${r.id}`, who, side: r.side, entry: +r.entry, stop: +r.stop, target: +r.target });
      const all = [...(a.data ?? []).map(row("AI")), ...(s.data ?? []).map((r) => row(WHO[r.account])(r))], rank = ["500€", "500€ agr.", "AI", "Alpaca", "Labor"];
      setOpen(all.sort((x, y) => rank.indexOf(x.who) - rank.indexOf(y.who)));
    };
    get(); const iv = setInterval(get, 60000); return () => { off = true; clearInterval(iv); };
  }, [symbol, ok]);
  const save = (o: Own) => { setOwn(o); try { localStorage.setItem(`adv:${symbol}`, JSON.stringify(o)); } catch { /* private mode */ } };
  const sel = open.find((x) => x.id === pick), f = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: dg, maximumFractionDigits: dg }), pc = (x: number) => `${Math.round(x * 100)}%`, pr = (x: number) => (x < 0.05 ? "5% alatt" : `kb. ${Math.round(x * 20) * 5}%`);
  const levels = useMemo(() => (d && d.k === symbol ? levelsOf(d.m15, d.d1, now / 1000, symbol) : []), [d, symbol, now]);
  if (!ok) return null;
  const p: Position = sel ? { side: sel.side === "buy" ? 1 : -1, entry: sel.entry, stop: sel.stop, target: sel.target } : { side: own.side === "buy" ? 1 : -1, entry: num(own.entry), stop: num(own.stop), target: num(own.target) };
  const ready = d && d.k === symbol && px != null, full = [p.entry, p.stop, p.target].every((x) => x > 0), a = ready && full ? assess(p, px, dayScale(d.m15)) : null;
  const above = levels.filter((l) => px != null && l.price > px).slice(-2).reverse(), below = levels.filter((l) => px != null && l.price < px).slice(0, 2);
  const news = MACRO.filter((e) => { const t = Date.parse(e.at); return t > now - 15 * 60e3 && t < now + 24 * 3600e3 && (e.hits.includes("*") || e.hits.includes(symbol)); });
  const ag = d ? d.tr.filter((x) => x === p.side).length : 0;
  return (
    <section className="panel adv" aria-label="Pozíció-segéd">
      <div className="ph"><h2>Pozíció-segéd: {mkt(symbol)}</h2><span className="sub">{px != null ? `most ${f(px)}` : err ? "az árak most nem érhetők el" : "betöltés…"}</span></div>
      <div className="adv-f">
        {open.length > 0 && <label className="w">Pozíció<select value={sel ? pick : "own"} onChange={(e) => setPick(e.target.value)}><option value="own">Saját (kézzel beírt)</option>{open.map((o) => <option key={o.id} value={o.id}>{o.who} · {o.side === "buy" ? "vétel" : "eladás"} {f(o.entry)}</option>)}</select></label>}
        {!sel && <>
          <div className="seg w" role="group" aria-label="Irány">{(["buy", "sell"] as const).map((s) => <button key={s} className={own.side === s ? "on" : ""} aria-pressed={own.side === s} onClick={() => save({ ...own, side: s })}>{s === "buy" ? "Vétel" : "Eladás"}</button>)}</div>
          {([["entry", "Belépő"], ["stop", "Stop"], ["target", "Cél"]] as const).map(([k, n]) => <label key={k}>{n}<input inputMode="decimal" value={own[k]} placeholder={k === "entry" && px != null ? f(px) : ""} onChange={(e) => save({ ...own, [k]: e.target.value })} /></label>)}
        </>}
      </div>
      {ready && full && !a && <p className="adv-n">Az ár már túl van a stopon vagy a célon, vagy a kettő fel van cserélve. {p.side > 0 ? "Vételnél a stop az ár alatt, a cél fölötte van." : "Eladásnál a stop az ár fölött, a cél alatta van."}</p>}
      {ready && !full && <p className="adv-n">Írd be a belépőt, a stopot és a célt.</p>}
      {a && <>
        {a.hit != null && a.out != null && a.none != null ? <>
          <div className="adv-b" role="img" aria-label={`24 órán belül előbb a cél ${pc(a.hit)}, előbb a stop ${pc(a.out)}, egyik sem ${pr(a.none)}`}><i className="g" style={{ flexGrow: a.hit }} /><i className="n" style={{ flexGrow: a.none }} /><i className="r" style={{ flexGrow: a.out }} /></div>
          <dl className="adv-k"><div><dt>Előbb a cél</dt><dd className="up">{pc(a.hit)}</dd></div><div><dt>24 órán belül egyik sem</dt><dd className="sm">{pr(a.none)}</dd></div><div><dt>Előbb a stop</dt><dd className="dn">{pc(a.out)}</dd></div></dl>
        </> : <p className="adv-n">{a.tooFar ? "A cél vagy a stop több mint másfél napi mozgásnyira van" : "A cél vagy a stop túl közel van az árhoz"}, erre nincs ellenőrzött esély.</p>}
        <ul className="adv-l">
          <li><span>Innen nyerhető / bukható</span><b><em className="up">{f(a.win)}</em> / <em className="dn">{f(a.lose)}</em></b></li>
          {a.nowR != null && <li><span>Most itt tart</span><b className={a.nowR >= 0 ? "up" : "dn"}>{a.nowR >= 0 ? "+" : "−"}{Math.abs(a.nowR).toLocaleString("hu-HU", { maximumFractionDigits: 2 })}R</b></li>}
        </ul>
      </>}
      {ready && <ul className="adv-l">
        <li><span>Trendek</span><b>{TREND_NAMES.map((n, i) => <em key={n} className={d.tr[i] > 0 ? "up" : d.tr[i] < 0 ? "dn" : ""}>{n} {d.tr[i] > 0 ? "fel" : d.tr[i] < 0 ? "le" : "–"}</em>)}<small>{ag} a 4-ből a pozíció mellett</small></b></li>
        <li><span>Fölötte</span><b>{above.length ? above.map((l) => <em key={l.name}>{f(l.price)} <small>{l.name}</small></em>) : "nincs ismert szint"}</b></li>
        <li><span>Alatta</span><b>{below.length ? below.map((l) => <em key={l.name}>{f(l.price)} <small>{l.name}</small></em>) : "nincs ismert szint"}</b></li>
        <li><span>Hír 24 órán belül</span><b className={news.length ? "warn" : ""}>{news.length ? news.map((e) => `${e.name}, ${fmtHu(e.at)}`).join("; ") : "nincs fontos hír a naptárban"}</b></li>
      </ul>}
      <p className="adv-n">Az esélyek a múltbeli mozgásból jönnek. Két olyan éven ellenőrizve, amit a képlet nem látott, a cél és a stop esélye átlagosan 1, legfeljebb 4 százalékpontot tévedett, az „egyik sem” akár 6-ot. Fontos hír körül többet is tévedhet.{symbol === "GOLD" ? " Az arany ára itt az OKX-ről jön, a brókeredé pár dollárral eltérhet." : ""} Ez tájékoztatás, nem befektetési tanács.</p>
    </section>
  );
}
