"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Watchlist from "@/components/Watchlist";
import ScalpLab from "@/components/ScalpLab";
import WeeklyScanner from "@/components/WeeklyScanner";
import Eur500 from "@/components/Eur500";
import RiskPanel from "@/components/RiskPanel";
import Performance from "@/components/Performance";
import Overview from "@/components/Overview";

const TAPE = ["BTC", "ETH", "GOLD", "SILVER", "EURUSD", "NVDA", "V", "SPY", "QQQ", "AAPL", "MSFT", "TSLA"];
type View = "attekintes" | "grafikon" | "szamlak" | "labor" | "jelzesek" | "rendszer";
const NAV: [View, string, string, string][] = [
  ["attekintes", "Áttekintés", "Mi történik most", "M3 12l9-8 9 8M5 10v10h14V10"],
  ["grafikon", "Grafikon", "Árak, minták, belépők", "M3 17l5-6 4 4 7-9M3 21h18"],
  ["szamlak", "Számlák", "Demószámlák, teljesítmény", "M3 7h18v12H3zM3 11h18M7 15h3"],
  ["labor", "Labor", "Stratégiák mérése", "M9 3v6L4 19h16L15 9V3M8 3h8"],
  ["jelzesek", "Jelzések", "Szkenner, jelzésfolyam", "M12 3v3m0 12v3M3 12h3m12 0h3M12 8a4 4 0 110 8 4 4 0 010-8z"],
  ["rendszer", "Rendszer", "Gépek, tesztek, napló", "M4 6h16M4 12h16M4 18h10"],
];
const Ico = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
import MacroStrip from "@/components/MacroStrip";
import Agent, { type AgentAction } from "@/components/Agent";
import type { AgentDrawing, LabTrade, Overlays, WinCfg } from "@/components/Chart";
import { supabase, type Account, type Trade, type PaperTrade, type PaperDecision, type Alert, type Channel, type Heartbeat, type Position, type Signal, type System, type Test } from "@/lib/supabase";

const Chart = dynamic(() => import("@/components/Chart"), { ssr: false });

const DEFAULT_WINS: WinCfg[] = [
  { instrument: "GOLD", tf: "4h" }, { instrument: "BTC", tf: "1h" }, { instrument: "GOLD", tf: "1d" }, { instrument: "ETH", tf: "4h" },
];
const VERDICT: Record<string, [string, string]> = { PASS: ["pass", "Átment"], FAIL: ["fail", "Megbukott"], "NEM BIZONYÍTOTT": ["mid", "Nem bizonyított"], FUT: ["run", "Fut"], TESZTELETLEN: ["mid", "Teszteletlen"] };
const Pill = ({ v }: { v: string }) => (VERDICT[v] ? <span className={`pill ${VERDICT[v][0]}`}>{VERDICT[v][1]}</span> : null);

const fnum = (v: number | string) => { const x = Number(v); return x.toLocaleString("hu-HU", { minimumFractionDigits: x >= 1000 ? 1 : x >= 20 ? 2 : 4, maximumFractionDigits: x >= 1000 ? 1 : x >= 20 ? 2 : 4 }); };
function ago(iso?: string | null) {
  if (!iso) return "még nem jelentkezett";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return "most";
  if (s < 3600) return `${Math.round(s / 60)} perce`;
  if (s < 86400) return `${Math.round(s / 3600)} órája`;
  return `${Math.round(s / 86400)} napja`;
}

export default function Page() {
  const [layout, setLayout] = useState<1 | 4>(1);
  const [view, setViewS] = useState<View>("attekintes");
  useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1) as View; if (NAV.some(([k]) => k === h)) setViewS(h); };
    read(); window.addEventListener("hashchange", read); return () => window.removeEventListener("hashchange", read);
  }, []);
  const setView = (v: View) => { setViewS(v); if (window.location.hash !== `#${v}`) history.pushState(null, "", `#${v}`); window.scrollTo({ top: 0 }); };
  const [wins, setWins] = useState<WinCfg[]>(DEFAULT_WINS);
  const [overlays, setOverlays] = useState<Overlays>({ patterns: true, sma: true, ibs: true, ind: true, sig: true, of: true, ema: false, bb: false, vwap: false, vol: true, liq: true, wz: false });
  const [drawings, setDrawings] = useState<AgentDrawing[][]>([[], [], [], []]);
  const [agentOpen, setAgentOpen] = useState(false);
  const ctx = useRef<Record<number, unknown>>({});

  const [systems, setSystems] = useState<System[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [hb, setHb] = useState<Heartbeat | null>(null);
  const [scan, setScan] = useState<Heartbeat | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [paper, setPaper] = useState<PaperTrade[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [acct, setAcct] = useState<"ai" | "eur500" | "eur500x">("ai");
  const [labTrades, setLabTrades] = useState<LabTrade[]>([]);
  useEffect(() => {
    if (acct === "ai") { setLabTrades([]); return; }
    let tm: ReturnType<typeof setTimeout> | null = null;
    const get = () => supabase.from("scalp_trades").select("id,strategy,symbol,timeframe,side,entry,stop,target,targets,tp_hit,init_stop,max_bars,entry_bar,exit_reason,opened_at,closed_at,exit,pnl,r,status")
      .eq("account", acct).order("opened_at", { ascending: false }).limit(400).then(({ data }) => { if (data) setLabTrades(data as LabTrade[]); });
    get();
    const ch = supabase.channel(`lab-chart-${acct}`).on("postgres_changes", { event: "*", schema: "public", table: "scalp_trades" }, () => { if (tm) clearTimeout(tm); tm = setTimeout(get, 900); }).subscribe();
    return () => { supabase.removeChannel(ch); if (tm) clearTimeout(tm); };
  }, [acct]);
  const showOnChart = (symbol: string, tf: string) => {
    setLayout(1);
    setWins((ws) => ws.map((x, i) => (i === 0 ? { ...x, instrument: symbol, tf: tf as WinCfg["tf"] } : x)));
    setDrawings((d) => d.map((arr, i) => (i === 0 ? [] : arr)));
    setView("grafikon");
  };
  const [paperBal, setPaperBal] = useState<{ start_balance: number; balance: number } | null>(null);
  const [decisions, setDecisions] = useState<PaperDecision[]>([]);
  const [px, setPx] = useState<Record<string, number>>({});
  const [vf, setVf] = useState("");
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    const [a, b, c, d, e, f, g, h, k, pt, pa, pd, al] = await Promise.all([
      supabase.from("systems").select("*").order("sort"),
      supabase.from("tests").select("*").order("run_date", { ascending: false }),
      supabase.from("channels").select("*").order("sort"),
      supabase.from("signals").select("*").neq("status", "archív").order("ts", { ascending: false }).limit(40),
      supabase.from("positions").select("*").order("opened_at", { ascending: false }),
      supabase.from("heartbeat").select("*").eq("id", "mac").maybeSingle(),
      supabase.from("heartbeat").select("*").eq("id", "scanner").maybeSingle(),
      supabase.from("accounts").select("*").order("id"),
      supabase.from("trades").select("*").order("ts", { ascending: false }).limit(60),
      supabase.from("paper_trades").select("*").order("opened_at", { ascending: false }).limit(100),
      supabase.from("paper_account").select("*").eq("id", "ai").maybeSingle(),
      supabase.from("paper_decisions").select("*").order("ts", { ascending: false }).limit(12),
      supabase.from("alerts").select("*").order("created_at", { ascending: false }).limit(60),
    ]);
    if (a.data) setSystems(a.data as System[]);
    if (b.data) setTests(b.data as Test[]);
    if (c.data) setChannels(c.data as Channel[]);
    if (d.data) setSignals(d.data as Signal[]);
    if (e.data) setPositions(e.data as Position[]);
    setHb((f.data as Heartbeat) ?? null);
    setScan((g.data as Heartbeat) ?? null);
    if (h.data) setAccounts(h.data as Account[]);
    if (k.data) setTrades(k.data as Trade[]);
    if (pt.data) setPaper(pt.data as PaperTrade[]);
    if (pa.data) setPaperBal(pa.data as { start_balance: number; balance: number });
    if (pd.data) setDecisions(pd.data as PaperDecision[]);
    if (al.data) setAlerts(al.data as Alert[]);
  }, []);

  useEffect(() => {
    load();
    const ch = supabase.channel("live")
      .on("postgres_changes", { event: "*", schema: "public", table: "signals" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "positions" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "systems" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "heartbeat" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "accounts" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "trades" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "paper_trades" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "paper_decisions" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, load)
      .subscribe();
    const t = setInterval(() => tick((x) => x + 1), 30000);
    const getPx = () => fetch("https://data-api.binance.vision/api/v3/ticker/price?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22EURUSDT%22%5D")
      .then((r) => r.json()).then((rows: { symbol: string; price: string }[]) => setPx((p) => ({ ...p, ...Object.fromEntries(rows.map((r) => [({ PAXGUSDT: "GOLD", BTCUSDT: "BTC", ETHUSDT: "ETH", EURUSDT: "EURUSD" } as Record<string, string>)[r.symbol], +r.price]))}))).catch(() => {});
    const getOkx = () => [["XAG-USDT-SWAP", "SILVER"], ["XAU-USDT-SWAP", "GOLD"]].forEach(([id, k]) => fetch(`https://www.okx.com/api/v5/market/ticker?instId=${id}`).then((r) => r.json()).then((j) => { const v = +j?.data?.[0]?.last; if (v) setPx((p) => ({ ...p, [k]: v })); }).catch(() => {}));
    getOkx(); const to = setInterval(getOkx, 10000);
    const getStockPx = () => Promise.all(["NVDA", "V", "ANT"].map((k) => fetch(`/api/stock?symbol=${k}&tf=15m&limit=1`).then((r) => r.json()).then((b: { close: number }[]) => [k, b.at(-1)?.close] as const).catch(() => [k, undefined] as const)))
      .then((rows) => setPx((p) => ({ ...p, ...Object.fromEntries(rows.filter((r) => r[1] !== undefined)) as Record<string, number> })));
    getPx(); getStockPx(); const tp = setInterval(getPx, 10000); const ts = setInterval(getStockPx, 60000);
    return () => { supabase.removeChannel(ch); clearInterval(t); clearInterval(tp); clearInterval(ts); clearInterval(to); };
  }, [load]);

  const onContext = useCallback((i: number, c: unknown) => { ctx.current[i] = c; }, []);
  const getContext = useCallback(() => ({ layout, windows: Object.entries(ctx.current).filter(([k]) => Number(k) < layout).map(([, v]) => v), overlays }), [layout, overlays]);

  const onActions = useCallback((acts: AgentAction[]) => {
    for (const a of acts) {
      const x = a.input as Record<string, never>;
      if (a.name === "set_layout") setLayout(Number(x.windows) === 4 ? 4 : 1);
      if (a.name === "set_chart") {
        const w = Number(x.window) || 0;
        if (w > 0) setLayout(4);
        setWins((ws) => ws.map((c, i) => (i === w ? { instrument: String(x.instrument), tf: x.timeframe } : c)));
        setDrawings((d) => d.map((arr, i) => (i === w ? [] : arr)));
      }
      if (a.name === "draw_line" || a.name === "draw_level") {
        const w = Number(x.window) || 0;
        const item: AgentDrawing = a.name === "draw_line"
          ? { kind: "line", t1: Number(x.t1), p1: Number(x.p1), t2: Number(x.t2), p2: Number(x.p2), label: String(x.label), color: x.color }
          : { kind: "level", price: Number(x.price), label: String(x.label), color: x.color };
        setDrawings((d) => d.map((arr, i) => (i === w ? [...arr, item] : arr)));
      }
      if (a.name === "clear_drawings") { const w = Number(x.window) || 0; setDrawings((d) => d.map((arr, i) => (i === w ? [] : arr))); }
      if (a.name === "post_signal") {
        const s: Signal = { id: -Date.now(), ts: new Date().toISOString(), origin: "pattern", source_name: `AI elemző · ${x.category}`, symbol: String(x.instrument),
          side: x.side, entry: Number(x.entry), stop: Number(x.stop), target: Number(x.target), status: "nyitott", tested: x.category === "tesztelt", note: String(x.reason) };
        setSignals((ss) => [s, ...ss]);
      }
    }
  }, []);

  const running = systems.filter((s) => s.state === "fut").length;
  const passed = tests.filter((t) => t.verdict === "PASS").length;
  const failed = tests.filter((t) => t.verdict === "FAIL").length;
  const macFresh = hb && Date.now() - new Date(hb.last_seen).getTime() < 15 * 60 * 1000;
  const openPaper = paper.filter((p) => p.status === "nyitott");
  const closedPaper = paper.filter((p) => p.status === "lezárt");
  const unreal = openPaper.reduce((sum, p) => sum + (px[p.symbol] ? (p.side === "buy" ? 1 : -1) * (px[p.symbol] - p.entry) * p.qty : 0), 0);
  const paperEq = (paperBal ? Number(paperBal.balance) : 100000) + unreal;
  const paperRet = paperBal ? (paperEq / Number(paperBal.start_balance) - 1) * 100 : 0;
  const setupStats = Object.entries(closedPaper.reduce((m, p) => { const k = (p.reason || "").split(":")[0] || "egyéb"; (m[k] ||= []).push(Number(p.r)); return m; }, {} as Record<string, number[]>))
    .map(([k, rs]) => ({ k, n: rs.length, r: rs.reduce((a, b) => a + b, 0) / rs.length })).sort((a, b) => b.n - a.n);
  const scanFresh = scan && Date.now() - new Date(scan.last_seen).getTime() < 40 * 60 * 1000;
  const closedSig = signals.filter((s) => s.outcome && s.result_r != null);
  const avgR = (arr: Signal[]) => (arr.length ? arr.reduce((p, c) => p + Number(c.result_r), 0) / arr.length : null);
  const aiYes = closedSig.filter((s) => s.ai_decision === "vétel" || s.ai_decision === "eladás");
  const aiNo = closedSig.filter((s) => s.ai_decision === "kihagy");
  const shownTests = useMemo(() => tests.filter((t) => !vf || t.verdict === vf), [tests, vf]);

  return (
    <div className="app">
      <aside className="side-nav" aria-label="Navigáció">
        <div className="brand"><i />HRVT <span>Trading</span></div>
        <small className="side-sub">Demó · éles pénz nélkül</small>
        <nav>
          {NAV.map(([k, l, d, ic]) => <a key={k} href={`#${k}`} onClick={(e) => { e.preventDefault(); setView(k); }} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined}><Ico d={ic} /><span>{l}<small>{d}</small></span></a>)}
        </nav>
        <div className="side-status">
          <span className={`chip ${scanFresh ? "ok" : "bad"}`}><i className={`dot ${scanFresh ? "ok live" : "bad"}`} />Jelfigyelő: {ago(scan?.last_seen)}</span>
          <span className={`chip ${macFresh ? "ok" : "bad"}`}><i className={`dot ${macFresh ? "ok live" : "bad"}`} />Mac: {macFresh ? "online" : "offline"}</span>
          <button className="cta ghost" onClick={() => setAgentOpen((v) => !v)}>AI elemző</button>
        </div>
      </aside>
      <header className="topbar">
        <div className="brand"><i />HRVT <span>Trading</span></div>
        <div className="tape" aria-label="Élő árak"><div className="tape-in">{[0].map((k) => <span key={k} aria-hidden={k === 1}>{TAPE.filter((t) => px[t]).map((t) => <em key={t}>{t === "GOLD" ? "ARANY" : t === "SILVER" ? "EZÜST" : t === "EURUSD" ? "EUR/USD" : t}<b>{px[t].toLocaleString("hu-HU", { maximumFractionDigits: px[t] > 1000 ? 0 : px[t] < 5 ? 4 : 2 })}</b></em>)}</span>)}</div></div>
        <div className="status">
          <button className="cta" onClick={() => setAgentOpen((v) => !v)}>AI elemző</button>
        </div>
      </header>

      <main className={`main${agentOpen ? " with-agent" : ""}`}>
        <div className="col">
          <header className="vhead"><h1>{NAV.find(([k]) => k === view)?.[1]}</h1><p>{NAV.find(([k]) => k === view)?.[2]}</p></header>
          {view === "attekintes" && <Overview px={px} onShow={showOnChart} status={[
            { label: "Jelfigyelő", ok: !!scanFresh, note: ago(scan?.last_seen) },
            { label: "Mac és MT5", ok: !!macFresh, note: macFresh ? "online" : "offline" },
          ]} />}
          {view === "grafikon" && <>
          <MacroStrip />
          <section id="charts" className="charts-sec">
            <div className="toolbar">
              <div className="seg" role="group" aria-label="Elrendezés">
                <button className={layout === 1 ? "on" : ""} onClick={() => setLayout(1)}>1 ablak</button>
                <button className={layout === 4 ? "on" : ""} onClick={() => setLayout(4)}>4 ablak</button>
              </div>
            </div>
            <div className={`chartrow${layout === 1 ? " withwatch" : ""}`}>
            <div className={`grid g${layout}`}>
              {wins.slice(0, layout).map((w, i) => (
                <Chart key={i} idx={i} cfg={w} compact={layout === 4}
                  onCfg={(c) => { setWins((ws) => ws.map((x, k) => (k === i ? c : x))); setDrawings((d) => d.map((arr, k) => (k === i ? [] : arr))); }}
                  overlays={overlays} drawings={drawings[i]} signals={signals} paper={paper} lab={labTrades} labName={acct === "eur500x" ? "500€ agr." : acct === "eur500" ? "500€" : ""} alerts={alerts} onContext={onContext} setOverlays={setOverlays} />
              ))}
            </div>
            {layout === 1 && <Watchlist active={wins[0].instrument} onPick={(k) => { setWins((ws) => ws.map((x, i) => (i === 0 ? { ...x, instrument: k } : x))); setDrawings((d) => d.map((arr, i) => (i === 0 ? [] : arr))); }} />}
            </div>
            <p className="legend-note"><i style={{ background: "#b6f23d" }} />Trendvonal, CHoCH, BOS: gépi felismerés <i style={{ background: "#5ab0ff" }} />Háromszög <i style={{ background: "#e9b44c" }} />200-as átlag · Az arany az OKX XAU/USDT árából jön (a spot aranyárat kb. 0,1%-on belül követi), nem közvetlenül a brókertől.</p>
          </section>
          </>}

          {view === "szamlak" && <>
          <section id="paper" className="panel paper">
            <div className="ph"><h2>Demószámla</h2>
              <div className="seg acct" role="group" aria-label="Számla">
                <button className={acct === "ai" ? "on" : ""} onClick={() => setAcct("ai")}>100 000 $ demó</button>
                <button className={acct === "eur500" ? "on" : ""} onClick={() => setAcct("eur500")}>500 € számla</button>
                <button className={acct === "eur500x" ? "on" : ""} onClick={() => setAcct("eur500x")}>500 € · agresszív</button>
              </div>
              <span className="sub">{acct === "ai" ? "AI + szabályrendszerek · 2% kockázat · 15 percenként" : acct === "eur500x" ? "2% kockázat · 3 célár lépcsőzetesen · 15p–napi" : "Minden rendszer · 0,5% kockázat · egy célár"}</span></div>
            {acct !== "ai" ? <><Eur500 key={acct} px={px} account={acct} onShow={showOnChart} /><RiskPanel key={`r-${acct}`} account={acct} /></> : <>
            <div className="paper-top">
              <div className="eq"><span>Tőke most</span><b>{paperEq.toLocaleString("hu-HU", { maximumFractionDigits: 0 })} $</b>
                <small className={paperRet >= 0 ? "up" : "dn"}>{paperRet >= 0 ? "+" : ""}{paperRet.toFixed(2)}% indulás óta · nyitott: {unreal >= 0 ? "+" : ""}{unreal.toFixed(0)} $</small></div>
              <div><span>Lezárt kötés</span><b>{closedPaper.length}</b><small>{closedPaper.filter((p) => Number(p.pnl) > 0).length} nyerő</small></div>
              <div><span>Átlag R</span><b className={(closedPaper.reduce((a, p) => a + Number(p.r), 0) / (closedPaper.length || 1)) >= 0 ? "up" : "dn"}>{closedPaper.length ? (closedPaper.reduce((a, p) => a + Number(p.r), 0) / closedPaper.length).toFixed(2) : "—"}</b><small>kötésenként</small></div>
            </div>
            <div className="paper-grid">
              <div>
                <h3>Nyitott AI-pozíciók</h3>
                {!openPaper.length && <p className="empty">Most nincs nyitott pozíció. Az AI 15 percenként átnézi a piacokat.</p>}
                <ul className="feed">{openPaper.map((p) => { const u = px[p.symbol] ? (p.side === "buy" ? 1 : -1) * (px[p.symbol] - p.entry) * p.qty : 0; return (
                  <li key={p.id} className={p.side === "buy" ? "b" : "s"}>
                    <div className="fh"><b>{p.side === "buy" ? "LONG" : "SHORT"} · {p.symbol} · {p.timeframe}</b><b className={u >= 0 ? "up" : "dn"}>{u >= 0 ? "+" : ""}{u.toFixed(0)} $</b></div>
                    <div className="fl"><span>Belépő<b>{p.entry}</b></span><span>Stop<b className="dn">{p.stop}</b></span><span>Célok<b className="up">{(p.targets && p.targets.length ? p.targets : [p.target]).map((x, k) => `${k < (p.tp_hit ?? 0) ? "✓" : ""}${x}`).join(" · ")}</b></span><span>Most<b>{px[p.symbol]?.toFixed(2) ?? "—"}</b></span></div>
                    <div className="fm">{p.reason}</div></li>); })}</ul>
                <h3 style={{ marginTop: 16 }}>Setupok eredménye</h3>
                {!setupStats.length && <p className="empty">Az első lezárt kötések után itt látod, melyik setup hoz pénzt.</p>}
                <ul className="tests">{setupStats.map((s) => <li key={s.k}><div><b>{s.k}</b><small>{s.n} kötés</small></div><div className="tr"><b className={s.r >= 0 ? "up" : "dn"}>{s.r >= 0 ? "+" : ""}{s.r.toFixed(2)} R</b></div></li>)}</ul>
              </div>
              <div>
                <h3>Az AI legutóbbi döntései</h3>
                <ul className="tests">{decisions.map((d) => (
                  <li key={d.id}><div><b>{d.symbol} · {d.action}</b><small>{new Date(d.ts).toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" })} · {d.confidence}% · {d.reason}</small></div></li>))}</ul>
                {!!closedPaper.length && (<>
                  <h3 style={{ marginTop: 16 }}>Lezárt AI-kötések</h3>
                  <ul className="tests">{closedPaper.slice(0, 15).map((p) => (
                    <li key={p.id}><div><b>{p.side === "buy" ? "Long" : "Short"} {p.symbol} · {p.timeframe}</b><small>{p.exit_reason} · {(p.reason || "").split(":")[0]}</small></div>
                      <div className="tr"><b className={Number(p.pnl) >= 0 ? "up" : "dn"}>{Number(p.pnl) >= 0 ? "+" : ""}{Number(p.pnl).toFixed(0)} $ · {Number(p.r).toFixed(2)} R</b></div></li>))}</ul>
                </>)}
              </div>
            </div>
            </>}
          </section>

          <Performance initial="eur500" px={px} />
          </>}
          {view === "labor" && <ScalpLab px={px} />}
          {view === "jelzesek" && <>
          <WeeklyScanner />
            <div className="panel">
              <div className="ph"><h2>Jelzésfolyam</h2><span className="sub">4 órás minták · AI döntés · utólag mérve</span></div>
              <div className="scorecard">
                <div><span>Lezárt jel</span><b>{closedSig.length}</b></div>
                <div><span>AI szerint köthető</span><b className={(avgR(aiYes) ?? 0) >= 0 ? "up" : "dn"}>{avgR(aiYes) == null ? "—" : `${avgR(aiYes)!.toFixed(2)} R`}</b></div>
                <div><span>AI szerint kihagyandó</span><b className={(avgR(aiNo) ?? 0) >= 0 ? "up" : "dn"}>{avgR(aiNo) == null ? "—" : `${avgR(aiNo)!.toFixed(2)} R`}</b></div>
              </div>
              {!signals.length && <p className="empty">Még nincs jelzés. A jelfigyelő 15 percenként átnézi az aranyat, a bitcoint és az ethereumot (4 órás minták, napi IBS); ha új jelet talál, az AI elbírálja, és ide kerül. Minden jel kimenetelét automatikusan méri.</p>}
              <ul className="feed">
                {signals.map((s) => (
                  <li key={s.id} className={s.side === "buy" ? "b" : "s"}>
                    <div className="fh"><b>{s.side === "buy" ? "VÉTEL" : s.side === "sell" ? "ELADÁS" : "—"} · {s.symbol}</b><span className={`pill ${s.tested ? "pass" : "mid"}`}>{s.tested ? "Tesztelt" : "Teszteletlen"}</span></div>
                    <div className="fl">
                      <span>Belépő<b>{s.entry ?? "—"}</b></span><span>Stop<b className="dn">{s.stop ?? "—"}</b></span><span>Cél<b className="up">{s.target ?? "—"}</b></span>
                    </div>
                    {s.ai_decision && <div className={`ai ${s.ai_decision === "kihagy" ? "skip" : "go"}`}><b>AI: {s.ai_decision}{s.ai_confidence ? ` · ${s.ai_confidence}%` : ""}</b>{s.ai_reason}</div>}
                    {s.outcome && <div className="out">Eredmény: <b className={(s.result_r ?? 0) >= 0 ? "up" : "dn"}>{s.outcome} · {Number(s.result_r) >= 0 ? "+" : ""}{Number(s.result_r).toFixed(2)} R</b></div>}
                    {s.backtest && <div className="fm">Visszateszt: {s.backtest.trades} kötés · {s.backtest.mean_r} R/kötés · véletlenhez p = {s.backtest.p_vs_random}</div>}
                    <div className="fm">{s.source_name} · {new Date(s.ts).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}{!s.ai_decision && s.note ? ` · ${s.note}` : ""}</div>
                  </li>
                ))}
              </ul>
            </div>
          </>}

          {view === "rendszer" && <>
          <section className="hero slim">
            <dl className="stats">
              <div><dt>Fut most</dt><dd>{running || "—"}</dd></div>
              <div className="g"><dt>Átment</dt><dd>{passed || "—"}</dd></div>
              <div className="r"><dt>Megbukott</dt><dd>{failed || "—"}</dd></div>
              <div><dt>Nyitott jelzés</dt><dd>{signals.filter((s) => s.status === "nyitott").length}</dd></div>
            </dl>
          </section>
          <section>
            <div className="panel">
              <div className="ph"><h2>Számlák és pozíciók</h2><span className="sub">MT5 demó és Alpaca papír</span></div>
              {!!accounts.length && (
                <div className="accts">{accounts.map((a) => (
                  <div key={a.id} className="acct">
                    <span>{a.name}</span>
                    <b>{Number(a.equity).toLocaleString("hu-HU", { maximumFractionDigits: 0 })} {a.currency}</b>
                    <small className={Number(a.profit) >= 0 ? "up" : "dn"}>{Number(a.profit) >= 0 ? "+" : ""}{Number(a.profit).toFixed(2)} nyitott/napi · {ago(a.updated_at)}</small>
                  </div>))}
                </div>
              )}
              {!positions.length && <p className="empty">{accounts.length ? "Most nincs nyitott pozíció." : "A számlák adatait a Mac tölti fel percenként, amint fut a szinkron."}</p>}
              {!!positions.length && (
                <table className="tbl"><thead><tr><th>Szimbólum</th><th>Irány</th><th className="num">Belépő</th><th className="num">Stop</th><th className="num">Cél</th><th className="num">P/L</th></tr></thead>
                  <tbody>{positions.map((p) => (
                    <tr key={p.id}><td><b>{p.symbol}</b><small>{p.account === "alpaca-paper" ? "Alpaca papír" : p.account.startsWith("mt5") ? "MT5 demó" : p.account}</small></td><td>{String(p.side).toLowerCase() === "buy" ? "Long" : "Short"}</td><td className="num">{fnum(p.entry)}</td><td className="num">{p.sl == null ? "—" : fnum(p.sl)}</td><td className="num">{p.tp == null ? "—" : fnum(p.tp)}</td><td className={`num ${(p.pnl ?? 0) >= 0 ? "up" : "dn"}`}>{p.pnl == null ? "—" : `${Number(p.pnl) >= 0 ? "+" : "−"}${Math.abs(Number(p.pnl)).toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</td></tr>
                  ))}</tbody></table>
              )}
              {!!trades.length && (<>
                <div className="ph" style={{ marginTop: 18 }}><h2 style={{ fontSize: 16 }}>Lezárt kötések · 30 nap</h2>
                  <span className={trades.reduce((p, t) => p + Number(t.profit), 0) >= 0 ? "up" : "dn"} style={{ fontFamily: "var(--mono)", fontSize: 13 }}>
                    Összesen {trades.reduce((p, t) => p + Number(t.profit), 0).toFixed(2)}</span></div>
                <ul className="tests">{trades.slice(0, 20).map((t) => (
                  <li key={t.id}><div><b>{t.symbol} · {t.side === "buy" ? "vétel zárva" : "eladás zárva"}</b><small>{t.comment || t.account} · {new Date(t.ts).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</small></div>
                    <div className="tr"><b className={Number(t.profit) >= 0 ? "up" : "dn"}>{Number(t.profit) >= 0 ? "+" : ""}{Number(t.profit).toFixed(2)}</b></div></li>))}</ul>
              </>)}
            </div>
          </section>
          <section id="systems" className="panel">
            <div className="ph"><h2>Rendszerek</h2></div>
            <div className="lanes">
              {systems.map((s) => (
                <div className="lane" key={s.id}>
                  <i className={`dot ${s.state === "fut" ? (macFresh ? "ok live" : "warn") : s.state === "ütemezve" ? "warn" : "idle"}`} />
                  <div><div className="nm">{s.name}</div><div className="mk">{s.market} · {s.venue}</div></div>
                  <div className="cad"><small>{s.state} · {s.kind}</small>{s.cadence}</div>
                  <div className="note">{s.note}</div>
                  <div className="tags"><Pill v={s.basis} /></div>
                </div>
              ))}
            </div>
          </section>

          <section id="research" className="two">
            <div className="panel">
              <div className="ph"><h2>Telegram-csatornák</h2><span className="sub">A megjelenéskor mérve: első cél vagy stop előbb</span></div>
              <div className="chans">
                {channels.map((c) => (
                  <div key={c.channel} className={`ch${c.tp1_first == null ? " mute" : ""}`}>
                    <div className="r1"><b>{c.channel}</b><span className="cm">{c.signals ? `${c.signals} jelzés · ` : ""}{c.verdict}</span></div>
                    {c.tp1_first != null && <div className="bar"><span className="a" style={{ width: `${c.tp1_first}%` }} /><span className="b" style={{ width: `${c.stop_first}%` }} /></div>}
                    <div className="nt">{c.note}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel">
              <div className="ph"><h2>Kutatási napló</h2>
                <select value={vf} onChange={(e) => setVf(e.target.value)} aria-label="Ítélet szerint">
                  <option value="">Minden ítélet</option><option value="PASS">Átment</option><option value="FAIL">Megbukott</option><option value="NEM BIZONYÍTOTT">Nem bizonyított</option><option value="FUT">Fut</option>
                </select>
              </div>
              <ul className="tests">
                {shownTests.map((t) => (
                  <li key={t.id}><div><b>{t.test}</b><small>{t.market} · {t.tf}</small></div><div className="tr"><Pill v={t.verdict} /><small>{t.detail}</small></div></li>
                ))}
              </ul>
            </div>
          </section>
          </>}
          <footer className="foot">Minden kötés demó- vagy papírszámlán. Nem befektetési tanács.</footer>
        </div>
        <Agent open={agentOpen} setOpen={setAgentOpen} getContext={getContext} onActions={onActions} />
      </main>
      <nav className="mnav-bar" aria-label="Navigáció">
        {NAV.map(([k, l, , ic]) => <a key={k} href={`#${k}`} onClick={(e) => { e.preventDefault(); setView(k); }} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined}><Ico d={ic} /><span>{l}</span></a>)}
      </nav>
      {!agentOpen && <button className="fab" onClick={() => setAgentOpen(true)} aria-label="AI elemző megnyitása">AI</button>}
    </div>
  );
}
