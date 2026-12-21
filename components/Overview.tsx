"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";
import { upcoming, fmtHu } from "@/lib/macro";

const NAMES: Record<string, string> = { ...Object.fromEntries(SCALPS.map((s) => [s.key, s.name])), liq_cascade: "Likvidációs hullám", oi_follow: "OI-emelkedés eséskor", oi_capit: "OI-kapituláció", crowd_long: "Tömeg túl longban", ai_demo: "AI elemző", orderflow: "Orderflow", szerkezet: "Szerkezet-kitörés", funding: "Finanszírozási ráta", toptrader: "Nagy traderek túl longban" };
const MKT: Record<string, string> = { GOLD: "Arany", SILVER: "Ezüst", EURUSD: "EUR/USD", BTC: "Bitcoin", ETH: "Ethereum", NVDA: "Nvidia", V: "Visa", ANT: "Anthropic" };
const mkt = (s: string) => MKT[s] ?? s.replace(/^(...)(...)$/, "$1/$2");
// fixed decimals per market, so a column never mixes 1,4407 with 1,439
const DIG: Record<string, number> = { BTC: 0, ETH: 2, GOLD: 1, SILVER: 2, NVDA: 2, V: 2, ANT: 2 };
const dig = (s: string) => DIG[s] ?? (s.includes("JPY") ? 3 : s === "USDMXN" ? 4 : 5);
const fpx = (s: string, v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: dig(s), maximumFractionDigits: dig(s), useGrouping: "always" } as Intl.NumberFormatOptions);

type Acc = { id: string; label: string; sub: string; cur: "€" | "$"; primary?: boolean };
const ACCS: Acc[] = [
  { id: "eur500x", label: "Agresszív 500 €", sub: "élőhöz igazított · csak bevált párosok", cur: "€", primary: true },
  { id: "eur500", label: "500 € számla", sub: "minden rendszer · 0,5% kockázat", cur: "€" },
  { id: "lab", label: "Stratégia-labor", sub: "100 000 $ · minden stratégia mérése", cur: "$" },
  { id: "ai", label: "AI-demó", sub: "100 000 $ · AI elemző döntései", cur: "$" },
];
const BAL_ID: Record<string, string> = { lab: "scalp", eur500: "eur500", eur500x: "eur500x", ai: "ai" };

type Row = { id: string; account: string; symbol: string; strategy: string; timeframe: string; side: string; entry: number; stop: number; init_stop?: number | null; qty: number; remaining?: number | null; realized?: number | null; status: string; pnl: number | null; r: number | null; closed_at: string | null; opened_at: string; mark?: number | null; upnl?: number | null; upnl_r?: number | null };

// the trading day starts at 08:00 Vienna (no new trades at night)
const vDayStart = () => { const v = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Vienna" })); const off = Date.now() - v.getTime(); if (v.getHours() < 8) v.setDate(v.getDate() - 1); v.setHours(8, 0, 0, 0); return new Date(v.getTime() + off).toISOString(); };
const n2 = (x: number, d = 2) => x.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" } as Intl.NumberFormatOptions);
const sgn = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "");
const money = (x: number, cur: string, d?: number) => `${sgn(x)}${n2(Math.abs(x), d ?? (Math.abs(x) >= 1000 ? 0 : 2))} ${cur}`;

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
  const [hist, setHist] = useState<Row[]>([]);
  const [ext, setExt] = useState<{ id: string; name: string; equity: number; currency: string; profit: number }[]>([]);
  const [fx, setFx] = useState(1.07);
  const [flt, setFlt] = useState("all");
  const [sort, setSort] = useState<"r" | "t">("r");
  const [all, setAll] = useState(false);

  const load = useCallback(async () => {
    const since = vDayStart(), live = ["lab", "eur500", "eur500x"];
    const [b, o, c, p, pc, e, h, ph] = await Promise.all([
      supabase.from("paper_account").select("id,balance,start_balance"),
      supabase.from("scalp_trades").select("*").eq("status", "nyitott").in("account", live),
      supabase.from("scalp_trades").select("*").neq("status", "nyitott").in("account", live).gte("closed_at", since),
      supabase.from("paper_trades").select("*").eq("status", "nyitott"),
      supabase.from("paper_trades").select("*").neq("status", "nyitott").gte("closed_at", since),
      supabase.from("accounts").select("id,name,equity,currency,profit"),
      supabase.from("scalp_trades").select("account,pnl,closed_at").neq("status", "nyitott").in("account", live).order("closed_at", { ascending: false }).limit(3000),
      supabase.from("paper_trades").select("pnl,closed_at").neq("status", "nyitott").order("closed_at", { ascending: false }).limit(1000),
    ]);
    if (b.data) setBal(Object.fromEntries((b.data as { id: string; balance: number; start_balance: number }[]).map((x) => [x.id, x])));
    const ai = (x: Row[] | null) => (x ?? []).map((r) => ({ ...r, account: "ai", strategy: "ai_demo" }));
    setRows([...((o.data ?? []) as Row[]), ...((c.data ?? []) as Row[]), ...ai(p.data as Row[]), ...ai(pc.data as Row[])]);
    setHist([...((h.data ?? []) as Row[]), ...ai(ph.data as Row[])]);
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

  // live result of an open trade: the server mark, refreshed with the browser's live price when we have one
  const liveOf = (r: Row) => {
    const p = px[r.symbol], side = r.side === "buy" ? 1 : -1, risk = Math.abs(Number(r.entry) - Number(r.init_stop ?? r.stop)) || 1;
    if (!p) return { px: r.mark != null ? Number(r.mark) : null, pnl: Number(r.upnl ?? 0), r: Number(r.upnl_r ?? 0) };
    const rem = r.remaining == null ? 1 : Number(r.remaining), pnl = Number(r.realized ?? 0) + side * (p - Number(r.entry)) * Number(r.qty) * rem;
    return { px: p, pnl, r: pnl / (risk * Number(r.qty)) };
  };
  const open = rows.filter((r) => r.status === "nyitott"), today = rows.filter((r) => r.status !== "nyitott");
  const conv = (acc: string, usd: number) => (ACCS.find((a) => a.id === acc)?.cur === "€" ? usd / fx : usd);

  const cards = ACCS.map((a) => {
    const b = bal[BAL_ID[a.id]], o = open.filter((r) => r.account === a.id), t = today.filter((r) => r.account === a.id);
    const unreal = o.reduce((s, r) => s + liveOf(r).pnl, 0), start = Number(b?.start_balance ?? 0), eq = Number(b?.balance ?? 0) + unreal;
    const h = hist.filter((r) => (a.id === "ai" ? r.account === "ai" : r.account === a.id)).slice().reverse();
    let acc = start; const pts = [start, ...h.map((r) => (acc += Number(r.pnl ?? 0)))];
    return { ...a, eq: conv(a.id, eq), ret: start ? (eq / start - 1) * 100 : 0, unreal: conv(a.id, unreal), nOpen: o.length,
      dayPnl: conv(a.id, t.reduce((s, r) => s + Number(r.pnl ?? 0), 0)), dayR: t.reduce((s, r) => s + Number(r.r ?? 0), 0), dayN: t.length, dayW: t.filter((r) => Number(r.pnl) > 0).length, pts };
  });

  const shown = useMemo(() => open.filter((r) => flt === "all" || r.account === flt).map((r) => ({ r, l: liveOf(r) }))
    .sort((x, y) => (x.r.account === "eur500x" ? 0 : 1) - (y.r.account === "eur500x" ? 0 : 1) || (sort === "r" ? y.l.r - x.l.r : Date.parse(y.r.opened_at) - Date.parse(x.r.opened_at))), [open, flt, sort, px]); // eslint-disable-line react-hooks/exhaustive-deps
  const best = [...today].sort((a, b) => Number(b.r) - Number(a.r));
  const ev = upcoming(Date.now(), 3);
  const accName = (id: string) => ACCS.find((a) => a.id === id)?.label ?? id;

  return (
    <div className="ov">
      <section className="ov-cards" aria-label="Számlák">
        {cards.map((c) => (
          <article key={c.id} className={`ov-card${c.primary ? " prime" : ""}`}>
            <header><h3>{c.label}</h3>{c.primary && <span className="tag">éles előkép</span>}</header>
            <p className="ov-sub">{c.sub}</p>
            <div className="ov-eq"><b>{n2(c.eq, c.cur === "€" ? 2 : 0)} {c.cur}</b><span className={c.ret >= 0 ? "up" : "dn"}>{sgn(c.ret)}{n2(Math.abs(c.ret))}%</span></div>
            <Spark pts={c.pts} />
            <dl>
              <div><dt>Ma 8 óta</dt><dd className={c.dayR >= 0 ? "up" : "dn"}>{c.dayN ? `${sgn(c.dayR)}${n2(Math.abs(c.dayR), 1)}R` : "—"}</dd>{c.dayN ? <small><span className={c.dayPnl >= 0 ? "up" : "dn"}>{money(c.dayPnl, c.cur)}</span> · {c.dayW}/{c.dayN} nyerő</small> : <small>nincs lezárt kötés</small>}</div>
              <div><dt>Nyitva</dt><dd className={c.unreal >= 0 ? "up" : "dn"}>{c.nOpen ? money(c.unreal, c.cur) : "—"}</dd><small>{c.nOpen} pozíció</small></div>
            </dl>
          </article>
        ))}
      </section>

      <p className="ov-strip" aria-label="Állapot">{status.map((x) => <span key={x.label}><i className={`dot ${x.ok ? "ok" : "bad"}`} />{x.label}: {x.note}</span>)}{ev[0] && <span>Következő hír: <b>{ev[0].name}</b>, {fmtHu(ev[0].at)}</span>}</p>

      <div className="ov-grid">
        <section className="ov-pos" aria-label="Nyitott pozíciók">
          <div className="ov-h">
            <h2>Nyitott pozíciók <span>{open.length}</span></h2>
            <div className="seg sm" role="group" aria-label="Számla szűrő">
              {[["all", "Mind"], ["eur500x", "Agresszív"], ["eur500", "500 €"], ["lab", "Labor"], ["ai", "AI-demó"]].map(([k, l]) => <button key={k} className={flt === k ? "on" : ""} onClick={() => setFlt(k)}>{l}</button>)}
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
                <tbody>{(all || shown.length <= 12 ? shown : sort === "r" ? [...shown.slice(0, 7), ...shown.slice(-5)] : shown.slice(0, 12)).map(({ r, l }, i, arr) => (
                  <tr key={r.id} className={`${r.account === "eur500x" ? "pin" : ""}${!all && sort === "r" && shown.length > 12 && i === 7 ? " gap" : ""}`} onClick={() => onShow(r.symbol, r.timeframe)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onShow(r.symbol, r.timeframe)} title="Megnyitás a grafikonon" aria-label={`${mkt(r.symbol)} ${r.timeframe} megnyitása a grafikonon`}>
                    <td><span className={`side ${r.side === "buy" ? "b" : "s"}`}>{r.side === "buy" ? "Long" : "Short"}</span><b>{mkt(r.symbol)}</b><small>{r.timeframe}</small></td>
                    <td className="st">{NAMES[r.strategy] ?? r.strategy}<span className="mob"> · {accName(r.account).replace(" számla", "")} · most {l.px != null ? fpx(r.symbol, l.px) : "—"}</span></td>
                    <td className="hide-s ac">{accName(r.account).replace(" számla", "")}</td>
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
          <section aria-label="Ma 8 óta">
            <h2>Ma 8 óta</h2>
            {!today.length ? <p className="empty">Ma 8 óra óta még nem zárult kötés.</p> : (<>
              <ul className="ov-list">{cards.map((c) => <li key={c.id}><span>{c.label}</span><b>{c.dayN ? `${c.dayN} kötés, ${c.dayW} nyerő` : "nincs lezárt kötés"}</b>{!!c.dayN && <em className={c.dayR >= 0 ? "up" : "dn"}>{sgn(c.dayR)}{n2(Math.abs(c.dayR), 1)}R</em>}</li>)}</ul>
              <ul className="ov-list sep">{[best[0], best[best.length - 1]].filter(Boolean).map((r, i) => (
                <li key={r.id + i}><span>{i ? "Legrosszabb kötés" : "Legjobb kötés"}</span><b>{mkt(r.symbol)} · {NAMES[r.strategy] ?? r.strategy}</b><em className={Number(r.r) >= 0 ? "up" : "dn"}>{sgn(Number(r.r))}{n2(Math.abs(Number(r.r)))}R</em></li>))}</ul>
            </>)}
          </section>
          <section aria-label="Rendszerállapot">
            <h2>Rendszerállapot</h2>
            <ul className="ov-list">{status.map((s) => <li key={s.label}><span><i className={`dot ${s.ok ? "ok live" : "bad"}`} />{s.label}</span><b>{s.note}</b></li>)}
              {ext.map((a) => <li key={a.id}><span>{a.name}</span><b>{n2(Number(a.equity), 0)} {a.currency}</b><em className={Number(a.profit) >= 0 ? "up" : "dn"}>{sgn(Number(a.profit))}{n2(Math.abs(Number(a.profit)))}</em></li>)}</ul>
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
