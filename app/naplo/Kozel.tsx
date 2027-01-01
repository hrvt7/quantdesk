"use client";
import { useEffect, useMemo, useState } from "react";
import { fourTrends } from "@/lib/earlyrange";
import { marketOpen, traded } from "@/lib/hours";
import { nearest, RULES, SEC, type Near, type Tf } from "@/lib/kozel";
import { loadBars, type Bar, type TF } from "@/lib/market";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import { supabase } from "@/lib/supabase";
import { useGap, type Quotes } from "./gap";

const OKX = "OKX:XAU-USDT-SWAP", hhmm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" }), n1 = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const TFN: Record<Tf, string> = { "15m": "15 perces", "1h": "1 órás", "4h": "4 órás" };
type Open = { strategy: string; timeframe: string; side: string; entry: number };
/** Which of the chosen gold rules is nearest to a signal, and how far. The levels are worked out again every minute, the distance follows the price. */
export default function Kozel({ trades, now, sync }: { trades: J.Trade[]; now: number; sync: Quotes }) {
  const { gap, live } = useGap("GOLD", trades, sync), [list, setList] = useState<Near[] | null>(null), [px, setPx] = useState(0), [open, setOpen] = useState<Open[]>([]), [err, setErr] = useState(false), [all, setAll] = useState(false);
  const shut = !marketOpen("GOLD", now / 1000);
  useEffect(() => {
    let stop = false, busy = false, big: { h4: Bar[]; d1: Bar[]; at: number } | null = null;
    const go = async () => {
      if (busy || document.visibilityState !== "visible") return; busy = true;
      try {
        const [m15, h1] = (await Promise.all([loadBars(OKX, "15m", 600), loadBars(OKX, "1h", 600)])).map((b, i) => traded("GOLD", b, i ? 3600 : 900));
        if (!big || Date.now() - big.at > 600000) { const [h4, d1] = await Promise.all([loadBars(OKX, "4h" as TF, 500), loadBars(OKX, "1Dutc" as TF, 300)]); big = { h4, d1, at: Date.now() }; }
        const c = m15[m15.length - 1], F = Math.floor(c.time / SEC["4h"]) * SEC["4h"], part = m15.filter((x) => x.time >= F), h4 = [...big.h4.filter((x) => x.time < F), { ...part[0], time: F, high: Math.max(...part.map((x) => x.high)), low: Math.min(...part.map((x) => x.low)), close: c.close }];
        if (stop) return; setList(nearest({ "15m": m15, "1h": h1, "4h": traded("GOLD", h4, 14400) }, fourTrends(h1, big.h4, big.d1, c.time + 900))); setPx(c.close); setErr(false);
        const { data } = await supabase.from("scalp_trades").select("strategy,timeframe,side,entry").eq("account", "lab").eq("symbol", "GOLD").is("closed_at", null).in("strategy", [...new Set(RULES.map((r) => r.key))]); if (!stop && data) setOpen(data as Open[]);
      } catch { if (!stop) setErr(true); } finally { busy = false; }
    };
    go(); const t = setInterval(go, 60000), q = setInterval(() => { if (document.visibilityState === "visible") loadBars(OKX, "1m" as TF, 1).then((b) => { if (!stop && b[0]) setPx(b[0].close); }).catch(() => {}); }, 5000), back = () => go();
    document.addEventListener("visibilitychange", back); return () => { stop = true; clearInterval(t); clearInterval(q); document.removeEventListener("visibilitychange", back); };
  }, []);
  const rows = useMemo(() => (list ?? []).map((x) => ({ ...x, run: open.find((o) => o.strategy === x.rule.key && o.timeframe === x.rule.tf), far: x.hit ? Math.abs(x.hit.price - px) : Infinity })).sort((a, b) => (a.run ? 2 : a.hit ? 0 : 1) - (b.run ? 2 : b.hit ? 0 : 1) || a.far - b.far), [list, open, px]);
  const can = rows.filter((r) => r.hit && !r.run), first = can[0], show = all ? rows : rows.slice(0, 4);
  return <div className={`szo koz ${first && first.far < 4 && !shut ? "kozel" : ""}`}>
    <div className="szf"><h3>Melyik szabály van a legközelebb · Arany</h3><a className="ln" href="/oktato.html" target="_blank" rel="noreferrer">Hogy néznek ki a charton</a></div>
    <p className="szs" role="status">{shut ? "A piac zárva." : !list ? (err ? "Most nem jön ár, mindjárt újrapróbálom." : "Számolom, melyik van a legközelebb…") : first ? `${first.rule.name}: ${first.hit!.side > 0 ? "vétel" : "eladás"}, még ${n1(first.far)} $ kell.` : "Most egyik szabály sincs jel közelében."}</p>
    {!shut && list && <ul className="kzl">{show.map((r) => <li key={r.rule.key + r.rule.tf} className={r.run ? "run" : r.hit ? (r.hit.side > 0 ? "up" : "dn") : ""}>
      <div><b>{r.rule.name}</b><small>{TFN[r.rule.tf]}{r.rule.help && <> · <a href={`/oktato.html#${r.rule.help}`} target="_blank" rel="noreferrer">rajz</a></>}</small></div>
      {r.run ? <p>Már fut: {r.run.side === "buy" ? "vétel" : "eladás"}, belépő {n1(Number(r.run.entry) + gap)}. Új jelet csak a zárása után ad.</p>
        : r.hit ? <><p><b>{r.hit.side > 0 ? "Vétel" : "Eladás"}</b>, ha {hhmm(r.at)}-kor {n1(r.hit.price + gap)} {r.hit.price >= px ? "fölött" : "alatt"} zár a gyertya.</p><strong>{r.far < 0.05 ? "most" : `${n1(r.far)} $`}</strong><i style={{ width: `${Math.max(3, 100 - Math.min(100, (r.far / (px * 0.015)) * 100))}%` }} /></>
          : <p>{r.rule.wait} Ezen a gyertyán nem jöhet, vagy túl messze van.</p>}
    </li>)}</ul>}
    {!shut && list && <p className="few">{rows.length > 4 && <button className="ln" onClick={() => setAll(!all)}>{all ? "Kevesebb" : `Mind a ${rows.length}`}</button>} Ár most: {n1(px + live)}. A szint gyertyánként változik, és a zárás számít, nem az érintés.</p>}
  </div>;
}
