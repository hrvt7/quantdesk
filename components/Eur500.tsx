"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";

type ST = { targets?: number[] | null; tp_hit?: number; remaining?: number; realized?: number; init_stop?: number | null; id: string; strategy: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number;
  opened_at: string; entry_bar?: number; max_bars?: number; pnl: number | null; gross: number | null; fee: number | null; r: number | null; status: string; exit_reason: string | null };

const NAMES: Record<string, string> = { ...Object.fromEntries(SCALPS.map((s) => [s.key, s.name])), liq_cascade: "Likvidációs hullám", oi_follow: "OI-emelkedés eséskor", oi_capit: "OI-kapituláció", crowd_long: "Tömeg túl longban", ai_demo: "AI elemző (demó)", orderflow: "Orderflow-abszorpció", szerkezet: "Szerkezet-kitörés", funding: "Finanszírozási ráta", toptrader: "Nagy traderek túl longban", orb_ny: "NY nyitási sáv (QQQ)", orb_ny5: "NY nyitási sáv, 5p belépés (QQQ)" };
const eur = (x: number, sign = false) => `${sign ? (x >= 0 ? "+" : "−") : ""}${Math.abs(x).toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/** The 500 € account: every system and lab strategy runs here too, sized like a real small account, fees included. */
const SECS: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const until = (r: { entry_bar?: number; max_bars?: number; timeframe: string }) => r.entry_bar && r.max_bars ? new Date((Number(r.entry_bar) + (Number(r.max_bars) + 1) * (SECS[r.timeframe] ?? 60)) * 1000).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

/** Live open P&L of a running trade from the current price (fees not yet deducted). */
function live(r: { side: string; entry: number; stop: number; qty: number; remaining?: number; realized?: number; init_stop?: number | null }, px?: number) {
  if (!px) return null;
  const side = r.side === "buy" ? 1 : -1, risk = Math.abs(Number(r.entry) - Number(r.init_stop ?? r.stop)) || 1;
  const rem = r.remaining === undefined ? 1 : Number(r.remaining), real = Number(r.realized ?? 0);
  const pnl = real + side * (px - Number(r.entry)) * Number(r.qty) * rem;
  return { px, pnl, r: pnl / (risk * Number(r.qty)) };
}

export default function Eur500({ px, account = "eur500", onShow }: { px: Record<string, number>; account?: string; onShow?: (symbol: string, tf: string) => void }) {
  const [rows, setRows] = useState<ST[]>([]);
  const [acc, setAcc] = useState<{ balance: number; start_balance: number } | null>(null);
  const [fx, setFx] = useState(1.0665);
  const load = useCallback(async () => {
    const [t, a] = await Promise.all([
      supabase.from("scalp_trades").select("*").eq("account", account).order("opened_at", { ascending: false }).limit(3000),
      supabase.from("paper_account").select("balance,start_balance").eq("id", account).maybeSingle(),
    ]);
    if (t.data) setRows(t.data as ST[]);
    if (a.data) setAcc(a.data as { balance: number; start_balance: number });
  }, []);
  useEffect(() => {
    load();
    fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT").then((r) => r.json()).then((j) => j.price && setFx(+j.price)).catch(() => {});
    let tm: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel(`acct-${account}`).on("postgres_changes", { event: "*", schema: "public", table: "scalp_trades" }, () => { if (tm) clearTimeout(tm); tm = setTimeout(load, 800); }).subscribe();
    return () => { supabase.removeChannel(ch); if (tm) clearTimeout(tm); };
  }, [load, account]);

  const closed = rows.filter((r) => r.status === "lezárt"), open = rows.filter((r) => r.status === "nyitott");
  const unreal = open.reduce((s, r) => s + (live(r, px[r.symbol])?.pnl ?? 0), 0);
  const startE = acc ? Number(acc.start_balance) / fx : 500;
  const balE = (acc ? Number(acc.balance) : 533.25) / fx, eqE = balE + unreal / fx;
  const ret = (eqE / startE - 1) * 100;
  const fees = closed.reduce((s, r) => s + Number(r.fee), 0) / fx;
  const by = useMemo(() => {
    const m = new Map<string, ST[]>();
    closed.forEach((r) => m.set(r.strategy, [...(m.get(r.strategy) ?? []), r]));
    return [...new Set([...m.keys(), ...open.map((o) => o.strategy)])].map((k) => {
      const c = m.get(k) ?? [];
      return { k, n: c.length, win: c.length ? c.filter((r) => Number(r.pnl) > 0).length / c.length : 0, net: c.reduce((s, r) => s + Number(r.pnl), 0) / fx, open: open.filter((o) => o.strategy === k).length };
    }).sort((a, b) => b.net - a.net);
  }, [closed, open, fx]);

  return (
    <>
      <div className="paper-top">
        <div className="eq"><span>{account === "eur500x" ? "500 € · agresszív · tőke" : "500 € számla · tőke"}</span><b>{eur(eqE)}</b><small className={ret >= 0 ? "up" : "dn"}>{ret >= 0 ? "+" : ""}{ret.toFixed(2)}% · nem realizált {eur(unreal / fx, true)}</small></div>
        <div><span>Lezárt kötés</span><b>{closed.length}</b><small>{closed.filter((r) => Number(r.pnl) > 0).length} nyerő díj után · {open.length} nyitott</small></div>
        <div><span>Kifizetett díj</span><b className="dn">{eur(fees)}</b><small>IC Markets: spread, jutalék, éjszakai díj</small></div>
      </div>
      {account === "eur500x" && <ul className="rules" aria-label="A számla szabályai">
        <li><b>Kockázat</b>2% kötésenként, kripto max. 2×, arany max. 20× tőkeáttétel</li>
        <li><b>Idősávok</b>arany 14–18, EUR/USD 13–17, részvény 15:30-tól, kripto 8–22</li>
        <li><b>Kiszállás</b>¼ 0,7R-nél (stop belépőre), ⅜ 2R-nél, ⅜ 3R-nél</li>
        <li><b>Napi leállás</b>−3R vagy 3 egymás utáni vesztes után aznap nincs új kötés</li>
      </ul>}
      <div className="paper-grid">
        <div>
          <h3>Rendszerek ezen a számlán</h3>
          {!by.length && <p className="empty">Az első kötések hamarosan jönnek.</p>}
          <ul className="tests">{by.map((s) => (
            <li key={s.k}><div><b>{NAMES[s.k] ?? s.k}</b><small>{s.n} lezárt{s.n ? ` · ${(s.win * 100).toFixed(0)}% nyerő` : ""}{s.open ? ` · ${s.open} nyitott` : ""}</small></div>
              <div className="tr"><b className={s.net >= 0 ? "up" : "dn"}>{s.n ? eur(s.net, true) : "—"}</b></div></li>))}</ul>
        </div>
        <div>
          <h3>Legutóbbi kötések <small className="mut">· kattints rá: megnyílik a grafikonon</small></h3>
          <ul className="tests">{rows.slice(0, 16).map((r) => (
            <li key={r.id} className={onShow ? "click" : ""} onClick={() => onShow?.(r.symbol, r.timeframe)} title="Megnyitás a grafikonon"><div><b>{r.side === "buy" ? "Long" : "Short"} {r.symbol} · {r.timeframe} · {NAMES[r.strategy] ?? r.strategy}</b>
              <small>{new Date(r.opened_at).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} · belépő {r.entry}{r.exit_reason ? ` · ${r.exit_reason}` : ""}</small></div>
              <div className="tr">{r.status === "nyitott" ? (() => { const l = live(r, px[r.symbol]); return <span className="livepos">{l ? <b className={l.pnl >= 0 ? "up" : "dn"}>{eur(l.pnl / fx, true)} · {l.r >= 0 ? "+" : ""}{l.r.toFixed(2)}R</b> : <b className="mut">fut</b>}<small>most {l ? l.px.toLocaleString("hu-HU") : "—"} · belépő {r.entry}{r.targets?.length ? ` · célok ${r.targets.map((x, k) => `${x}${k < (r.tp_hit ?? 0) ? "✓" : ""}`).join(" / ")}` : ""} · max. {until(r)}</small></span>; })() : <b className={Number(r.pnl) >= 0 ? "up" : "dn"}>{eur(Number(r.pnl) / fx, true)}</b>}</div></li>))}</ul>
        </div>
      </div>
      <p className="legend-note">Dollárban kereskedik, euróban mutatva, élő EUR/USD-n.</p>
    </>
  );
}
