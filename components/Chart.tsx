"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createChart, CrosshairMode, LineStyle, type IChartApi, type ISeriesApi, type IPriceLine, type UTCTimestamp, type SeriesMarker, type Time } from "lightweight-charts";
import { CHART_INSTRUMENTS as INSTRUMENTS, RANGES, TF_SEC, TIMEFRAMES, loadInst, streamInst, type Bar, type TF } from "@/lib/market";
import { detect, ibsSignals, sma } from "@/lib/patterns";
import { macd, rsi } from "@/lib/indicators";
import { absorptionSignals, deltaSeries, volumeProfile } from "@/lib/orderflow";
import type { Alert, PaperTrade, Signal } from "@/lib/supabase";

export type WinCfg = { instrument: string; tf: TF };
export type AgentLine = { kind: "line"; t1: number; p1: number; t2: number; p2: number; label: string; color?: string };
export type AgentLevel = { kind: "level"; price: number; label: string; color?: string };
export type AgentDrawing = AgentLine | AgentLevel;
export type Overlays = { patterns: boolean; sma: boolean; ibs: boolean; ind: boolean; sig: boolean; of: boolean };
type UserDrawing = { id: number; kind: "level"; price: number } | { id: number; kind: "line"; t1: number; p1: number; t2: number; p2: number };
type Tool = "none" | "level" | "trend" | "alert";
const SPEEDS = [{ k: "1×", ms: 900 }, { k: "2×", ms: 450 }, { k: "5×", ms: 160 }];
const loadUser = (key: string): UserDrawing[] => { try { return JSON.parse(localStorage.getItem(`qd:draw:${key}`) || "[]"); } catch { return []; } };
const saveUser = (key: string, d: UserDrawing[]) => { try { localStorage.setItem(`qd:draw:${key}`, JSON.stringify(d)); } catch { /* storage unavailable */ } };

const COLORS: Record<string, string> = { gold: "#e9b44c", green: "#3ddc97", red: "#ff5e57", blue: "#5ab0ff", white: "#e8eef4" };

export default function Chart({ idx, cfg, onCfg, overlays, drawings, signals, paper = [], alerts = [], onContext, compact }: {
  idx: number; cfg: WinCfg; onCfg: (c: WinCfg) => void; overlays: Overlays; drawings: AgentDrawing[];
  signals: Signal[]; paper?: PaperTrade[]; alerts?: Alert[]; onContext: (idx: number, ctx: unknown) => void; compact?: boolean;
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
  const drawVP = useRef<() => void>(() => {});
  const rsiChart = useRef<IChartApi | null>(null), macdChart = useRef<IChartApi | null>(null);
  const rsiS = useRef<ISeriesApi<"Line"> | null>(null);
  const macdS = useRef<{ h: ISeriesApi<"Histogram">; l: ISeriesApi<"Line">; s: ISeriesApi<"Line"> } | null>(null);
  const pendingRange = useRef<number | null>(null);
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
      grid: { vertLines: { color: "rgba(39,50,61,.35)" }, horzLines: { color: "rgba(39,50,61,.35)" } },
      rightPriceScale: { borderColor: "#1c252e", minimumWidth: 78 }, timeScale: { borderColor: "#1c252e", timeVisible: true, secondsVisible: false },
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
    rsiChart.current = rc; macdChart.current = mc; dChart.current = dc;
    const sync = (r: { from: number; to: number } | null) => { if (!r) return; rc?.timeScale().setVisibleLogicalRange(r); mc?.timeScale().setVisibleLogicalRange(r); dc?.timeScale().setVisibleLogicalRange(r); requestAnimationFrame(() => drawVP.current()); };
    ch.timeScale().subscribeVisibleLogicalRangeChange(sync);
    ch.subscribeCrosshairMove((param) => {
      if (!param.time) { rc?.clearCrosshairPosition(); mc?.clearCrosshairPosition(); return; }
      if (rc && rsiS.current) rc.setCrosshairPosition(0, param.time, rsiS.current);
      if (mc && macdS.current) mc.setCrosshairPosition(0, param.time, macdS.current.l);
      if (dc && dS.current) dc.setCrosshairPosition(0, param.time, dS.current.c);
    });
    candle.current = ch.addCandlestickSeries({ upColor: "#3ddc97", downColor: "#ff5e57", borderVisible: false, wickUpColor: "#3ddc97", wickDownColor: "#ff5e57", priceFormat: { type: "price", precision: inst.digits, minMove: 1 / 10 ** inst.digits } });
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
    return () => { ro.disconnect(); dc?.remove(); dChart.current = null; dS.current = null; ch.remove(); rc?.remove(); mc?.remove(); chartRef.current = null; rsiChart.current = null; macdChart.current = null; rsiS.current = null; macdS.current = null; candle.current = null; extra.current = []; plines.current = []; };
  }, [inst.digits]);

  // data + live stream
  useEffect(() => {
    let cancelled = false;
    setErr(null); setLive(false); setBars([]); setRp(null); setPlaying(false);
    loadInst(inst, cfg.tf).then((b) => {
      if (cancelled) return;
      setBars(b);
      candle.current?.setData(b.map((x) => ({ ...x, time: x.time as UTCTimestamp })));
      chartRef.current?.timeScale().scrollToRealTime();
      if (pendingRange.current) { const d = pendingRange.current; pendingRange.current = null; setTimeout(() => showDays(d), 0); }
    }).catch((e) => !cancelled && setErr(String(e.message || e)));
    const stop = streamInst(inst, cfg.tf, (bar, closed) => {
      if (cancelled) return;
      setLive(true);
      if (rpRef.current === null) candle.current?.update({ ...bar, time: bar.time as UTCTimestamp });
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

  barsRef.current = bars;
  const view = useMemo(() => (rp === null ? bars : bars.slice(0, rp)), [bars, rp]);
  // replay: push the visible slice to the chart
  useEffect(() => {
    if (!candle.current || !bars.length) return;
    candle.current.setData(view.map((x) => ({ ...x, time: x.time as UTCTimestamp })));
    if (rp !== null) chartRef.current?.timeScale().scrollToRealTime();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rp]);
  useEffect(() => {
    if (!playing || rp === null) return;
    if (rp >= bars.length) { setPlaying(false); return; }
    const t = setTimeout(() => setRp((x) => (x === null ? x : Math.min(x + 1, bars.length))), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, rp, speed, bars.length]);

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
    return { det, s200, ibs, rsi: rsi(closes), macd: macd(closes), flow: hasFlow ? deltaSeries(view) : null, abs, prof };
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
    const markers: SeriesMarker<Time>[] = [];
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
      if (s.entry) plines.current.push(cs.createPriceLine({ price: s.entry, color: `${col}.7)`, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: `${tag} · belépő` }));
      if (s.stop) plines.current.push(cs.createPriceLine({ price: s.stop, color: "rgba(255,94,87,.5)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: `${tag} · stop` }));
      if (s.target) plines.current.push(cs.createPriceLine({ price: s.target, color: "rgba(61,220,151,.5)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: `${tag} · cél` }));
    });
    const tfSec = TF_SEC[cfg.tf];
    const snap = (iso: string) => { const t = Math.floor(new Date(iso).getTime() / 1000); return (Math.floor(t / tfSec) * tfSec) as UTCTimestamp; };
    const first = view[0]?.time ?? 0;
    const vis = (iso: string) => { const t = new Date(iso).getTime() / 1000; return t >= first && t <= (rp === null ? Infinity : lastT); };
    paper.filter((p) => p.symbol === cfg.instrument).forEach((p) => {
      const buy = p.side === "buy";
      if (vis(p.opened_at))
        markers.push({ time: snap(p.opened_at), position: buy ? "belowBar" : "aboveBar", color: "#e9b44c", shape: buy ? "arrowUp" : "arrowDown", text: `AI ${buy ? "vesz" : "elad"}` });
      if (p.closed_at && vis(p.closed_at))
        markers.push({ time: snap(p.closed_at), position: buy ? "aboveBar" : "belowBar", color: Number(p.pnl) >= 0 ? "#3ddc97" : "#ff5e57", shape: "circle", text: `${Number(p.r) >= 0 ? "+" : ""}${Number(p.r).toFixed(1)}R` });
      if (p.status === "nyitott" && rp === null) {
        plines.current.push(cs.createPriceLine({ price: p.entry, color: "#e9b44c", lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: `AI demó ${buy ? "long" : "short"} · belépő` }));
        plines.current.push(cs.createPriceLine({ price: p.stop, color: "#ff5e57", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "AI demó · stop" }));
        const tg = p.targets && p.targets.length ? p.targets : [p.target];
        tg.forEach((x, k) => plines.current.push(cs.createPriceLine({ price: Number(x), color: k < (p.tp_hit ?? 0) ? "rgba(61,220,151,.35)" : "#3ddc97", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `AI demó · ${k + 1}. cél${k < (p.tp_hit ?? 0) ? " ✓" : ""}` })));
      }
    });
    markers.sort((a, b) => (a.time as number) - (b.time as number));
    cs.setMarkers(markers);
  }, [analysis, overlays, drawings, user, alerts, signals, paper, cfg.instrument, cfg.tf, compact, rp]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis, overlays.ind]);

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
  }, [analysis, overlays.of]);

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
  const fmtT = (t: number) => new Date(t * 1000).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const chg = last && first ? (last.close / first.open - 1) * 100 : null;

  return (
    <div className={`win${compact ? " compact" : ""}`}>
      <div className="winbar">
        <div className="inst">
          {INSTRUMENTS.map((i) => (
            <button key={i.key} className={i.key === cfg.instrument ? "on" : ""} onClick={() => onCfg({ ...cfg, instrument: i.key })}>{i.label}</button>
          ))}
        </div>
        <div className="tfs">
          {TIMEFRAMES.map((t) => (
            <button key={t.key} title={t.title} className={t.key === cfg.tf ? "on" : ""} onClick={() => { setRange(null); onCfg({ ...cfg, tf: t.key }); }}>{t.label}</button>
          ))}
        </div>
      </div>
      <div className="quote">
        <span className="px">{last ? last.close.toLocaleString("hu-HU", { minimumFractionDigits: inst.digits, maximumFractionDigits: inst.digits }) : "—"}</span>
        {chg !== null && <span className={chg >= 0 ? "up" : "dn"}>{chg >= 0 ? "+" : ""}{chg.toFixed(2)}%</span>}
        <span className="meta"><i className={`dot ${live ? "ok live" : "idle"}`} />{inst.sub}</span>
        {analysis && <span className="meta">Szerkezet: <b>{analysis.det.structure}</b></span>}
        {analysis && overlays.ind && (() => { const r = analysis.rsi[analysis.rsi.length - 1]; return r !== null ? <span className="meta">RSI <b className={r >= 70 ? "dn" : r <= 30 ? "up" : ""}>{r.toFixed(0)}</b></span> : null; })()}
      </div>
      <div className="tools" role="toolbar" aria-label="Rajzeszközök">
        <button className={tool === "level" ? "on" : ""} onClick={() => pick("level")} title="Vízszintes szint">― Szint</button>
        <button className={tool === "trend" ? "on" : ""} onClick={() => pick("trend")} title="Trendvonal két ponttal">╱ Trend</button>
        <button className={tool === "alert" ? "on" : ""} onClick={() => pick("alert")} title="Ár-riasztás Telegramra">🔔 Riasztás</button>
        {user.length > 0 && <><button onClick={undoUser} title="Utolsó rajz visszavonása">↶</button><button onClick={clearUser}>Rajzok törlése</button></>}
        <span className="sp" />
        <div className="ranges" role="group" aria-label="Időtáv">
          {RANGES.map((r) => <button key={r.key} className={range === r.key ? "on" : ""} onClick={() => pickRange(r.key)} title={`Utolsó ${r.label.toLowerCase()} látszik`}>{r.label}</button>)}
        </div>
        {rp === null
          ? <button onClick={startReplay} disabled={bars.length < 80} title="Múltbeli gyertyák visszajátszása">▶ Visszajátszás</button>
          : <button className="on" onClick={stopReplay}>● Vissza élőbe</button>}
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
      {myAlerts.length > 0 && (
        <div className="alerts">
          {myAlerts.map((a) => <span key={a.id} className="al">🔔 {Number(a.price).toLocaleString("hu-HU")} {a.direction}{a.source !== "kézi" ? " · AI" : ""}<button onClick={() => cancelAlert(a.id)} aria-label="Riasztás törlése">×</button></span>)}
        </div>
      )}
      <div className={`plot${tool !== "none" ? " drawing" : ""}`} ref={box}>{err && <div className="err">{err}</div>}{toast && <div className="toast">{toast}</div>}<canvas className="vp" ref={vpCanvas} /></div>
      <div className="pane" ref={rsiBox} hidden={!overlays.ind}><span className="pane-l">RSI 14</span></div>
      <div className="pane" ref={macdBox} hidden={!overlays.ind}><span className="pane-l">MACD 12·26·9</span></div>
      <div className="pane" ref={dBox} hidden={!overlays.of || !!inst.stock}><span className="pane-l">Delta · CVD (vevő − eladó agresszor)</span></div>
    </div>
  );
}
