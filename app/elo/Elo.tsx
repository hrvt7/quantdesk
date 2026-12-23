"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INSTRUMENTS, TF_SEC, loadBars, type Bar, type TF } from "@/lib/market";
import { barOpen, marketOpen } from "@/lib/hours";
import { onTicks } from "@/lib/ticks";
import { readCandle, type Read } from "@/lib/elo/candle";
import { CODE, eur, fpx, gapOf, mkt, setGap } from "@/lib/elo/en";
import { STATE, dayRef, newsEvents, newsFor, read, showEvents, until, type Ev, type Scene } from "@/lib/elo/events";
import { rate, type Rating } from "@/lib/elo/rating";
import type { Rain } from "@/lib/elo/rain";
import { openPnl, type ShowData } from "@/lib/elo/show";
import type { Ind, TvChart } from "@/lib/elo/tvchart";
import { Side, Tape } from "./Side";

const MARKETS = [["GOLD", "Gold"], ["QQQ", "Nasdaq"], ["NVDA", "Nvidia"], ["ANT", "Anthropic"], ["BTC", "Bitcoin"], ["EURUSD", "EUR/USD"]] as const;
const TFS = [["5m", "5m"], ["15m", "15m"], ["1h", "1H"], ["4h", "4H"]] as const;
const INDS: readonly (readonly [Ind, string])[] = [["sma200", "SMA 200"], ["dc55", "Donchian Channels 55"], ["ema20", "EMA 20"], ["bb20", "Bollinger Bands 20"], ["vwap", "VWAP"], ["levels", "Key levels"], ["vol", "Volume"]], START: Ind[] = ["sma200", "dc55", "vol"];
type Key = (typeof MARKETS)[number][0];
/** Bars of a market: crypto and gold straight from the exchange, the Nasdaq fund through our own route, regular session only. */
async function barsOf(i: (typeof INSTRUMENTS)[number], tf: TF, n: number): Promise<Bar[]> {
  if (!i.stock) return loadBars(i.binance, tf, n);
  const r = await fetch(`/api/stock?symbol=${i.stock}&tf=${tf}&limit=${Math.min(1000, tf === "1d" ? n : n * 2 + 20)}`); if (!r.ok) throw new Error("stock"); const b = (await r.json()) as Bar[];
  return tf === "1d" ? b : b.filter((x) => barOpen(i.key, x.time, TF_SEC[tf])).slice(-n);
}
const load15 = (k: string) => barsOf(INSTRUMENTS.find((x) => x.key === k)!, "15m", 300);
const AIR = ["GOLD", "BTC", "GOLD", "QQQ", "GOLD", "NVDA", "GOLD", "EURUSD", "GOLD", "ANT"] as Key[], TV: Record<string, string> = { GOLD: "OANDA-XAUUSD", QQQ: "NASDAQ-QQQ", BTC: "BINANCE-BTCUSDT", NVDA: "NASDAQ-NVDA", ANT: "ANT", EURUSD: "OANDA-EURUSD" };
const saved = <T,>(k: string, ok: (v: unknown) => v is T, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) ?? "null"); return ok(v) ? v : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

export default function Elo({ air }: { air: boolean }) {
  const [key, setKey] = useState<Key>("GOLD"), [tf, setTf] = useState<TF>("15m"), [open, setOpen] = useState(air), [inds, setInds] = useState<Ind[]>(air ? [...START, "levels"] : START), [menu, setMenu] = useState(false);
  const [sc, setSc] = useState<Scene | null>(null), [cn, setCn] = useState<Read | null>(null), [rt, setRt] = useState<Rating | null>(null), [d, setD] = useState<ShowData | null>(null), [liveEv, setLiveEv] = useState<Ev[]>([]), [px, setPx] = useState<number | null>(null), [ref0, setRef0] = useState<number | null>(null), [now, setNow] = useState(0), [state, setState] = useState<"load" | "ok" | "err">("load"), [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), tv = useRef<TvChart | null>(null), rain = useRef<Rain | null>(null), bars = useRef<Bar[]>([]), side = useRef<{ b15: Bar[]; d1: Bar[] }>({ b15: [], d1: [] }), hit = useRef<Record<string, number>>({}), lastPx = useRef<number | null>(null), lv = useRef<Scene["levels"]>([]), indRef = useRef(inds), dRef = useRef(d), pulse = useRef(0);
  indRef.current = inds; dRef.current = d; const inst = INSTRUMENTS.find((x) => x.key === key)!, sec = TF_SEC[tf];

  useEffect(() => {
    if (!air) { setKey(saved("elo:m", (v): v is Key => MARKETS.some((m) => m[0] === v), "GOLD")); setTf(saved("elo:tf", (v): v is TF => TFS.some((t) => t[0] === v), "15m")); setInds(saved("elo:ind", (v): v is Ind[] => Array.isArray(v) && v.every((x) => INDS.some((i) => i[0] === x)), START)); setOpen(window.innerWidth >= 1000); }
    setNow(Date.now()); const iv = setInterval(() => setNow(Date.now()), 15000), again = air ? setTimeout(() => location.reload(), 6 * 3600e3) : null; let dead = false;   // a stream runs for days: start clean now and then
    const fonts = Promise.all(['600 16px "Geist Mono Variable"', '700 16px "Geist Variable"'].map((f) => document.fonts.load(f, "0123"))).catch(() => null);
    Promise.all([import("@/lib/elo/tvchart"), fonts]).then(([{ TvChart: C }]) => { if (dead || !box.current) return; tv.current = new C(box.current, air); setReady(true); });
    if (air || window.innerWidth >= 1000) Promise.all([import("@/lib/elo/rain"), fonts]).then(([{ Rain: R }]) => { if (dead || !cv.current) return; try { rain.current = new R(cv.current, matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { /* no WebGL: no backdrop */ } });
    return () => { dead = true; clearInterval(iv); if (again) clearTimeout(again); tv.current?.dispose(); tv.current = null; rain.current?.dispose(); rain.current = null; };
  }, [air]);

  // the stream view is laid out for 1280 x 720, or 720 x 1280 when the window is taller than wide (TikTok), and grows sharply with any larger size
  const root = useRef<HTMLDivElement>(null), [tall, setTall] = useState(false);
  useEffect(() => { if (!air) return; const f = () => { const w = document.documentElement.clientWidth, h = window.innerHeight, t = h > w, z = t ? Math.min(w / 720, h / 1280) : Math.min(w / 1280, h / 720), e = root.current; setTall(t); if (e) { e.style.setProperty("zoom", String(z)); e.style.width = `${w / z}px`; e.style.height = `${h / z}px`; } window.dispatchEvent(new Event("elo:size")); }; f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [air]);

  const compute = useCallback((k: Key, t: TF) => {
    const n = Date.now() / 1000, s = TF_SEC[t], closed = bars.current.filter((b) => b.time + s <= n && (k !== "GOLD" || marketOpen(k, b.time + s / 2))); if (closed.length < 80) return;
    const r = read(closed, s, side.current.b15, side.current.d1, k, n); lv.current = r.levels; setSc(r); setCn(readCandle(closed)); setRt(k === "ANT" ? null : rate(closed));   // facts only on Anthropic: the AI trader is made by them
    tv.current?.show(indRef.current, r.levels); tv.current?.trades(dRef.current?.trades ?? [], dRef.current?.fx ?? 1);
    const a = (m: number) => closed.slice(-m).reduce((q, x) => q + x.high - x.low, 0) / m; rain.current?.feed(k, closed[closed.length - 1].close >= (dayRef(k, side.current.b15, n) ?? 0), Math.max(0, Math.min(1, a(8) / a(60) - 0.5)));
  }, []);

  // bars: load, then ticks between two reloads
  useEffect(() => {
    if (!ready) return; let off = false; setState("load"); setSc(null); setCn(null); setRt(null); setLiveEv([]); setPx(null); bars.current = []; lastPx.current = null; hit.current = {}; if (!air) { save("elo:m", key); save("elo:tf", tf); }
    const day = inst.binance.startsWith("OKX:") ? ("1Dutc" as TF) : ("1d" as TF);
    const load = async () => {
      const [b, b15, d1] = await Promise.all([barsOf(inst, tf, 500), barsOf(inst, "15m", 300), barsOf(inst, day, 40)]); if (off) return;
      bars.current = b; side.current = { b15, d1 }; setRef0(dayRef(key, b15, Date.now() / 1000)); setPx(b[b.length - 1].close); tv.current?.set(b, key, sec, true); compute(key, tf); setState("ok");
    };
    load().catch(() => { if (!off) setState("err"); });
    const tick = (p: number) => {
      const b = bars.current; if (!b.length) return; const slot = Math.floor(Date.now() / 1000 / sec) * sec, L = b[b.length - 1]; if (slot > L.time && inst.stock) return;
      if (slot > L.time) { b.push({ time: slot, open: p, high: p, low: p, close: p, volume: 0 }); tv.current?.tick(); setTimeout(() => !off && compute(key, tf), 400); } else { L.close = p; L.high = Math.max(L.high, p); L.low = Math.min(L.low, p); tv.current?.tick(); }
      setPx(p); const was = lastPx.current; lastPx.current = p; if (was == null) return; if (p !== was && Date.now() - pulse.current > 1500) { pulse.current = Date.now(); rain.current?.pulse(); }
      for (const l of lv.current) if ((was - l.price) * (p - l.price) < 0 && Date.now() - (hit.current[l.name] ?? 0) > 15 * 60e3) { hit.current[l.name] = Date.now(); const t = Date.now() / 1000; setLiveEv((e) => [...e, { id: `live-${l.name}-${Math.round(t)}`, t, kind: "szint", side: 0, title: `Testing ${l.name}`, text: `Price reached ${fpx(key, l.price)} from ${p > l.price ? "below" : "above"}. Only a candle close beyond it confirms a break.`, price: l.price }]); }
    };
    const un = onTicks((o) => { if (o[key]) tick(o[key]); });
    const iv = setInterval(async () => {
      if (document.hidden) return; if (bars.current.length < 80) { load().catch(() => { if (!off) setState("err"); }); return; }   // the first load failed: try again
      try {
        const [n, b15] = await Promise.all([barsOf(inst, tf, 4), barsOf(inst, "15m", 100)]); if (off) return; const b = bars.current; for (const x of n) { const i = b.findIndex((q) => q.time === x.time); if (i >= 0) b[i] = x; else if (x.time > b[b.length - 1].time) b.push(x); } if (b.length > 640) b.splice(0, b.length - 560);
        side.current.b15 = [...side.current.b15.filter((x) => x.time < b15[0].time), ...b15].slice(-400); setRef0(dayRef(key, side.current.b15, Date.now() / 1000)); setPx(b[b.length - 1].close); tv.current?.set(b, key, sec, false); compute(key, tf); setState("ok");
      } catch { /* the next round tries again */ }
    }, 20000);
    return () => { off = true; un(); clearInterval(iv); };
  }, [key, tf, sec, ready, inst, air, compute]);

  // the account and its AI trader
  useEffect(() => { let off = false; const get = () => fetch("/api/elo").then((r) => (r.ok ? r.json() : null)).then((x: ShowData | null) => { if (!off && x?.trades) { setGap("GOLD", x.gap); setD(x); } }).catch(() => null); get(); const iv = setInterval(() => { if (!document.hidden) get(); }, 15000); return () => { off = true; clearInterval(iv); }; }, []);
  const known = d != null; useEffect(() => { if (known && bars.current.length) tv.current?.set(bars.current, key, sec, false); }, [known, key, sec]);   // the spot gap has arrived
  useEffect(() => { tv.current?.show(inds, lv.current); }, [inds]);
  useEffect(() => { tv.current?.trades(d?.trades ?? [], d?.fx ?? 1); }, [d]);

  // on air the markets change by themselves; one with an open trade stays longer, a new trade is shown at once
  const held = useMemo(() => (d?.trades ?? []).filter((t) => !t.closed_at), [d]), seen = useRef<Set<string> | null>(null), turn = useRef(0);
  useEffect(() => { if (!air) return; const iv = setTimeout(() => { for (let n = 0; n < AIR.length; n++) { const k = AIR[++turn.current % AIR.length]; if (k !== key && marketOpen(k, Date.now() / 1000)) { setKey(k); return; } } }, held.some((t) => t.symbol === key) ? 180e3 : key === "GOLD" ? 90e3 : 45e3); return () => clearTimeout(iv); }, [air, key, held]);
  useEffect(() => { if (!d) return; if (seen.current && air) { const n = held.find((t) => !seen.current!.has(t.id)); if (n && MARKETS.some((m) => m[0] === n.symbol)) setKey(n.symbol as Key); } seen.current = new Set(held.map((t) => t.id)); }, [d, held, air]);

  const events = useMemo(() => { if (!sc) return []; const from = Date.now() / 1000 - 2 * 86400, m = new Map([...sc.events, ...(d ? showEvents(d, key) : []), ...newsEvents(key, now || Date.now()), ...liveEv].map((e) => [e.id, e])); return [...m.values()].filter((e) => e.t > from).sort((a, b) => a.t - b.t); }, [sc, d, key, now, liveEv]);
  const news = now ? newsFor(key, now, 4) : [], shown = px != null && (key !== "GOLD" || d) ? px : null, chg = shown != null && ref0 ? ((shown - gapOf(key)) / (ref0 - gapOf(key)) - 1) * 100 : null, st = sc ? STATE[sc.regime] : null, shut = !!now && !marketOpen(key, now / 1000), last = events[events.length - 1];
  const equity = d ? d.balance + held.reduce((a, t) => a + (t.symbol === key && px != null ? openPnl(t, px, d.fx) : Number(t.upnl ?? 0)), 0) : null;
  const flip = (k: Ind) => { const n = inds.includes(k) ? inds.filter((x) => x !== k) : [...inds, k]; setInds(n); save("elo:ind", n); };
  return (
    <div className="elo" ref={root} data-tall={tall || undefined} data-open={open} data-air={air || undefined} data-r={sc?.regime}>
      <div className="air-sky" aria-hidden="true"><i /><i /></div><canvas ref={cv} className="rain" aria-hidden="true" />
      <main>
        <header className="el-head">
          {!air && <div className="el-row"><div className="glass elseg" role="group" aria-label="Market">{MARKETS.map(([k, n]) => <button key={k} aria-pressed={k === key} onClick={() => setKey(k)}>{n}</button>)}</div><div className="glass elseg sm" role="group" aria-label="Timeframe">{TFS.map(([k, n]) => <button key={k} aria-pressed={k === tf} onClick={() => setTf(k)}>{n}</button>)}</div></div>}
          <div className="el-px"><h1><span>{mkt(key)}</span>{shown != null ? fpx(key, shown) : "…"}</h1>{chg != null && <em className={chg >= 0 ? "up" : "dn"}>{chg >= 0 ? "+" : "−"}{Math.abs(chg).toFixed(2)}% today</em>}
            <p className="el-state" data-r={sc?.regime}><i aria-hidden="true" />{shut ? "Market closed" : st ? st.title : state === "err" ? "Prices unavailable" : "Reading the market…"}</p>
            {news[0] && <p className="el-news" data-high={news[0].high && news[0].at - now < 24 * 3600e3}><b>{news[0].name}</b> {until(news[0].at - now)}</p>}</div>
        </header>
        <div className="tv" role="img" aria-label={`Live ${tf} candlestick chart: ${mkt(key)}. The live feed describes it in text.`}>
          <div className="tv-top"><p><b>{CODE[key]}</b> {TFS.find((t) => t[0] === tf)![1]}<span>{INDS.filter((i) => inds.includes(i[0]) && i[0] !== "vol").map((i) => i[1]).join(", ")}</span></p>
            {!air && <div className="tv-menu"><button aria-expanded={menu} onClick={() => setMenu(!menu)}>Indicators</button><button onClick={() => tv.current?.live()}>Live</button><a className="wide" href="/elo?adas" target="_blank">Stream view</a><a href={`https://www.tradingview.com/symbols/${TV[key]}/`} target="_blank" rel="noopener nofollow">TradingView</a>{menu && <ul>{INDS.map(([k, n]) => <li key={k}><label><input type="checkbox" checked={inds.includes(k)} onChange={() => flip(k)} />{n}</label></li>)}</ul>}</div>}</div>
          <div className="tv-box" ref={box} />
        </div>
        {air && <Tape market={key} names={MARKETS} load={load15} />}
      </main>
      <aside aria-label="Account and live feed">
        {!air && <button className="el-pill" aria-expanded={open} onClick={() => setOpen(!open)}><b>{equity != null ? eur(equity) : "Account"}</b><span>{open ? "Close" : last ? last.title : "Live feed"}</span><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d={open ? "M5 8l5 5 5-5" : "M5 12l5-5 5 5"} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
        <div className="cards"><Side air={air} d={d} equity={equity} px={shown} market={key} now={now} read={cn} rating={rt} sec={sec} levels={sc?.levels ?? []} news={news} events={events} pick={(e) => { tv.current?.focus(e.t); if (window.innerWidth < 1000) setOpen(false); }} go={(k) => MARKETS.some((m) => m[0] === k) && setKey(k as Key)} />
          <p className="el-foot">{air && <time>{now ? new Date(now).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }) : ""}</time>}Virtual money, live prices. Not investment advice.</p></div>
      </aside>
    </div>
  );
}
