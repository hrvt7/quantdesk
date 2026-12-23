"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createChart, CrosshairMode, LineStyle, PriceScaleMode, type IChartApi, type ISeriesApi, type IPriceLine, type UTCTimestamp, type SeriesMarker, type Time } from "lightweight-charts";
import { CHART_INSTRUMENTS as INSTRUMENTS, RANGES, TF_SEC, TIMEFRAMES, loadInst, streamInst, type Bar, type TF } from "@/lib/market";
import { detect, ibsSignals, sma } from "@/lib/patterns";
import { bollinger, emaLine, heikinAshi, macd, rsi, vwap } from "@/lib/indicators";
import { absorptionSignals, deltaSeries, volumeProfile } from "@/lib/orderflow";
import { SCALPS, prepare, signal, type ScalpKey } from "@/lib/scalp";
import { weeklyZones, type Zone } from "@/lib/zones";
import { supabase, type Alert, type PaperTrade, type Signal } from "@/lib/supabase";
import { tradeLimit } from "@/lib/hours";
import { freshTick, onTicks } from "@/lib/ticks";

export type WinCfg = { instrument: string; tf: TF };
export type AgentLine = { kind: "line"; t1: number; p1: number; t2: number; p2: number; label: string; color?: string };
export type AgentLevel = { kind: "level"; price: number; label: string; color?: string };
export type AgentDrawing = AgentLine | AgentLevel;
export type Overlays = { patterns: boolean; sma: boolean; ibs: boolean; ind: boolean; sig: boolean; of: boolean; ema: boolean; bb: boolean; vwap: boolean; vol: boolean; liq?: boolean; wz?: boolean; trades?: boolean };
type CType = "candle" | "ha" | "line";
export type LabTrade = { id: string; strategy: string; symbol: string; timeframe: string; side: string; entry: number; stop: number; target: number;
  opened_at: string; closed_at: string | null; exit: number | null; pnl: number | null; r: number | null; status: string;
  targets?: number[] | null; tp_hit?: number | null; init_stop?: number | null; max_bars?: number | null; entry_bar?: number | null; exit_reason?: string | null };
const LAB_SHORT: Record<string, string> = { confluence: "Közös döntés", early_range: "Korai sáv", ema_cross: "EMA×", vwap_revert: "VWAP", rsi2: "RSI2", bb_fade: "BB", momentum: "Δ", donchian: "20k", fib_pullback: "Fib", ema_pullback: "EMA20", turtle55: "55k", macd_cross: "MACD", inside_bar: "IB", double_top: "2×", fvg: "FVG", rsi_div: "DIV", pd_sweep: "PDS", asian_sweep: "ÁZS", orb: "ORB", squeeze: "SQZ", macd_div: "MDIV", flag: "ZÁSZ", head_shoulders: "FV", day_range: "NAP", ai_demo: "AI", orderflow: "OF", szerkezet: "SZK", funding: "FR", toptrader: "TT", liq_cascade: "LIQ", oi_follow: "OI↓", oi_capit: "OIk", crowd_long: "TÖM" };
type UserDrawing = { id: number; kind: "level"; price: number } | { id: number; kind: "line"; t1: number; p1: number; t2: number; p2: number };
type Tool = "none" | "level" | "trend" | "alert";
const SPEEDS = [{ k: "1×", ms: 900 }, { k: "2×", ms: 450 }, { k: "5×", ms: 160 }];
const loadUser = (key: string): UserDrawing[] => { try { return JSON.parse(localStorage.getItem(`qd:draw:${key}`) || "[]"); } catch { return []; } };
const saveUser = (key: string, d: UserDrawing[]) => { try { localStorage.setItem(`qd:draw:${key}`, JSON.stringify(d)); } catch { /* storage unavailable */ } };

const COLORS: Record<string, string> = { gold: "#e9b44c", green: "#3ddc97", red: "#ff5e57", blue: "#5ab0ff", white: "#e8eef4" };

const fmtN = (x: number, d: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtVol = (v: number) => (Math.abs(v) >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : v.toFixed(v < 10 ? 2 : 0));
/** true on phone-sized screens; the chart gets its own layout there */
function usePhone() {
  const [m, set] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width:860px)").matches);
  useEffect(() => { const q = window.matchMedia("(max-width:860px)"); const f = () => set(q.matches); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  return m;
}
type Pos = { id: string; who: string; buy: boolean; entry: number; stop: number; init: number; targets: number[]; hit: number };
const INDS: { k: keyof Overlays; label: string; note: string }[] = [
  { k: "vol", label: "Volumen", note: "forgalom a grafikon alján" },
  { k: "sma", label: "SMA 200", note: "hosszú távú trend" },
  { k: "ema", label: "EMA 20 · 50", note: "rövid és közép trend" },
  { k: "bb", label: "Bollinger 20,2", note: "volatilitás-sáv" },
  { k: "vwap", label: "VWAP (napi)", note: "volumennel súlyozott átlagár" },
  { k: "ind", label: "RSI · MACD", note: "lendület panelek" },
  { k: "of", label: "Orderflow", note: "volume profile, delta, abszorpció" },
  { k: "liq", label: "Likvidációk", note: "kényszerzárt long / short pozíciók (OKX)" },
  { k: "wz", label: "Heti zónák", note: "heti kereslet / kínálat, még érintetlen" },
  { k: "patterns", label: "Minták", note: "trendvonal, CHoCH, BOS, háromszög" },
  { k: "ibs", label: "IBS (napi)", note: "csak napi gyertyán" },
  { k: "sig", label: "Jelzésvonalak", note: "a jelfigyelő nyitott jelei" },
  { k: "trades", label: "Kötések nyomai", note: "belépők és lezárt eredmények" },
];

export default function Chart({ idx, cfg, onCfg, overlays, setOverlays, drawings, signals, paper = [], lab = [], labName = "", alerts = [], onContext, compact }: {
  idx: number; cfg: WinCfg; onCfg: (c: WinCfg) => void; overlays: Overlays; setOverlays?: (f: (o: Overlays) => Overlays) => void; drawings: AgentDrawing[];
  signals: Signal[]; paper?: PaperTrade[]; lab?: LabTrade[]; labName?: string; alerts?: Alert[]; onContext: (idx: number, ctx: unknown) => void; compact?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candle = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const extra = useRef<ISeriesApi<"Line" | "Histogram">[]>([]);
  const plines = useRef<IPriceLine[]>([]);
  const rsiBox = useRef<HTMLDivElement>(null), macdBox = useRef<HTMLDivElement>(null), dBox = useRef<HTMLDivElement>(null);
  const vpCanvas = useRef<HTMLCanvasElement>(null);
  const dChart = useRef<IChartApi | null>(null);
  const dS = useRef<{ h: ISeriesApi<"Histogram">; c: ISeriesApi<"Line"> } | null>(null);
  const lBox = useRef<HTMLDivElement>(null), lChart = useRef<IChartApi | null>(null);
  const lS = useRef<{ l: ISeriesApi<"Histogram">; s: ISeriesApi<"Histogram"> } | null>(null);
  const [liqHover, setLiqHover] = useState<{ l: number; s: number } | null>(null);
  const liqMap = useRef<Map<number, { l: number; s: number }>>(new Map());
  const drawVP = useRef<() => void>(() => {});
  const rsiChart = useRef<IChartApi | null>(null), macdChart = useRef<IChartApi | null>(null);
  const rsiS = useRef<ISeriesApi<"Line"> | null>(null);
  const macdS = useRef<{ h: ISeriesApi<"Histogram">; l: ISeriesApi<"Line">; s: ISeriesApi<"Line"> } | null>(null);
  const pendingRange = useRef<number | null>(null);
  const mob = usePhone();
  const [big, setBig] = useState(false);            // phone full screen (iPhone Safari has no element fullscreen)
  const [selPos, setSelPos] = useState<string | null>(null);
  const lvRef = useRef<number[]>([]);               // levels of the shown position, kept inside the visible price range
  const winRef = useRef<HTMLDivElement>(null);
  const lineS = useRef<ISeriesApi<"Line"> | null>(null);
  const volS = useRef<ISeriesApi<"Histogram"> | null>(null);
  const shownLen = useRef(0);
  const [ctype, setCtype] = useState<CType>("candle");
  const [logScale, setLogScale] = useState(false);
  const [menu, setMenu] = useState<null | "sym" | "ind">(null);
  const [hover, setHover] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const viewRef = useRef<Bar[]>([]);
  const [range, setRange] = useState<string | null>(null);
  const [bars, setBars] = useState<Bar[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const inst = INSTRUMENTS.find((i) => i.key === cfg.instrument) ?? INSTRUMENTS[0];
  // replay: number of visible bars (null = live)
  const [rp, setRp] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0);
  const rpRef = useRef<number | null>(null); rpRef.current = rp;
  // user drawing tools
  const [tool, setTool] = useState<Tool>("none");
  const toolRef = useRef<Tool>("none"); toolRef.current = tool;
  const pend = useRef<{ t: number; p: number } | null>(null);
  const [user, setUser] = useState<UserDrawing[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const instRef = useRef(inst); instRef.current = inst;
  const barsRef = useRef<Bar[]>([]);
  useEffect(() => { setUser(loadUser(inst.key)); pend.current = null; }, [inst.key]);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast((t) => (t === m ? null : t)), 3500); };

  // chart instance
  useEffect(() => {
    if (!box.current) return;
    const base = {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: "#7f8c98", fontFamily: "IBM Plex Mono, ui-monospace, monospace", fontSize: 11 },
      ...(mob ? { handleScroll: { vertTouchDrag: false } } : {}),   // a vertical swipe scrolls the page, not the price axis
      grid: { vertLines: { color: mob ? "transparent" : "rgba(39,50,61,.35)" }, horzLines: { color: "rgba(39,50,61,.35)" } },
      rightPriceScale: { borderColor: "#1c252e", minimumWidth: mob ? 58 : 78, ...(mob ? { borderVisible: false } : {}) }, timeScale: { borderColor: "#1c252e", ...(mob ? { barSpacing: 4.4, rightOffset: 4 } : {}), timeVisible: true, secondsVisible: false },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "#4b5763", labelBackgroundColor: "#141b22" }, horzLine: { color: "#4b5763", labelBackgroundColor: "#141b22" } },
    };
    const ch = createChart(box.current, base);
    // indicator panes: own price scale, x-axis follows the main chart
    const paneOpts = { ...base, layout: { ...base.layout, attributionLogo: false }, timeScale: { ...base.timeScale, visible: false }, handleScroll: false, handleScale: false, rightPriceScale: { ...base.rightPriceScale, scaleMargins: { top: 0.12, bottom: 0.08 } } };
    const rc = rsiBox.current ? createChart(rsiBox.current, paneOpts) : null;
    const mc = macdBox.current ? createChart(macdBox.current, paneOpts) : null;
    if (rc) {
      rsiS.current = rc.addLineSeries({ color: "#c39bff", lineWidth: 1, priceLineVisible: false, crosshairMarkerVisible: false, priceFormat: { type: "price", precision: 1, minMove: 0.1 }, autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
      rsiS.current.createPriceLine({ price: 70, color: "rgba(255,94,87,.55)", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "" });
      rsiS.current.createPriceLine({ price: 30, color: "rgba(61,220,151,.55)", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "" });
      rsiS.current.createPriceLine({ price: 50, color: "rgba(127,140,152,.25)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "" });
    }
    if (mc) {
      const pf = { type: "price" as const, precision: inst.digits, minMove: 1 / 10 ** inst.digits };
      macdS.current = {
        h: mc.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false, priceFormat: pf }),
        l: mc.addLineSeries({ color: "#5ab0ff", lineWidth: 1, priceLineVisible: false, crosshairMarkerVisible: false, priceFormat: pf }),
        s: mc.addLineSeries({ color: "#e9b44c", lineWidth: 1, priceLineVisible: false, crosshairMarkerVisible: false, priceFormat: pf }),
      };
    }
    const dc = dBox.current ? createChart(dBox.current, paneOpts) : null;
    if (dc) {
      dS.current = {
        h: dc.addHistogramSeries({ priceLineVisible: false, lastValueVisible: true, priceFormat: { type: "volume" } }),
        c: dc.addLineSeries({ color: "#e8eef4", lineWidth: 1, priceScaleId: "cvd", priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
      };
      dc.priceScale("cvd").applyOptions({ visible: false, scaleMargins: { top: 0.12, bottom: 0.08 } });
    }
    const lc = lBox.current ? createChart(lBox.current, paneOpts) : null;
    if (lc) lS.current = {
      l: lc.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false, priceFormat: { type: "volume" }, color: "rgba(255,94,87,.75)" }),
      s: lc.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false, priceFormat: { type: "volume" }, color: "rgba(61,220,151,.75)" }),
    };
    lChart.current = lc;
    rsiChart.current = rc; macdChart.current = mc; dChart.current = dc;
    const sync = (r: { from: number; to: number } | null) => { if (!r) return; rc?.timeScale().setVisibleLogicalRange(r); mc?.timeScale().setVisibleLogicalRange(r); dc?.timeScale().setVisibleLogicalRange(r); lc?.timeScale().setVisibleLogicalRange(r); requestAnimationFrame(() => drawVP.current()); };
    ch.timeScale().subscribeVisibleLogicalRangeChange(sync);
    ch.subscribeCrosshairMove((param) => {
      if (param.time === undefined || param.logical === undefined) setHover(null);
      else { const v = viewRef.current; const i = Math.round(param.logical as number); setHover(i >= 0 && i < v.length ? i : null); }
      if (!param.time) { rc?.clearCrosshairPosition(); mc?.clearCrosshairPosition(); dc?.clearCrosshairPosition(); lc?.clearCrosshairPosition(); setLiqHover(null); return; }
      // panes may have no value at this bar (warm-up, hidden pane, data still loading): never let that break the page
      const safe = (f: () => void) => { try { f(); } catch { /* no point on this pane */ } };
      if (rc && rsiS.current) safe(() => rc.setCrosshairPosition(0, param.time!, rsiS.current!));
      if (mc && macdS.current) safe(() => mc.setCrosshairPosition(0, param.time!, macdS.current!.l));
      if (dc && dS.current) safe(() => dc.setCrosshairPosition(0, param.time!, dS.current!.c));
      if (lc && lS.current) { safe(() => lc.setCrosshairPosition(0, param.time!, lS.current!.s)); setLiqHover(liqMap.current.get(param.time as number) ?? null); }
    });
    volS.current = ch.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, priceLineVisible: false, lastValueVisible: false });
    ch.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
    candle.current = ch.addCandlestickSeries({ upColor: "#3ddc97", downColor: "#ff5e57", borderVisible: false, wickUpColor: "#3ddc97", wickDownColor: "#ff5e57", priceFormat: { type: "price", precision: inst.digits, minMove: 1 / 10 ** inst.digits },
      autoscaleInfoProvider: (orig: () => { priceRange: { minValue: number; maxValue: number } } | null) => {
        const o = orig(); if (!o || !lvRef.current.length) return o;
        const { minValue: a, maxValue: b } = o.priceRange, room = (b - a) * 0.5;   // far-away levels must not flatten the candles
        const lv = lvRef.current.filter((x) => x > a - room && x < b + room);
        return { ...o, priceRange: { minValue: Math.min(a, ...lv), maxValue: Math.max(b, ...lv) } };
      } });
    lineS.current = ch.addLineSeries({ color: "#5ab0ff", lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: true, visible: false });
    candle.current.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.2 } });
    shownLen.current = 0;
    chartRef.current = ch;
    ch.subscribeClick((param) => {
      const t = toolRef.current, cs = candle.current;
      if (t === "none" || !param.point || !cs) return;
      const price = cs.coordinateToPrice(param.point.y);
      if (price === null) return;
      const d = instRef.current.digits;
      const p = +Number(price).toFixed(d);
      const b = barsRef.current;
      const time = (param.time as number | undefined) ?? (ch.timeScale().coordinateToTime(param.point.x) as number | null) ?? b[b.length - 1]?.time ?? 0;
      if (t === "level") { setUser((u) => { const n = [...u, { id: Date.now(), kind: "level" as const, price: p }]; saveUser(instRef.current.key, n); return n; }); setTool("none"); setToast(null); }
      if (t === "trend") {
        if (!pend.current) { pend.current = { t: time, p }; setToast("Trendvonal: kattints a második pontra"); return; }
        const a = pend.current; pend.current = null; setToast(null);
        if (a.t === time) return;
        setUser((u) => { const n = [...u, { id: Date.now(), kind: "line" as const, t1: a.t, p1: a.p, t2: time, p2: p }]; saveUser(instRef.current.key, n); return n; });
        setTool("none");
      }
      if (t === "alert") {
        setTool("none");
        fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ symbol: instRef.current.key, price: p }) })
          .then((r) => r.json()).then((j) => flash(j.error ? `Hiba: ${j.error}` : `Riasztás beállítva: ${p.toLocaleString("hu-HU")} (${j.direction}) · Telegram`))
          .catch(() => flash("Hiba: nem sikerült menteni"));
      }
    });
    const ro = new ResizeObserver(() => drawVP.current());
    if (box.current) ro.observe(box.current);
    return () => { ro.disconnect(); dc?.remove(); dChart.current = null; dS.current = null; lc?.remove(); lChart.current = null; lS.current = null; ch.remove(); rc?.remove(); mc?.remove(); chartRef.current = null; rsiChart.current = null; macdChart.current = null; rsiS.current = null; macdS.current = null; candle.current = null; lineS.current = null; volS.current = null; extra.current = []; plines.current = []; };
  }, [inst.digits, mob]);

  // data + live stream
  useEffect(() => {
    let cancelled = false;
    setErr(null); setLive(false); setBars([]); setRp(null); setPlaying(false);
    loadInst(inst, cfg.tf).then((b) => {
      if (cancelled) return;
      shownLen.current = 0;
      setBars(b);
    }).catch((e) => !cancelled && setErr(String(e.message || e)));
    const stop = streamInst(inst, cfg.tf, (bar, closed) => {
      if (cancelled) return;
      setLive(true);
      setBars((prev) => {
        if (!prev.length) return prev;
        const last = prev[prev.length - 1];
        if (bar.time === last.time) { if (!closed && Math.abs(bar.close - last.close) < 1e-12) return prev; const n = prev.slice(); n[n.length - 1] = bar; return n; }
        if (bar.time > last.time) return [...prev, bar];
        return prev;
      });
    });
    return () => { cancelled = true; stop(); };
  }, [inst.key, cfg.tf]);

  // price ticks go straight to the last candle, several times a second, without recomputing the indicators
  const [tick, setTick] = useState<number | null>(null);
  const dispRef = useRef<Bar[]>([]);
  useEffect(() => {
    setTick(null);
    if (rp !== null) return;
    return onTicks((o) => {
      const p = o[inst.key], b = dispRef.current[dispRef.current.length - 1];
      if (!p || !b) return;
      setTick(p);
      if (Date.now() / 1000 >= b.time + (TF_SEC[cfg.tf] ?? 60) && TF_SEC[cfg.tf] <= 14400) return;   // the next bar comes with the bar feed
      if (ctype !== "ha") candle.current?.update({ time: b.time as UTCTimestamp, open: b.open, high: Math.max(b.high, p), low: Math.min(b.low, p), close: p });
      lineS.current?.update({ time: b.time as UTCTimestamp, value: p });
    });
  }, [inst.key, cfg.tf, ctype, rp]);
  barsRef.current = bars;
  const view = useMemo(() => (rp === null ? bars : bars.slice(0, rp)), [bars, rp]);
  // the lab's indicator set on the chart's own bars, to redraw the pattern behind each lab trade
  // weekly supply / demand zones from daily bars (their own fetch, so they show on every timeframe)
  const [wzones, setWzones] = useState<Zone[]>([]);
  useEffect(() => {
    if (!overlays.wz) { setWzones([]); return; }
    let dead = false;
    loadInst(inst, "1d" as TF).then((d) => { if (!dead) setWzones(weeklyZones(d)); }).catch(() => { if (!dead) setWzones([]); });
    return () => { dead = true; };
  }, [overlays.wz, inst]);
  const labPrep = useMemo(() => (lab.length && view.length > 220 ? prepare(view) : null), [lab.length, view]);
  viewRef.current = view;
  // push bars to the chart in the chosen style; full redraw only when the series changes shape, else update the last bar
  const disp = useMemo(() => (ctype === "ha" ? heikinAshi(view) : view), [view, ctype]);
  dispRef.current = disp;
  const lastShape = useRef("");
  useEffect(() => {
    const cs = candle.current; if (!cs || !disp.length) return;
    const shape = `${inst.key}|${cfg.tf}|${ctype}|${rp === null ? "live" : "rp"}|${disp[0].time}`;
    const vcol = (b: Bar) => (b.close >= b.open ? "rgba(61,220,151,.28)" : "rgba(255,94,87,.28)");
    const toC = (b: Bar) => ({ time: b.time as UTCTimestamp, open: b.open, high: b.high, low: b.low, close: b.close });
    const full = shape !== lastShape.current || Math.abs(disp.length - shownLen.current) > 1 || rp !== null;
    if (full) {
      const first = shownLen.current === 0;
      cs.setData(disp.map(toC));
      lineS.current?.setData(disp.map((b) => ({ time: b.time as UTCTimestamp, value: b.close })));
      volS.current?.setData(view.map((b) => ({ time: b.time as UTCTimestamp, value: b.volume, color: vcol(b) })));
      if (first || rp !== null) chartRef.current?.timeScale().scrollToRealTime();
      if (first && pendingRange.current) { const d = pendingRange.current; pendingRange.current = null; setTimeout(() => showDays(d), 0); }
    } else {
      const r = view[view.length - 1], b0 = disp[disp.length - 1], f = ctype === "ha" ? null : freshTick(inst.key);
      const b = f == null || Date.now() / 1000 >= b0.time + (TF_SEC[cfg.tf] ?? 60) ? b0 : { ...b0, close: f, high: Math.max(b0.high, f), low: Math.min(b0.low, f) };
      cs.update(toC(b));
      lineS.current?.update({ time: b.time as UTCTimestamp, value: b.close });
      volS.current?.update({ time: r.time as UTCTimestamp, value: r.volume, color: vcol(r) });
    }
    lastShape.current = shape; shownLen.current = disp.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disp, mob]);
  // chart style, log scale, volume visibility
  useEffect(() => {
    const cs = candle.current; if (!cs) return;
    const line = ctype === "line";
    cs.applyOptions(line ? { upColor: "rgba(0,0,0,0)", downColor: "rgba(0,0,0,0)", wickUpColor: "rgba(0,0,0,0)", wickDownColor: "rgba(0,0,0,0)" }
      : { upColor: "#3ddc97", downColor: "#ff5e57", wickUpColor: "#3ddc97", wickDownColor: "#ff5e57" });
    lineS.current?.applyOptions({ visible: line });
    volS.current?.applyOptions({ visible: overlays.vol });
    cs.priceScale().applyOptions({ mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal, scaleMargins: { top: 0.08, bottom: overlays.vol ? 0.2 : 0.06 } });
  }, [ctype, logScale, overlays.vol, mob]);
  // bar-close countdown
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!playing || rp === null) return;
    if (rp >= bars.length) { setPlaying(false); return; }
    const t = setTimeout(() => setRp((x) => (x === null ? x : Math.min(x + 1, bars.length))), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, rp, speed, bars.length]);

  // open positions on this market (AI demo + the selected account); the phone draws one of them at a time
  const positions = useMemo<Pos[]>(() => [
    ...lab.filter((t) => t.symbol === cfg.instrument && t.status === "nyitott").map((t) => ({ id: t.id, who: `${labName} · ${LAB_SHORT[t.strategy] ?? t.strategy} · ${TIMEFRAMES.find((x) => x.key === t.timeframe)?.label ?? t.timeframe}`,
      buy: t.side === "buy", entry: Number(t.entry), stop: Number(t.stop), init: Number(t.init_stop ?? t.stop), targets: (t.strategy === "confluence" ? [] : t.targets?.length ? t.targets : [t.target]).map(Number), hit: Number(t.tp_hit ?? 0) })),
    ...paper.filter((t) => t.symbol === cfg.instrument && t.status === "nyitott").map((t) => ({ id: t.id, who: `${t.id.startsWith("OF-") ? "Orderflow" : t.id.startsWith("SB-") ? "Szerkezet" : "AI-demó"} · ${TIMEFRAMES.find((x) => x.key === t.timeframe)?.label ?? t.timeframe}`,
      buy: t.side === "buy", entry: Number(t.entry), stop: Number(t.stop), init: Number(t.init_stop ?? t.stop), targets: (t.targets?.length ? t.targets : [t.target]).map(Number), hit: Number(t.tp_hit ?? 0) })),
  ], [lab, paper, labName, cfg.instrument]);
  const shownPos = positions.find((x) => x.id === selPos) ?? positions[0];

  const analysis = useMemo(() => {
    if (view.length < 30) return null;
    const closed = rp === null ? view.slice(0, -1) : view;
    const det = detect(closed);
    const closes = view.map((b) => b.close);
    const s200 = sma(closes, 200);
    const ibs = ibsSignals(closed);
    const hasFlow = view[0]?.buy !== undefined;
    const abs = hasFlow ? absorptionSignals(closed) : [];
    const prof = volumeProfile(closed.slice(-200));
    return { det, s200, ibs, rsi: rsi(closes), macd: macd(closes), flow: hasFlow ? deltaSeries(view) : null, abs, prof,
      e20: emaLine(closes, 20), e50: emaLine(closes, 50), bb: bollinger(closes), vw: vwap(view) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rp, rp === null ? bars.length : 0, rp === null ? bars[bars.length - 1]?.close : 0]);

  // overlays + agent drawings
  useEffect(() => {
    const ch = chartRef.current, cs = candle.current;
    if (!ch || !cs || !analysis) return;
    extra.current.forEach((s) => ch.removeSeries(s)); extra.current = [];
    plines.current.forEach((p) => cs.removePriceLine(p)); plines.current = [];
    const addLine = (pts: { time: number; value: number }[], color: string, width = 1, style = LineStyle.Solid, scale?: string) => {
      const uniq = pts.filter((p, i, a) => i === 0 || p.time > a[i - 1].time);
      if (uniq.length < 1) return null;
      const s = ch.addLineSeries({ color, lineWidth: width as 1, lineStyle: style, priceLineVisible: false, lastValueVisible: !!scale, crosshairMarkerVisible: false, ...(scale ? { priceScaleId: scale } : {}) });
      s.setData(uniq.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
      extra.current.push(s);
      return s;
    };
    const lastT = view[view.length - 1]?.time ?? 0;
    // snap any time to an existing bar of this timeframe (drawings made on another timeframe)
    const snapBar = (t: number) => { let lo = 0, hi = view.length - 1; if (t <= view[0].time) return view[0].time; if (t >= lastT) return t; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (view[m].time <= t) lo = m; else hi = m - 1; } return view[lo].time; };
    if (overlays.sma) {
      const pts = view.map((b, i) => ({ time: b.time, value: analysis.s200[i] })).filter((p): p is { time: number; value: number } => p.value !== null);
      addLine(pts, "rgba(233,180,76,.85)", 2);
    }
    const series = (arr: (number | null)[]) => view.map((b, i) => ({ time: b.time, value: arr[i] })).filter((p): p is { time: number; value: number } => p.value !== null);
    if (overlays.ema) { addLine(series(analysis.e20), "#5ab0ff", 1); addLine(series(analysis.e50), "#c39bff", 1); }
    if (overlays.bb) { addLine(series(analysis.bb.up), "rgba(127,140,152,.6)", 1); addLine(series(analysis.bb.mid), "rgba(127,140,152,.35)", 1, LineStyle.Dashed); addLine(series(analysis.bb.dn), "rgba(127,140,152,.6)", 1); }
    if (overlays.vwap && TF_SEC[cfg.tf] < 86400) addLine(series(analysis.vw), "#ff8ad8", 1, LineStyle.Solid);
    const markers: SeriesMarker<Time>[] = [];
    const trades = overlays.trades !== false;
    lvRef.current = [];
    if (mob && shownPos && rp === null) {
      const next = shownPos.targets.slice(shownPos.hit);
      const pl = (price: number, color: string, title: string, style = LineStyle.Dashed) => plines.current.push(cs.createPriceLine({ price, color, lineWidth: 1, lineStyle: style, axisLabelVisible: true, title }));
      const be = Math.abs(shownPos.stop - shownPos.entry) < 1e-9;
      pl(shownPos.entry, "#e9b44c", be ? "belépő = stop" : "belépő", LineStyle.Solid);
      if (!be) pl(shownPos.stop, "#ff5e57", "stop");
      next.slice(0, 2).forEach((x, k) => pl(x, "#3ddc97", next.length > 1 ? `${shownPos.hit + k + 1}. cél` : "cél"));
      lvRef.current = [shownPos.entry, shownPos.stop, ...next.slice(0, 1)];
    }
    if (overlays.wz && wzones.length && view.length) {
      // the three nearest untouched zones on each side of the price; their entry is the zone edge, the stop just beyond it
      const px = view[view.length - 1].close, t0 = view[0].time, t1 = view[view.length - 1].time;
      const fresh = wzones.filter((z) => z.touched === null);
      const sup = fresh.filter((z) => z.kind < 0 && z.bot > px).sort((a, b) => a.bot - b.bot).slice(0, 3);
      const dem = fresh.filter((z) => z.kind > 0 && z.top < px).sort((a, b) => b.top - a.top).slice(0, 3);
      for (const z of [...sup, ...dem]) {
        const a = snapBar(Math.max(z.from, t0)), col = z.kind < 0 ? "rgba(255,94,87," : "rgba(61,220,151,";
        if (t1 <= a) continue;
        addLine([{ time: a, value: z.top }, { time: t1, value: z.top }], col + ".8)", 1, LineStyle.Solid);
        addLine([{ time: a, value: z.bot }, { time: t1, value: z.bot }], col + ".8)", 1, LineStyle.Solid);
        addLine([{ time: a, value: (z.top + z.bot) / 2 }, { time: t1, value: (z.top + z.bot) / 2 }], col + ".18)", 8, LineStyle.Solid);
        plines.current.push(cs.createPriceLine({ price: z.kind < 0 ? z.bot : z.top, color: col + ".7)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: z.kind < 0 ? "heti kínálat" : "heti kereslet" }));
      }
    }
    if (overlays.patterns) {
      analysis.det.segs.forEach((sg) => {
        const col = sg.kind === "level" ? "rgba(127,140,152,.7)" : sg.kind === "tri-up" || sg.kind === "tri-dn" ? "#5ab0ff" : "#b6f23d";
        addLine([sg.a, sg.b], col, sg.kind === "level" ? 1 : 2, sg.kind === "level" ? LineStyle.Dotted : LineStyle.Dashed);
      });
      analysis.det.swings.forEach((s) => markers.push({ time: s.time as UTCTimestamp, position: s.type === "H" ? "aboveBar" : "belowBar", color: "#4b5763", shape: "circle", size: 0.4 }));
      analysis.det.sigs.slice(-10).forEach((s, k, arr) => markers.push({ time: s.time as UTCTimestamp, position: s.side > 0 ? "belowBar" : "aboveBar", color: s.side > 0 ? "#b6f23d" : "#ff8a5c", shape: s.side > 0 ? "arrowUp" : "arrowDown", text: k >= arr.length - (compact ? 2 : 4) ? s.pattern : "" }));
    }
    if (overlays.of) {
      analysis.abs.slice(-12).forEach((a) => markers.push({ time: a.time as UTCTimestamp, position: a.side > 0 ? "belowBar" : "aboveBar", color: "#ffb86b", shape: a.side > 0 ? "arrowUp" : "arrowDown", text: "ABS" }));
      analysis.prof?.hvns.forEach((n) => plines.current.push(cs.createPriceLine({ price: n.price, color: "rgba(255,184,107,.45)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "HVN" })));
    }
    if (overlays.ibs && cfg.tf === "1d") {
      analysis.ibs.out.slice(-20).forEach((s) => markers.push({ time: s.time as UTCTimestamp, position: s.kind === "buy" ? "belowBar" : "aboveBar", color: s.kind === "buy" ? "#3ddc97" : "#d77cff", shape: s.kind === "buy" ? "arrowUp" : "arrowDown", text: s.kind === "buy" ? "IBS" : "ki" }));
    }
    user.forEach((d) => {
      if (d.kind === "level") plines.current.push(cs.createPriceLine({ price: d.price, color: "#e8eef4", lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: "saját" }));
      else addLine([{ time: snapBar(d.t1), value: d.p1 }, { time: snapBar(d.t2), value: d.p2 }].sort((a, b) => a.time - b.time), "#e8eef4", 2);
    });
    alerts.filter((a) => a.symbol === cfg.instrument && a.status === "aktív").forEach((a) =>
      plines.current.push(cs.createPriceLine({ price: Number(a.price), color: "#ffb86b", lineWidth: 1, lineStyle: LineStyle.LargeDashed, axisLabelVisible: true, title: "🔔" })));
    drawings.forEach((d) => {
      if (d.kind === "line") addLine([{ time: d.t1, value: d.p1 }, { time: d.t2, value: d.p2 }].sort((a, b) => a.time - b.time), COLORS[d.color || "gold"], 2);
      else plines.current.push(cs.createPriceLine({ price: d.price, color: COLORS[d.color || "gold"], lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: d.label }));
    });
    const tfName: Record<string, string> = { "15m": "15p", "1h": "1ó", "4h": "4ó", "1d": "1N" };
    if (rp === null && overlays.sig) signals.filter((s) => s.symbol === cfg.instrument && s.status === "nyitott").slice(0, 2).forEach((s) => {
      const tag = `${s.timeframe ? `${tfName[s.timeframe] ?? s.timeframe} ` : ""}${s.pattern ?? s.source_name ?? "jel"} ${s.side === "buy" ? "VESZ" : "ELAD"}`;
      const col = s.side === "buy" ? "rgba(90,176,255," : "rgba(215,124,255,";
      if (s.entry) plines.current.push(cs.createPriceLine({ price: s.entry, color: `${col}.7)`, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: `${tag} · belépő` }));
      if (s.stop) plines.current.push(cs.createPriceLine({ price: s.stop, color: "rgba(255,94,87,.5)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: `${tag} · stop` }));
      if (s.target) plines.current.push(cs.createPriceLine({ price: s.target, color: "rgba(61,220,151,.5)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: `${tag} · cél` }));
    });
    const tfSec = TF_SEC[cfg.tf];
    const snap = (iso: string) => { const t = Math.floor(new Date(iso).getTime() / 1000); return (Math.floor(t / tfSec) * tfSec) as UTCTimestamp; };
    const first = view[0]?.time ?? 0;
    const vis = (iso: string) => { const t = new Date(iso).getTime() / 1000; return t >= first && t <= (rp === null ? Infinity : lastT); };
    // trades of the selected 500 € account: this market and this timeframe
    const mineLab = !trades ? [] : lab.filter((t) => t.symbol === cfg.instrument && t.timeframe === cfg.tf);
    mineLab.forEach((t) => {
      const buy = t.side === "buy", tag = LAB_SHORT[t.strategy] ?? t.strategy;
      if (vis(t.opened_at)) markers.push({ time: snap(t.opened_at), position: buy ? "belowBar" : "aboveBar", color: "#5ab0ff", shape: buy ? "arrowUp" : "arrowDown", text: `${tag} ${buy ? "vesz" : "elad"}` });
      if (t.closed_at && vis(t.closed_at)) markers.push({ time: snap(t.closed_at), position: buy ? "aboveBar" : "belowBar", color: Number(t.pnl) >= 0 ? "#3ddc97" : "#ff5e57", shape: "circle", text: `${Number(t.r) >= 0 ? "+" : ""}${Number(t.r).toFixed(1)}R` });
    });
    // exit plan of every trade, drawn like a position tool: stop and each target as a segment over the trade's life,
    // the stop moved to the entry after the first target, the time limit as the segment's end, and the actual exit path
    const lastBar = view[view.length - 1]?.time ?? 0;
    const hhmm = (s: number) => new Date(s * 1000).toLocaleString("hu-HU", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    mineLab.filter((t) => vis(t.opened_at) || (t.status === "nyitott" && rp === null)).slice(0, 12).forEach((t) => {
      const a = Math.max(snap(t.opened_at), first), open = t.status === "nyitott";
      const limit = t.entry_bar && t.max_bars ? tradeLimit({ symbol: t.symbol, strategy: t.strategy, entry_bar: Number(t.entry_bar), max_bars: Number(t.max_bars), opened_at: t.opened_at }, tfSec) : null;
      const b = open ? Math.min(lastBar, rp === null ? lastBar : lastT) : t.closed_at ? snap(t.closed_at) : lastBar;
      if (b <= a) return;
      const seg = (p: number, col: string, st = LineStyle.Dashed, w = 1) => addLine([{ time: a, value: p }, { time: b, value: p }], col, w, st);
      const entry = Number(t.entry), init = Number(t.init_stop ?? t.stop), hit = Number(t.tp_hit ?? 0);
      const trail = t.strategy === "confluence";   // trailing stop, no target (the stored one is a placeholder)
      const tg = trail ? [] : t.targets && t.targets.length ? t.targets.map(Number) : [Number(t.target)];
      seg(entry, "rgba(90,176,255,.7)", LineStyle.Solid);
      seg(init, "rgba(255,94,87,.75)");
      if (Number(t.stop) !== init) seg(Number(t.stop), "rgba(255,184,107,.8)", LineStyle.Dotted);   // stop pulled to the entry
      tg.forEach((x, k) => seg(x, k < hit ? "rgba(61,220,151,.35)" : "rgba(61,220,151,.8)"));
      if (!open && t.exit != null && t.closed_at) addLine([{ time: a, value: entry }, { time: snap(t.closed_at), value: Number(t.exit) }], Number(t.pnl) >= 0 ? "rgba(61,220,151,.9)" : "rgba(255,94,87,.9)", 2, LineStyle.Dotted);
      if (open && rp === null && !mob) {
        const tag = `${labName} ${LAB_SHORT[t.strategy] ?? t.strategy}`;
        plines.current.push(cs.createPriceLine({ price: entry, color: "rgba(90,176,255,.85)", lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: `${tag} ${t.side === "buy" ? "long" : "short"}${limit ? ` · időkorlát ${hhmm(limit)}` : ""}` }));
        plines.current.push(cs.createPriceLine({ price: Number(t.stop), color: Number(t.stop) !== init ? "rgba(255,184,107,.8)" : "rgba(255,94,87,.7)", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `${tag} ${trail ? "követő stop" : Number(t.stop) !== init ? "stop a belépőn" : "stop"}` }));
        tg.forEach((x, k) => plines.current.push(cs.createPriceLine({ price: x, color: k < hit ? "rgba(61,220,151,.35)" : "rgba(61,220,151,.75)", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `${tag} ${tg.length > 1 ? `${k + 1}. cél` : "cél"}${k < hit ? " ✓" : ""}` })));
      }
    });
    // the pattern behind each trade (neckline, gap box, divergence, sweep level, range), recomputed at its signal bar
    if (labPrep) {
      const keys = new Set(SCALPS.map((x) => x.key as string)), at = new Map(view.map((b, i) => [b.time, i]));
      mineLab.filter((t) => keys.has(t.strategy) && t.entry_bar && (vis(t.opened_at) || t.status === "nyitott")).slice(0, 8).forEach((t) => {
        const i = at.get(Number(t.entry_bar)); if (i === undefined) return;
        const g = signal(t.strategy as ScalpKey, labPrep, i)?.geo; if (!g) return;
        const col = t.side === "buy" ? "rgba(195,155,255,.95)" : "rgba(255,138,216,.95)";
        g.lines?.forEach(([t1, p1, t2, p2]) => addLine([{ time: snapBar(t1), value: p1 }, { time: snapBar(t2), value: p2 }].sort((a, b) => a.time - b.time), col, 2));
        g.boxes?.forEach(([t1, t2, top, bot]) => {
          const a = snapBar(t1), b = Math.max(snapBar(t2), snapBar(a + tfSec));
          addLine([{ time: a, value: top }, { time: b, value: top }], "rgba(90,220,220,.85)", 1, LineStyle.Solid);
          addLine([{ time: a, value: bot }, { time: b, value: bot }], "rgba(90,220,220,.85)", 1, LineStyle.Solid);
          addLine([{ time: a, value: (top + bot) / 2 }, { time: b, value: (top + bot) / 2 }], "rgba(90,220,220,.25)", 6, LineStyle.Solid);
        });
        const t0 = g.lines?.[0]?.[0] ?? g.boxes?.[0]?.[0];
        if (g.label && t0) markers.push({ time: snapBar(t0) as UTCTimestamp, position: t.side === "buy" ? "belowBar" : "aboveBar", color: col, shape: "square", size: 0.5, text: g.label });
      });
    }
    // why each closed trade ended, next to its result
    const WHY: Record<string, string> = { stop: "stop", "cél": "cél", "időkorlát": "idő", "szabály-kilépés": "szabály" };
    mineLab.filter((t) => t.closed_at && vis(t.closed_at) && t.exit_reason).forEach((t) => {
      const m = markers.find((x) => x.time === snap(t.closed_at!) && x.shape === "circle" && x.text?.endsWith("R"));
      const w = t.exit_reason!.startsWith("stop belépőn") ? "BE" : t.exit_reason!.startsWith("mind a") ? "célok" : t.exit_reason!.startsWith("időkorlát") ? "idő" : WHY[t.exit_reason!] ?? "";
      if (m && w && !m.text!.includes("·")) m.text = `${m.text} · ${w}`;
    });
    const who = (id: string) => (id.startsWith("OF-") ? "OF" : id.startsWith("SB-") ? "SZK" : "AI");
    paper.filter((p) => p.symbol === cfg.instrument).forEach((p) => {
      const buy = p.side === "buy";
      if (trades && vis(p.opened_at))
        markers.push({ time: snap(p.opened_at), position: buy ? "belowBar" : "aboveBar", color: "#e9b44c", shape: buy ? "arrowUp" : "arrowDown", text: `${who(p.id)} ${buy ? "vesz" : "elad"}` });
      if (trades && p.closed_at && vis(p.closed_at))
        markers.push({ time: snap(p.closed_at), position: buy ? "aboveBar" : "belowBar", color: Number(p.pnl) >= 0 ? "#3ddc97" : "#ff5e57", shape: "circle", text: `${Number(p.r) >= 0 ? "+" : ""}${Number(p.r).toFixed(1)}R` });
      if (p.status === "nyitott" && rp === null && !mob) {
        plines.current.push(cs.createPriceLine({ price: p.entry, color: "#e9b44c", lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: `${who(p.id)} ${buy ? "long" : "short"} · belépő` }));
        plines.current.push(cs.createPriceLine({ price: p.stop, color: "#ff5e57", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `${who(p.id)} · stop` }));
        const tg = p.targets && p.targets.length ? p.targets : [p.target];
        tg.forEach((x, k) => plines.current.push(cs.createPriceLine({ price: Number(x), color: k < (p.tp_hit ?? 0) ? "rgba(61,220,151,.35)" : "#3ddc97", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `${who(p.id)} · ${k + 1}. cél${k < (p.tp_hit ?? 0) ? " ✓" : ""}` })));
      }
    });
    markers.sort((a, b) => (a.time as number) - (b.time as number));
    // narrow screen: shapes only, the words would cover the candles
    cs.setMarkers(mob ? markers.map((m) => ({ ...m, text: "" })) : markers);
  }, [analysis, overlays, drawings, user, alerts, signals, paper, lab, labName, cfg.instrument, cfg.tf, compact, rp, ctype, labPrep, wzones, mob, shownPos]);

  // indicator panes data (whitespace points keep bar indexes aligned with the main chart)
  useEffect(() => {
    if (!analysis || !rsiS.current || !macdS.current) return;
    const t = (i: number) => view[i].time as UTCTimestamp;
    rsiS.current.setData(view.map((_, i) => (analysis.rsi[i] === null ? { time: t(i) } : { time: t(i), value: analysis.rsi[i] as number })));
    const m = analysis.macd;
    macdS.current.h.setData(view.map((_, i) => (m.hist[i] === null ? { time: t(i) } : { time: t(i), value: m.hist[i] as number, color: (m.hist[i] as number) >= 0 ? "rgba(61,220,151,.6)" : "rgba(255,94,87,.6)" })));
    macdS.current.l.setData(view.map((_, i) => (m.line[i] === null ? { time: t(i) } : { time: t(i), value: m.line[i] as number })));
    macdS.current.s.setData(view.map((_, i) => (m.signal[i] === null ? { time: t(i) } : { time: t(i), value: m.signal[i] as number })));
    const r = chartRef.current?.timeScale().getVisibleLogicalRange();
    if (r) { rsiChart.current?.timeScale().setVisibleLogicalRange(r); macdChart.current?.timeScale().setVisibleLogicalRange(r); }
    // a pane that was just switched on gets its size a moment later, and only then keeps the range
    const again = setTimeout(() => { const q = chartRef.current?.timeScale().getVisibleLogicalRange(); if (q) [rsiChart, macdChart, dChart, lChart].forEach((c) => c.current?.timeScale().setVisibleLogicalRange(q)); }, 120);
    return () => clearTimeout(again);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis, overlays.ind, overlays.of, overlays.liq, mob]);

  // liquidations (OKX, collected every minute since Dec 21): liquidated longs down in red, liquidated shorts up in green
  const liqOk = ["BTC", "ETH", "GOLD", "SILVER"].includes(inst.key);
  useEffect(() => {
    if (!overlays.liq || !liqOk || !lS.current || !view.length) { lS.current?.l.setData([]); lS.current?.s.setData([]); return; }
    let dead = false;
    const sec = TF_SEC[cfg.tf], since = new Date(view[0].time * 1000).toISOString();
    const get = () => supabase.rpc("liq_buckets", { sym: inst.key, bucket: sec, since }).then(({ data }) => {
      if (dead || !lS.current || !data) return;
      const m = new Map<number, { l: number; s: number }>();
      for (const r of data as { t: number; long_usd: number; short_usd: number }[]) m.set(Number(r.t), { l: Number(r.long_usd), s: Number(r.short_usd) });
      liqMap.current = m;
      lS.current.l.setData(view.map((b) => { const x = m.get(b.time); return x && x.l ? { time: b.time as UTCTimestamp, value: -x.l } : { time: b.time as UTCTimestamp }; }));
      lS.current.s.setData(view.map((b) => { const x = m.get(b.time); return x && x.s ? { time: b.time as UTCTimestamp, value: x.s } : { time: b.time as UTCTimestamp }; }));
      const r = chartRef.current?.timeScale().getVisibleLogicalRange();
      if (r) lChart.current?.timeScale().setVisibleLogicalRange(r);
    });
    get(); const t = setInterval(get, 60000);
    return () => { dead = true; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlays.liq, liqOk, inst.key, cfg.tf, view.length, view[0]?.time, mob]);

  // orderflow: delta pane + volume profile drawn on a canvas over the price chart (visible bars)
  useEffect(() => {
    if (!analysis || !dS.current) return;
    const f = analysis.flow;
    if (f) {
      dS.current.h.setData(view.map((b, i) => ({ time: b.time as UTCTimestamp, value: f[i].d, color: f[i].d >= 0 ? "rgba(61,220,151,.6)" : "rgba(255,94,87,.6)" })));
      dS.current.c.setData(view.map((b, i) => ({ time: b.time as UTCTimestamp, value: f[i].cvd })));
      const r = chartRef.current?.timeScale().getVisibleLogicalRange();
      if (r) dChart.current?.timeScale().setVisibleLogicalRange(r);
    } else { dS.current.h.setData([]); dS.current.c.setData([]); }
    drawVP.current = () => {
      const cv = vpCanvas.current, ch = chartRef.current, cs = candle.current;
      if (!cv || !ch || !cs) return;
      const W = cv.clientWidth, H = cv.clientHeight, dpr = window.devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = H * dpr;
      const g = cv.getContext("2d"); if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      if (!overlays.of) return;
      const r = ch.timeScale().getVisibleLogicalRange(); if (!r) return;
      const vis = view.slice(Math.max(0, Math.floor(r.from)), Math.min(view.length, Math.ceil(r.to) + 1));
      const prof = volumeProfile(vis, 60); if (!prof) return;
      const max = Math.max(...prof.nodes.map((n) => n.vol));
      const plotW = W - (ch.priceScale("right").width() || 78), maxW = plotW * 0.22;
      for (const n of prof.nodes) {
        const y1 = cs.priceToCoordinate(n.hi), y2 = cs.priceToCoordinate(n.lo); if (y1 === null || y2 === null) continue;
        const w = (n.vol / max) * maxW, h = Math.max(1, y2 - y1 - 1);
        g.fillStyle = n.hvn ? "rgba(255,184,107,.38)" : Math.abs(n.price - prof.poc) < prof.step / 2 ? "rgba(233,180,76,.5)" : "rgba(127,140,152,.16)";
        g.fillRect(plotW - w, y1, w, h);
      }
      const yp = cs.priceToCoordinate(prof.poc);
      if (yp !== null) { g.fillStyle = "rgba(233,180,76,.8)"; g.font = "10px IBM Plex Mono, monospace"; g.fillText("POC", plotW - maxW - 2, yp + 3); }
    };
    drawVP.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis, overlays.of, mob]);

  // context for the analyst
  useEffect(() => {
    if (!analysis || !view.length) return;
    const last = view[view.length - 1];
    const prevClosed = rp === null ? view[view.length - 2] : last;
    const lastOf = (a: (number | null)[]) => { const v = a[a.length - 1]; return v === null ? null : +v.toFixed(inst.digits + 1); };
    const ibsToday = prevClosed && prevClosed.high !== prevClosed.low ? (prevClosed.close - prevClosed.low) / (prevClosed.high - prevClosed.low) : null;
    onContext(idx, {
      window: idx, instrument: cfg.instrument, feed: inst.sub, timeframe: cfg.tf, last_price: last.close,
      structure: analysis.det.structure, sma200: analysis.s200[analysis.s200.length - 1],
      ibs_last_closed: ibsToday, ibs_in_position: analysis.ibs.inPos,
      swings: analysis.det.swings.slice(-8), recent_pattern_signals: analysis.det.sigs.slice(-6),
      rsi14: lastOf(analysis.rsi), macd: { line: lastOf(analysis.macd.line), signal: lastOf(analysis.macd.signal), hist: lastOf(analysis.macd.hist) },
      user_drawings: user.map((d) => (d.kind === "level" ? { kind: "level", price: d.price } : { kind: "trendline", t1: d.t1, p1: d.p1, t2: d.t2, p2: d.p2 })),
      price_alerts: alerts.filter((a) => a.symbol === cfg.instrument && a.status === "aktív").map((a) => ({ price: Number(a.price), direction: a.direction, note: a.note })),
      orderflow: analysis.flow ? {
        hvn_levels: analysis.prof?.hvns.map((n) => +n.price.toFixed(inst.digits)), poc: analysis.prof ? +analysis.prof.poc.toFixed(inst.digits) : null,
        last_delta: Math.round(analysis.flow[analysis.flow.length - 1].d), cvd_change_20: Math.round(analysis.flow[analysis.flow.length - 1].cvd - analysis.flow[Math.max(0, analysis.flow.length - 21)].cvd),
        absorption_signals: analysis.abs.slice(-4).map((a) => ({ time: a.time, side: a.side > 0 ? "long" : "short", z: a.z, hvn: +a.level.toFixed(inst.digits) })),
      } : "nincs (részvény: az IEX adatban nincs vevő/eladó agresszor)",
      replay_mode: rp !== null, ...(rp !== null ? { replay_time: new Date(last.time * 1000).toISOString() } : {}),
      candles: view.slice(-120).map((b) => [b.time, +b.open.toFixed(inst.digits), +b.high.toFixed(inst.digits), +b.low.toFixed(inst.digits), +b.close.toFixed(inst.digits)]),
    });
  }, [analysis, idx, cfg.instrument, cfg.tf, user, alerts]);

  const last = view[view.length - 1], first = view[view.length - 25];
  const myAlerts = alerts.filter((a) => a.symbol === cfg.instrument && a.status === "aktív");
  const showDays = (days: number) => {
    const ch = chartRef.current, b = barsRef.current;
    if (!ch || !b.length) return;
    const to = b[b.length - 1].time, from = to - days * 86400;
    const i = Math.max(0, b.findIndex((x) => x.time >= from));
    ch.timeScale().setVisibleLogicalRange({ from: i, to: b.length - 1 + 3 });
  };
  const pickRange = (k: string) => {
    const r = RANGES.find((x) => x.key === k); if (!r) return;
    setRange(k);
    if (rp !== null) { setRp(null); setPlaying(false); }
    if (r.tf === cfg.tf && bars.length) showDays(r.days);
    else { pendingRange.current = r.days; onCfg({ ...cfg, tf: r.tf }); }
  };
  const startReplay = () => { if (bars.length < 80) return; setTool("none"); setRp(Math.max(60, bars.length - 150)); setPlaying(false); };
  const stopReplay = () => { setRp(null); setPlaying(false); setTimeout(() => chartRef.current?.timeScale().scrollToRealTime(), 0); };
  const pick = (t: Tool) => { pend.current = null; setToast(t === "trend" ? "Trendvonal: kattints az első pontra" : t === "level" ? "Kattints a szintre" : t === "alert" ? "Kattints az árra, ahol riasszon" : null); setTool((x) => (x === t ? "none" : t)); if (t === tool) setToast(null); };
  const clearUser = () => { setUser([]); saveUser(inst.key, []); };
  const undoUser = () => setUser((u) => { const n = u.slice(0, -1); saveUser(inst.key, n); return n; });
  const cancelAlert = (id: number) => fetch(`/api/alerts?id=${id}`, { method: "DELETE" }).catch(() => {});
  // phone header: change over 24 hours; on daily and longer candles the change of the current candle
  const day = (() => {
    if (!last || view.length < 2) return null;
    const long = TF_SEC[cfg.tf] >= 86400;
    let ref = view[view.length - 2].close;
    if (!long) { const t = last.time - 86400; for (let i = view.length - 1; i >= 0; i--) if (view[i].time <= t) { ref = view[i].close; break; } }
    return { d: last.close - ref, pct: (last.close / ref - 1) * 100, label: !long ? "24 óra" : cfg.tf === "1d" ? "ma" : cfg.tf === "1w" ? "ezen a héten" : "ebben a hónapban" };
  })();
  const fmtT = (t: number) => new Date(t * 1000).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const chg = last && first ? (last.close / first.open - 1) * 100 : null;

  // legend values: crosshair bar or the last bar
  const hi = hover ?? view.length - 1;
  const hb = view[hi], pb = view[hi - 1];
  const hchg = hb && pb ? (hb.close / pb.close - 1) * 100 : null;
  const at = (a: (number | null)[] | undefined) => (a && hi >= 0 && a[hi] != null ? fmtN(a[hi] as number, inst.digits) : "—");
  const left = last ? Math.max(0, last.time + TF_SEC[cfg.tf] - Math.floor(now / 1000)) : 0;
  const cd = left >= 86400 ? `${Math.floor(left / 86400)}n ${Math.floor((left % 86400) / 3600)}ó` : `${left >= 3600 ? `${Math.floor(left / 3600)}:` : ""}${String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  const tfLabel = TIMEFRAMES.find((t) => t.key === cfg.tf)?.label ?? cfg.tf;
  const toggle = (k: keyof Overlays) => setOverlays?.((o) => ({ ...o, [k]: !o[k] }));
  const fullscreen = () => { if (mob) { setBig((v) => !v); return; } const el = winRef.current; if (!el) return; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.(); };
  const snapshot = () => {
    const c = chartRef.current?.takeScreenshot(); if (!c) return;
    const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `quantdesk-${inst.key}-${cfg.tf}-${new Date().toISOString().slice(0, 16).replace(":", "")}.png`; a.click();
  };
  const isOn = (k: keyof Overlays) => !!overlays[k];
  const [more, setMore] = useState(false);

  return (
    <div ref={winRef} className={`win pro${compact ? " compact" : ""}${mob ? " phone" : ""}${mob && big ? " big" : ""}`} onKeyDown={(e) => { if (e.key === "Escape") { setMenu(null); setTool("none"); setToast(null); pend.current = null; } }}>
      <div className="wbar" role="toolbar" aria-label="Grafikon eszköztár">
        <div className="dd">
          <button className="symbtn" onClick={() => setMenu(menu === "sym" ? null : "sym")} aria-expanded={menu === "sym"}>
            <b>{inst.label}</b><span>{inst.sub.split(" · ")[0]}</span><i>▾</i>
          </button>
          {menu === "sym" && (
            <div className="ddm sym" role="menu">
              <div className="ddh">Kripto, arany, ezüst · élő</div>
              {INSTRUMENTS.filter((i) => !i.stock).map((i) => <button key={i.key} role="menuitem" className={i.key === cfg.instrument ? "on" : ""} onClick={() => { setMenu(null); onCfg({ ...cfg, instrument: i.key }); }}><b>{i.label}</b><span>{i.sub}</span></button>)}
              <div className="ddh">USA részvények · Alpaca IEX</div>
              {INSTRUMENTS.filter((i) => i.stock).map((i) => <button key={i.key} role="menuitem" className={i.key === cfg.instrument ? "on" : ""} onClick={() => { setMenu(null); onCfg({ ...cfg, instrument: i.key }); }}><b>{i.label}</b><span>{i.sub}</span></button>)}
            </div>
          )}
        </div>
        {mob && last && (
          <div className="mpxh"><b>{fmtN(tick ?? last.close, inst.digits)}</b>
            {day && <span className={day.d >= 0 ? "up" : "dn"}>{day.d >= 0 ? "+" : "−"}{fmtN(Math.abs(day.d), inst.digits)} ({fmtN(Math.abs(day.pct), 2)}%) <i>{day.label}</i></span>}
          </div>
        )}
        <span className="vsep" />
        <div className="mrow">
        <div className="tfs">
          {TIMEFRAMES.map((t) => <button key={t.key} title={t.title} className={t.key === cfg.tf ? "on" : ""} onClick={() => { setRange(null); onCfg({ ...cfg, tf: t.key }); }}>{t.label}</button>)}
        </div>
        <button className={`morebtn${more ? " on" : ""}`} onClick={() => setMore((v) => !v)} aria-expanded={more} aria-label="További eszközök">{mob ? <svg viewBox="0 0 16 16" aria-hidden><path d="M1 4.5h8M13 4.5h2M1 11.5h2M7 11.5h8" stroke="currentColor" strokeWidth="1.4"/><circle cx="11" cy="4.5" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.4"/><circle cx="5" cy="11.5" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg> : "⋯"}</button>
        {mob && <button className="ib mfs" onClick={fullscreen} aria-label={big ? "Kilépés a teljes képernyőből" : "Teljes képernyő"}><svg viewBox="0 0 16 16" aria-hidden><path d={big ? "M6 2v4H2M10 2v4h4M14 10h-4v4M2 10h4v4" : "M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"} fill="none" stroke="currentColor" strokeWidth="1.4"/></svg></button>}
        </div>
        <div className={`wmore${more ? " open" : ""}`}>
        <span className="vsep" />
        <div className="ctypes" role="group" aria-label="Grafikon típusa">
          <button className={ctype === "candle" ? "on" : ""} onClick={() => setCtype("candle")} title="Gyertya"><svg viewBox="0 0 16 16" aria-hidden><path d="M4 2v12M12 2v12" stroke="currentColor"/><rect x="2.5" y="4" width="3" height="7" fill="currentColor"/><rect x="10.5" y="6" width="3" height="5" fill="none" stroke="currentColor"/></svg></button>
          <button className={ctype === "ha" ? "on" : ""} onClick={() => setCtype("ha")} title="Heikin-Ashi"><svg viewBox="0 0 16 16" aria-hidden><rect x="2" y="6" width="3" height="6" fill="currentColor"/><rect x="6.5" y="4" width="3" height="6" fill="currentColor"/><rect x="11" y="2" width="3" height="6" fill="currentColor"/></svg></button>
          <button className={ctype === "line" ? "on" : ""} onClick={() => setCtype("line")} title="Vonal"><svg viewBox="0 0 16 16" aria-hidden><path d="M1 12l4-5 3 3 4-6 3 2" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg></button>
        </div>
        <span className="vsep" />
        <div className="dd">
          <button className={`indbtn${menu === "ind" ? " on" : ""}`} onClick={() => setMenu(menu === "ind" ? null : "ind")} aria-expanded={menu === "ind"}>ƒx Indikátorok</button>
          {(menu === "ind" || mob) && (
            <div className="ddm ind" role="menu">
              {INDS.map((x) => (
                <label key={x.k} className="chk"><input type="checkbox" checked={isOn(x.k)} onChange={() => toggle(x.k)} /><b>{x.label}</b><span>{x.note}</span></label>
              ))}
            </div>
          )}
        </div>
        {mob && (
          <div className="mdraw" role="group" aria-label="Rajzeszközök">
            {([["level", "Szint"], ["trend", "Trendvonal"], ["alert", "Riasztás"]] as const).map(([k, l]) => <button key={k} className={tool === k ? "on" : ""} onClick={() => { pick(k); setMore(false); }}>{l}</button>)}
            <button onClick={undoUser} disabled={!user.length}>Vissza</button><button onClick={clearUser} disabled={!user.length}>Törlés</button>
          </div>
        )}
        <span className="sp" />
        <div className="ranges" role="group" aria-label="Időtáv">
          {RANGES.map((r) => <button key={r.key} className={range === r.key ? "on" : ""} onClick={() => pickRange(r.key)} title={`Utolsó ${r.label.toLowerCase()}`}>{r.label}</button>)}
        </div>
        <button className={`ib${logScale ? " on" : ""}`} onClick={() => setLogScale((v) => !v)} title="Logaritmikus skála">log</button>
        {rp === null
          ? <button className="ib" onClick={startReplay} disabled={bars.length < 80} title="Visszajátszás">▶</button>
          : <button className="ib on" onClick={stopReplay} title="Vissza élőbe">●</button>}
        <button className="ib" onClick={snapshot} title="Kép mentése"><svg viewBox="0 0 16 16" aria-hidden><rect x="1.5" y="4" width="13" height="9.5" rx="1.5" fill="none" stroke="currentColor"/><circle cx="8" cy="8.7" r="2.6" fill="none" stroke="currentColor"/><path d="M5.5 4l1-2h3l1 2" fill="none" stroke="currentColor"/></svg></button>
        <button className="ib" onClick={fullscreen} title="Teljes képernyő"><svg viewBox="0 0 16 16" aria-hidden><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg></button>
        </div>
      </div>
      {rp !== null && (
        <div className="replay">
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Szünet" : "Lejátszás"}>{playing ? "❚❚" : "▶"}</button>
          <button onClick={() => { setPlaying(false); setRp((x) => Math.max(60, (x ?? 60) - 1)); }} aria-label="Egy gyertya vissza">‹</button>
          <button onClick={() => { setPlaying(false); setRp((x) => Math.min(bars.length, (x ?? 0) + 1)); }} aria-label="Egy gyertya előre">›</button>
          <input type="range" min={60} max={bars.length} value={rp} onChange={(e) => { setPlaying(false); setRp(Number(e.target.value)); }} aria-label="Pozíció" />
          <span className="when">{last ? fmtT(last.time) : ""}</span>
          <div className="seg">{SPEEDS.map((x, k) => <button key={x.k} className={k === speed ? "on" : ""} onClick={() => setSpeed(k)}>{x.k}</button>)}</div>
        </div>
      )}
      <div className="body">
        <div className="side" role="toolbar" aria-label="Rajzeszközök" aria-orientation="vertical">
          <button className={tool === "none" ? "on" : ""} onClick={() => { setTool("none"); setToast(null); pend.current = null; }} title="Kurzor (Esc)"><svg viewBox="0 0 16 16" aria-hidden><path d="M8 1v14M1 8h14" stroke="currentColor"/></svg></button>
          <button className={tool === "level" ? "on" : ""} onClick={() => pick("level")} title="Vízszintes szint"><svg viewBox="0 0 16 16" aria-hidden><path d="M1 8h14" stroke="currentColor" strokeWidth="1.5"/><circle cx="8" cy="8" r="1.8" fill="currentColor"/></svg></button>
          <button className={tool === "trend" ? "on" : ""} onClick={() => pick("trend")} title="Trendvonal (két kattintás)"><svg viewBox="0 0 16 16" aria-hidden><path d="M2 13L14 3" stroke="currentColor" strokeWidth="1.5"/><circle cx="2.5" cy="12.5" r="1.6" fill="currentColor"/><circle cx="13.5" cy="3.5" r="1.6" fill="currentColor"/></svg></button>
          <button className={tool === "alert" ? "on" : ""} onClick={() => pick("alert")} title="Ár-riasztás Telegramra"><svg viewBox="0 0 16 16" aria-hidden><path d="M4 11V7a4 4 0 018 0v4l1.5 1.5h-11zM6.5 14h3" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg></button>
          <span className="hsep" />
          <button onClick={undoUser} disabled={!user.length} title="Utolsó rajz visszavonása"><svg viewBox="0 0 16 16" aria-hidden><path d="M5 4L2 7l3 3M2 7h8a4 4 0 010 8H7" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg></button>
          <button onClick={clearUser} disabled={!user.length} title="Saját rajzok törlése"><svg viewBox="0 0 16 16" aria-hidden><path d="M3 4h10M6 4V2.5h4V4M4.5 4l.8 10h5.4l.8-10" fill="none" stroke="currentColor" strokeWidth="1.3"/></svg></button>
        </div>
        <div className="stack">
          <div className={`plot${tool !== "none" ? " drawing" : ""}`} ref={box} onClick={() => menu && setMenu(null)}>
            {err && <div className="err">{err}</div>}{toast && <div className="toast">{toast}</div>}<canvas className="vp" ref={vpCanvas} />
            {mob && hover !== null && hb && <div className="mohl">{fmtT(hb.time)} · Ny {fmtN(hb.open, inst.digits)} · Max {fmtN(hb.high, inst.digits)} · Min {fmtN(hb.low, inst.digits)} · Zár <b className={hb.close >= hb.open ? "up" : "dn"}>{fmtN(hb.close, inst.digits)}</b></div>}
            <div className="legend" aria-live="off">
              <div className="l1">
                <b className="sym">{inst.label}</b><span className="mut">· {tfLabel} · {inst.sub.split(" · ")[0]}</span><i className={`dot ${live ? "ok live" : "idle"}`} />
                {rp !== null && <span className="rpb">VISSZAJÁTSZÁS</span>}
              </div>
              {hb && (
                <div className="l2">
                  <span>Ny <b className={hb.close >= hb.open ? "up" : "dn"}>{fmtN(hb.open, inst.digits)}</b></span>
                  <span>Max <b className={hb.close >= hb.open ? "up" : "dn"}>{fmtN(hb.high, inst.digits)}</b></span>
                  <span>Min <b className={hb.close >= hb.open ? "up" : "dn"}>{fmtN(hb.low, inst.digits)}</b></span>
                  <span>Zár <b className={hb.close >= hb.open ? "up" : "dn"}>{fmtN(hb.close, inst.digits)}</b></span>
                  {hchg !== null && <b className={hchg >= 0 ? "up" : "dn"}>{hchg >= 0 ? "+" : ""}{hchg.toFixed(2)}%</b>}
                  {overlays.vol && <span>Vol <b>{fmtVol(hb.volume)}</b></span>}
                </div>
              )}
              {analysis && (
                <div className="l3">
                  {overlays.sma && <span style={{ color: "#e9b44c" }}>SMA200 {at(analysis.s200)}</span>}
                  {overlays.ema && <><span style={{ color: "#5ab0ff" }}>EMA20 {at(analysis.e20)}</span><span style={{ color: "#c39bff" }}>EMA50 {at(analysis.e50)}</span></>}
                  {overlays.bb && <span className="mut">BB {at(analysis.bb.up)} / {at(analysis.bb.dn)}</span>}
                  {overlays.vwap && TF_SEC[cfg.tf] < 86400 && <span style={{ color: "#ff8ad8" }}>VWAP {at(analysis.vw)}</span>}
                  <span className="mut">Szerkezet <b>{analysis.det.structure}</b></span>
                  {hover === null && rp === null && <span className="mut">Zárásig <b>{cd}</b></span>}
                </div>
              )}
            </div>
            {myAlerts.length > 0 && (
              <div className="alerts">
                {myAlerts.map((a) => <span key={a.id} className="al">🔔 {Number(a.price).toLocaleString("hu-HU")} {a.direction}{a.source !== "kézi" ? " · AI" : ""}<button onClick={() => cancelAlert(a.id)} aria-label="Riasztás törlése">×</button></span>)}
              </div>
            )}
          </div>
          <div className="pane" ref={rsiBox} hidden={!overlays.ind}><span className="pane-l">RSI 14 <b style={{ color: "#c39bff" }}>{analysis && hi >= 0 && analysis.rsi[hi] != null ? (analysis.rsi[hi] as number).toFixed(1) : ""}</b></span></div>
          <div className="pane" ref={macdBox} hidden={!overlays.ind}><span className="pane-l">MACD 12 26 9 {analysis && hi >= 0 && <><b style={{ color: "#5ab0ff" }}>{analysis.macd.line[hi] != null ? (analysis.macd.line[hi] as number).toFixed(inst.digits) : ""}</b> <b style={{ color: "#e9b44c" }}>{analysis.macd.signal[hi] != null ? (analysis.macd.signal[hi] as number).toFixed(inst.digits) : ""}</b></>}</span></div>
          <div className="pane" ref={lBox} hidden={!overlays.liq || !liqOk}><span className="pane-l">Likvidációk <b className="dn">long {liqHover ? fmtVol(liqHover.l) : "—"}</b> <b className="up">short {liqHover ? fmtVol(liqHover.s) : "—"}</b> <span className="mut">USD · OKX</span></span></div>
          <div className="pane" ref={dBox} hidden={!overlays.of || !!inst.stock}><span className="pane-l">Delta · CVD {analysis?.flow && hi >= 0 && analysis.flow[hi] && <b className={analysis.flow[hi].d >= 0 ? "up" : "dn"}>{fmtVol(analysis.flow[hi].d)}</b>}</span></div>
        </div>
      </div>
      {mob && !big && positions.length > 0 && last && (
        <div className="mpos">
          <h3>{positions.length} nyitott pozíció</h3>
          {positions.map((p) => {
            const risk = Math.abs(p.entry - p.init), d = (p.buy ? 1 : -1) * ((tick ?? last.close) - p.entry), rr = risk > 0 ? d / risk : 0;
            const tgt = p.targets[p.hit] ?? p.targets[p.targets.length - 1];
            return (
              <button key={p.id} className={p === shownPos ? "on" : ""} aria-pressed={p === shownPos} onClick={() => setSelPos(p.id)}>
                <span className="a"><em className={p.buy ? "up" : "dn"}>{p.buy ? "Long" : "Short"}</em>{p.who}</span>
                <b className={rr >= 0 ? "up" : "dn"}>{rr >= 0 ? "+" : "−"}{fmtN(Math.abs(rr), 2)}R</b>
                <span className="l">Belépő <i>{fmtN(p.entry, inst.digits)}</i></span><span className="l">Stop <i>{fmtN(p.stop, inst.digits)}</i></span><span className="l">Cél <i>{tgt == null ? "követő stop" : fmtN(tgt, inst.digits)}</i></span>
              </button>
            );
          })}
          <p>Az árak elmozdulása a belépőtől, díj nélkül. A kiválasztott pozíció szintjei látszanak a grafikonon.</p>
        </div>
      )}
    </div>
  );
}
