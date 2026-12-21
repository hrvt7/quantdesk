"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";
import { kelly, MIN_TRADES } from "@/lib/kelly";

const NAMES: Record<string, string> = { ...Object.fromEntries(SCALPS.map((s) => [s.key, s.name])), liq_cascade: "Likvidációs hullám", oi_follow: "OI-emelkedés eséskor", oi_capit: "OI-kapituláció", crowd_long: "Tömeg túl longban", ai_demo: "AI elemző", orderflow: "Orderflow", szerkezet: "Szerkezet-kitörés", funding: "Finanszírozási ráta", toptrader: "Nagy traderek túl longban", orb_ny: "NY nyitási sáv (QQQ)", orb_ny5: "NY nyitási sáv, 5p belépés (QQQ)" };
const RISK: Record<string, number> = { lab: 0.0025, eur500: 0.005, eur500x: 0.02 };
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;

/** Kelly-based risk advisor: recomputed live from this account's closed trades (R after fees). */
export default function RiskPanel({ account }: { account: string }) {
  const [rows, setRows] = useState<{ strategy: string; timeframe: string; r: number }[]>([]);
  useEffect(() => {
    const load = () => supabase.from("scalp_trades").select("strategy,timeframe,r").eq("account", account).eq("status", "lezárt").not("r", "is", null).limit(5000)
      .then(({ data }) => data && setRows(data.map((d) => ({ ...d, r: Number(d.r) }))));
    load();
    let tm: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel(`risk-${account}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "scalp_trades" }, () => { if (tm) clearTimeout(tm); tm = setTimeout(load, 1500); }).subscribe();
    return () => { supabase.removeChannel(ch); if (tm) clearTimeout(tm); };
  }, [account]);

  const cur = RISK[account] ?? 0.005;
  const all = useMemo(() => kelly(rows.map((r) => r.r), cur), [rows, cur]);
  const per = useMemo(() => {
    const m = new Map<string, number[]>();
    rows.forEach((r) => { const k = `${r.strategy}|${r.timeframe}`; m.set(k, [...(m.get(k) ?? []), r.r]); });
    return [...m.entries()].map(([k, rs]) => ({ k, ...kelly(rs, cur) })).sort((a, b) => b.n - a.n);
  }, [rows, cur]);

  const verdict = !all.enough
    ? `Még kevés az adat: ${all.n}/${MIN_TRADES} lezárt kötés. Addig marad a mostani ${pct(cur)}.`
    : !all.proven
      ? `Az él még nem bizonyított (95%-os alsó becslés ${all.expLow.toFixed(2)}R). Ne emeld a kockázatot.`
      : `Javasolt kockázat: ${pct(all.half)} kötésenként (fél Kelly). A mostani ${pct(cur)} ${cur > all.half ? "fölötte van, érdemes csökkenteni" : "alatta van, van tér emelni"}.`;

  return (
    <div className="risk">
      <h3>Kockázat-kalkulátor <small className="mut">· Kelly-szabály a lezárt kötésekből, díj után</small></h3>
      <p className={`risk-v ${all.proven ? "up" : ""}`}>{verdict}</p>
      <div className="paper-top">
        <div><span>Nyerési arány</span><b>{all.n ? pct(all.win, 0) : "—"}</b><small>{all.n} lezárt kötés</small></div>
        <div><span>Átlag nyerő / vesztes</span><b>{all.n ? `${all.avgWin.toFixed(2)}R / ${all.avgLoss.toFixed(2)}R` : "—"}</b><small>várható érték {all.exp >= 0 ? "+" : ""}{all.exp.toFixed(2)}R / kötés</small></div>
        <div><span>Kelly · fél Kelly</span><b>{all.n ? `${pct(all.kelly)} · ${pct(all.half)}` : "—"}</b><small>mostani: {pct(cur)}</small></div>
      </div>
      {all.mc.length > 0 && <>
        <h4>Mi jöhet a következő 100 kötésben? <small className="mut">· 2000 véletlen sorrend a saját kötéseinkből</small></h4>
        <table className="risk-t"><thead><tr><th>Kockázat / kötés</th><th>Várható eredmény (medián)</th><th>Rossz esetben a visszaesés (95%)</th><th>Esély a számla felezésére</th></tr></thead>
          <tbody>{all.mc.map((m) => <tr key={m.risk} className={m.risk === +cur.toFixed(4) ? "cur" : ""}>
            <td>{pct(m.risk, 2)}{m.risk === +cur.toFixed(4) ? " (mostani)" : m.risk === +all.half.toFixed(4) ? " (fél Kelly)" : m.risk === +all.kelly.toFixed(4) ? " (teljes Kelly)" : ""}</td>
            <td className={m.medRet >= 0 ? "up" : "dn"}>{m.medRet >= 0 ? "+" : ""}{pct(m.medRet, 0)}</td><td className="dn">−{pct(m.dd95, 0)}</td><td>{pct(m.ruin, 0)}</td></tr>)}</tbody></table>
      </>}
      {per.length > 0 && <>
        <h4>Stratégiánként</h4>
        <ul className="tests">{per.map((s) => { const [st, tf] = s.k.split("|"); return (
          <li key={s.k}><div><b>{NAMES[st] ?? st} · {tf}</b><small>{s.n} kötés · {pct(s.win, 0)} nyerő · {s.exp >= 0 ? "+" : ""}{s.exp.toFixed(2)}R/kötés</small></div>
            <div className="tr"><b className={s.proven ? "up" : "mut"}>{!s.enough ? `kevés adat (${s.n}/${MIN_TRADES})` : s.proven ? `fél Kelly ${pct(s.half)}` : "nincs bizonyított él"}</b></div></li>); })}</ul>
      </>}
      <p className="legend-note">Fél Kellyt javaslunk, mert a becslés bizonytalan. Nem befektetési tanács.</p>
    </div>
  );
}
