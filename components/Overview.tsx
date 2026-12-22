"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { upcoming, fmtHu } from "@/lib/macro";
import { fetchAll } from "@/lib/all";
import { NAMES, fpx, liveOf as live1, mkt, money, n2, sgn } from "@/lib/names";
import Earn, { type Closed } from "@/components/Earn";

type Acc = { id: string; label: string; sub: string; cur: "€" | "$"; primary?: boolean };
const ACCS: Acc[] = [
  { id: "lab", label: "Stratégia-labor", sub: "minden stratégia mérése, 100 000 $", cur: "$", primary: true },
  { id: "alpaca", label: "Alpaca 100 000 $", sub: "a labor működő stratégiái, 0,7% kockázat", cur: "$", primary: true },
  { id: "eur500x", label: "Agresszív 500 €", sub: "csak bevált párosok", cur: "€" },
  { id: "eur500", label: "500 € számla", sub: "minden rendszer", cur: "€" },
  { id: "ai", label: "AI-demó", sub: "az AI elemző döntései", cur: "$" },
];
const BAL_ID: Record<string, string> = { lab: "scalp", eur500: "eur500", eur500x: "eur500x", ai: "ai" };
const ALP_START = 100000;

type Row = { id: string; account: string; symbol: string; strategy: string; timeframe: string; side: string; entry: number; stop: number; init_stop?: number | null; qty: number; remaining?: number | null; realized?: number | null; status: string; pnl: number | null; r: number | null; closed_at: string | null; opened_at: string; mark?: number | null; upnl?: number | null; upnl_r?: number | null };

// the day starts at midnight, Vienna time
const vDayStart = () => { const v = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Vienna" })); const off = Date.now() - v.getTime(); v.setHours(0, 0, 0, 0); return new Date(v.getTime() + off).toISOString(); };

function Spark({ pts }: { pts: number[] }) {
  if (pts.length < 3) return <svg className="spark" viewBox="0 0 120 32" aria-hidden="true" />;
  const lo = Math.min(...pts), hi = Math.max(...pts), k = hi - lo || 1;
  const d = pts.map((v, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 120).toFixed(1)},${(30 - ((v - lo) / k) * 28).toFixed(1)}`).join("");
  const up = pts[pts.length - 1] >= pts[0];
  return <svg className={`spark ${up ? "u" : "d"}`} viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true"><path d={d} /></svg>;
}

/** Start page: every account at a glance, all open positions in one table, today's result, what is coming. */
export default function Overview({ px, onShow, status }: { px: Record<string, number>; onShow: (symbol: string, tf: string) => void; status: { label: string; ok: boolean; note: string }[] }) {
  const [bal, setBal] = useState<Record<string, { balance: number; start_balance: number }>>({});
  const [rows, setRows] = useState<Row[]>([]);
  const [hist, setHist] = useState<Closed[]>([]);
  const [ext, setExt] = useState<{ id: string; name: string; equity: number; currency: string; profit: number; updated_at: string }[]>([]);
  const [fx, setFx] = useState(1.07);
  const [flt, setFlt] = useState("all");
  const [sort, setSort] = useState<"r" | "t">("r");
  const [all, setAll] = useState(false);

  const load = useCallback(async () => {
    const acct = ["lab", "eur500", "eur500x", "alpaca"];
    const [b, o, p, e, h, ph] = await Promise.all([
      supabase.from("paper_account").select("id,balance,start_balance"),
      supabase.from("scalp_trades").select("*").eq("status", "nyitott").in("account", acct),
      supabase.from("paper_trades").select("*").eq("status", "nyitott"),
      supabase.from("accounts").select("id,name,equity,currency,profit,updated_at"),
      fetchAll<Closed>((f, t) => supabase.from("scalp_trades").select("account,strategy,symbol,pnl,r,fee,closed_at").eq("status", "lezárt").in("account", acct).order("closed_at", { ascending: false }).order("id").range(f, t)),
      fetchAll<Closed>((f, t) => supabase.from("paper_trades").select("symbol,pnl,r,closed_at").eq("status", "lezárt").order("closed_at", { ascending: false }).order("id").range(f, t)),
    ]);
    if (b.data) setBal(Object.fromEntries((b.data as { id: string; balance: number; start_balance: number }[]).map((x) => [x.id, x])));
    if (o.data) setRows([...(o.data as Row[]), ...((p.data ?? []) as Row[]).map((r) => ({ ...r, account: "ai", strategy: "ai_demo" }))]);
    setHist([...h, ...ph.map((r) => ({ ...r, account: "ai", strategy: "ai_demo", fee: null }))]);
    if (e.data) setExt(e.data as typeof ext);
  }, []);
  useEffect(() => {
    load();
    fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT").then((r) => r.json()).then((j) => j.price && setFx(+j.price)).catch(() => {});
    let tm: ReturnType<typeof setTimeout> | null = null;
    const again = () => { if (tm) clearTimeout(tm); tm = setTimeout(load, 1200); };
    const ch = supabase.channel("overview").on("postgres_changes", { event: "*", schema: "public", table: "scalp_trades" }, again).on("postgres_changes", { event: "*", schema: "public", table: "paper_trades" }, again).subscribe();
    const t = setInterval(load, 60000);
    return () => { supabase.removeChannel(ch); clearInterval(t); if (tm) clearTimeout(tm); };
  }, [load]);

  const liveOf = (r: Row) => live1(r, px);
  const dayStart = vDayStart();
  const open = rows;
  const conv = (acc: string, usd: number) => (ACCS.find((a) => a.id === acc)?.cur === "€" ? usd / fx : usd);

  const cards = ACCS.map((a) => {
    const o = open.filter((r) => r.account === a.id), h = hist.filter((r) => r.account === a.id).slice().reverse(), t = h.filter((r) => r.closed_at >= dayStart || Date.parse(r.closed_at) >= Date.parse(dayStart));
    const unreal = o.reduce((s, r) => s + liveOf(r).pnl, 0), alp = ext.find((x) => x.id === "alpaca-paper");
    const start = a.id === "alpaca" ? ALP_START : Number(bal[BAL_ID[a.id]]?.start_balance ?? 0);
    // Alpaca: the broker's own equity; the others: closed balance plus the open result
    const eq = a.id === "alpaca" ? Number(alp?.equity ?? 0) : Number(bal[BAL_ID[a.id]]?.balance ?? 0) + unreal;
    let acc = start; const pts = [start, ...h.map((r) => (acc += Number(r.pnl ?? 0))), ...(start ? [eq] : [])];
    // result of the open trades if every stop is hit from here
    const atStop = o.reduce((s, r) => s + Number(r.realized ?? 0) + (r.side === "buy" ? 1 : -1) * (Number(r.stop) - Number(r.entry)) * Number(r.qty) * (r.remaining == null ? 1 : Number(r.remaining)), 0);
    return { ...a, ready: start > 0 && eq > 0, eq: conv(a.id, eq), ret: start ? (eq / start - 1) * 100 : 0, unreal: conv(a.id, unreal), atStop: conv(a.id, atStop), nOpen: o.length,
      dayPnl: conv(a.id, t.reduce((s, r) => s + Number(r.pnl ?? 0), 0)), dayR: t.reduce((s, r) => s + Number(r.r ?? 0), 0), dayN: t.length, dayW: t.filter((r) => Number(r.pnl) > 0).length, pts };
  });
  const prime = cards.filter((c) => c.primary), rest = cards.filter((c) => !c.primary);

  const pinOf = (r: Row) => (r.account === "eur500x" ? 0 : r.account === "alpaca" ? 1 : 2);
  const shown = useMemo(() => open.filter((r) => flt === "all" || r.account === flt).map((r) => ({ r, l: liveOf(r) }))
    .sort((x, y) => pinOf(x.r) - pinOf(y.r) || (sort === "r" ? y.l.r - x.l.r : Date.parse(y.r.opened_at) - Date.parse(x.r.opened_at))), [open, flt, sort, px]); // eslint-disable-line react-hooks/exhaustive-deps
  const ev = upcoming(Date.now(), 3);
  const accName = (id: string) => ACCS.find((a) => a.id === id)?.label ?? id;

  return (
    <div className="ov">
      <section className="acc" aria-label="Számlák">
        {prime.map((c) => (
          <article key={c.id} className="acc-p">
            <header><h3>{c.label}</h3><p>{c.sub}</p></header>
            <div className="acc-eq"><b>{c.ready ? n2(c.eq, c.cur === "€" ? 2 : 0) : "—"}<i>{c.cur}</i></b>{c.ready && <span className={c.ret >= 0 ? "up" : "dn"}>{sgn(c.ret)}{n2(Math.abs(c.ret))}%</span>}</div>
            <Spark pts={c.pts} />
            <dl>
              <div><dt>Ma, éjféltől</dt><dd className={c.dayN ? (c.dayR >= 0 ? "up" : "dn") : ""}>{c.dayN ? money(c.dayPnl, c.cur) : "—"}</dd><small>{c.dayN ? `${sgn(c.dayR)}${n2(Math.abs(c.dayR), 1)}R, ${c.dayW}/${c.dayN} nyerő` : "nincs zárt kötés"}</small></div>
              <div><dt>Nyitott most</dt><dd className={c.nOpen ? (c.unreal >= 0 ? "up" : "dn") : ""}>{c.nOpen ? money(c.unreal, c.cur) : "—"}</dd><small>{c.nOpen} pozíció</small></div>
              <div><dt>Ha mind stopol</dt><dd>{c.nOpen ? money(c.atStop, c.cur) : "—"}</dd><small>összesen</small></div>
            </dl>
          </article>
        ))}
        <table className="acc-t">
          <caption>Többi számla</caption>
          <thead><tr><th>Számla</th><th>Érték</th><th>Ma</th><th>Nyitott</th></tr></thead>
          <tbody>{rest.map((c) => (
            <tr key={c.id}>
              <th scope="row">{c.label}<small>{c.sub}</small></th>
              <td><b>{c.ready ? `${n2(c.eq, c.cur === "€" ? 2 : 0)} ${c.cur}` : "—"}</b><small className={c.ret >= 0 ? "up" : "dn"}>{sgn(c.ret)}{n2(Math.abs(c.ret))}%</small></td>
              <td><b className={c.dayN ? (c.dayR >= 0 ? "up" : "dn") : ""}>{c.dayN ? `${sgn(c.dayR)}${n2(Math.abs(c.dayR), 1)}R` : "—"}</b><small>{c.dayN} zárt</small></td>
              <td><b className={c.nOpen ? (c.unreal >= 0 ? "up" : "dn") : ""}>{c.nOpen ? money(c.unreal, c.cur, Math.abs(c.unreal) >= 100 ? 0 : 2) : "—"}</b><small>{c.nOpen} db</small></td>
            </tr>))}</tbody>
        </table>
      </section>

      <p className="ov-strip" aria-label="Állapot">{status.map((x) => <span key={x.label}><i className={`dot ${x.ok ? "ok" : "bad"}`} />{x.label}: {x.note}</span>)}{ev[0] && <span>Következő hír: <b>{ev[0].name}</b>, {fmtHu(ev[0].at)}</span>}</p>

      <Earn rows={hist} dayStart={dayStart} fx={fx} />

      <div className="ov-grid">
        <section className="ov-pos" aria-label="Nyitott pozíciók">
          <div className="ov-h">
            <h2>Nyitott pozíciók <span>{open.length}</span></h2>
            <div className="seg sm" role="group" aria-label="Számla szűrő">
              {[["all", "Mind"], ["eur500x", "Agresszív"], ["alpaca", "Alpaca"], ["eur500", "500 €"], ["lab", "Labor"], ["ai", "AI-demó"]].map(([k, l]) => <button key={k} className={flt === k ? "on" : ""} onClick={() => setFlt(k)}>{l}</button>)}
            </div>
            <div className="seg sm" role="group" aria-label="Rendezés">
              <button className={sort === "r" ? "on" : ""} onClick={() => setSort("r")}>Eredmény</button>
              <button className={sort === "t" ? "on" : ""} onClick={() => setSort("t")}>Legújabb</button>
            </div>
          </div>
          {!shown.length ? <p className="empty">Ezen a számlán most nincs nyitott pozíció.</p> : (
            <div className="ov-tblw">
              <table className="ov-tbl">
                <thead><tr><th>Piac</th><th>Stratégia</th><th className="hide-s">Számla</th><th className="num hide-s">Belépő</th><th className="num">Most</th><th className="num">Eredmény</th><th className="go"><span className="sr">Grafikon</span></th></tr></thead>
                <tbody>{(all || shown.length <= 12 ? shown : sort === "r" ? [...shown.slice(0, 7), ...shown.slice(-5)] : shown.slice(0, 12)).map(({ r, l }) => (
                  <tr key={r.id} className={`${r.account === "eur500x" ? "pin" : ""}`} onClick={() => onShow(r.symbol, r.timeframe)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onShow(r.symbol, r.timeframe)} title="Megnyitás a grafikonon" aria-label={`${mkt(r.symbol)} ${r.timeframe} megnyitása a grafikonon`}>
                    <td><span className={`side ${r.side === "buy" ? "b" : "s"}`}>{r.side === "buy" ? "Long" : "Short"}</span><b>{mkt(r.symbol)}</b><small>{r.timeframe}</small></td>
                    <td className="st">{NAMES[r.strategy] ?? r.strategy}{flt === "all" && <span className="mob">, {accName(r.account).replace(" számla", "").replace(" 100 000 $", "").replace("Stratégia-l", "l").replace(" 500 €", "")}</span>}<span className="mob mpx">{fpx(r.symbol, Number(r.entry))} → {l.px != null ? fpx(r.symbol, l.px) : "—"}</span></td>
                    <td className="hide-s ac">{accName(r.account).replace(" számla", "").replace(" 100 000 $", "")}</td>
                    <td className="num hide-s">{fpx(r.symbol, Number(r.entry))}</td>
                    <td className="num nowpx">{l.px != null ? fpx(r.symbol, l.px) : "—"}</td>
                    <td><div className="rbar"><i className={l.r >= 0 ? "u" : "d"}><s style={{ width: `${Math.min(100, Math.abs(l.r) / 3 * 100)}%` }} /></i><b className={l.r >= 0 ? "up" : "dn"}>{sgn(l.r)}{n2(Math.abs(l.r))}R</b><small className={l.pnl >= 0 ? "up" : "dn"}>{money(conv(r.account, l.pnl), ACCS.find((a) => a.id === r.account)?.cur ?? "$", 0)}</small></div></td>
                    <td className="go" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 17l5-6 4 4 7-9" /></svg></td>
                  </tr>))}</tbody>
              </table>
              {shown.length > 12 && <button className="ov-more" onClick={() => setAll((v) => !v)}>{all ? "Kevesebb" : `Mind a ${shown.length} pozíció`}</button>}
            </div>
          )}
        </section>

        <aside className="ov-rail">
          <section aria-label="Rendszerállapot">
            <h2>Rendszerállapot</h2>
            <ul className="ov-list">{status.map((s) => <li key={s.label}><span><i className={`dot ${s.ok ? "ok live" : "bad"}`} />{s.label}</span><b>{s.note}</b></li>)}
              {ext.map((a) => { const old = Date.now() - Date.parse(a.updated_at) > 15 * 60e3; return <li key={a.id}><span><i className={`dot ${old ? "warn" : "ok"}`} />{a.name}</span><b>{n2(Number(a.equity), 0)} {a.currency === "EUR" ? "€" : "$"}</b>{old ? <em className="old">{Math.round((Date.now() - Date.parse(a.updated_at)) / 36e5) || "<1"} órás adat</em> : <em className={Number(a.profit) >= 0 ? "up" : "dn"}>{money(Number(a.profit), a.currency === "EUR" ? "€" : "$")}</em>}</li>; })}</ul>
          </section>
          <section aria-label="Közelgő makró">
            <h2>Közelgő hírek</h2>
            <ul className="ov-list">{ev.map((e) => <li key={e.key}><span>{fmtHu(e.at)}</span><b>{e.name}</b>{e.impact === "magas" && <em className="hi">erős</em>}</li>)}</ul>
            <p className="note">Erős hír előtt 2 órával és utána 1 óráig az 500 €-s számlák nem nyitnak.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
