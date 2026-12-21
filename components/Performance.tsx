"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";

type T = { regime?: string | null; closed_at: string; opened_at: string; pnl: number; r: number; symbol: string; strategy?: string; reason?: string };
const ACCTS = [
  { id: "ai", label: "AI demó · 100 000 $", cur: "$", start: 100000, fx: false },
  { id: "lab", label: "Stratégia-labor · 100 000 $", cur: "$", start: 100000, fx: false },
  { id: "eur500", label: "500 €", cur: "€", start: 500, fx: true },
  { id: "eur500x", label: "500 € · agresszív", cur: "€", start: 500, fx: true },
];
const NAMES: Record<string, string> = { ...Object.fromEntries(SCALPS.map((s) => [s.key, s.name])), liq_cascade: "Likvidációs hullám", oi_follow: "OI-emelkedés eséskor", oi_capit: "OI-kapituláció", crowd_long: "Tömeg túl longban", ai_demo: "AI elemző", orderflow: "Orderflow", szerkezet: "Szerkezet-kitörés", funding: "Finanszírozási ráta", toptrader: "Nagy traderek túl longban" };
const COLORS = ["#3ddc97", "#5ab0ff", "#e9b44c", "#b98cff", "#ff8a5c", "#7f8c98"];
const MONTHS = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"];
const DOW = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];

/** Calendar day in Vienna time, as YYYY-MM-DD. */
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });

type O = { symbol: string; side: string; entry: number; qty: number; remaining?: number | null; realized?: number | null; strategy?: string; reason?: string; timeframe: string };

export default function Performance({ initial = "eur500", px = {} }: { initial?: string; px?: Record<string, number> }) {
  const [acct, setAcct] = useState(initial);
  const [rows, setRows] = useState<T[]>([]);
  const [open, setOpen] = useState<O[]>([]);
  const [fx, setFx] = useState(1.0673);
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const A = ACCTS.find((a) => a.id === acct)!;

  useEffect(() => {
    fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT").then((r) => r.json()).then((j) => j.price && setFx(+j.price)).catch(() => {});
  }, []);
  useEffect(() => {
    const load = () => (acct === "ai"
      ? supabase.from("paper_trades").select("closed_at,opened_at,pnl,r,symbol,reason").eq("status", "lezárt")
      : supabase.from("scalp_trades").select("closed_at,opened_at,pnl,r,symbol,strategy,regime").eq("account", acct).eq("status", "lezárt"))
      .order("closed_at", { ascending: true }).limit(5000)
      .then(({ data }) => data && setRows((data as T[]).filter((d) => d.closed_at).map((d) => ({ ...d, pnl: Number(d.pnl), r: Number(d.r) }))));
    const loadOpen = () => (acct === "ai"
      ? supabase.from("paper_trades").select("symbol,side,entry,qty,remaining,realized,reason,timeframe").eq("status", "nyitott")
      : supabase.from("scalp_trades").select("symbol,side,entry,qty,remaining,realized,strategy,timeframe").eq("account", acct).eq("status", "nyitott"))
      .then(({ data }) => data && setOpen(data as O[]));
    load(); loadOpen();
    const iv = setInterval(loadOpen, 30000);
    let tm: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel(`perf-${acct}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: acct === "ai" ? "paper_trades" : "scalp_trades" }, () => { if (tm) clearTimeout(tm); tm = setTimeout(() => { load(); loadOpen(); }, 1500); }).subscribe();
    return () => { supabase.removeChannel(ch); clearInterval(iv); if (tm) clearTimeout(tm); };
  }, [acct]);

  const conv = (usd: number) => (A.fx ? usd / fx : usd);
  const money = (x: number, sign = false) => `${sign ? (x >= 0 ? "+" : "−") : x < 0 ? "−" : ""}${Math.abs(x).toLocaleString("hu-HU", { maximumFractionDigits: Math.abs(x) >= 1000 ? 0 : 2, minimumFractionDigits: Math.abs(x) >= 1000 ? 0 : 2 })} ${A.cur}`;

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
    rows.forEach((r, i) => { bySym.set(r.symbol, (bySym.get(r.symbol) ?? 0) + p[i]); byStrat.set(groupKey(r), (byStrat.get(groupKey(r)) ?? 0) + p[i]); });
    const hours = Array.from({ length: 24 }, () => ({ pnl: 0, n: 0, w: 0 }));
    rows.forEach((r, i) => { const h = Number(new Date(r.opened_at || r.closed_at).toLocaleString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false })) % 24; hours[h].pnl += p[i]; hours[h].n++; if (p[i] > 0) hours[h].w++; });
    const net = gp + gl;
    return {
      n: rows.length, wins: wins.length, losses: losses.length, net, gp, gl, pf: gl ? gp / -gl : wins.length ? Infinity : 0,
      win: rows.length ? wins.length / rows.length : 0, avgW: wins.length ? gp / wins.length : 0, avgL: losses.length ? gl / losses.length : 0,
      best: p.length ? Math.max(...p) : 0, worst: p.length ? Math.min(...p) : 0, avgR: rows.length ? rows.reduce((a, r) => a + r.r, 0) / rows.length : 0,
      eq, ret: eq / A.start - 1, dd, curve, days, hours, bySym: [...bySym.entries()].sort((a, b) => b[1] - a[1]), byStrat: [...byStrat.entries()].sort((a, b) => b[1] - a[1]), byReg: [...byReg.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [rows, fx, acct]); // eslint-disable-line react-hooks/exhaustive-deps

  // live result of the open positions (price now, partial exits counted)
  const live = open.map((o) => {
    const p = px[o.symbol], rem = o.remaining == null ? 1 : Number(o.remaining);
    const u = p ? Number(o.realized ?? 0) + (o.side === "buy" ? 1 : -1) * (p - Number(o.entry)) * Number(o.qty) * rem : 0;
    return { ...o, u: conv(u), p };
  });
  const unreal = live.reduce((a, o) => a + o.u, 0), liveEq = s.eq + unreal;

  // running series for the KPI sparklines
  const cum = (f: (i: number) => number) => rows.map((_, i) => f(i));
  const sparkNet = cum((i) => rows.slice(0, i + 1).reduce((a, r) => a + r.pnl, 0));
  const sparkWin = cum((i) => rows.slice(0, i + 1).filter((r) => r.pnl > 0).length / (i + 1));
  const sparkR = cum((i) => rows.slice(0, i + 1).reduce((a, r) => a + r.r, 0) / (i + 1));

  return (
    <section id="perf" className="perf panel">
      <div className="perf-h">
        <div><div className="eyebrow">Díjak után</div><h2>Hogyan teljesít a rendszer</h2></div>
        <div className="seg" role="group" aria-label="Számla">{ACCTS.map((a) => <button key={a.id} className={acct === a.id ? "on" : ""} onClick={() => setAcct(a.id)}>{a.label}</button>)}</div>
      </div>

      <div className="livebar">
        <div><span className="dot ok live" /> <b>Élő tőke {money(liveEq)}</b><small className={liveEq >= A.start ? "up" : "dn"}>{liveEq >= A.start ? "+" : ""}{((liveEq / A.start - 1) * 100).toFixed(2)}% indulás óta</small></div>
        <div><span>Nyitott pozíciók</span><b>{open.length}</b></div>
        <div><span>Nyitott eredmény most</span><b className={unreal >= 0 ? "up" : "dn"}>{money(unreal, true)}</b></div>
        <div><span>Lezárt eredmény</span><b className={s.net >= 0 ? "up" : "dn"}>{money(s.net, true)}</b></div>
      </div>
      {live.length > 0 && <ul className="livepos-list">{live.map((o, i) => (
        <li key={i}><b>{o.side === "buy" ? "Long" : "Short"} {o.symbol === "GOLD" ? "arany" : o.symbol === "SILVER" ? "ezüst" : o.symbol === "EURUSD" ? "EUR/USD" : o.symbol} · {o.timeframe}</b><span>{acct === "ai" ? (o.reason || "").split(":")[0] : NAMES[o.strategy ?? ""] ?? o.strategy}</span><span className="mut">belépő {o.entry} · most {o.p ? o.p.toLocaleString("hu-HU") : "—"}</span><em className={o.u >= 0 ? "up" : "dn"}>{money(o.u, true)}</em></li>))}</ul>}

      <div className="kpis">
        <Kpi label="Nettó eredmény" value={money(s.net, true)} sub={`${s.ret >= 0 ? "+" : ""}${(s.ret * 100).toFixed(2)}% · tőke ${money(s.eq)}`} tone={s.net >= 0 ? "up" : "dn"} spark={sparkNet} />
        <Kpi label="Nyerési arány" value={s.n ? `${(s.win * 100).toFixed(0)}%` : "—"} sub={`${s.wins} nyerő · ${s.losses} vesztes`} spark={sparkWin} />
        <Kpi label="Profit factor" value={s.n ? (s.pf === Infinity ? "∞" : s.pf.toFixed(2)) : "—"} sub={s.pf >= 1.5 ? "erős" : s.pf >= 1 ? "pozitív" : s.n ? "negatív" : "nincs adat"} tone={s.pf >= 1 ? "up" : s.n ? "dn" : undefined} />
        <Kpi label="Átlag R / kötés" value={s.n ? `${s.avgR >= 0 ? "+" : ""}${s.avgR.toFixed(2)}R` : "—"} sub={`${s.n} lezárt kötés`} tone={s.avgR >= 0 ? "up" : "dn"} spark={sparkR} />
        <Kpi label="Max. visszaesés" value={s.n ? `−${(s.dd * 100).toFixed(1)}%` : "—"} sub="csúcstól mélypontig" tone="dn" />
      </div>

      <div className="perf-grid">
        <div className="card eqcard"><div className="card-h"><h3>Tőkegörbe</h3><span className="mut">lezárt kötések után</span></div><Equity pts={s.curve} start={A.start} fmt={money} /></div>
        <div className="card"><div className="card-h"><h3>Nyerő / vesztes</h3></div>
          <Donut parts={[{ k: "Nyerő", v: s.wins, c: "#3ddc97" }, { k: "Vesztes", v: s.losses, c: "#ff5e57" }]} center={`${s.n}`} sub="kötés" />
          <ul className="leg">{[["Nyerő", s.wins, "#3ddc97"], ["Vesztes", s.losses, "#ff5e57"]].map(([k, v, c]) => <li key={String(k)}><i style={{ background: String(c) }} />{k}<b>{String(v)} ({s.n ? ((Number(v) / s.n) * 100).toFixed(0) : 0}%)</b></li>)}</ul>
        </div>
      </div>

      <div className="perf-grid">
        <div className="card"><div className="card-h"><h3>Napi eredmény</h3>
          <div className="mnav"><button aria-label="Előző hónap" onClick={() => setYm(({ y, m }) => (m ? { y, m: m - 1 } : { y: y - 1, m: 11 }))}>‹</button><b>{ym.y}. {MONTHS[ym.m]}</b><button aria-label="Következő hónap" onClick={() => setYm(({ y, m }) => (m < 11 ? { y, m: m + 1 } : { y: y + 1, m: 0 }))}>›</button></div></div>
          <Calendar y={ym.y} m={ym.m} days={s.days} fmt={money} />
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
          <h4>Piaconként</h4>
          <Bars items={s.bySym} fmt={money} />
          <h4>Stratégiánként</h4>
          <Bars items={s.byStrat.slice(0, 8)} fmt={money} />
          {acct !== "ai" && <><h4>Piaci állapot szerint <span className="mut">(dec. 20-tól mérve)</span></h4>{s.byReg.length ? <Bars items={s.byReg} fmt={money} /> : <p className="empty">Az első, állapottal rögzített kötések zárása után jelenik meg.</p>}</>}
        </div>
      </div>
      <div className="card"><div className="card-h"><h3>Melyik órában nyitott kötések nyernek</h3><span className="mut">belépés ideje, bécsi idő</span></div>
        <Hours h={s.hours} fmt={money} />
      </div>
      <p className="legend-note">A felső sor élő; a többi a lezárt kötésekből. Nem befektetési tanács.</p>
    </section>
  );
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
        <line x1={P} x2={W - P} y1={y(start)} y2={y(start)} stroke="#27323d" strokeDasharray="4 4" />
        <path d={`${line}L${x(pts.length - 1)},${H - P}L${x(0)},${H - P}Z`} fill="url(#eqg)" />
        <path d={line} fill="none" stroke={c} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <line x1={x(h)} x2={x(h)} y1={P} y2={H - P} stroke="#3a4652" vectorEffect="non-scaling-stroke" />
        <circle cx={x(h)} cy={y(pts[h].v)} r="4" fill={c} />
      </svg>
      <div className="eq-tip"><b>{fmt(pts[h].v)}</b><span>{new Date(pts[h].t).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span></div>
    </div>
  );
}

function Donut({ parts, center, sub }: { parts: { k: string; v: number; c: string }[]; center: string; sub: string }) {
  const tot = parts.reduce((a, p) => a + p.v, 0), R = 52, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" className="donut" role="img" aria-label={parts.map((p) => `${p.k}: ${p.v}`).join(", ")}>
      <circle cx="70" cy="70" r={R} fill="none" stroke="#1c252e" strokeWidth="14" />
      {tot > 0 && parts.map((p) => { const len = (p.v / tot) * C; const el = <circle key={p.k} cx="70" cy="70" r={R} fill="none" stroke={p.c} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />; off += len; return el; })}
      <text x="70" y="68" textAnchor="middle" className="dn-c">{center}</text><text x="70" y="86" textAnchor="middle" className="dn-s">{sub}</text>
    </svg>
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
    <ul className="bars">{items.map(([k, v], i) => (
      <li key={k}><span>{k}</span><div className="bar"><i style={{ width: `${(Math.abs(v) / mx) * 100}%`, background: v >= 0 ? COLORS[i % 3 === 2 ? 0 : 0] : "#ff5e57" }} /></div><b className={v >= 0 ? "up" : "dn"}>{fmt(v, true)}</b></li>))}</ul>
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
