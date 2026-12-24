"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHART_INSTRUMENTS, TF_SEC, loadBars, type Bar, type TF } from "@/lib/market";
import { barOpen, marketOpen } from "@/lib/hours";
import { keepAwake, onTicks } from "@/lib/ticks";
import { readCandle, type Read } from "@/lib/elo/candle";
import { CODE, eur, fpx, gapOf, mkt, setGap } from "@/lib/elo/en";
import { STATE, dayRef, newsEvents, newsFor, read, showEvents, until, type Ev, type Scene } from "@/lib/elo/events";
import { rate, type Rating } from "@/lib/elo/rating";
import { GOLD4, onShow, shot, type Cell } from "@/lib/elo/plan";
import { COLOR, valsOf, type Vals } from "@/lib/elo/tour";
import type { Lines } from "@/lib/elo/talk";
import type { Stars } from "@/lib/elo/stars";
import { openPnl, type ShowData } from "@/lib/elo/show";
import type { Ind, TvChart } from "@/lib/elo/tvchart";
import type { NextView } from "@/lib/elo/near";
import { Alert, popClose, popNews, popOpen, popsOf, type Pop } from "./Alert";
import { Bubbles } from "./Bubbles";
import { nearest } from "@/lib/elo/near";
import { Day, DayLine, useDay } from "./Day";
import Grid from "./Grid";
import { Replay, useReplay } from "./Replay";
import { Badge, Side, Tape } from "./Side";

const MARKETS = [["GOLD", "Gold"], ["BTC", "Bitcoin"]] as const;
const TFS = [["5m", "5m"], ["15m", "15m"], ["1h", "1H"], ["4h", "4H"]] as const;
const INDS: readonly (readonly [Ind, string])[] = [["sma200", "SMA 200"], ["dc55", "Donchian Channels 55"], ["ema20", "EMA 20"], ["bb20", "Bollinger Bands 20"], ["vwap", "VWAP"], ["levels", "Key levels"], ["vol", "Volume"]], START: Ind[] = ["sma200", "dc55", "vol"];
type Key = (typeof MARKETS)[number][0];
/** Bars of a market: crypto and gold straight from the exchange, the Nasdaq fund through our own route, regular session only. */
async function barsOf(i: (typeof CHART_INSTRUMENTS)[number], tf: TF, n: number): Promise<Bar[]> {
  if (!i.stock) return loadBars(i.binance, tf, n);
  const r = await fetch(`/api/stock?symbol=${i.stock}&tf=${tf}&limit=${Math.min(1000, tf === "1d" ? n : n * 2 + 20)}`); if (!r.ok) throw new Error("stock"); const b = (await r.json()) as Bar[];
  return tf === "1d" ? b : b.filter((x) => barOpen(i.key, x.time, TF_SEC[tf])).slice(-n);
}
const load15 = (k: string) => barsOf(CHART_INSTRUMENTS.find((x) => x.key === k)!, "15m", 300);
const loadAny = (k: string, tf: TF, n: number) => barsOf(CHART_INSTRUMENTS.find((x) => x.key === k)!, tf, n);
const TV: Record<string, string> = { GOLD: "OANDA-XAUUSD", BTC: "BINANCE-BTCUSDT", };
const saved = <T,>(k: string, ok: (v: unknown) => v is T, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) ?? "null"); return ok(v) ? v : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

/** Close of the last finished 15-minute candle. */
const c15Of = (b: Bar[], now: number) => { for (let i = b.length - 1; i >= 0; i--) if (b[i].time + 900 <= now / 1000) return b[i].close; return null; };

export default function Elo({ air, test, hang, acc = "elo" }: { acc?: string; air: boolean; test: boolean; hang: boolean }) {
  const [key, setKey] = useState<Key>("GOLD"), [tf, setTf] = useState<TF>("15m"), [open, setOpen] = useState(air), [inds, setInds] = useState<Ind[]>(air ? ["levels", "vol"] : START), [menu, setMenu] = useState(false);
  const [sc, setSc] = useState<Scene | null>(null), [cn, setCn] = useState<Read | null>(null), [rt, setRt] = useState<Rating | null>(null), [d, setD] = useState<ShowData | null>(null), [liveEv, setLiveEv] = useState<Ev[]>([]), [px, setPx] = useState<number | null>(null), [ref0, setRef0] = useState<number | null>(null), [now, setNow] = useState(0), [state, setState] = useState<"load" | "ok" | "err">("load"), [ready, setReady] = useState(false);
  const [grid, setGrid] = useState<Cell[] | null>(null), [step, setStep] = useState(0), [pin, setPin] = useState(0), [pops, setPops] = useState<Pop[]>([]), [ln, setLn] = useState<Lines | null>(null), [vals, setVals] = useState<Vals | null>(null), busy = useRef(0), good = useRef({ px: 0, acc: 0 }), [cut, setCut] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), tv = useRef<TvChart | null>(null), sky = useRef<Stars | null>(null), bars = useRef<Bar[]>([]), side = useRef<{ b15: Bar[]; d1: Bar[] }>({ b15: [], d1: [] }), hit = useRef<Record<string, number>>({}), lastPx = useRef<number | null>(null), lv = useRef<Scene["levels"]>([]), indRef = useRef(inds), dRef = useRef(d);
  indRef.current = inds; dRef.current = d; const inst = CHART_INSTRUMENTS.find((x) => x.key === key)!, sec = TF_SEC[tf];

  useEffect(() => {
    if (!air) { setKey(saved("elo:m", (v): v is Key => MARKETS.some((m) => m[0] === v), "GOLD")); setTf(saved("elo:tf", (v): v is TF => TFS.some((t) => t[0] === v), "15m")); setInds(saved("elo:ind", (v): v is Ind[] => Array.isArray(v) && v.every((x) => INDS.some((i) => i[0] === x)), START)); setOpen(window.innerWidth >= 1000); }
    setNow(Date.now()); const iv = setInterval(() => setNow(Date.now()), 15000), again = air ? setTimeout(() => { if (!document.querySelector(".c-ai") || document.querySelector(".vo:not(:disabled)")) location.reload(); }, 6 * 3600e3) : null; let dead = false;   // start clean now and then, but not while the voice is on: it may need a click to start again
    const fonts = Promise.all(['600 16px "Geist Mono Variable"', '700 16px "Geist Variable"'].map((f) => document.fonts.load(f, "0123"))).catch(() => null);
    Promise.all([import("@/lib/elo/tvchart"), fonts]).then(([{ TvChart: C }]) => { if (dead || !box.current) return; tv.current = new C(box.current, air && window.innerHeight > window.innerWidth); tv.current.auto = air; setReady(true); });
    if (air || window.innerWidth >= 1000) Promise.all([import("@/lib/elo/stars"), fonts]).then(([{ Stars: R }]) => { if (dead || !cv.current) return; try { sky.current = new R(cv.current, matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { /* no canvas: no backdrop */ } });
    return () => { dead = true; clearInterval(iv); if (again) clearTimeout(again); tv.current?.dispose(); tv.current = null; sky.current?.dispose(); sky.current = null; };
  }, [air]);

  // the stream view is the page as it looks on a 1470 x 827 laptop, or 720 x 1280 when the window is taller than wide (TikTok), and grows sharply with any larger size
  const root = useRef<HTMLDivElement>(null), [tall, setTall] = useState(false);
  useEffect(() => { if (!air) return; const f = () => { const w = document.documentElement.clientWidth, h = window.innerHeight, t = h > w, z = t ? Math.min(w / 720, h / 1280) : Math.min(w / 1470, h / 827), e = root.current; setTall(t); if (e) { e.style.setProperty("zoom", String(z)); e.style.width = `${w / z}px`; e.style.height = `${h / z}px`; } window.dispatchEvent(new Event("elo:size")); }; f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [air]);

  const compute = useCallback((k: Key, t: TF) => {
    const n = Date.now() / 1000, s = TF_SEC[t], closed = bars.current.filter((b) => b.time + s <= n && (k !== "GOLD" || marketOpen(k, b.time + s / 2))); if (closed.length < 80) return;
    const r = read(closed, s, side.current.b15, side.current.d1, k, n); lv.current = r.levels; setSc(r); setCn(readCandle(closed)); setVals(valsOf(bars.current, closed)); { const w = closed.slice(-55), a = closed.slice(-200); setLn({ hi: Math.max(...w.map((b) => b.high)), lo: Math.min(...w.map((b) => b.low)), sma: a.length === 200 ? a.reduce((q, b) => q + b.close, 0) / 200 : null }); } setRt(rate(closed));
    tv.current?.show(indRef.current, r.levels); tv.current?.trades(dRef.current?.trades ?? [], dRef.current?.fx ?? 1);
  }, []);

  // bars: load, then ticks between two reloads
  useEffect(() => {
    if (!ready) return; let off = false; setState("load"); setSc(null); setLn(null); setVals(null); setCn(null); setRt(null); setLiveEv([]); setPx(null); bars.current = []; lastPx.current = null; hit.current = {}; if (!air) { save("elo:m", key); save("elo:tf", tf); }
    const day = inst.binance.startsWith("OKX:") ? ("1Dutc" as TF) : ("1d" as TF);
    const load = async () => {
      const [b, b15, d1] = await Promise.all([barsOf(inst, tf, 500), barsOf(inst, "15m", 300), barsOf(inst, day, 40)]); if (off) return;
      bars.current = b; side.current = { b15, d1 }; setRef0(dayRef(key, b15, Date.now() / 1000)); setPx(b[b.length - 1].close); tv.current?.set(b, key, sec, true); compute(key, tf); setState("ok"); good.current.px = Date.now();
    };
    load().catch(() => { if (!off) setState("err"); });
    const tick = (p: number) => {
      const b = bars.current; if (!b.length) return; const slot = Math.floor(Date.now() / 1000 / sec) * sec, L = b[b.length - 1]; if (slot > L.time && inst.stock) return;
      if (slot > L.time) { b.push({ time: slot, open: p, high: p, low: p, close: p, volume: 0 }); tv.current?.tick(); setTimeout(() => !off && compute(key, tf), 400); } else { L.close = p; L.high = Math.max(L.high, p); L.low = Math.min(L.low, p); tv.current?.tick(); }
      good.current.px = Date.now(); setPx(p); const was = lastPx.current; lastPx.current = p; if (was == null) return;
      for (const l of lv.current) if ((was - l.price) * (p - l.price) < 0 && Date.now() - (hit.current[l.name] ?? 0) > 15 * 60e3) { hit.current[l.name] = Date.now(); const t = Date.now() / 1000; setLiveEv((e) => [...e, { id: `live-${l.name}-${Math.round(t)}`, t, kind: "szint", side: 0, title: `Testing ${l.name}`, text: `Price reached ${fpx(key, l.price)} from ${p > l.price ? "below" : "above"}. Only a candle close beyond it confirms a break.`, price: l.price }]); }
    };
    const un = onTicks((o) => { if (o[key]) tick(o[key]); });
    const iv = setInterval(async () => {
      if (document.hidden && !air) return; if (bars.current.length < 80) { load().catch(() => { if (!off) setState("err"); }); return; }   // the first load failed: try again
      try {
        const [n, b15] = await Promise.all([barsOf(inst, tf, 4), barsOf(inst, "15m", 100)]); if (off) return; const b = bars.current; for (const x of n) { const i = b.findIndex((q) => q.time === x.time); if (i >= 0) b[i] = x; else if (x.time > b[b.length - 1].time) b.push(x); } if (b.length > 640) b.splice(0, b.length - 560);
        side.current.b15 = [...side.current.b15.filter((x) => x.time < b15[0].time), ...b15].slice(-400); setRef0(dayRef(key, side.current.b15, Date.now() / 1000)); setPx(b[b.length - 1].close); tv.current?.set(b, key, sec, false); compute(key, tf); setState("ok"); good.current.px = Date.now();
      } catch { /* the next round tries again */ }
    }, 20000);
    return () => { off = true; un(); clearInterval(iv); };
  }, [key, tf, sec, ready, inst, air, compute]);

  // the account and its AI trader
  useEffect(() => { let off = false; const get = () => fetch(`/api/elo?acc=${acc}`).then((r) => (r.ok ? r.json() : null)).then((x: ShowData | null) => { if (!off && x?.trades) { setGap("GOLD", x.gap); setD(x); good.current.acc = Date.now(); } }).catch(() => null); get(); const iv = setInterval(() => { if (!document.hidden || air) get(); }, 15000); return () => { off = true; clearInterval(iv); }; }, [air, acc]);
  const [next, setNext] = useState<Record<string, NextView> | null>(null); useEffect(() => { let off = false; const get = () => fetch(`/api/elo/next?acc=${acc}`).then((r) => (r.ok ? r.json() : null)).then((x) => { if (!off) setNext(x); }).catch(() => null); get(); const iv = setInterval(() => { if (!document.hidden || air) get(); }, 20000); return () => { off = true; clearInterval(iv); }; }, [air, acc]);
  const dv = useDay(air), [said, setSaid] = useState<string | null>(null); const known = d != null; useEffect(() => { if (known && bars.current.length) tv.current?.set(bars.current, key, sec, false); }, [known, key, sec]);   // the spot gap has arrived
  useEffect(() => { tv.current?.show(inds, lv.current); }, [inds]);
  useEffect(() => { const n = next?.[key], x = n ? nearest(n.list) : null; tv.current?.wait([x?.up, x?.dn].flatMap((q) => (q ? [{ side: q.side, price: q.price }] : []))); }, [next, key, ready]);
  useEffect(() => { tv.current?.trades(d?.trades ?? [], d?.fx ?? 1); }, [d]);

  const [turn, setTurn] = useState(0), [film, setFilm] = useState<number | null>(null), filmOn = useRef(false), rp = useReplay(d, air, turn);
  const play = useCallback((id: string | null, ms: number, ind?: Ind) => { if (ind) setInds(ind === "vol" ? ["vol"] : [ind, "vol"]); const c = id?.startsWith("candle-"); busy.current = ind || c ? Date.now() + ms : 0; tv.current?.point(c ? Number(id!.split("-")[3]) : null, ind ?? null); const on = !!id?.startsWith("replay-"); if (filmOn.current && !on) setTurn((x) => x + 1); filmOn.current = on; setFilm(on ? ms : null); }, []);
  const held = useMemo(() => (d?.trades ?? []).filter((t) => !t.closed_at), [d]), news = now ? newsFor(key, now, 4) : [], pop = pops[0];
  // on air the picture changes by itself; an alert takes over and its market then stays for five minutes
  useEffect(() => {
    if (!air || pop) return; let iv: ReturnType<typeof setTimeout>; const go = () => { const w = busy.current - Date.now(); if (w > 0) { iv = setTimeout(go, w + 400); return; }   /* a line or a candle is being explained: the picture stays */ const c = shot(step + 1, Date.now() / 1000).cells; if (c.length > 1) { const m = c.find((x) => marketOpen(x.k, Date.now() / 1000)) ?? c[0]; setGrid(c); setKey(m.k as Key); setTf("15m"); } else { setGrid(null); setKey(c[0].k as Key); setTf(c[0].tf); } setPin(0); setStep(step + 1); }; iv = setTimeout(go, test ? 14e3 : pin ? 300e3 : shot(step, Date.now() / 1000).ms); return () => clearTimeout(iv);
  }, [air, test, step, pin, pop]);
  // on air: keep the computer awake, start with a market that is open, and say so when prices stop coming; after five minutes load the page anew, but only if our server answers
  useEffect(() => {
    if (!air) return; keepAwake(); if (!marketOpen("GOLD", Date.now() / 1000)) { setKey("BTC"); setStep(0); }
    type Lock = { released: boolean }; let lock: Lock | null = null; const born = Date.now(), wl = (navigator as { wakeLock?: { request: (t: string) => Promise<Lock> } }).wakeLock, hold = () => { if (wl && (!lock || lock.released) && !document.hidden) wl.request("screen").then((l) => { lock = l; }, () => null); }; hold();
    const iv = setInterval(() => { hold(); const g = good.current, t = Math.min(g.px || born, g.acc || born), old = Date.now() - t; setCut(old > 75e3 ? t : null); if (old > 300e3 && Date.now() - born > 300e3) fetch("/api/elo", { cache: "no-store" }).then((r) => { if (r.ok) location.reload(); }).catch(() => null); }, 5000); return () => clearInterval(iv);
  }, [air]);
  const seen = useRef<Set<string> | null>(null), push = useCallback((x: Pop[]) => { if (x.length) setPops((q) => [...q, ...x]); }, []);
  useEffect(() => { if (!d || !air) return; const first = !seen.current; seen.current ??= new Set(); push(popsOf(d, seen.current, first)); }, [d, air, push]);
  useEffect(() => { if (!air || !seen.current) return; const n = news.find((x) => x.high && x.at > now && x.at - now < 5 * 60e3 && !seen.current!.has(x.key)); if (n) { seen.current.add(n.key); push([popNews(n, key)]); } }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!pop) return; if (MARKETS.some((m) => m[0] === pop.symbol)) { setGrid(null); setKey(pop.symbol as Key); setTf(TFS.some((t) => t[0] === pop.tf) ? (pop.tf as TF) : "15m"); setPin(Date.now()); }
    const iv = setTimeout(() => setPops((q) => q.slice(1)), test ? 9e3 : 15e3); return () => clearTimeout(iv);
  }, [pop?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const priced = px != null && d != null && key === "GOLD", shownTest = useRef(false); useEffect(() => {
    if (!air || !test || !priced || shownTest.current) return; shownTest.current = true; const fx = d!.fx, g = Math.round(px!), t = { id: "example", strategy: "day_range", symbol: "GOLD", timeframe: "15m", side: "buy" as const, qty: 107, entry: g, stop: g - 10, target: g + 20, opened_at: "", closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: null };
    setTimeout(() => push([popOpen(t, fx, true)]), 32e3); setTimeout(() => push([popClose({ ...t, pnl: 1986, exit_reason: "cél" }, true)]), 62e3);
  }, [air, test, priced]); // eslint-disable-line react-hooks/exhaustive-deps

  const events = useMemo(() => { if (!sc) return []; const from = Date.now() / 1000 - 2 * 86400, m = new Map([...sc.events, ...(d ? showEvents(d, key) : []), ...newsEvents(key, now || Date.now()), ...liveEv].map((e) => [e.id, e])); return [...m.values()].filter((e) => e.t > from).sort((a, b) => a.t - b.t); }, [sc, d, key, now, liveEv]);
  const shown = px != null && (key !== "GOLD" || d) ? px : null, chg = shown != null && ref0 ? ((shown - gapOf(key)) / (ref0 - gapOf(key)) - 1) * 100 : null, st = sc ? STATE[sc.regime] : null, shut = !!now && !marketOpen(key, now / 1000), last = events[events.length - 1];
  const yOf = useCallback((p: number) => tv.current?.yOf(p) ?? null, []);
  const equity = d ? d.balance + held.reduce((a, t) => a + (t.symbol === key && px != null ? openPnl(t, px, d.fx) : Number(t.upnl ?? 0)), 0) : null;
  const showBtc = !!now && onShow(now / 1000).includes("BTC"), names = useMemo(() => MARKETS.filter((m) => m[0] !== "BTC" || showBtc), [showBtc]);
  useEffect(() => { if (!air && now && key === "BTC" && !showBtc) setKey("GOLD"); }, [air, now, key, showBtc]);
  const flip = (k: Ind) => { const n = inds.includes(k) ? inds.filter((x) => x !== k) : [...inds, k]; setInds(n); save("elo:ind", n); };
  return (
    <div className="elo" ref={root} data-tall={tall || undefined} data-open={open} data-air={(air && tall) || undefined} data-wide={(air && !tall) || undefined} data-r={sc?.regime} data-cut={cut != null || undefined}>
      <canvas ref={cv} className="stars" aria-hidden="true" />
      <main>
        <header className="el-head">
          {!(air && tall) && names.length > 1 && <div className="nav" role="group" aria-label="Market">{names.map(([k, n]) => <button key={k} aria-pressed={k === key} onClick={() => setKey(k)}><Badge k={k} />{n}</button>)}</div>}
          <div className="el-px"><h1><Badge k={key} /><span>{mkt(key)}</span>{shown != null ? fpx(key, shown) : "…"}</h1>{chg != null && <em className={chg >= 0 ? "up" : "dn"}>{chg >= 0 ? "+" : "−"}{Math.abs(chg).toFixed(2)}% today</em>}
            <p className="el-state" data-r={sc?.regime}><i aria-hidden="true" />{shut ? "Market closed" : st ? st.title : state === "err" ? "Prices unavailable" : "Reading the market…"}</p>
            {news[0] && <p className="el-news" data-high={news[0].high && news[0].at - now < 24 * 3600e3}><b>{news[0].name}</b> {until(news[0].at - now)}</p>}</div>
        </header>
        {air && dv && key === "GOLD" && !!now && <DayLine v={dv} now={now} say={said === "day"} />}
        <div className="tv" role="img" aria-label={`Live ${tf} candlestick chart: ${mkt(key)}. The live feed describes it in text.`}>
          <div className="tv-top"><p><b>{CODE[key]}</b>{air && !tall ? <span className="tfp"><b>{TFS.find((t) => t[0] === tf)![1]}</b></span> : air ? <i className="tfs">{TFS.map(([k, n]) => <i key={k} data-on={k === tf}>{n}</i>)}</i> : <span className="tfp"><select aria-label="Timeframe" value={tf} onChange={(e) => setTf(e.target.value as TF)}>{TFS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></span>}{air ? INDS.filter((i) => inds.includes(i[0]) && (i[0] !== "vol" || inds.length === 1)).map((i) => <span key={i[0]} className="lg" style={{ color: COLOR[i[0]] }}><i aria-hidden="true" data-dash={i[0] === "levels" || undefined} />{i[1]}</span>) : <span>{INDS.filter((i) => inds.includes(i[0]) && i[0] !== "vol").map((i) => i[1]).join(", ")}</span>}</p>
            {!air && <div className="tv-menu"><button aria-expanded={menu} onClick={() => setMenu(!menu)}>Indicators</button><button onClick={() => tv.current?.live()}>Live</button><button className="wide" onClick={() => setGrid(GOLD4)}>4 timeframes</button><a className="wide" href={acc === "elo" ? "/elo?adas" : "/ai?adas"} target="_blank">Stream view</a><a className="wide" href={`https://www.tradingview.com/symbols/${TV[key]}/`} target="_blank" rel="noopener nofollow">TradingView</a>{menu && <ul>{INDS.map(([k, n]) => <li key={k}><label><input type="checkbox" checked={inds.includes(k)} onChange={() => flip(k)} />{n}</label></li>)}</ul>}</div>}</div>
          <div className="tv-wrap"><div className="tv-box" ref={box} />{air && key === "BTC" && !grid && <Bubbles yOf={yOf} />}</div>
          {grid && <div className="tv-grid">{!air && <p><b>Gold on four timeframes</b><button onClick={() => setGrid(null)}>Back to one chart</button></p>}<Grid cells={grid} d={d} load={loadAny} open={air ? undefined : (c) => { setKey(c.k as Key); setTf(c.tf); setGrid(null); }} /></div>}
          {film != null && rp && !pop && !held.length && <Replay r={rp} ms={film} fx={d?.fx ?? 1} tall={tall} />}
          {pop && <Alert p={pop} />}
          {cut != null && !pop && <p className="cut" role="status"><i aria-hidden="true" />Reconnecting. Last data at {new Date(cut).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" })}</p>}
        </div>
        {!air && dv && key === "GOLD" && !!now && <Day v={dv} d={d} now={now} px={px} say={said === "day"} />}
        {air && tall && names.length > 1 && <Tape market={key} names={names} load={load15} />}
      </main>
      <aside aria-label="Account and live feed">
        {!air && <button className="el-pill" aria-expanded={open} onClick={() => setOpen(!open)}><b>{equity != null ? eur(equity) : "Account"}</b><span>{open ? "Close" : last ? last.title : "Live feed"}</span><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d={open ? "M5 8l5 5 5-5" : "M5 12l5-5 5 5"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
        <div className="cards"><Side air={air} wide={!tall} d={d} equity={equity} px={shown} market={key} now={now} read={cn} rating={rt} sec={sec} shut={shut} hang={hang} say={setSaid} play={play} seen={{ replay: rp, key, tf, grid, px: shown, chg, shut, regime: sc?.regime ?? null, read: cn, levels: sc?.levels ?? [], lines: ln, vals, rating: rt, news, now: now || 0, d, equity, pop: pop ?? null, next, day: dv, c15: c15Of(side.current.b15, now) }} levels={sc?.levels ?? []} news={news} events={events} pick={(e) => { tv.current?.focus(e.t); if (window.innerWidth < 1000) setOpen(false); }} go={(k) => MARKETS.some((m) => m[0] === k) && setKey(k as Key)} />
          <p className="el-foot">{air && <time>{now ? new Date(now).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }) : ""}</time>}{air ? "AI voice, virtual money. Not investment advice." : "Virtual money, live prices. Not investment advice."}</p></div>
      </aside>
    </div>
  );
}
