"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { upcoming, fmtHu } from "@/lib/macro";
import { fetchAll } from "@/lib/all";
import { NAMES, fpx, liveOf as live1, mkt, money, n2, sgn } from "@/lib/names";
import { useAlpaca } from "@/components/useAlpaca";
import Earn, { type Closed } from "@/components/Earn";

type Acc = { id: string; label: string; sub: string; cur: "€" | "$"; primary?: boolean };
const ACCS: Acc[] = [
  { id: "lab", label: "Stratégia-labor", sub: "minden stratégia mérése, 100 000 $", cur: "$", primary: true },
  { id: "alpaca", label: "Alpaca 100 000 $", sub: "QQQ nyitási sáv + 5 próba szabály, 0,7%", cur: "$", primary: true },
  { id: "ai2k", label: "AI elemző 2000 €", sub: "a szabályok jeleznek, az AI dönt", cur: "€" },
  { id: "eur500x", label: "Agresszív 500 €", sub: "csak az öt jelölt", cur: "€" },
  { id: "eur500", label: "500 € számla", sub: "minden rendszer", cur: "€" },
  { id: "ai", label: "AI-demó", sub: "az AI elemző döntései", cur: "$" },
];
const BAL_ID: Record<string, string> = { lab: "scalp", eur500: "eur500", eur500x: "eur500x", ai: "ai", ai2k: "ai2k" };
// the AI demo account also runs two rule systems, marked by the id prefix
const aiSys = (id: string) => (id.startsWith("OF-") ? "orderflow" : id.startsWith("SB-") ? "szerkezet" : "ai_demo");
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
  const [rows0, setRows] = useState<Row[]>([]);
  const [hist0, setHist] = useState<Closed[]>([]);
  const [ext, setExt] = useState<{ id: string; name: string; equity: number; currency: string; profit: number; updated_at: string }[]>([]);
  const [fx, setFx] = useState(1.07);
  const [full, setFull] = useState(false);
  const [sel, setSel] = useState("lab");          // one account switch for everything below the summary
  const [sort, setSort] = useState<"r" | "t">("r");

  const load = useCallback(async () => {
    const acct = ["lab", "eur500", "eur500x", "alpaca", "ai2k"];
    const [b, o, p, e, h, ph] = await Promise.all([
      supabase.from("paper_account").select("id,balance,start_balance"),
      supabase.from("scalp_trades").select("*").eq("status", "nyitott").in("account", acct),
      supabase.from("paper_trades").select("*").eq("status", "nyitott"),
      supabase.from("accounts").select("id,name,equity,currency,profit,updated_at"),
      fetchAll<Closed>((f, t) => supabase.from("scalp_trades").select("id,account,strategy,symbol,pnl,r,fee,closed_at").eq("status", "lezárt").in("account", acct).order("closed_at", { ascending: false }).order("id").range(f, t)),
      fetchAll<Closed>((f, t) => supabase.from("paper_trades").select("id,symbol,pnl,r,closed_at").eq("status", "lezárt").order("closed_at", { ascending: false }).order("id").range(f, t)),
    ]);
    if (b.data) setBal(Object.fromEntries((b.data as { id: string; balance: number; start_balance: number }[]).map((x) => [x.id, x])));
    if (o.data) setRows([...(o.data as Row[]), ...((p.data ?? []) as Row[]).map((r) => ({ ...r, account: "ai", strategy: aiSys(r.id) }))]);
    setHist([...h, ...ph.map((r) => ({ ...r, account: "ai", strategy: aiSys((r as Closed & { id: string }).id), fee: null }))]);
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

  // Alpaca: what the broker really holds, hand trades included; a trade of ours counts as closed once the broker has closed it too
  const mineA = useMemo(() => rows0.filter((r) => r.account === "alpaca"), [rows0]), br = useAlpaca(true, mineA);
  const rows = useMemo(() => [...rows0, ...(br.extra as unknown as Row[])], [rows0, br]), hist = useMemo(() => hist0.filter((r) => !br.waiting.has((r as Closed & { id?: string }).id ?? "")), [hist0, br]);
  const isBr = (r: Row) => r.id.startsWith("br-"), hand = br.hand.reduce((a, r) => a + Number(r.pnl), 0);
  const liveOf = (r: Row) => { const l = live1(r, px); return isBr(r) ? { ...l, r: 0 } : l; };
  const dayStart = vDayStart();
  const open = rows;
  const conv = (acc: string, usd: number) => (ACCS.find((a) => a.id === acc)?.cur === "€" ? usd / (acc === "ai2k" ? 1.0716 : fx) : usd);

  const cards = ACCS.map((a) => {
    const o = open.filter((r) => r.account === a.id), h = hist.filter((r) => r.account === a.id).slice().reverse(), t = h.filter((r) => r.closed_at >= dayStart || Date.parse(r.closed_at) >= Date.parse(dayStart));
    const unreal = o.reduce((s, r) => s + liveOf(r).pnl, 0), alp = ext.find((x) => x.id === "alpaca-paper");
    const start = a.id === "alpaca" ? ALP_START : Number(bal[BAL_ID[a.id]]?.start_balance ?? 0);
    // Alpaca: the broker's own equity; the others: closed balance plus the open result
    const eq = a.id === "alpaca" ? Number(alp?.equity ?? 0) : Number(bal[BAL_ID[a.id]]?.balance ?? 0) + unreal;
    let acc = start; const pts = [start, ...h.map((r) => (acc += Number(r.pnl ?? 0))), ...(start ? [eq] : [])];
    // result of the open trades if every stop is hit from here
    const atStop = o.filter((r) => !isBr(r)).reduce((s, r) => s + Number(r.realized ?? 0) + (r.side === "buy" ? 1 : -1) * (Number(r.stop) - Number(r.entry)) * Number(r.qty) * (r.remaining == null ? 1 : Number(r.remaining)), 0);
    return { ...a, ready: start > 0 && eq > 0, eq: conv(a.id, eq), ret: start ? (eq / start - 1) * 100 : 0, unreal: conv(a.id, unreal), atStop: conv(a.id, atStop), nOpen: o.length, nStop: o.filter((r) => !isBr(r)).length,
      dayPnl: conv(a.id, t.reduce((s, r) => s + Number(r.pnl ?? 0), 0)), dayR: t.reduce((s, r) => s + Number(r.r ?? 0), 0), dayN: t.length, dayW: t.filter((r) => Number(r.pnl) > 0).length, pts };
  });
  const prime = cards.filter((c) => c.primary), rest = cards.filter((c) => !c.primary);

  // positions of the chosen account, the same market and direction in one group (several strategies often hold the same trade)
  const mine = open.filter((r) => r.account === sel);
  const groups = useMemo(() => {
    const m = new Map<string, { k: string; symbol: string; side: string; items: { r: Row; l: ReturnType<typeof liveOf> }[]; r: number; pnl: number; t: number }>();
    for (const r of mine) {
      const k = `${r.symbol}|${r.side}`, l = liveOf(r), g = m.get(k) ?? { k, symbol: r.symbol, side: r.side, items: [], r: 0, pnl: 0, t: 0 };
      g.items.push({ r, l }); g.r += l.r; g.pnl += l.pnl; g.t = Math.max(g.t, Date.parse(r.opened_at)); m.set(k, g);
    }
    const out = [...m.values()].sort((a, b) => (sort === "r" ? b.r - a.r : b.t - a.t));
    out.forEach((g) => g.items.sort((a, b) => b.l.r - a.l.r));
    return out;
  }, [open, sel, sort, px]); // eslint-disable-line react-hooks/exhaustive-deps
  const card = cards.find((c) => c.id === sel)!;
  const ev = upcoming(Date.now(), 3);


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
              <div><dt>Nyitott most</dt><dd className={c.nOpen ? (c.unreal >= 0 ? "up" : "dn") : ""}>{c.nOpen ? money(c.unreal, c.cur) : "—"}</dd><small>{c.nOpen} pozíció{c.id === "alpaca" && br.extra.some((r) => r.strategy === "kezi") ? `, ebből ${br.extra.filter((r) => r.strategy === "kezi").length} kézi` : ""}</small></div>
              <div><dt>Ha mind stopol</dt><dd>{c.nStop ? money(c.atStop, c.cur) : "—"}</dd><small>{c.nOpen && !c.nStop ? "nincs stop beállítva" : "összesen"}</small></div>
            </dl>
          </article>
        ))}
        <table className="acc-t">
          <caption>Többi számla</caption>
          <thead><tr><th>Számla</th><th>Érték</th><th>Ma</th><th>Nyitott</th></tr></thead>
          <tbody>{rest.map((c) => (
            <tr key={c.id}>
              <th scope="row">{c.id === "ai2k" ? <a href="/ai">{c.label}</a> : c.label}<small>{c.sub}</small></th>
              <td><b>{c.ready ? `${n2(c.eq, c.cur === "€" ? 2 : 0)} ${c.cur}` : "—"}</b><small className={c.ret >= 0 ? "up" : "dn"}>{sgn(c.ret)}{n2(Math.abs(c.ret))}%</small></td>
              <td><b className={c.dayN ? (c.dayR >= 0 ? "up" : "dn") : ""}>{c.dayN ? `${sgn(c.dayR)}${n2(Math.abs(c.dayR), 1)}R` : "—"}</b><small>{c.dayN} zárt</small></td>
              <td><b className={c.nOpen ? (c.unreal >= 0 ? "up" : "dn") : ""}>{c.nOpen ? money(c.unreal, c.cur, Math.abs(c.unreal) >= 100 ? 0 : 2) : "—"}</b><small>{c.nOpen} db</small></td>
            </tr>))}</tbody>
        </table>
      </section>

      <div className="ov-sel">
        <div className="seg sm" role="group" aria-label="Számla">
          {[["lab", "Labor"], ["alpaca", "Alpaca"], ["ai2k", "AI 2000 €"], ["eur500x", "Agresszív"], ["eur500", "500 €"], ["ai", "AI-demó"]].map(([k, l]) => <button key={k} className={sel === k ? "on" : ""} aria-pressed={sel === k} onClick={() => setSel(k)}>{l}</button>)}
        </div>
      </div>

      <div className="ov-grid">
        <section className="ov-pos" aria-label="Nyitott pozíciók">
          <div className="ov-h">
            <h2>Nyitott pozíciók <span>{mine.length}</span></h2>
            {mine.length > 0 && <b className={`tot ${card.unreal >= 0 ? "up" : "dn"}`}>{money(card.unreal, card.cur)}</b>}
            <div className="seg sm" role="group" aria-label="Rendezés">
              <button className={sort === "r" ? "on" : ""} onClick={() => setSort("r")}>Eredmény</button>
              <button className={sort === "t" ? "on" : ""} onClick={() => setSort("t")}>Legújabb</button>
            </div>
          </div>
          {!groups.length ? <p className="empty">Ezen a számlán most nincs nyitott pozíció.</p> : (
            <ul className="tr-list pg" key={sel}>{(full || groups.length <= 10 ? groups : sort === "r" ? [...groups.slice(0, 5), ...groups.slice(-4)] : groups.slice(0, 9)).map((g) => {
              const one = g.items.length === 1 ? g.items[0] : null, last = g.items[0].l.px;
              const head = (<>
                <span className="nm"><em className={`side ${g.side === "buy" ? "b" : "s"}`}>{g.side === "buy" ? "Long" : "Short"}</em><b>{mkt(g.symbol)}</b> {one ? one.r.timeframe : `${g.items.length} kötés`}<small>{one ? (one.r as Row & { label?: string }).label ?? NAMES[one.r.strategy] ?? one.r.strategy : [...new Set(g.items.map((x) => NAMES[x.r.strategy] ?? x.r.strategy))].join(", ")}</small></span>
                <span className="px">{one ? `${fpx(g.symbol, Number(one.r.entry))} → ` : "most "}{last != null ? fpx(g.symbol, last) : "—"}</span>
                {one && isBr(one.r) ? <span className={`res ${g.pnl >= 0 ? "up" : "dn"}`}><b>{money(conv(sel, g.pnl), card.cur, 0)}</b><small>stop nincs</small></span> : <span className={`res ${g.r >= 0 ? "up" : "dn"}`}><b>{sgn(g.r)}{n2(Math.abs(g.r))}R</b><small>{money(conv(sel, g.pnl), card.cur, sel.startsWith("eur") ? 2 : 0)}</small></span>}
              </>);
              return <li key={g.k}>{one ? <button onClick={() => onShow(one.r.symbol, one.r.timeframe)} aria-label={`${mkt(g.symbol)} megnyitása a grafikonon`}>{head}</button> : (
                <details><summary>{head}</summary>
                  <ul>{g.items.map(({ r, l }) => <li key={r.id}><button onClick={() => onShow(r.symbol, r.timeframe)} aria-label={`${mkt(r.symbol)} ${r.timeframe} megnyitása a grafikonon`}>
                    <span className="nm">{NAMES[r.strategy] ?? r.strategy} {r.timeframe}<small>{fpx(r.symbol, Number(r.entry))}, stop {fpx(r.symbol, Number(r.stop))}</small></span>
                    <span className={`res ${l.r >= 0 ? "up" : "dn"}`}><b>{sgn(l.r)}{n2(Math.abs(l.r))}R</b><small>{money(conv(sel, l.pnl), card.cur, sel.startsWith("eur") ? 2 : 0)}</small></span></button></li>)}</ul>
                </details>)}</li>;
            })}</ul>
          )}
          {sel === "alpaca" && br.hand.length > 0 && <p className="trd-n">Lezárt kézi kötések: {br.hand.length} db, {br.hand.filter((r) => Number(r.pnl) > 0).length} nyerő, összesen {money(hand, "$", 0)}. A „Mi hozza a pénzt” csak a rendszer kötéseit számolja.</p>}
          {groups.length > 10 && <button className="ov-more" onClick={() => setFull((v) => !v)}>{full ? "Kevesebb" : `Mind a ${groups.length} piac`}</button>}
        </section>

        <Earn rows={hist} acc={sel} dayStart={dayStart} fx={fx} />

        <aside className="ov-rail">
          <section aria-label="Rendszerállapot">
            <h2>Rendszerállapot</h2>
            <ul className="ov-list">{status.map((s) => <li key={s.label}><span><i className={`dot ${s.ok ? "ok live" : "bad"}`} />{s.label}</span><b>{s.note}</b></li>)}
              {ext.filter((a) => a.id.startsWith("mt5")).map((a) => { const old = Date.now() - Date.parse(a.updated_at) > 15 * 60e3; return <li key={a.id}><span><i className={`dot ${old ? "warn" : "ok"}`} />{a.name}</span><b>{n2(Number(a.equity), 0)} {a.currency === "EUR" ? "€" : "$"}</b>{old ? <em className="old">{Math.round((Date.now() - Date.parse(a.updated_at)) / 36e5) || "<1"} órás adat</em> : <em className={Number(a.profit) >= 0 ? "up" : "dn"}>{money(Number(a.profit), a.currency === "EUR" ? "€" : "$")}</em>}</li>; })}</ul>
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
