// The chart of the public pages: TradingView's open-source chart engine (Lightweight Charts, their logo stays on it) on our own live data, so the
// account's positions can be drawn on it and the chosen indicators survive a change of market. Prices are shifted to spot (lib/elo/en.ts).
import { ColorType, CrosshairMode, LineStyle, createChart, type IChartApi, type ISeriesApi, type ISeriesPrimitive, type SeriesMarker, type Time, type UTCTimestamp } from "lightweight-charts";
import { bollinger, emaLine, vwap } from "../indicators";
import type { Bar } from "../market";
import { dig } from "../names";
import { sma } from "../patterns";
import { eur, fpx, gapOf } from "./en";
import { isTest, openPnl, type ShowTrade } from "./show";

export const INDS = [["sma200", "SMA 200"], ["dc55", "Donchian Channels 55"], ["ema20", "EMA 20"], ["bb20", "Bollinger Bands 20"], ["vwap", "VWAP"], ["levels", "Key levels"], ["vol", "Volume"]] as const;
export type Ind = (typeof INDS)[number][0];
export const DEFAULT_INDS: Ind[] = ["sma200", "dc55", "vol"];
const UP = "#26a69a", DOWN = "#ef5350", BLUE = "#2962ff", ORANGE = "#ff9800";
type Vals = (number | null)[];
/** Highest high, lowest low and their middle over n bars, the current one included, as TradingView draws it. */
export function donchian(b: Bar[], n: number) { const up: Vals = [], dn: Vals = [], mid: Vals = []; for (let i = 0; i < b.length; i++) { if (i < n - 1) { up.push(null); dn.push(null); mid.push(null); continue; } let h = -Infinity, l = Infinity; for (let j = i - n + 1; j <= i; j++) { h = Math.max(h, b[j].high); l = Math.min(l, b[j].low); } up.push(h); dn.push(l); mid.push((h + l) / 2); } return { up, dn, mid }; }
export function linesOf(k: Ind, b: Bar[]): { v: Vals; c: string }[] {
  const c = b.map((x) => x.close);
  if (k === "sma200") return [{ v: sma(c, 200), c: "#7e9bff" }]; if (k === "ema20") return [{ v: emaLine(c, 20), c: "#e6c36a" }]; if (k === "vwap") return [{ v: vwap(b), c: "#c58af9" }];
  if (k === "dc55") { const d = donchian(b, 55); return [{ v: d.up, c: BLUE }, { v: d.dn, c: BLUE }, { v: d.mid, c: ORANGE }]; }
  if (k === "bb20") { const d = bollinger(c, 20, 2); return [{ v: d.up, c: "#5fb3b3" }, { v: d.dn, c: "#5fb3b3" }, { v: d.mid, c: "#c77d5a" }]; }
  return [];
}
const loc = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", ...o }); return (t: number) => f.format(new Date(t * 1000)); };
const HM = loc({ hour: "2-digit", minute: "2-digit" }), DM = loc({ day: "numeric", month: "short" }), FULL = loc({ weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Entry, stop and target as coloured areas with large labels, from the moment of entry to the right edge. */
class Position implements ISeriesPrimitive<Time> {
  t: ShowTrade | null = null; px = 0; fx = 1;
  constructor(private o: TvChart) {}
  updateAllViews() { this.o.onPaint(); }
  autoscaleInfo() { const t = this.t; if (!t) return null; const g = gapOf(t.symbol), v = [t.entry, t.stop, t.target].map((x) => x - g); return { priceRange: { minValue: Math.min(...v), maxValue: Math.max(...v) } }; }
  paneViews() { return [{ zOrder: () => "top" as const, renderer: () => ({ draw: (target: { useMediaCoordinateSpace: (f: (s: { context: CanvasRenderingContext2D; mediaSize: { width: number; height: number } }) => void) => void }) => target.useMediaCoordinateSpace(({ context: c, mediaSize: { width: W, height: H } }) => this.draw(c, W, H)) }) }]; }
  private draw(c: CanvasRenderingContext2D, W: number, H: number) {
    const o = this.o; c.textBaseline = "middle"; c.font = `500 ${o.big ? 14 : 11.5}px "Geist Variable", system-ui`; let ly0 = -99;
    for (const l of o.near()) { const y = Math.round(o.main.priceToCoordinate(l.p) ?? -99); if (y < 14 || y > H - 8) continue; c.strokeStyle = "rgba(190,200,225,.5)"; c.lineWidth = 1; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); c.stroke(); c.setLineDash([]); if (Math.abs(y - ly0) < 16) continue; ly0 = y; c.fillStyle = "#c3cbe0"; c.fillText(l.name, 14, y - 9); }
    const t = this.t; if (!t) return; const { chart, main, big } = this.o, g = gapOf(t.symbol), y = (p: number) => main.priceToCoordinate(p - g) ?? 0, x0 = Math.max(0, chart.timeScale().timeToCoordinate(this.o.slot(Date.parse(t.opened_at) / 1000)) ?? 0), ye = y(t.entry), ys = y(t.stop), yt = y(t.target);
    c.fillStyle = "rgba(38,166,154,.16)"; c.fillRect(x0, Math.min(ye, yt), W - x0, Math.abs(yt - ye)); c.fillStyle = "rgba(239,83,80,.16)"; c.fillRect(x0, Math.min(ye, ys), W - x0, Math.abs(ys - ye));
    const pnl = openPnl(t, this.px, this.fx), long = t.side === "buy", rows = [{ y: yt, p: t.target, c: UP, a: "TP", b: eur(openPnl(t, t.target, this.fx), true) }, { y: ye, p: t.entry, c: "#3d6bff", a: `${isTest(t) ? "TEST " : ""}${long ? "LONG" : "SHORT"}`, b: eur(pnl, true) }, { y: ys, p: t.stop, c: DOWN, a: "SL", b: eur(openPnl(t, t.stop, this.fx), true) }].sort((a, b) => a.y - b.y);
    const small = !big && W < 500, fs = big ? 18 : small ? 12.5 : 14, h = fs + (big ? 14 : 10); const ly = rows.map((r) => Math.max(h / 2 + 2, Math.min(H - h / 2 - 2, r.y))); for (let i = 1; i < 3; i++) ly[i] = Math.max(ly[i], ly[i - 1] + h + 3); for (let i = 2; i >= 0; i--) ly[i] = Math.min(ly[i], H - h / 2 - 2 - (2 - i) * (h + 3));
    rows.forEach((r, i) => {
      c.strokeStyle = r.c; c.lineWidth = big ? 2 : 1.5; c.beginPath(); c.moveTo(x0, r.y); c.lineTo(W, r.y); c.stroke();
      c.font = `700 ${fs}px "Geist Variable", system-ui`; const wa = c.measureText(r.a).width; c.font = `600 ${fs}px "Geist Mono Variable", monospace`; const px = fpx(t.symbol, r.p), wp = c.measureText(px).width, wb = small ? -11 : c.measureText(r.b).width, w = wa + wp + wb + 44, lx = Math.max(6, W - w - 10);
      c.fillStyle = r.c; c.beginPath(); c.roundRect(lx, ly[i] - h / 2, w, h, 7); c.fill(); c.fillStyle = "#fff"; c.font = `700 ${fs}px "Geist Variable", system-ui`; c.fillText(r.a, lx + 11, ly[i] + 1); c.font = `600 ${fs}px "Geist Mono Variable", monospace`; c.fillText(px, lx + 22 + wa, ly[i] + 1); c.globalAlpha = 0.86; if (!small) c.fillText(r.b, lx + 33 + wa + wp, ly[i] + 1); c.globalAlpha = 1;
    });
  }
}

export class TvChart {
  chart: IChartApi; main: ISeriesApi<"Candlestick">; private vol: ISeriesApi<"Histogram">; private extra: { k: Ind; s: ISeriesApi<"Line">[] }[] = []; private pos: Position; private dot: HTMLElement;
  private bars: Bar[] = []; private key = ""; private inds: Ind[] = []; private sec = 900; private lv: { name: string; price: number }[] = [];
  constructor(private el: HTMLElement, public big: boolean, private mini = 0) {   // mini: 1-4, a cell of the four-chart view; the logo is shown once
    const mono = '"Geist Variable", system-ui, sans-serif';
    this.chart = createChart(el, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#b2b8ba", fontSize: big ? 15 : mini ? 13 : 12, fontFamily: mono, attributionLogo: mini < 2 }, grid: { vertLines: { color: "rgba(255,255,255,.05)" }, horzLines: { color: "rgba(255,255,255,.05)" } }, crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: big ? 0.06 : 0.12, bottom: 0.2 } }, timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 6, tickMarkFormatter: (t: Time, k: number) => (k < 3 ? DM(t as number) : HM(t as number)) }, localization: { timeFormatter: (t: Time) => FULL(t as number) }, handleScroll: !big && !mini, handleScale: !big && !mini });
    this.main = this.chart.addCandlestickSeries({ upColor: UP, downColor: DOWN, wickUpColor: UP, wickDownColor: DOWN, borderVisible: false, priceLineStyle: LineStyle.Dotted });
    this.vol = this.chart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false }); this.chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    this.pos = new Position(this); this.main.attachPrimitive(this.pos); this.dot = document.createElement("i"); this.dot.className = "tv-dot"; el.appendChild(this.dot);
  }
  /** Start of the candle a moment belongs to. */
  slot(t: number): UTCTimestamp { const b = this.bars; let i = b.length - 1; while (i > 0 && b[i].time > t) i--; return (b[i]?.time ?? t) as UTCTimestamp; }
  private pt = (b: Bar) => { const g = gapOf(this.key); return { time: b.time as UTCTimestamp, open: b.open - g, high: b.high - g, low: b.low - g, close: b.close - g }; };
  private vt = (b: Bar) => ({ time: b.time as UTCTimestamp, value: b.volume, color: b.close >= b.open ? "rgba(38,166,154,.38)" : "rgba(239,83,80,.38)" });
  set(bars: Bar[], key: string, sec: number, fresh: boolean) {
    this.bars = bars; this.sec = sec; if (key !== this.key) { this.key = key; this.main.applyOptions({ priceFormat: { type: "custom", minMove: 10 ** -dig(key), formatter: (p: number) => fpx(key, p + gapOf(key)) } }); }
    this.main.setData(bars.map(this.pt)); this.vol.setData(this.inds.includes("vol") ? bars.map(this.vt) : []); this.draw(); if (fresh) this.live();
  }
  /** The forming candle changed. */
  tick() { const L = this.bars[this.bars.length - 1]; if (!L) return; this.main.update(this.pt(L)); if (this.inds.includes("vol")) this.vol.update(this.vt(L)); this.pos.px = L.close; this.onPaint(); }
  /** Back to the newest candle, with room on the right for the labels of an open position. */
  live() { const w = this.el.clientWidth - 70, sp = this.big ? 9 : w < 500 ? 7 : 8, room = this.pos.t ? (this.big ? 262 : w < 500 ? 118 : 205) : this.big ? 60 : 36, L = this.bars.length; this.chart.timeScale().setVisibleLogicalRange({ from: L - (w - room) / sp, to: L + room / sp }); }
  /** Two key levels above and two below the price. */
  near() { if (!this.inds.includes("levels")) return []; const g = gapOf(this.key), px = this.bars[this.bars.length - 1]?.close ?? 0, up = this.lv.filter((l) => l.price >= px).sort((a, b) => a.price - b.price).slice(0, 2), dn = this.lv.filter((l) => l.price < px).sort((a, b) => b.price - a.price).slice(0, 2); return [...up.reverse(), ...dn].map((l) => ({ name: l.name, p: l.price - g })); }
  focus(t: number) { const i = this.bars.findIndex((b) => b.time + this.sec > t), r = this.chart.timeScale().getVisibleLogicalRange(); if (i < 0 || !r) return; const n = r.to - r.from; if (i < r.from || i > r.to) this.chart.timeScale().setVisibleLogicalRange({ from: i - n / 2, to: i + n / 2 }); }
  show(inds: Ind[], levels: { name: string; price: number }[]) { const v = this.inds.includes("vol") !== inds.includes("vol"); this.inds = inds; this.lv = levels; if (v) this.vol.setData(inds.includes("vol") ? this.bars.map(this.vt) : []); this.draw(); }
  private draw() {
    for (const e of this.extra.filter((x) => !this.inds.includes(x.k))) { e.s.forEach((s) => this.chart.removeSeries(s)); } this.extra = this.extra.filter((x) => this.inds.includes(x.k)); const g = gapOf(this.key);
    for (const k of this.inds) { const L = linesOf(k, this.bars); if (!L.length) continue; let e = this.extra.find((x) => x.k === k); if (!e) { e = { k, s: L.map((l) => this.chart.addLineSeries({ color: l.c, lineWidth: this.big ? 2 : 1, priceLineVisible: false, lastValueVisible: !this.big && !this.mini, crosshairMarkerVisible: false, priceFormat: { type: "custom", minMove: 0.00001, formatter: (p: number) => fpx(this.key, p + gapOf(this.key)) }, autoscaleInfoProvider: k === "sma200" ? () => null : undefined })) }; this.extra.push(e); }
      L.forEach((l, i) => e!.s[i].setData(this.bars.flatMap((b, j) => (l.v[j] == null ? [] : [{ time: b.time as UTCTimestamp, value: l.v[j]! - g }])))); }
    this.main.applyOptions({});   // repaint, the key levels are drawn by the position layer
  }
  trades(tr: ShowTrade[], fx: number) {
    const mine = tr.filter((t) => t.symbol === this.key), first = this.bars[0]?.time ?? Infinity, was = this.pos.t?.id; this.pos.t = mine.filter((t) => !t.closed_at).sort((a, b) => +isTest(a) - +isTest(b))[0] ?? null; this.pos.fx = fx; this.pos.px = this.bars[this.bars.length - 1]?.close ?? 0;
    const m: SeriesMarker<Time>[] = []; for (const t of mine) { const o = Date.parse(t.opened_at) / 1000, c = t.closed_at ? Date.parse(t.closed_at) / 1000 : 0, up = t.side === "buy"; if (o > first) m.push({ time: this.slot(o), position: up ? "belowBar" : "aboveBar", shape: up ? "arrowUp" : "arrowDown", color: "#5b85ff", text: up ? "Long" : "Short", size: this.big ? 2 : 1 }); if (c > first) m.push({ time: this.slot(c), position: up ? "aboveBar" : "belowBar", shape: "circle", color: Number(t.pnl) > 0 ? UP : DOWN, text: eur(Number(t.pnl), true) }); }
    if (was !== this.pos.t?.id && this.bars.length) this.live();
    this.main.setMarkers(m.sort((a, b) => (a.time as number) - (b.time as number)));
  }
  /** Height of a market price on the chart. */
  yOf = (p: number) => this.main.priceToCoordinate(p - gapOf(this.key));
  /** Keeps the breathing dot on the live price. */
  onPaint = () => { const L = this.bars[this.bars.length - 1]; if (!L || !this.dot) return; const x = this.chart.timeScale().timeToCoordinate(L.time as UTCTimestamp), y = this.main.priceToCoordinate(L.close - gapOf(this.key)), on = x != null && y != null && x > 0 && x < this.chart.timeScale().width(); this.dot.style.opacity = on ? "1" : "0"; if (on) { this.dot.style.transform = `translate(${x}px,${y}px)`; this.dot.dataset.up = L.close >= L.open ? "1" : "0"; } };
  dispose() { this.chart.remove(); this.dot.remove(); }
}
