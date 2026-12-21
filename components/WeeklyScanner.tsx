"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Sig = { id: string; symbol: string; kind: string; week: number; entry_ref: number; stop: number; target: number; result_r: number | null; closed_week: number | null };
const KIND: Record<string, string> = { w_hammer: "Heti kalapács", w_rsidiv: "Heti RSI-divergencia" };
const n = (v: number) => Number(v).toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (t: number) => new Date(t * 1000).toLocaleDateString("hu-HU", { month: "short", day: "numeric" });

/** Weekly stock scanner: every signal since the start, open ones and their forward result in R. */
export default function WeeklyScanner() {
  const [rows, setRows] = useState<Sig[]>([]);
  const [more, setMore] = useState(false);
  useEffect(() => { supabase.from("stock_signals").select("*").order("week", { ascending: false }).limit(1000).then(({ data }) => data && setRows(data as Sig[])); }, []);
  const stats = useMemo(() => Object.keys(KIND).map((k) => {
    const done = rows.filter((r) => r.kind === k && r.result_r != null).map((r) => Number(r.result_r));
    return { k, n: rows.filter((r) => r.kind === k).length, done: done.length, sum: done.reduce((a, b) => a + b, 0) };
  }), [rows]);
  const open = rows.filter((r) => r.result_r == null);
  const closed = rows.filter((r) => r.result_r != null).slice(0, 20);
  return (
    <section id="weekly" className="panel paper">
      <div className="ph"><h2>Heti részvényszkenner</h2><span className="sub">107 amerikai részvény és ETF · heti gyertya · cél 2R, max. 13 hét</span></div>
      <div className="paper-top">
        {stats.map((s) => (
          <div key={s.k}><span>{KIND[s.k]}</span><b className={s.sum > 0 ? "up" : s.sum < 0 ? "dn" : ""}>{s.done ? `${s.sum >= 0 ? "+" : "−"}${Math.abs(s.sum).toFixed(1).replace(".", ",")}R` : `${s.n} fut`}</b><small>{s.n} jel · {s.done} lezárt{s.done ? ` · átl. ${(s.sum / s.done).toFixed(2)}R` : ""}</small></div>
        ))}
      </div>
      <div style={{ overflowX: "auto" }}><table className="tbl">
        <thead><tr><th>Papír</th><th>Jel</th><th>Hét</th><th className="num">Péntek</th><th className="num">Stop</th><th className="num">Cél</th><th className="num">Eredmény</th></tr></thead>
        <tbody>
          {[...open, ...closed].slice(0, more ? 1000 : 12).map((r) => (
            <tr key={r.id}>
              <td><b>{r.symbol}</b></td><td>{KIND[r.kind] ?? r.kind}</td><td>{day(r.week)}</td>
              <td className="num">{n(r.entry_ref)}</td><td className="num">{n(r.stop)}</td><td className="num">{n(r.target)}</td>
              <td className={`num ${r.result_r == null ? "" : Number(r.result_r) > 0 ? "up" : "dn"}`}>{r.result_r == null ? "fut" : `${Number(r.result_r) >= 0 ? "+" : ""}${Number(r.result_r).toFixed(2)}R`}</td>
            </tr>
          ))}
        </tbody>
      </table>{open.length + closed.length > 12 && <button className="ov-more" onClick={() => setMore((v) => !v)}>{more ? "Kevesebb" : `Mind a ${open.length + closed.length} jel`}</button>}</div>
    </section>
  );
}
