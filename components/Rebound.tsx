"use client";
import { useEffect, useState } from "react";
import { n2, when } from "@/lib/names";
import { REB, REB_COINS, coinName, type Reb } from "@/lib/rebound";
import { supabase } from "@/lib/supabase";

const usd = (x: number) => `${x >= 0 ? "+" : "−"}${n2(Math.abs(x), 2)} $`, pct = (x: number, d = 1) => `${x >= 0 ? "+" : "−"}${n2(Math.abs(x), d)}%`, px = (x: number) => n2(x, x < 1 ? 5 : x < 100 ? 3 : 2);
/** Virtual portfolio of ten large coins, bought only after a fall of 15 % in a day. */
export default function Rebound() {
  const [rows, setRows] = useState<Reb[]>([]);
  const [day, setDay] = useState<Record<string, number>>({});
  useEffect(() => {
    const load = () => {
      supabase.from("rebound_trades").select("*").order("signal_at", { ascending: false }).limit(500).then(({ data }) => data && setRows(data as Reb[]));
      const q = encodeURIComponent(JSON.stringify(REB_COINS.map(([s]) => `${s}USDT`)));
      fetch(`https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${q}`).then((r) => r.json()).then((j: { symbol: string; priceChangePercent: string }[]) => setDay(Object.fromEntries(j.map((x) => [x.symbol.replace("USDT", ""), +x.priceChangePercent])))).catch(() => null);
    };
    load(); const t = setInterval(load, 60000); return () => clearInterval(t);
  }, []);
  const done = rows.filter((r) => r.status === "lezárt"), open = rows.filter((r) => r.status === "nyitott"), val = (r: Reb) => (r.status === "lezárt" ? Number(r.pnl) : Number(r.qty) * (Number(r.mark ?? r.entry) - Number(r.entry)) - 2 * Number(r.fee));
  const sum = done.reduce((a, r) => a + Number(r.pnl), 0), all = sum + open.reduce((a, r) => a + val(r), 0), avg = done.length ? (100 * sum) / (done.length * REB.usd) : null;
  const slip = rows.length ? rows.reduce((a, r) => a + 100 * (Number(r.entry) / Number(r.ref) - 1) + (r.exit && r.exit_ref ? 100 * (1 - Number(r.exit) / Number(r.exit_ref)) : 0), 0) / rows.length : null;
  return (
    <>
    <section className="panel lab-sum" aria-label="Visszapattanás portfólió">
      <div className="pf-eq"><span>Visszapattanás pánik után, tíz kriptó</span><b className={all >= 0 ? "up" : "dn"}>{n2(REB.start + all, 2)} $</b><em>próbaportfólió, {n2(REB.start, 0)} $-ról indult december 25-én</em></div>
      <dl>
        <div><dt>Lezárt kötés</dt><dd>{done.length || "nincs még"}</dd><small>{open.length} nyitott</small></div>
        <div><dt>Nyerő</dt><dd>{done.length ? `${Math.round((100 * done.filter((r) => Number(r.pnl) > 0).length) / done.length)}%` : "—"}</dd><small>visszateszt: 73%</small></div>
        <div><dt>Átlag kötésenként</dt><dd className={avg == null ? "" : avg >= 0 ? "up" : "dn"}>{avg == null ? "—" : pct(avg)}</dd><small>visszateszt: {pct(REB.testTrade)}</small></div>
        <div><dt>Csúszás</dt><dd>{slip == null ? "—" : pct(-slip, 2)}</dd><small>a legjobb árhoz képest</small></div>
      </dl>
      <p className="sl-n">Ha egy érme 24 óra alatt legalább 15%-ot esik, 100 $-ért vesz belőle, és 24 óra múlva eladja. Stop nincs, érménként kéthetente egy kötés. A visszateszt legrosszabb kötése −44% volt.</p>
    </section>
    <section className="panel" aria-label="A tíz kriptó most">
      <div className="ph"><h2>A tíz kriptó most</h2><span className="sub">15%-os napi esésnél vesz</span></div>
      <div style={{ overflowX: "auto" }}><table className="tbl" style={{ width: "100%" }}><thead><tr><th>Érme</th><th className="num">Most, 24 óra</th><th className="num">Még esnie kell</th></tr></thead>
        <tbody>{REB_COINS.map(([s, name]) => { const d = day[s], o = open.find((r) => r.symbol === s); return <tr key={s}><td><b>{name}</b></td><td className={`num ${d == null ? "" : d >= 0 ? "up" : "dn"}`}>{d == null ? "—" : pct(d)}</td><td className="num">{o ? "nyitott kötés" : d == null ? "—" : d <= -15 ? "jelre vár" : `${n2(100 - 8500 / (100 + d), 1)}%`}</td></tr>; })}</tbody></table></div>
      {rows.length > 0 && <ul className="tr-list flat">{rows.slice(0, 20).map((r) => <li key={r.id}><div>
        <span className="nm"><em className="side b">Long</em><b>{coinName(r.symbol)}</b><small>{n2(Math.abs(Number(r.drop_pct)), 1)}% esés után{r.status === "nyitott" ? ", nyitott" : ""}</small></span>
        <span className="px">{px(Number(r.entry))} → {r.status === "nyitott" ? px(Number(r.mark ?? r.entry)) : px(Number(r.exit))}<small>{r.exit_at ? when(r.exit_at) : `eladás ${when(new Date(Date.parse(r.signal_at) + REB.hold * 1000).toISOString())}`}</small></span>
        <span className={`res ${val(r) >= 0 ? "up" : "dn"}`}><b>{usd(val(r))}</b><small>{pct((100 * val(r)) / Number(r.usd))}</small></span></div></li>)}</ul>}
    </section>
    </>
  );
}
