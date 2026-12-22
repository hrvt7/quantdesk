"use client";
import { useMemo, useState } from "react";
import { NAMES, mkt, money, n2, rTxt } from "@/lib/names";

export type Closed = { account: string; strategy: string; symbol: string; pnl: number | null; r: number | null; fee: number | null; closed_at: string };
const ACC: [string, string][] = [["lab", "Labor"], ["alpaca", "Alpaca"], ["eur500x", "Agresszív"], ["eur500", "500 €"], ["ai", "AI-demó"]];
const PER: [string, string][] = [["day", "Ma"], ["week", "7 nap"], ["all", "Összes"]];

type G = { k: string; name: string; n: number; w: number; r: number; pnl: number };
const group = (rows: Closed[], key: (r: Closed) => string, name: (k: string) => string): G[] => {
  const m = new Map<string, G>();
  for (const r of rows) { const k = key(r), g = m.get(k) ?? { k, name: name(k), n: 0, w: 0, r: 0, pnl: 0 }; g.n++; g.r += Number(r.r ?? 0); g.pnl += Number(r.pnl ?? 0); if (Number(r.pnl) > 0) g.w++; m.set(k, g); }
  return [...m.values()].sort((a, b) => b.r - a.r);
};

/** What earns and what loses: closed trades of one account and period, by strategy and by market, on a shared zero line. */
export default function Earn({ rows, dayStart, fx }: { rows: Closed[]; dayStart: string; fx: number }) {
  const [acc, setAcc] = useState("lab");
  const [per, setPer] = useState("day");
  const cur = acc.startsWith("eur500") ? "€" : "$", conv = (x: number) => (cur === "€" ? x / fx : x);
  const s = useMemo(() => {
    const from = per === "day" ? Date.parse(dayStart) : per === "week" ? Date.now() - 7 * 864e5 : 0;
    const c = rows.filter((r) => r.account === acc && Date.parse(r.closed_at) >= from);
    const sum = (f: (r: Closed) => number) => c.reduce((a, r) => a + f(r), 0);
    return { n: c.length, w: c.filter((r) => Number(r.pnl) > 0).length, r: sum((r) => Number(r.r ?? 0)), pnl: sum((r) => Number(r.pnl ?? 0)), fee: sum((r) => Number(r.fee ?? 0)),
      st: group(c, (r) => r.strategy, (k) => NAMES[k] ?? k), mk: group(c, (r) => r.symbol, mkt) };
  }, [rows, acc, per, dayStart]);

  return (
    <section className="earn" aria-label="Mi hozza a pénzt">
      <div className="ov-h">
        <h2>Mi hozza a pénzt</h2>
        <div className="seg sm" role="group" aria-label="Időszak">{PER.map(([k, l]) => <button key={k} className={per === k ? "on" : ""} aria-pressed={per === k} onClick={() => setPer(k)}>{l}</button>)}</div>
        <div className="seg sm" role="group" aria-label="Számla">{ACC.map(([k, l]) => <button key={k} className={acc === k ? "on" : ""} aria-pressed={acc === k} onClick={() => setAcc(k)}>{l}</button>)}</div>
      </div>
      {!s.n ? <p className="empty">{per === "day" ? "Éjfél óta még nem zárult kötés ezen a számlán." : "Ebben az időszakban nem zárult kötés ezen a számlán."}</p> : (
        <div className="earn-g">
          <dl className="earn-sum">
            <div className="big"><dt>Lezárt eredmény, díj után</dt><dd className={s.r >= 0 ? "up" : "dn"}>{rTxt(s.r, 1)}</dd><small>{money(conv(s.pnl), cur)}</small></div>
            <div><dt>Nyerő kötés</dt><dd>{Math.round((s.w / s.n) * 100)}%</dd><small>{s.w} nyerő, {s.n - s.w} vesztes</small></div>
            {acc !== "ai" && <div><dt>Díj</dt><dd>{n2(conv(s.fee), conv(s.fee) >= 100 ? 0 : 2)} {cur}</dd><small>becsült brókerköltség</small></div>}
          </dl>
          <Div title="Stratégiák" items={s.st} />
          <Div title="Piacok" items={s.mk} />
        </div>
      )}
    </section>
  );
}

function Div({ title, items }: { title: string; items: G[] }) {
  const [all, setAll] = useState(false);
  const mx = Math.max(...items.map((g) => Math.abs(g.r))) || 1;
  const shown = all || items.length <= 8 ? items : [...items.slice(0, 5), ...items.slice(-3)];
  return (
    <div className="dvg">
      <h3>{title}</h3>
      <ul>{shown.map((g) => (
        <li key={g.k}>
          <span className="nm">{g.name}<small>{g.n} kötés, {g.w} nyerő</small></span>
          <i aria-hidden="true"><s className={g.r >= 0 ? "u" : "d"} style={g.r >= 0 ? { left: "50%", width: `${(g.r / mx) * 50}%` } : { right: "50%", width: `${(-g.r / mx) * 50}%` }} /></i>
          <b className={g.r >= 0 ? "up" : "dn"}>{rTxt(g.r, 1)}</b>
        </li>))}</ul>
      {items.length > 8 && <button className="lnk" onClick={() => setAll((v) => !v)}>{all ? "Csak a legjobbak és a leggyengébbek" : `Mind a ${items.length}`}</button>}
    </div>
  );
}
