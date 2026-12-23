"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INSTRUMENTS, TF_SEC, loadBars, type Bar, type TF } from "@/lib/market";
import { barOpen, marketOpen } from "@/lib/hours";
import { CODE, eur, fpx, mkt } from "@/lib/elo/en";
import { onTicks } from "@/lib/ticks";
import { STATE, dayRef, newsEvents, newsFor, read, showEvents, until, type Ev, type Scene } from "@/lib/elo/events";
import { SHOW_EUR, openPnl, type ShowData } from "@/lib/elo/show";
import { Account, Rules } from "./Desk";
import { Air, Tape } from "./Air";
import type { EloScene } from "@/lib/elo/scene";

const MARKETS = [["GOLD", "Gold"], ["QQQ", "Nasdaq"], ["BTC", "Bitcoin"], ["ETH", "Ether"], ["EURUSD", "EUR/USD"]] as const;
const TFS = [["5m", "5m"], ["15m", "15m"], ["1h", "1H"], ["4h", "4H"]] as const;
type Key = (typeof MARKETS)[number][0];
const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayOf = (t: number) => { const d = new Date(t * 1000), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : d.toLocaleDateString("en-GB", { month: "long", day: "numeric" }); };

/** Bars of a market: crypto and gold straight from the exchange, the Nasdaq fund through our own route, regular session only. */
async function barsOf(i: (typeof INSTRUMENTS)[number], tf: TF, n: number): Promise<Bar[]> {
  if (!i.stock) return loadBars(i.binance, tf, n);
  const r = await fetch(`/api/stock?symbol=${i.stock}&tf=${tf}&limit=${Math.min(1000, tf === "1d" ? n : n * 2 + 20)}`); if (!r.ok) throw new Error("stock"); const b = (await r.json()) as Bar[];
  return tf === "1d" ? b : b.filter((x) => barOpen(i.key, x.time, TF_SEC[tf])).slice(-n);
}
const TV: Record<string, string> = { GOLD: "OANDA:XAUUSD", QQQ: "NASDAQ:QQQ", BTC: "BINANCE:BTCUSDT", ETH: "BINANCE:ETHUSDT", EURUSD: "OANDA:EURUSD" };
/** TradingView's own live chart (their free widget, attribution kept), with their indicators and drawing tools. Only on this page, not on the stream. */
function TradingView({ market, tf }: { market: string; tf: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el) return; el.innerHTML = '<div class="tradingview-widget-container__widget"></div>'; const s = document.createElement("script"); s.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js"; s.async = true;
    s.innerHTML = JSON.stringify({ autosize: true, symbol: TV[market], interval: { "5m": "5", "15m": "15", "1h": "60", "4h": "240" }[tf], timezone: "Europe/Vienna", theme: "dark", style: "1", locale: "en", allow_symbol_change: false, hide_side_toolbar: window.innerWidth < 760, backgroundColor: "#101417", gridColor: "rgba(255,255,255,0.05)", support_host: "https://www.tradingview.com" }); el.appendChild(s);
    return () => { el.innerHTML = ""; };
  }, [market, tf]);
  return <div className="el-tv"><div ref={box} className="tradingview-widget-container" /><p>Chart by <a href={`https://www.tradingview.com/symbols/${TV[market].replace(":", "-")}/`} target="_blank" rel="noopener nofollow">TradingView</a></p></div>;
}
const load24 = (k: string) => barsOf(INSTRUMENTS.find((x) => x.key === k)!, "15m", 300);
const AIR = ["GOLD", "BTC", "QQQ", "GOLD", "EURUSD", "ETH"] as Key[], TABS = [["elo", "Live"], ["szamla", "Account"], ["szabaly", "Strategies"]] as const;

export default function Elo({ air }: { air: boolean }) {
  const [key, setKey] = useState<Key>("GOLD"), [tf, setTf] = useState<TF>("15m"), [three, setThree] = useState(true), [open, setOpen] = useState(false), [tab, setTab] = useState<(typeof TABS)[number][0]>("elo"), [show_, setShow_] = useState<ShowData | null>(null), [away, setAway] = useState(false), [newsOpen, setNewsOpen] = useState(false), [tv, setTv] = useState(false);
  const [sc, setSc] = useState<Scene | null>(null), [liveEv, setLiveEv] = useState<Ev[]>([]), [sel, setSel] = useState<string | null>(null), [toasts, setToasts] = useState<Ev[]>([]), [unread, setUnread] = useState(0);
  const [px, setPx] = useState<number | null>(null), [ref0, setRef0] = useState<number | null>(null), [now, setNow] = useState(0), [state, setState] = useState<"load" | "ok" | "err">("load"), [no3d, setNo3d] = useState(false), [loadedFor, setLoadedFor] = useState("");
  const cv = useRef<HTMLCanvasElement>(null), over = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), head = useRef<HTMLElement>(null), panel = useRef<HTMLElement>(null), list = useRef<HTMLOListElement>(null), scene = useRef<EloScene | null>(null);
  const bars = useRef<Bar[]>([]), side = useRef<{ b15: Bar[]; d1: Bar[] }>({ b15: [], d1: [] }), known = useRef<Set<string> | null>(null), levels = useRef<Scene["levels"]>([]), hit = useRef<Record<string, number>>({}), lastPx = useRef<number | null>(null), openRef = useRef(open), keyRef = useRef(key), stick = useRef(true);
  openRef.current = open; keyRef.current = key;
  const inst = INSTRUMENTS.find((x) => x.key === key)!, id = `${key}-${tf}`, [ready, setReady] = useState(false);

  // start: remembered market, open panel on a wide screen, 3D scene
  useEffect(() => {
    try { const m = localStorage.getItem("elo:m"); if (m && MARKETS.some((x) => x[0] === m)) setKey(m as Key); } catch { /* private mode */ }
    setOpen(air || window.innerWidth >= 1000); setNow(Date.now()); const iv = setInterval(() => setNow(Date.now()), 15000); let dead = false;
    import("@/lib/elo/scene").then(({ EloScene: S }) => {
      if (dead || !cv.current || !over.current) return;
      try { scene.current = new S(cv.current, over.current, (p) => fpx(keyRef.current, p), matchMedia("(prefers-reduced-motion: reduce)").matches); scene.current.onPan = setAway; (window as unknown as { __elo?: EloScene }).__elo = scene.current; } catch { setNo3d(true); }
      setReady(true); if (air) document.fonts.load('600 46px "Geist Mono Variable"', "0123").catch(() => null).then(() => { if (!dead) scene.current?.onAir(); });
    }).catch(() => { setNo3d(true); setReady(true); });
    const again = air ? setTimeout(() => location.reload(), 6 * 3600e3) : null;   // a stream runs for days: start clean now and then
    return () => { dead = true; clearInterval(iv); if (again) clearTimeout(again); scene.current?.dispose(); scene.current = null; };
  }, [air]);

  // the chart keeps to the part of the screen that is not covered
  const fit = useCallback(() => {
    const r = root.current, h = head.current; if (!r || !h) return; const W = r.clientWidth, H = r.clientHeight, phone = W < 760, p = panel.current, axis = keyRef.current === "BTC" ? 64 : 70;
    const t = h.getBoundingClientRect().bottom + (phone ? 20 : 26);
    const sp = phone ? { l: 6, r: 6, b: p ? H - p.offsetTop + 8 : 90 } : { l: 28, r: 24 + (openRef.current && p ? W - p.offsetLeft - 8 : 0), b: 24 }; r.style.setProperty("--tv", `${h.getBoundingClientRect().bottom + 12}px ${sp.r}px ${sp.b}px ${sp.l}px`);
    scene.current?.resize(W, H, phone ? { l: 6, t, r: axis, b: p ? H - p.offsetTop + 34 : 110 } : { l: 28, t, r: axis + 14 + (openRef.current && p ? W - p.offsetLeft : 0), b: air ? 158 : 62 });
  }, [air]);
  useEffect(() => { if (!ready) return; fit(); const o = new ResizeObserver(fit); if (root.current) o.observe(root.current); if (head.current) o.observe(head.current); return () => o.disconnect(); }, [ready, fit, open, key, newsOpen]);
  useEffect(() => { scene.current?.view(three); }, [three, ready]);

  const compute = useCallback((k: Key, t: TF) => {
    const n = Date.now() / 1000, sec = TF_SEC[t], closed = bars.current.filter((b) => b.time + sec <= n && (k !== "GOLD" || marketOpen(k, b.time + sec / 2))); if (closed.length < 80) return;
    const s = read(closed, sec, side.current.b15, side.current.d1, k, n); levels.current = s.levels; setSc(s);
  }, []);

  // bars: load, then ticks between two reloads
  useEffect(() => {
    if (!ready) return; let off = false; const sec = TF_SEC[tf]; setState("load"); setSc(null); setLiveEv([]); setSel(null); setToasts([]); setUnread(0); known.current = null; bars.current = []; lastPx.current = null; hit.current = {};
    try { localStorage.setItem("elo:m", key); } catch { /* private mode */ }
    const day = inst.binance.startsWith("OKX:") ? ("1Dutc" as TF) : ("1d" as TF);
    const load = async () => {
      const [b, b15, d1] = await Promise.all([barsOf(inst, tf, 500), barsOf(inst, "15m", 300), barsOf(inst, day, 40)]); if (off) return;
      bars.current = b; side.current = { b15, d1 }; setRef0(dayRef(key, b15, Date.now() / 1000)); setPx(b[b.length - 1].close);
      scene.current?.data(b, sec, true); compute(key, tf); setLoadedFor(id); setState("ok");
    };
    load().catch(() => { if (!off) setState("err"); });
    const tick = (p: number) => {
      const b = bars.current; if (!b.length) return; const slot = Math.floor(Date.now() / 1000 / sec) * sec, L = b[b.length - 1];
      if (slot > L.time && inst.stock) return; if (slot > L.time) { b.push({ time: slot, open: p, high: p, low: p, close: p, volume: 0 }); if (b.length > 560) b.shift(); scene.current?.data(b, sec, false); setTimeout(() => !off && compute(key, tf), 400); }
      else { L.close = p; L.high = Math.max(L.high, p); L.low = Math.min(L.low, p); scene.current?.wake(); }
      setPx(p); const was = lastPx.current; lastPx.current = p; if (was == null) return;
      for (const l of levels.current) if ((was - l.price) * (p - l.price) < 0 && Date.now() - (hit.current[l.name] ?? 0) > 15 * 60e3) { hit.current[l.name] = Date.now(); const t = Date.now() / 1000, u = p > l.price; setLiveEv((e) => [...e, { id: `live-${l.name}-${Math.round(t)}`, t, kind: "szint", side: 0, title: `Testing ${l.name}`, text: `Price reached ${fpx(key, l.price)} from ${u ? "below" : "above"}. Only a candle close beyond it confirms a break.`, price: l.price }]); }
    };
    const un = onTicks((o) => { if (o[key]) tick(o[key]); });
    const iv = setInterval(async () => {
      if (document.hidden) return;
      if (bars.current.length < 80) { load().catch(() => { if (!off) setState("err"); }); return; }   // the first load failed: try again
      try { const [n, b15] = await Promise.all([barsOf(inst, tf, 4), barsOf(inst, "15m", 100)]); if (off) return; const b = bars.current; for (const x of n) { const i = b.findIndex((q) => q.time === x.time); if (i >= 0) b[i] = x; else if (x.time > b[b.length - 1].time) b.push(x); } side.current.b15 = [...side.current.b15.filter((x) => x.time < b15[0].time), ...b15].slice(-400); setRef0(dayRef(key, side.current.b15, Date.now() / 1000)); scene.current?.data(b, sec, false); setPx(b[b.length - 1].close); compute(key, tf); setState("ok"); } catch { /* the next round tries again */ }
    }, 20000);
    return () => { off = true; un(); clearInterval(iv); };
  }, [key, tf, ready, inst, id, compute]);

  // the public account and its AI trader
  useEffect(() => {
    let off = false; const get = () => fetch("/api/elo").then((r) => (r.ok ? r.json() : null)).then((d: ShowData | null) => { if (!off && d?.trades) setShow_(d); }).catch(() => null);
    get(); const iv = setInterval(() => { if (!document.hidden) get(); }, 15000); return () => { off = true; clearInterval(iv); };
  }, []);
  // on air the markets change by themselves; one with an open trade stays longer, a new trade is shown at once
  const held = useMemo(() => (show_?.trades ?? []).filter((t) => !t.closed_at), [show_]), seen = useRef<Set<string> | null>(null), turn = useRef(0);
  useEffect(() => {
    if (!air) return; const iv = setTimeout(() => { for (let n = 0; n < AIR.length; n++) { const k = AIR[++turn.current % AIR.length]; if (k !== key && marketOpen(k, Date.now() / 1000)) { setKey(k); return; } } }, held.some((t) => t.symbol === key) ? 150e3 : 60e3); return () => clearTimeout(iv);
  }, [air, key, held]);
  useEffect(() => {
    if (!show_) return; const ids = held.map((t) => t.id); if (seen.current && air) { const n = held.find((t) => !seen.current!.has(t.id)); if (n && MARKETS.some((m) => m[0] === n.symbol)) setKey(n.symbol as Key); } seen.current = new Set(ids);
  }, [show_, held, air]);

  const events = useMemo(() => {
    if (!sc) return []; const from = Date.now() / 1000 - 3 * 86400, m = new Map([...sc.events, ...(show_ ? showEvents(show_, key) : []), ...newsEvents(key, now || Date.now()), ...liveEv].map((e) => [e.id, e]));
    return [...m.values()].filter((e) => e.t > from).sort((a, b) => a.t - b.t).slice(-70);
  }, [sc, show_, key, now, liveEv]);

  // what appears after the first reading is news: a card drops in
  useEffect(() => {
    if (!sc || loadedFor !== id || !show_) return; const ids = events.map((e) => e.id); if (!known.current) { known.current = new Set(ids); return; }
    const fresh = events.filter((e) => !known.current!.has(e.id)); fresh.forEach((e) => known.current!.add(e.id)); const recent = fresh.filter((e) => Date.now() / 1000 - e.t < 20 * 60);
    if (!recent.length) return; setToasts((t) => [...t, ...recent].slice(-2)); if (!openRef.current) setUnread((u) => u + recent.length); recent.forEach((e) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.id)), 9000));
  }, [events, sc, loadedFor, id, show_]);

  const active = useMemo(() => { const e = sel ? events.find((x) => x.id === sel) : [...events].reverse().find((x) => x.entry && held.some((t) => `d-${t.id.replace(/^ELO-/, "")}` === x.id)); return e?.entry ? e : null; }, [events, sel, held]);
  useEffect(() => { if (!sc) return; scene.current?.draw([...sc.draws, ...(active?.entry ? [{ id: `z-${active.id}`, kind: "zone" as const, ...active.entry }] : [])]); }, [sc, active]);
  useEffect(() => { if (!air || !sc || bars.current.length < 60) return; const b = bars.current, r = (n: number) => b.slice(-n).reduce((a, x) => a + x.high - x.low, 0) / n; scene.current?.mood(Math.max(0, Math.min(1, r(8) / r(60) - 0.5))); }, [air, sc]);
  useEffect(() => { const l = list.current; if (!l || !open || !stick.current) return; const f = requestAnimationFrame(() => { l.scrollTop = l.scrollHeight; }); return () => cancelAnimationFrame(f); }, [events, open, tab]);
  const pick = (e: Ev) => { setSel(e.id === sel ? null : e.id); if (e.id !== sel) scene.current?.focus(e.t); if (window.innerWidth < 760) setOpen(false); };
  const show = (o: boolean) => { stick.current = true; setOpen(o); if (o) setUnread(0); };

  const news = now ? newsFor(key, now) : [], chg = px != null && ref0 ? (px / ref0 - 1) * 100 : null, st = sc ? STATE[sc.regime] : null, last = events[events.length - 1], shut = !!now && !marketOpen(key, now / 1000);
  const equity = show_ ? show_.balance + held.reduce((a, t) => a + (t.symbol === key && px != null ? openPnl(t, px, show_.fx) : Number(t.upnl ?? 0)), 0) : null, gain = equity != null ? (equity / SHOW_EUR - 1) * 100 : 0;
  const pct = `${gain < 0 ? "−" : "+"}${Math.abs(gain).toFixed(2)}%`;
  let day = "";
  return (
    <div className="elo" ref={root} data-open={open} data-air={air || undefined} data-r={sc?.regime}>
      {air && <div className="air-sky" aria-hidden="true"><i /><i /></div>}
      <canvas ref={cv} role="img" aria-label={`Live ${tf} candlestick chart: ${mkt(key)}. The Live panel lists the observations in text.`} />
      <div className="el-over" ref={over} aria-hidden="true" />

      <header ref={head} className="el-head">
{!air && <div className="el-row">
          <div className="glass elseg" role="group" aria-label="Market">{MARKETS.map(([k, n]) => <button key={k} aria-pressed={k === key} onClick={() => setKey(k)}>{n}</button>)}</div>
          <div className="glass elseg sm" role="group" aria-label="Timeframe">{TFS.map(([k, n]) => <button key={k} aria-pressed={k === tf} onClick={() => setTf(k)}>{n}</button>)}</div>
        </div>}
        {air && <p className="el-mk">{mkt(key)} <span>{CODE[key]} · 15m</span></p>}
        <div className="el-row el-now">
          <div className="el-px"><h1><span className="vh">{mkt(key)} </span>{px != null ? fpx(key, px) : "…"}</h1>{chg != null && <span className={chg >= 0 ? "up" : "dn"}>{chg >= 0 ? "+" : "−"}{Math.abs(chg).toFixed(2)}% today</span>}</div>
          {!air && <span className="el-vw">{!tv && <button className="glass el-3d" aria-pressed={three} onClick={() => setThree(!three)}>{three ? "Front" : "3D"}</button>}<button className="glass el-3d" aria-pressed={tv} onClick={() => setTv(!tv)}>{tv ? "AI chart" : "TradingView"}</button></span>}
        </div>
        <div className="el-facts">
          <p className="el-state" data-r={sc?.regime}><i aria-hidden="true" />{shut ? "Market closed" : st ? st.title : state === "err" ? "Prices unavailable" : "Reading the market…"}{st && !shut && <span>{st.text}</span>}</p>
          {news[0] && <button className="el-news" data-high={news[0].high && news[0].at - now < 24 * 3600e3} aria-expanded={newsOpen} onClick={() => setNewsOpen(!newsOpen)}><b>{news[0].name}</b> {until(news[0].at - now)}</button>}
          {newsOpen && <ul className="el-nl">{news.map((n) => <li key={n.key}><b>{n.name}</b><span>{n.when}</span></li>)}</ul>}
        </div>
      </header>

      {tv && !air && <TradingView market={key} tf={tf} />}
      {air && <Tape market={key} names={MARKETS} load={load24} />}
      {away && !air && !tv && <button className="glass el-live" onClick={() => scene.current?.live()}>Back to live</button>}
      <div className="el-toasts" role="status">{!open && !air && toasts.map((e) => <button key={e.id} className="glass el-toast" data-k={e.kind} data-s={e.side} onClick={() => { setToasts([]); pick(e); }}><b>{e.title}</b><span>{e.text}</span></button>)}</div>

      <aside ref={panel} className="glass el-panel" aria-label="The AI trader's account and commentary">
        {air ? <Air d={show_} equity={equity} pct={pct} up={gain >= 0} px={px} now={now} market={key} /> : open ? <>
          <div className="el-eq"><div><span>Virtual account</span><strong>{equity != null ? eur(equity) : "…"}</strong>{equity != null && <em className={gain >= 0 ? "up" : "dn"}>{pct}</em>}</div><button onClick={() => show(false)} aria-label="Close panel"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button></div>
          <div className="el-tabs" role="tablist" aria-label="Panel">{TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={k === tab} onClick={() => { stick.current = true; setTab(k); }}>{n}</button>)}</div>
          {tab === "szamla" && <Account d={show_} px={px} market={key} go={(k) => MARKETS.some((m) => m[0] === k) && setKey(k as Key)} />}
          {tab === "szabaly" && <Rules d={show_} />}
          {tab === "elo" && <ol ref={list} tabIndex={0} onScroll={(e) => { const l = e.currentTarget; stick.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
            {events.map((e) => { const d = dayOf(e.t), sep = d !== day; day = d; return (
              <li key={e.id}>{sep && <p className="el-day">{d}</p>}
                <button className="el-ev" data-k={e.kind} data-s={e.side} aria-pressed={e.id === active?.id} onClick={() => pick(e)}>
                  <time>{hm(e.t)}</time><b>{e.title}</b><span>{e.text}</span>
                  {e.entry && <span className="el-lv"><em>Entry <strong>{fpx(key, e.entry.entry)}</strong></em><em>SL <strong>{fpx(key, e.entry.stop)}</strong></em>{e.entry.target != null && <em>TP <strong>{fpx(key, e.entry.target)}</strong></em>}</span>}
                  {e.note && <small>{e.note}</small>}
                </button></li>); })}
            {!events.length && <li className="el-empty">{state === "err" ? "Prices are unavailable. Retrying in 20 seconds." : "Nothing to show on this market yet."}</li>}
          </ol>}
          <p className="el-foot">Virtual money, live market prices. Not investment advice.</p>
        </> : <button className="el-pill" onClick={() => show(true)} aria-label={`Open account and live feed${unread ? `, ${unread} new` : ""}`}>
          {unread > 0 && <em>{unread}</em>}<span><b>{equity != null ? eur(equity) : "Account"}</b> {last ? <><time>{hm(last.t)}</time> {last.title}</> : null}</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 12l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
      </aside>
      {no3d && <p className="el-no">This browser cannot show 3D, but the live feed still works.</p>}
    </div>
  );
}
