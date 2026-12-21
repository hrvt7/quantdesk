"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";

type ST = { id: string; strategy: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number;
  opened_at: string; entry_bar?: number; max_bars?: number; closed_at: string | null; exit: number | null; gross: number | null; fee: number | null; pnl: number | null; r: number | null; status: string; exit_reason: string | null };

const usd = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toLocaleString("hu-HU", { maximumFractionDigits: 0 })} $`;

/** Micro-trading lab: 6 scalping strategies on BTC/ETH 1m and 5m, a separate virtual 100k account, fees booked per trade. */
const SECS: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const until = (r: { entry_bar?: number; max_bars?: number; timeframe: string }) => r.entry_bar && r.max_bars ? new Date((Number(r.entry_bar) + (Number(r.max_bars) + 1) * (SECS[r.timeframe] ?? 60)) * 1000).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

/** Live open P&L of a running trade from the current price (fees not yet deducted). */
function live(r: { side: string; entry: number; stop: number; qty: number }, px?: number) {
  if (!px) return null;
  const side = r.side === "buy" ? 1 : -1, risk = Math.abs(Number(r.entry) - Number(r.stop)) || 1;
  return { px, pnl: side * (px - Number(r.entry)) * Number(r.qty), r: (side * (px - Number(r.entry))) / risk };
}

export default function ScalpLab({ px = {} }: { px?: Record<string, number> }) {
  const [rows, setRows] = useState<ST[]>([]);
  const [acc, setAcc] = useState<{ balance: number; start_balance: number } | null>(null);
  const [tf, setTf] = useState<string>("all");
  const load = useCallback(async () => {
    const [t, a] = await Promise.all([
      supabase.from("scalp_trades").select("*").eq("account", "lab").order("opened_at", { ascending: false }).limit(2000),
      supabase.from("paper_account").select("balance,start_balance").eq("id", "scalp").maybeSingle(),
    ]);
    if (t.data) setRows(t.data as ST[]);
    if (a.data) setAcc(a.data as { balance: number; start_balance: number });
  }, []);
  useEffect(() => {
    load();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel("scalp").on("postgres_changes", { event: "*", schema: "public", table: "scalp_trades" }, () => {
      if (timer) clearTimeout(timer); timer = setTimeout(load, 800);        // a run writes many rows at once
    }).subscribe();
    return () => { supabase.removeChannel(ch); if (timer) clearTimeout(timer); };
  }, [load]);

  const shown = rows.filter((r) => tf === "all" || r.timeframe === tf);
  const closed = shown.filter((r) => r.status === "lezárt"), openT = shown.filter((r) => r.status === "nyitott");
  const stats = useMemo(() => [...SCALPS, { key: "funding", name: "Finanszírozási ráta", idea: "nagyon alacsony/magas futures-finanszírozásnál ellenirányban, 3×ATR stop, 2× cél, max. 72 óra" }, { key: "toptrader", name: "Nagy traderek túl longban", idea: "ha a legnagyobb számlák long/short aránya a 30 napos csúcs 10%-ában van: short, 3×ATR stop, 2× cél" }, { key: "oi_follow", name: "OI-emelkedés eséskor", idea: "a nyitott pozíciók 24 óra alatt a 30 napos felső 10%-ba nőnek, miközben az ár >1%-ot esett: short vele (teszt: ETH +0,28R, záró 3 hó +0,70R)" }, { key: "oi_capit", name: "OI-kapituláció", idea: "a nyitott pozíciók zuhannak (alsó 10%) és az ár >1%-ot esett: long (teszt: BTC +0,13R)" }, { key: "crowd_long", name: "Tömeg túl longban", idea: "a számlák long/short aránya a 30 napos felső 10%-ban: short (teszt: BTC +0,08R, ETH +0,13R; záró 3 hó +0,5R)" }, { key: "orb_ny", name: "NY nyitási sáv (QQQ)", idea: "a 9:30–9:45-ös New York-i sáv első 15 perces zárásos kitörése 12:00 előtt, csak a napi trend irányába (előző záró vs. 20 napos átlag), stop a sáv túloldalán, 2R, zárás 16:00-kor (teszt 2022–2026: +0,115R, 601 kötés, PF 1,28)" }, { key: "orb_ny5", name: "NY nyitási sáv, 5p belépés (QQQ)", idea: "ugyanaz a 9:30–9:45-ös sáv és trendszűrő, de az első 5 perces zárásos kitörésre lép be (teszt 2025–2026: +0,09R vs. a 15 perces +0,03R, 222 kötés, még nem bizonyított)" }, { key: "liq_cascade", name: "Likvidációs hullám", idea: "rendkívüli kényszerzárás-hullám (a 7 napos 95%-os szint fölött, legalább a medián 3-szorosa) után ellenirányban: a longok kiütése után long, stop a gyertya végén túl, 2R" }].map((s) => {
    const c = closed.filter((r) => r.strategy === s.key);
    const sum = (f: (r: ST) => number) => c.reduce((a, r) => a + f(r), 0);
    return { ...s, n: c.length, win: c.length ? c.filter((r) => Number(r.pnl) > 0).length / c.length : 0, net: sum((r) => Number(r.pnl)), gross: sum((r) => Number(r.gross)), fee: sum((r) => Number(r.fee)),
      avgR: c.length ? sum((r) => Number(r.r)) / c.length : 0, open: openT.filter((r) => r.strategy === s.key).length };
  }).sort((a, b) => b.net - a.net), [closed, openT]);
  const tot = { n: closed.length, net: closed.reduce((a, r) => a + Number(r.pnl), 0), gross: closed.reduce((a, r) => a + Number(r.gross), 0), fee: closed.reduce((a, r) => a + Number(r.fee), 0) };
  // equity incl. open trades (server marks), the same figure the overview card shows
  const unrealAll = rows.filter((r) => r.status === "nyitott").reduce((a, r) => a + Number((r as unknown as { upnl?: number }).upnl ?? 0), 0);
  const bal = (acc ? Number(acc.balance) : 100000) + unrealAll, ret = acc ? (bal / Number(acc.start_balance) - 1) * 100 : 0;

  return (
    <section id="scalp" className="panel paper scalp">
      <div className="ph"><h2>Stratégia-labor</h2><span className="sub">100 000 $ · {SCALPS.length + 6} stratégia · új kötés 8–22 óra között</span></div>
      <div className="paper-top">
        <div className="eq"><span>Labor-számla</span><b>{bal.toLocaleString("hu-HU", { maximumFractionDigits: 0 })} $</b><small className={ret >= 0 ? "up" : "dn"}>{ret >= 0 ? "+" : "−"}{Math.abs(ret).toFixed(2).replace(".", ",")}% · {openT.length} nyitott</small></div>
        <div><span>Lezárt kötés</span><b>{tot.n}</b><small>{closed.filter((r) => Number(r.pnl) > 0).length} nyerő díj után</small></div>
        <div><span>Díj nélkül / díj</span><b className={tot.gross >= 0 ? "up" : "dn"}>{usd(tot.gross)}</b><small>díj: −{Math.round(tot.fee).toLocaleString("hu-HU")} $</small></div>
      </div>
      <div className="lab-tabs seg" role="group" aria-label="Idősík">
        {([["all", "Mind"], ["15m", "15p"], ["1h", "1ó"], ["4h", "4ó"], ["1d", "1N"]] as const).map(([k, l]) => <button key={k} className={tf === k ? "on" : ""} onClick={() => setTf(k)}>{l}</button>)}
      </div>
      <div className="lab-table" role="table" aria-label="Stratégiák eredménye">
        <div className="lr lh" role="row"><span>Stratégia</span><span>Kötés</span><span>Nyerő</span><span>Átlag R</span><span>Díj nélkül</span><span>Díj</span><span>Nettó</span></div>
        {stats.map((s) => (
          <div className="lr" role="row" key={s.key}>
            <span><b>{s.name}</b><small>{s.idea}{s.open ? ` · ${s.open} nyitott` : ""}</small></span>
            <span>{s.n}</span><span>{s.n ? `${(s.win * 100).toFixed(0)}%` : "—"}</span>
            <span className={s.avgR >= 0 ? "up" : "dn"}>{s.n ? `${s.avgR >= 0 ? "+" : "−"}${Math.abs(s.avgR).toFixed(2).replace(".", ",")}` : "—"}</span>
            <span className={s.gross >= 0 ? "up" : "dn"}>{s.n ? usd(s.gross) : "—"}</span>
            <span className="dn">{s.n ? `−${Math.round(s.fee).toLocaleString("hu-HU")} $` : "—"}</span>
            <span className={s.net >= 0 ? "up" : "dn"}><b>{s.n ? usd(s.net) : "—"}</b></span>
          </div>
        ))}
      </div>
      <h3 style={{ marginTop: 18 }}>Legutóbbi mikro-kötések</h3>
      {!shown.length && <p className="empty">Az első kötések pár percen belül megjelennek: minden stratégia percenként nézi a lezárt gyertyát.</p>}
      <ul className="tests lab-feed">{shown.slice(0, 14).map((r) => (
        <li key={r.id}><div><b>{r.side === "buy" ? "Long" : "Short"} {r.symbol} · {r.timeframe} · {SCALPS.find((s) => s.key === r.strategy)?.name}</b>
          <small>{new Date(r.opened_at).toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" })} · belépő {r.entry} · stop {r.stop} · cél {r.target}{r.exit_reason ? ` · ${r.exit_reason}` : ""}</small></div>
          <div className="tr">{r.status === "nyitott" ? (() => { const l = live(r, px[r.symbol]); return <span className="livepos">{l ? <b className={l.pnl >= 0 ? "up" : "dn"}>{usd(l.pnl)} · {l.r >= 0 ? "+" : ""}{l.r.toFixed(2)}R</b> : <b className="mut">fut</b>}<small>most {l ? l.px.toLocaleString("hu-HU") : "—"} · max. {until(r)}</small></span>; })() : <b className={Number(r.pnl) >= 0 ? "up" : "dn"}>{usd(Number(r.pnl))} · {Number(r.r).toFixed(2)} R</b>}</div></li>))}</ul>
    </section>
  );
}
