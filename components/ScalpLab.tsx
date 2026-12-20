"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";

type ST = { id: string; strategy: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number;
  opened_at: string; closed_at: string | null; exit: number | null; gross: number | null; fee: number | null; pnl: number | null; r: number | null; status: string; exit_reason: string | null };

const usd = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toLocaleString("hu-HU", { maximumFractionDigits: 0 })} $`;

/** Micro-trading lab: 6 scalping strategies on BTC/ETH 1m and 5m, a separate virtual 100k account, fees booked per trade. */
export default function ScalpLab() {
  const [rows, setRows] = useState<ST[]>([]);
  const [acc, setAcc] = useState<{ balance: number; start_balance: number } | null>(null);
  const [tf, setTf] = useState<"all" | "5m" | "15m" | "1m">("all");
  const load = useCallback(async () => {
    const [t, a] = await Promise.all([
      supabase.from("scalp_trades").select("*").order("opened_at", { ascending: false }).limit(2000),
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
  const stats = useMemo(() => SCALPS.map((s) => {
    const c = closed.filter((r) => r.strategy === s.key);
    const sum = (f: (r: ST) => number) => c.reduce((a, r) => a + f(r), 0);
    return { ...s, n: c.length, win: c.length ? c.filter((r) => Number(r.pnl) > 0).length / c.length : 0, net: sum((r) => Number(r.pnl)), gross: sum((r) => Number(r.gross)), fee: sum((r) => Number(r.fee)),
      avgR: c.length ? sum((r) => Number(r.r)) / c.length : 0, open: openT.filter((r) => r.strategy === s.key).length };
  }).sort((a, b) => b.net - a.net), [closed, openT]);
  const tot = { n: closed.length, net: closed.reduce((a, r) => a + Number(r.pnl), 0), gross: closed.reduce((a, r) => a + Number(r.gross), 0), fee: closed.reduce((a, r) => a + Number(r.fee), 0) };
  const bal = acc ? Number(acc.balance) : 100000, ret = acc ? (bal / Number(acc.start_balance) - 1) * 100 : 0;

  return (
    <section id="scalp" className="panel paper scalp">
      <div className="ph"><h2>Mikro-kereskedés labor</h2><span className="sub">Külön virtuális 100 000 · 6 skalp-stratégia BTC és ETH 5 és 15 percen · percenként fut · díj 0,04%/oldal levonva · max. 3× tőkeáttétel</span></div>
      <div className="paper-top">
        <div className="eq"><span>Labor-számla</span><b>{bal.toLocaleString("hu-HU", { maximumFractionDigits: 0 })} $</b><small className={ret >= 0 ? "up" : "dn"}>{ret >= 0 ? "+" : ""}{ret.toFixed(2)}% · {openT.length} nyitott</small></div>
        <div><span>Lezárt kötés</span><b>{tot.n}</b><small>{closed.filter((r) => Number(r.pnl) > 0).length} nyerő díj után</small></div>
        <div><span>Díj nélkül / díj</span><b className={tot.gross >= 0 ? "up" : "dn"}>{usd(tot.gross)}</b><small>díj: −{Math.round(tot.fee).toLocaleString("hu-HU")} $</small></div>
      </div>
      <div className="lab-tabs seg" role="group" aria-label="Idősík">
        {(["all", "5m", "15m", "1m"] as const).map((k) => <button key={k} className={tf === k ? "on" : ""} onClick={() => setTf(k)}>{k === "all" ? "Mind" : k === "5m" ? "5 perc" : k === "15m" ? "15 perc" : "1 perc (leállítva)"}</button>)}
      </div>
      <div className="lab-table" role="table" aria-label="Stratégiák eredménye">
        <div className="lr lh" role="row"><span>Stratégia</span><span>Kötés</span><span>Nyerő</span><span>Átlag R</span><span>Díj nélkül</span><span>Díj</span><span>Nettó</span></div>
        {stats.map((s) => (
          <div className="lr" role="row" key={s.key}>
            <span><b>{s.name}</b><small>{s.idea}{s.open ? ` · ${s.open} nyitott` : ""}</small></span>
            <span>{s.n}</span><span>{s.n ? `${(s.win * 100).toFixed(0)}%` : "—"}</span>
            <span className={s.avgR >= 0 ? "up" : "dn"}>{s.n ? s.avgR.toFixed(2) : "—"}</span>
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
          <div className="tr">{r.status === "nyitott" ? <b className="mut">fut</b> : <b className={Number(r.pnl) >= 0 ? "up" : "dn"}>{usd(Number(r.pnl))} · {Number(r.r).toFixed(2)} R</b>}</div></li>))}</ul>
    </section>
  );
}
