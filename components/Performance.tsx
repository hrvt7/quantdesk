"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { fetchAll } from "@/lib/all";
import { useAlpaca } from "@/components/useAlpaca";
import { NAMES, liveOf, mkt, n2, rTxt, sgn } from "@/lib/names";

type T = { mfe_r?: number | null; mae_r?: number | null; id?: string; regime?: string | null; closed_at: string; opened_at: string; pnl: number; r: number; fee?: number | null; symbol: string; strategy?: string; reason?: string };
const ACCTS = [
  { id: "ai", cur: "$", start: 100000, fx: false },
  { id: "alpaca", cur: "$", start: 100000, fx: false },
  { id: "eur500", cur: "€", start: 500, fx: true },
  { id: "ai2k", cur: "€", start: 2000, fx: true },
  { id: "eur500x", cur: "€", start: 500, fx: true },
];
const START_USD = 533.25;
const MONTHS = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];
const DOW = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];

/** Calendar day in Vienna time, as YYYY-MM-DD. */
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });

type O = { account?: string; symbol: string; side: string; entry: number; qty: number; remaining?: number | null; realized?: number | null; stop: number; init_stop?: number | null; mark?: number | null; upnl?: number | null; upnl_r?: number | null; strategy?: string; reason?: string; timeframe: string };

export default function Performance({ account: acct, px = {}, children }: { account: string; px?: Record<string, number>; children?: ReactNode }) {
  const [rows, setRows] = useState<T[]>([]);
  const [open, setOpen] = useState<O[]>([]);
  const [fx, setFx] = useState(1.0673);
  const [broker, setBroker] = useState<number | null>(null);   // Alpaca: the equity the broker reports
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const A0 = ACCTS.find((a) => a.id === acct)!, A = { ...A0, start: A0.fx ? acct === "ai2k" ? 2000 : START_USD / fx : A0.start };   // €500 accounts trade in USD, shown at the live rate

  useEffect(() => {
    fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT").then((r) => r.json()).then((j) => j.price && setFx(+j.price)).catch(() => {});
  }, []);
  useEffect(() => {
    const load = () => fetchAll<T>((f, t) => (acct === "ai"
      ? supabase.from("paper_trades").select("closed_at,opened_at,pnl,r,symbol,reason").eq("status", "lezárt")
      : supabase.from("scalp_trades").select("id,closed_at,opened_at,pnl,r,fee,symbol,strategy,regime,mfe_r,mae_r").eq("account", acct).eq("status", "lezárt"))
      .order("closed_at", { ascending: true }).order("id").range(f, t))
      .then((data) => setRows(data.filter((d) => d.closed_at).map((d) => ({ ...d, pnl: Number(d.pnl), r: Number(d.r), regime: acct === "alpaca" ? null : d.regime }))));
    if (acct === "alpaca") supabase.from("accounts").select("equity").eq("id", "alpaca-paper").maybeSingle().then(({ data }) => data && setBroker(Number(data.equity)));
    const loadOpen = () => supabase.from(acct === "ai" ? "paper_trades" : "scalp_trades").select("*").eq("status", "nyitott").match(acct === "ai" ? {} : { account: acct })
      .then(({ data }) => data && setOpen(data as O[]));
    load(); loadOpen();
    const iv = setInterval(loadOpen, 30000);
    let tm: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel(`perf-${acct}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: acct === "ai" ? "paper_trades" : "scalp_trades" }, () => { if (tm) clearTimeout(tm); tm = setTimeout(() => { load(); loadOpen(); }, 1500); }).subscribe();
    return () => { supabase.removeChannel(ch); clearInterval(iv); if (tm) clearTimeout(tm); };
  }, [acct]);

  const br = useAlpaca(acct === "alpaca", open as never);
  const conv = (usd: number) => (A.fx ? usd / (acct === "ai2k" ? 1.0716 : fx) : usd);
  const money = (x: number, sign = false) => `${sign ? sgn(x) : x < 0 ? "−" : ""}${n2(Math.abs(x), Math.abs(x) >= 1000 ? 0 : 2)} ${A.cur}`;
  const pc = (x: number, d = 2) => `${sgn(x)}${n2(Math.abs(x) * 100, d)}%`;

  const way = rows.filter((x) => x.mfe_r != null && x.mae_r != null);
  const s = useMemo(() => {
    const p = rows.map((r) => conv(r.pnl));
    const wins = p.filter((x) => x > 0), losses = p.filter((x) => x <= 0);
    const gp = wins.reduce((a, b) => a + b, 0), gl = losses.reduce((a, b) => a + b, 0);
    let eq = A.start; const curve = [{ t: rows[0] ? Date.parse(rows[0].closed_at) - 3600e3 : Date.now(), v: eq }];
    let peak = eq, dd = 0;
    rows.forEach((r, i) => { eq += p[i]; curve.push({ t: Date.parse(r.closed_at), v: eq }); peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); });
    const days = new Map<string, { pnl: number; n: number }>();
    rows.forEach((r, i) => { const k = dayKey(r.closed_at); const d = days.get(k) ?? { pnl: 0, n: 0 }; d.pnl += p[i]; d.n++; days.set(k, d); });
    const groupKey = (r: T) => (acct === "ai" ? (r.reason || "").split(":")[0] || "egyéb" : NAMES[r.strategy ?? ""] ?? r.strategy ?? "egyéb");
    const bySym = new Map<string, number>(), byStrat = new Map<string, number>(), byReg = new Map<string, number>();
    const RG: Record<string, string> = { trend_fel: "Emelkedő trend", trend_le: "Csökkenő trend", "oldalazás": "Oldalazás", "átmeneti": "Átmeneti" };
    rows.forEach((r, i) => { if (r.regime) byReg.set(RG[r.regime] ?? r.regime, (byReg.get(RG[r.regime] ?? r.regime) ?? 0) + p[i]); });
    rows.forEach((r, i) => { bySym.set(mkt(r.symbol), (bySym.get(mkt(r.symbol)) ?? 0) + p[i]); byStrat.set(groupKey(r), (byStrat.get(groupKey(r)) ?? 0) + p[i]); });
    const hours = Array.from({ length: 24 }, () => ({ pnl: 0, n: 0, w: 0 }));
    rows.forEach((r, i) => { const h = Number(new Date(r.opened_at || r.closed_at).toLocaleString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false })) % 24; hours[h].pnl += p[i]; hours[h].n++; if (p[i] > 0) hours[h].w++; });
    const net = gp + gl, fee = rows.reduce((a, r) => a + conv(Number(r.fee ?? 0)), 0);
    return {
      n: rows.length, wins: wins.length, losses: losses.length, net, fee, gp, gl, pf: gl ? gp / -gl : wins.length ? Infinity : 0,
      win: rows.length ? wins.length / rows.length : 0, avgW: wins.length ? gp / wins.length : 0, avgL: losses.length ? gl / losses.length : 0,
      best: p.length ? Math.max(...p) : 0, worst: p.length ? Math.min(...p) : 0, avgR: rows.length ? rows.reduce((a, r) => a + r.r, 0) / rows.length : 0,
      eq, ret: eq / A.start - 1, dd, curve, days, hours, bySym: [...bySym.entries()].sort((a, b) => b[1] - a[1]), byStrat: [...byStrat.entries()].sort((a, b) => b[1] - a[1]), byReg: [...byReg.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [rows, fx, acct]); // eslint-disable-line react-hooks/exhaustive-deps

  // live result of the open positions (price now, partial exits counted)
  const live = open.map((o) => { const l = liveOf(o, px); return { ...o, u: conv(l.pnl), p: l.px, lr: l.r }; }).sort((x, y) => y.lr - x.lr);
  const unreal = live.reduce((a, o) => a + o.u, 0) + br.extra.reduce((a, o) => a + liveOf(o, px).pnl, 0), nLive = open.length + br.extra.length;
  // Alpaca: hand trades count in the head line only; a trade of ours that the broker has not closed yet is still open
  const hand = br.hand.reduce((a, o) => a + Number(o.pnl), 0), late = rows.filter((r) => r.id && br.waiting.has(r.id)).reduce((a, r) => a + r.pnl, 0), liveEq = acct === "alpaca" && broker ? broker : s.eq + unreal;

  // running series for the KPI sparklines
  const cum = (f: (i: number) => number) => rows.map((_, i) => f(i));
  const sparkNet = cum((i) => rows.slice(0, i + 1).reduce((a, r) => a + r.pnl, 0));
  const sparkWin = cum((i) => rows.slice(0, i + 1).filter((r) => r.pnl > 0).length / (i + 1));
  const sparkR = cum((i) => rows.slice(0, i + 1).reduce((a, r) => a + r.r, 0) / (i + 1));

  return (<>
    <section id="perf" className="perf panel">
      <div className="pf-top">
        <div className="pf-eq"><span>Tőke most</span><b>{money(liveEq)}</b><em className={liveEq >= A.start ? "up" : "dn"}>{pc(liveEq / A.start - 1)} indulás óta</em></div>
        <dl>
          <div><dt>Lezárt eredmény</dt><dd className={s.net - late + hand >= 0 ? "up" : "dn"}>{money(s.net - late + hand, true)}</dd>{br.hand.length > 0 && <small>rendszer {money(s.net - late, true)}, kézi {money(hand, true)}</small>}</div>
          <div><dt>Nyitott most</dt><dd className={unreal >= 0 ? "up" : "dn"}>{nLive ? money(unreal, true) : "—"}</dd>{br.extra.length > 0 && <small>{nLive} pozíció a brókernél</small>}</div>
          {acct !== "ai" && <div><dt>Díj eddig</dt><dd>{money(s.fee)}</dd></div>}
        </dl>
      </div>
    </section>
    {children}
    <section className="perf panel" aria-label="Statisztika">
      {acct === "alpaca" && <p className="trd-n" style={{ margin: "0 0 10px" }}>Lent csak a rendszer kötései vannak, a kéziek nem.</p>}
      <Equity pts={s.curve} start={A.start} fmt={money} />

      <div className="kpis">
        <Kpi label="Nyerési arány" value={s.n ? `${(s.win * 100).toFixed(0)}%` : "—"} sub={`${s.wins} nyerő · ${s.losses} vesztes`} spark={sparkWin} />
        <Kpi label="Nyereség / veszteség" value={s.n ? (s.pf === Infinity ? "∞" : n2(s.pf)) : "—"} sub="1 fölött nyereséges" tone={s.pf >= 1 ? "up" : s.n ? "dn" : undefined} />
        <Kpi label="Átlag R / kötés" value={s.n ? rTxt(s.avgR) : "—"} sub={`${s.n} lezárt kötés`} tone={s.avgR >= 0 ? "up" : "dn"} spark={sparkR} />
        {way.length > 0 && <Kpi label="Legjobb / legrosszabb pont" value={`${rTxt(way.reduce((q, x) => q + Number(x.mfe_r), 0) / way.length)} / ${rTxt(way.reduce((q, x) => q + Number(x.mae_r), 0) / way.length)}`} sub={`útközben, átlag ${way.length} kötésből (MFE / MAE)`} />}
        <Kpi label="Max. visszaesés" value={s.n ? `−${n2(s.dd * 100, 1)}%` : "—"} sub="csúcstól mélypontig" tone="dn" />
      </div>

      <div className="perf-grid">
        <div className="pf-col">
        <div className="card"><div className="card-h"><h3>Napi eredmény</h3>
          <div className="mnav"><button aria-label="Előző hónap" onClick={() => setYm(({ y, m }) => (m ? { y, m: m - 1 } : { y: y - 1, m: 11 }))}>‹</button><b>{ym.y}. {MONTHS[ym.m]}</b><button aria-label="Következő hónap" onClick={() => setYm(({ y, m }) => (m < 11 ? { y, m: m + 1 } : { y: y + 1, m: 0 }))}>›</button></div></div>
          <Calendar y={ym.y} m={ym.m} days={s.days} fmt={money} />
        </div>
        <div className="card"><div className="card-h"><h3>Melyik órában nyitott kötések nyernek</h3><span className="mut">bécsi idő</span></div>
          <Hours h={s.hours} fmt={money} />
        </div>
        </div>
        <div className="card"><div className="card-h"><h3>Bontás</h3></div>
          <dl className="brk">
            <div><dt>Bruttó nyereség</dt><dd className="up">{money(s.gp, true)}</dd></div>
            <div><dt>Bruttó veszteség</dt><dd className="dn">{money(s.gl, true)}</dd></div>
            <div><dt>Átlag nyerő</dt><dd className="up">{money(s.avgW, true)}</dd></div>
            <div><dt>Átlag vesztes</dt><dd className="dn">{money(s.avgL, true)}</dd></div>
            <div><dt>Legnagyobb nyerő</dt><dd className="up">{money(s.best, true)}</dd></div>
            <div><dt>Legnagyobb vesztes</dt><dd className="dn">{money(s.worst, true)}</dd></div>
          </dl>
          {acct !== "ai" && acct !== "alpaca" && <><h4>Piaci állapot szerint</h4>{s.byReg.length ? <Bars items={s.byReg} fmt={money} /> : <p className="empty">Az első, állapottal rögzített kötések zárása után jelenik meg.</p>}</>}
        </div>
      </div>
    </section>
  </>);
}

function Kpi({ label, value, sub, tone, spark }: { label: string; value: string; sub: string; tone?: string; spark?: number[] }) {
  return (
    <div className="kpi"><span>{label}</span><b className={tone}>{value}</b><small>{sub}</small>
      {spark && spark.length > 1 && <Spark v={spark} tone={tone} />}</div>
  );
}

function Spark({ v, tone }: { v: number[]; tone?: string }) {
  const W = 96, H = 30, mn = Math.min(...v), mx = Math.max(...v), rg = mx - mn || 1;
  const d = v.map((x, i) => `${i ? "L" : "M"}${(i / (v.length - 1)) * W},${H - ((x - mn) / rg) * (H - 4) - 2}`).join("");
  return <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={d} fill="none" stroke={tone === "dn" ? "#ff5e57" : "#3ddc97"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Equity({ pts, start, fmt }: { pts: { t: number; v: number }[]; start: number; fmt: (x: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (pts.length < 2) return <p className="empty">Az első lezárt kötés után itt rajzolódik ki a tőkegörbe.</p>;
  const W = 640, H = 220, P = 8;
  const vs = pts.map((p) => p.v), mn = Math.min(start, ...vs), mx = Math.max(start, ...vs), rg = mx - mn || 1;
  const x = (i: number) => P + (i / (pts.length - 1)) * (W - 2 * P), y = (v: number) => H - P - ((v - mn) / rg) * (H - 2 * P);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const up = pts.at(-1)!.v >= start, c = up ? "#3ddc97" : "#ff5e57";
  const h = hover ?? pts.length - 1;
  return (
    <div className="eq-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="eqsvg" role="img" aria-label="Tőkegörbe"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(pts.length - 1, Math.round(((e.clientX - r.left) / r.width) * (pts.length - 1))))); }}
        onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id="eqg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".32" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
        <line x1={P} x2={W - P} y1={y(start)} y2={y(start)} stroke="#33457f" strokeDasharray="4 4" />
        <path d={`${line}L${x(pts.length - 1)},${H - P}L${x(0)},${H - P}Z`} fill="url(#eqg)" />
        <path d={line} fill="none" stroke={c} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <line x1={x(h)} x2={x(h)} y1={P} y2={H - P} stroke="#33457f" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="eq-tip"><b>{fmt(pts[h].v)}</b><span>{new Date(pts[h].t).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span></div>
    </div>
  );
}

function Calendar({ y, m, days, fmt }: { y: number; m: number; days: Map<string, { pnl: number; n: number }>; fmt: (x: number, s?: boolean) => string }) {
  const first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7, len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: len }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const month = [...days.entries()].filter(([k]) => k.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`));
  const tot = month.reduce((a, [, d]) => a + d.pnl, 0), green = month.filter(([, d]) => d.pnl > 0).length, red = month.filter(([, d]) => d.pnl <= 0).length;
  return (
    <>
      <div className="cal">
        {DOW.map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {cells.map((d, i) => {
          if (!d) return <div key={i} className="cal-c empty" />;
          const k = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`, v = days.get(k);
          return (
            <div key={i} className={`cal-c${v ? (v.pnl > 0 ? " pos" : " neg") : ""}${k === today ? " today" : ""}`}>
              <span className="cal-d">{d}</span>
              {v && <><b>{fmt(v.pnl, true)}</b><small>{v.n} kötés</small></>}
            </div>
          );
        })}
      </div>
      <p className="cal-sum">A hónap: <b className={tot >= 0 ? "up" : "dn"}>{fmt(tot, true)}</b> · {green} zöld nap · {red} piros nap</p>
    </>
  );
}

function Bars({ items, fmt }: { items: [string, number][]; fmt: (x: number, s?: boolean) => string }) {
  if (!items.length) return <p className="empty">Még nincs lezárt kötés.</p>;
  const mx = Math.max(...items.map(([, v]) => Math.abs(v))) || 1;
  return (
    <ul className="bars">{items.map(([k, v]) => (
      <li key={k}><span>{k}</span><div className="bar"><i style={{ width: `${(Math.abs(v) / mx) * 100}%`, background: v >= 0 ? "#3ddc97" : "#ff5e57" }} /></div><b className={v >= 0 ? "up" : "dn"}>{fmt(v, true)}</b></li>))}</ul>
  );
}

function Hours({ h, fmt }: { h: { pnl: number; n: number; w: number }[]; fmt: (x: number, s?: boolean) => string }) {
  const mx = Math.max(...h.map((x) => Math.abs(x.pnl))) || 1;
  const best = h.map((x, i) => ({ ...x, i })).filter((x) => x.n).sort((a, b) => b.pnl - a.pnl);
  if (!best.length) return <p className="empty">Még nincs lezárt kötés.</p>;
  return (
    <>
      <div className="hours" role="img" aria-label="Eredmény óránként">
        {h.map((x, i) => (
          <div key={i} className="hr" title={`${String(i).padStart(2, "0")}:00 · ${x.n} kötés · ${x.n ? Math.round((x.w / x.n) * 100) : 0}% nyerő · ${fmt(x.pnl, true)}`}>
            <div className="hr-col"><i className={x.pnl >= 0 ? "pos" : "neg"} style={{ height: `${(Math.abs(x.pnl) / mx) * 100}%` }} /></div>
            <span>{i}</span>
          </div>))}
      </div>
      <p className="cal-sum">Legjobb óra: <b className="up">{String(best[0].i).padStart(2, "0")}:00 ({fmt(best[0].pnl, true)}, {best[0].n} kötés)</b>{best.length > 1 && best.at(-1)!.pnl < 0 && <> · leggyengébb: <b className="dn">{String(best.at(-1)!.i).padStart(2, "0")}:00 ({fmt(best.at(-1)!.pnl, true)})</b></>}</p>
    </>
  );
}
