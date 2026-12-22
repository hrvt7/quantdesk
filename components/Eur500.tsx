"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { NAMES, fpx, mkt, money, rTxt, when } from "@/lib/names";

type ST = { id: string; strategy: string; symbol: string; timeframe: string; side: string; entry: number; exit: number | null; opened_at: string; closed_at: string; pnl: number | null; r: number | null; exit_reason: string | null };

const RULES: Record<string, [string, string][]> = {
  eur500x: [["Kockázat", "2% kötésenként, kripto max. 2×, arany max. 20× tőkeáttétel"], ["Mit köt", "az öt jelöltet: arany napi sávkitörés (15p), arany nyitási sáv (15p), arany zászló (1ó), BTC dupla csúcs és alj (15p), QQQ nyitási sáv (15p)"], ["Kiszállás", "¼ 0,7R-nél (stop belépőre), ⅜ 2R-nél, ⅜ 3R-nél; a QQQ egyben 2R-nél"], ["Napi leállás", "−3R vagy 3 egymás utáni vesztes után aznap nincs új kötés"]],
  eur500: [["Kockázat", "0,5% kötésenként"], ["Mit köt", "minden rendszert, hogy kis számlán is mérjük"], ["Mikor", "új kötés 8 és 22 óra között"], ["Kiszállás", "egy célár vagy stop"]],
  alpaca: [["Kockázat", "0,7% kötésenként, egy kötés legfeljebb 50 000 $"], ["Mit köt", "a QQQ nyitási sáv kitörését (15p), és próbára öt 1 órás szabályt, amelyek nem bizonyítottak: NVDA zászló, belső gyertya, MACD-kereszt; QQQ Teknős 55, belső gyertya. Piaconként egy kötés"], ["Hogyan", "egy cél és egy stop; a nyitási sáv legkésőbb a New York-i tőzsdezáráskor zár, az 1 órásak több napig is nyitva maradhatnak; az arany itt csak ETF-fel, amerikai időben menne, ott a jelöltek nem bizonyítottak"], ["Napi leállás", "−3R vagy 3 egymás utáni vesztes után aznap nincs új kötés"]],
};

/** Rules of the account and its latest closed trades (the figures and open positions are in Performance above). */
export default function Eur500({ account, onShow }: { account: string; onShow?: (symbol: string, tf: string) => void }) {
  const [rows, setRows] = useState<ST[]>([]);
  const [fx, setFx] = useState(1.0665);
  const [n, setN] = useState(10);
  const cur = account === "alpaca" ? "$" : "€";
  const load = useCallback(async () => {
    const { data } = await supabase.from("scalp_trades").select("id,strategy,symbol,timeframe,side,entry,exit,opened_at,closed_at,pnl,r,exit_reason").eq("account", account).eq("status", "lezárt").order("closed_at", { ascending: false }).limit(60);
    if (data) setRows(data as ST[]);
  }, [account]);
  useEffect(() => {
    load();
    fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT").then((r) => r.json()).then((j) => j.price && setFx(+j.price)).catch(() => {});
    let tm: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel(`acct-${account}`).on("postgres_changes", { event: "*", schema: "public", table: "scalp_trades" }, () => { if (tm) clearTimeout(tm); tm = setTimeout(load, 800); }).subscribe();
    return () => { supabase.removeChannel(ch); if (tm) clearTimeout(tm); };
  }, [load, account]);

  return (
    <div className="acd">
      <section className="panel" aria-label="Legutóbbi lezárt kötések">
        <div className="ph"><h2>Legutóbbi lezárt kötések</h2></div>
        {!rows.length && <p className="empty">Ezen a számlán még nem zárult kötés.</p>}
        <ul className="tr-list">{rows.slice(0, n).map((r) => (
          <li key={r.id}><button onClick={() => onShow?.(r.symbol, r.timeframe)} aria-label={`${mkt(r.symbol)} megnyitása a grafikonon`}>
            <span className="nm"><em className={`side ${r.side === "buy" ? "b" : "s"}`}>{r.side === "buy" ? "Long" : "Short"}</em><b>{mkt(r.symbol)}</b> {r.timeframe}<small>{NAMES[r.strategy] ?? r.strategy}{r.exit_reason ? `, ${r.exit_reason}` : ""}</small></span>
            <span className="px">{fpx(r.symbol, Number(r.entry))} → {r.exit != null ? fpx(r.symbol, Number(r.exit)) : "—"}<small>{when(r.closed_at)}</small></span>
            <span className={`res ${Number(r.r) >= 0 ? "up" : "dn"}`}><b>{rTxt(Number(r.r))}</b><small>{money(Number(r.pnl) / (cur === "€" ? fx : 1), cur)}</small></span>
          </button></li>))}</ul>
        {rows.length > n && <button className="ov-more" onClick={() => setN(60)}>Még {rows.length - n} kötés</button>}
      </section>
      <section className="panel" aria-label="Szabályok">
        <div className="ph"><h2>A számla szabályai</h2></div>
        <dl className="rl">{(RULES[account] ?? []).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
    </div>
  );
}
