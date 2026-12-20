"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createChart, CrosshairMode, LineStyle, type IChartApi, type ISeriesApi, type IPriceLine, type UTCTimestamp, type SeriesMarker, type Time } from "lightweight-charts";
import { CHART_INSTRUMENTS as INSTRUMENTS, TIMEFRAMES, loadInst, streamInst, type Bar, type TF } from "@/lib/market";
import { detect, ibsSignals, sma } from "@/lib/patterns";
import type { PaperTrade, Signal } from "@/lib/supabase";

export type WinCfg = { instrument: string; tf: TF };
export type AgentLine = { kind: "line"; t1: number; p1: number; t2: number; p2: number; label: string; color?: string };
export type AgentLevel = { kind: "level"; price: number; label: string; color?: string };
export type AgentDrawing = AgentLine | AgentLevel;
export type Overlays = { patterns: boolean; sma: boolean; ibs: boolean };

const COLORS: Record<string, string> = { gold: "#e9b44c", green: "#3ddc97", red: "#ff5e57", blue: "#5ab0ff", white: "#e8eef4" };

export default function Chart({ idx, cfg, onCfg, overlays, drawings, signals, paper = [], onContext, compact }: {
  idx: number; cfg: WinCfg; onCfg: (c: WinCfg) => void; overlays: Overlays; drawings: AgentDrawing[];
  signals: Signal[]; paper?: PaperTrade[]; onContext: (idx: number, ctx: unknown) => void; compact?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candle = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const extra = useRef<ISeriesApi<"Line">[]>([]);
  const plines = useRef<IPriceLine[]>([]);
  const [bars, setBars] = useState<Bar[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const inst = INSTRUMENTS.find((i) => i.key === cfg.instrument) ?? INSTRUMENTS[0];

  // chart instance
  useEffect(() => {
    if (!box.current) return;
    const ch = createChart(box.current, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: "#7f8c98", fontFamily: "IBM Plex Mono, ui-monospace, monospace", fontSize: 11 },
      grid: { vertLines: { color: "rgba(39,50,61,.35)" }, horzLines: { color: "rgba(39,50,61,.35)" } },
      rightPriceScale: { borderColor: "#1c252e" }, timeScale: { borderColor: "#1c252e", timeVisible: true, secondsVisible: false },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "#4b5763", labelBackgroundColor: "#141b22" }, horzLine: { color: "#4b5763", labelBackgroundColor: "#141b22" } },
    });
    candle.current = ch.addCandlestickSeries({ upColor: "#3ddc97", downColor: "#ff5e57", borderVisible: false, wickUpColor: "#3ddc97", wickDownColor: "#ff5e57", priceFormat: { type: "price", precision: inst.digits, minMove: 1 / 10 ** inst.digits } });
    chartRef.current = ch;
    return () => { ch.remove(); chartRef.current = null; candle.current = null; extra.current = []; plines.current = []; };
  }, [inst.digits]);

  // data + live stream
  useEffect(() => {
    let cancelled = false;
    setErr(null); setLive(false); setBars([]);
    loadInst(inst, cfg.tf).then((b) => {
      if (cancelled) return;
      setBars(b);
      candle.current?.setData(b.map((x) => ({ ...x, time: x.time as UTCTimestamp })));
      chartRef.current?.timeScale().scrollToRealTime();
    }).catch((e) => !cancelled && setErr(String(e.message || e)));
    const stop = streamInst(inst, cfg.tf, (bar, closed) => {
      if (cancelled) return;
      setLive(true);
      candle.current?.update({ ...bar, time: bar.time as UTCTimestamp });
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

  const analysis = useMemo(() => {
    if (bars.length < 30) return null;
    const closed = bars.slice(0, -1);
    const det = detect(closed);
    const s200 = sma(bars.map((b) => b.close), 200);
    const ibs = ibsSignals(closed);
    return { det, s200, ibs };
  }, [bars.length, bars[bars.length - 2]?.close]); // recompute when a bar closes

  // overlays + agent drawings
  useEffect(() => {
    const ch = chartRef.current, cs = candle.current;
    if (!ch || !cs || !analysis) return;
    extra.current.forEach((s) => ch.removeSeries(s)); extra.current = [];
    plines.current.forEach((p) => cs.removePriceLine(p)); plines.current = [];
    const addLine = (pts: { time: number; value: number }[], color: string, width = 1, style = LineStyle.Solid) => {
      const uniq = pts.filter((p, i, a) => i === 0 || p.time > a[i - 1].time);
      if (uniq.length < 1) return;
      const s = ch.addLineSeries({ color, lineWidth: width as 1, lineStyle: style, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      s.setData(uniq.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
      extra.current.push(s);
    };
    if (overlays.sma) {
      const pts = bars.map((b, i) => ({ time: b.time, value: analysis.s200[i] })).filter((p): p is { time: number; value: number } => p.value !== null);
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
    if (overlays.ibs && cfg.tf === "1d") {
      analysis.ibs.out.slice(-20).forEach((s) => markers.push({ time: s.time as UTCTimestamp, position: s.kind === "buy" ? "belowBar" : "aboveBar", color: s.kind === "buy" ? "#3ddc97" : "#d77cff", shape: s.kind === "buy" ? "arrowUp" : "arrowDown", text: s.kind === "buy" ? "IBS" : "ki" }));
    }
    drawings.forEach((d) => {
      if (d.kind === "line") addLine([{ time: d.t1, value: d.p1 }, { time: d.t2, value: d.p2 }].sort((a, b) => a.time - b.time), COLORS[d.color || "gold"], 2);
      else plines.current.push(cs.createPriceLine({ price: d.price, color: COLORS[d.color || "gold"], lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: d.label }));
    });
    signals.filter((s) => s.symbol === cfg.instrument && s.status === "nyitott").slice(0, 2).forEach((s) => {
      if (s.entry) plines.current.push(cs.createPriceLine({ price: s.entry, color: "rgba(232,238,244,.55)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "jel belépő" }));
      if (s.stop) plines.current.push(cs.createPriceLine({ price: s.stop, color: "rgba(255,94,87,.55)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "jel stop" }));
      if (s.target) plines.current.push(cs.createPriceLine({ price: s.target, color: "rgba(61,220,151,.55)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: "jel cél" }));
    });
    const tfSec = { "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 }[cfg.tf];
    const snap = (iso: string) => { const t = Math.floor(new Date(iso).getTime() / 1000); return (Math.floor(t / tfSec) * tfSec) as UTCTimestamp; };
    const first = bars[0]?.time ?? 0;
    paper.filter((p) => p.symbol === cfg.instrument).forEach((p) => {
      const buy = p.side === "buy";
      if (new Date(p.opened_at).getTime() / 1000 >= first)
        markers.push({ time: snap(p.opened_at), position: buy ? "belowBar" : "aboveBar", color: "#e9b44c", shape: buy ? "arrowUp" : "arrowDown", text: `AI ${buy ? "vesz" : "elad"}` });
      if (p.closed_at && new Date(p.closed_at).getTime() / 1000 >= first)
        markers.push({ time: snap(p.closed_at), position: buy ? "aboveBar" : "belowBar", color: Number(p.pnl) >= 0 ? "#3ddc97" : "#ff5e57", shape: "circle", text: `${Number(p.r) >= 0 ? "+" : ""}${Number(p.r).toFixed(1)}R` });
      if (p.status === "nyitott") {
        plines.current.push(cs.createPriceLine({ price: p.entry, color: "#e9b44c", lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: `AI ${buy ? "long" : "short"}` }));
        plines.current.push(cs.createPriceLine({ price: p.stop, color: "#ff5e57", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "AI stop" }));
        const tg = p.targets && p.targets.length ? p.targets : [p.target];
        tg.forEach((x, k) => plines.current.push(cs.createPriceLine({ price: Number(x), color: k < (p.tp_hit ?? 0) ? "rgba(61,220,151,.35)" : "#3ddc97", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `C${k + 1}${k < (p.tp_hit ?? 0) ? " ✓" : ""}` })));
      }
    });
    markers.sort((a, b) => (a.time as number) - (b.time as number));
    cs.setMarkers(markers);
  }, [analysis, overlays, drawings, signals, paper, cfg.instrument, cfg.tf, compact]);

  // context for the analyst
  useEffect(() => {
    if (!analysis || !bars.length) return;
    const last = bars[bars.length - 1];
    const prevClosed = bars[bars.length - 2];
    const ibsToday = prevClosed && prevClosed.high !== prevClosed.low ? (prevClosed.close - prevClosed.low) / (prevClosed.high - prevClosed.low) : null;
    onContext(idx, {
      window: idx, instrument: cfg.instrument, feed: inst.sub, timeframe: cfg.tf, last_price: last.close,
      structure: analysis.det.structure, sma200: analysis.s200[analysis.s200.length - 1],
      ibs_last_closed: ibsToday, ibs_in_position: analysis.ibs.inPos,
      swings: analysis.det.swings.slice(-8), recent_pattern_signals: analysis.det.sigs.slice(-6),
      candles: bars.slice(-120).map((b) => [b.time, +b.open.toFixed(inst.digits), +b.high.toFixed(inst.digits), +b.low.toFixed(inst.digits), +b.close.toFixed(inst.digits)]),
    });
  }, [analysis, idx, cfg.instrument, cfg.tf]);

  const last = bars[bars.length - 1], first = bars[bars.length - 25];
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
            <button key={t.key} className={t.key === cfg.tf ? "on" : ""} onClick={() => onCfg({ ...cfg, tf: t.key })}>{t.label}</button>
          ))}
        </div>
      </div>
      <div className="quote">
        <span className="px">{last ? last.close.toLocaleString("hu-HU", { minimumFractionDigits: inst.digits, maximumFractionDigits: inst.digits }) : "—"}</span>
        {chg !== null && <span className={chg >= 0 ? "up" : "dn"}>{chg >= 0 ? "+" : ""}{chg.toFixed(2)}%</span>}
        <span className="meta"><i className={`dot ${live ? "ok live" : "idle"}`} />{inst.sub}</span>
        {analysis && <span className="meta">Szerkezet: <b>{analysis.det.structure}</b></span>}
      </div>
      <div className="plot" ref={box}>{err && <div className="err">{err}</div>}</div>
    </div>
  );
}
