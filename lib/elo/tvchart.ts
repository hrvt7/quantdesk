// The chart of the public pages: TradingView's open-source chart engine (Lightweight Charts, their logo stays on it) on our own live data, so the
// account's positions can be drawn on it and the chosen indicators survive a change of market. Prices are shifted to spot (lib/elo/en.ts).
import { ColorType, CrosshairMode, LineStyle, createChart, type AutoscaleInfo, type IChartApi, type IPriceLine, type Logical, type ISeriesApi, type ISeriesPrimitive, type SeriesMarker, type Time, type UTCTimestamp } from "lightweight-charts";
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

/** Which candle is being read out, and which line is being explained. */
type Point = { t: number | null; k: Ind | null };
/** The candles themselves: soft corners, light falling from above, and a glow on the one that is forming. The series below stays for scale and prices. */
class Candles implements ISeriesPrimitive<Time> {
  constructor(private o: TvChart) {}
  paneViews() { return [{ zOrder: () => "normal" as const, renderer: () => ({ draw: (target: { useBitmapCoordinateSpace: (f: (s: { context: CanvasRenderingContext2D; horizontalPixelRatio: number; verticalPixelRatio: number }) => void) => void }) => target.useBitmapCoordinateSpace((s) => this.draw(s.context, s.horizontalPixelRatio, s.verticalPixelRatio)) }) }]; }
  private draw(c: CanvasRenderingContext2D, hr: number, vr: number) {
    const { chart, main } = this.o, ts = chart.timeScale(), v = ts.getVisibleLogicalRange(), all = this.o.drawn(); if (!v || !all.length) return;
    const sp = ts.options().barSpacing, a = Math.max(0, Math.floor(v.from)), z = Math.min(all.length - 1, Math.ceil(v.to)), wick = Math.max(1, Math.round(hr * (sp > 11 ? 1.5 : 1))); let w = Math.max(1, Math.round(sp * 0.72 * hr)); if (w > 2 && (w - wick) % 2) w--;
    const pt = this.o.pt0.t; if (pt != null) { const i = all.findIndex((q) => q.time === pt), x0 = i < 0 ? null : ts.logicalToCoordinate(i as Logical), e = this.o.glow(); if (x0 != null && i >= a) { const y = (p: number) => (main.priceToCoordinate(p) ?? 0) * vr, m = 9 * vr, W = (sp + 8) * hr, t = y(all[i].high) - m, hh = y(all[i].low) - t + m; c.beginPath(); c.roundRect(x0 * hr - W / 2, t, W, hh, Math.min(8 * hr, W / 2)); c.fillStyle = `rgba(255,192,74,${(0.1 + 0.08 * e).toFixed(3)})`; c.fill(); c.lineWidth = 1.5 * hr; c.strokeStyle = `rgba(255,205,110,${(0.55 + 0.4 * e).toFixed(3)})`; c.stroke(); } }
    for (let i = a; i <= z; i++) {
      const b = all[i], x0 = ts.logicalToCoordinate(i as Logical); if (x0 == null) continue; const y = (p: number) => Math.round((main.priceToCoordinate(p) ?? 0) * vr), up = b.close >= b.open, x = Math.round(x0 * hr) - (w >> 1), top = y(Math.max(b.open, b.close)), h = Math.max(Math.round(vr * 1.5), y(Math.min(b.open, b.close)) - top), hi = y(b.high), lo = y(b.low);
      c.fillStyle = up ? "#3fb8a9" : "#e5605e"; c.fillRect(x + ((w - wick) >> 1), hi, wick, lo - hi);
      const g = c.createLinearGradient(0, top, 0, top + Math.max(h, 14 * vr)); g.addColorStop(0, up ? "#58dbc9" : "#ff8a83"); g.addColorStop(1, up ? "#1d9384" : "#d23f42"); c.fillStyle = g;
      if (i === all.length - 1 && sp > 6) { c.shadowColor = up ? "rgba(60,220,200,.75)" : "rgba(255,95,90,.75)"; c.shadowBlur = 16 * hr; }
      c.beginPath(); c.roundRect(x, top, w, h, Math.min(w * 0.2, h / 2, 3 * hr)); c.fill(); c.shadowBlur = 0;
    }
  }
}
/** An open position the way a trading terminal shows it: thin lines edge to edge, prices as small tags on the price scale, a few words in the
 *  empty strip right of the newest candle, and the running result as a light band between entry and price. A stop or target outside the picture is named at the top or bottom edge. */
class Position implements ISeriesPrimitive<Time> {
  t: ShowTrade | null = null; px = 0; fx = 1;
  constructor(private o: TvChart) {}
  updateAllViews() { this.o.onPaint(); }
  paneViews() { return [{ zOrder: () => "bottom" as const, renderer: () => ({ draw: (target: { useMediaCoordinateSpace: (f: (s: { context: CanvasRenderingContext2D; mediaSize: { width: number; height: number } }) => void) => void }) => target.useMediaCoordinateSpace(({ context: c, mediaSize: { width: W, height: H } }) => this.draw(c, W, H)) }) }]; }
  private draw(c: CanvasRenderingContext2D, W: number, H: number) {
    const { chart, main, big, small } = this.o, fs = big ? 15 : small ? 11 : 12.5, t = this.t, used: number[] = []; c.textBaseline = "middle"; c.textAlign = "right";
    if (t) {
      const g = gapOf(t.symbol), y = (p: number) => main.priceToCoordinate(p - g) ?? -999, x0 = Math.max(0, chart.timeScale().timeToCoordinate(this.o.slot(Date.parse(t.opened_at) / 1000)) ?? 0), ye = y(t.entry), yp = y(this.px), pnl = openPnl(t, this.px, this.fx), long = t.side === "buy";
      if (ye > -900 && yp > -900) { c.fillStyle = pnl >= 0 ? "rgba(38,166,154,.17)" : "rgba(239,83,80,.17)"; c.fillRect(x0, Math.min(ye, yp), W - x0, Math.abs(yp - ye)); }
      const rows = [{ p: t.target, c: "#4fd1c0", a: "TP", b: eur(openPnl(t, t.target, this.fx), true) }, { p: t.entry, c: "#86a4ff", a: `${isTest(t) ? "TEST " : ""}${long ? "LONG" : "SHORT"}`, b: eur(pnl, true) }, { p: t.stop, c: "#ff8583", a: "SL", b: eur(openPnl(t, t.stop, this.fx), true) }];
      for (const r of rows) {
        const yy = y(r.p), off = yy < 2 ? -1 : yy > H - 2 ? 1 : 0, txt = off ? `${off < 0 ? "↑" : "↓"} ${r.a} ${fpx(t.symbol, r.p)}` : `${r.a} ${r.b}`; let ty = off < 0 ? fs : off > 0 ? H - fs : yy - fs * 0.8; while (used.some((u) => Math.abs(u - ty) < fs + 3)) ty += off > 0 ? -(fs + 4) : fs + 4; used.push(ty);
        c.font = `600 ${fs}px "Geist Variable", system-ui`; c.lineWidth = 4; c.lineJoin = "round"; c.strokeStyle = "rgba(10,11,13,.85)"; c.strokeText(txt, W - 7, ty); c.fillStyle = r.c; c.fillText(txt, W - 7, ty);
      }
    }
    for (const l of this.o.waiting()) { const y = Math.round(main.priceToCoordinate(l.p) ?? -99); if (y < fs || y > H - 4) continue; c.strokeStyle = "rgba(255,192,74,.75)"; c.lineWidth = 1.5; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); const ty = l.side > 0 ? y - fs * 0.8 : y + fs; used.push(ty); c.font = `600 ${fs}px "Geist Variable", system-ui`; c.fillStyle = "#ffc04a"; c.fillText(l.side > 0 ? "Long above" : "Short below", W - 7, ty); }
    c.font = `500 ${fs - 1}px "Geist Variable", system-ui`;
    for (const l of this.o.near()) { const y = Math.round(main.priceToCoordinate(l.p) ?? -99); if (y < 14 || y > H - 8) continue; c.strokeStyle = "rgba(190,200,225,.26)"; c.lineWidth = 1; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); c.stroke(); c.setLineDash([]); if (used.some((u) => Math.abs(u - (y - 9)) < fs + 2)) continue; used.push(y - 9); c.fillStyle = "rgba(195,203,224,.72)"; c.fillText(l.name.replace("Previous", "Prev"), W - 7, y - 9); }
  }
}

export class TvChart {
  chart: IChartApi; main: ISeriesApi<"Candlestick">; private vol: ISeriesApi<"Histogram">; private extra: { k: Ind; s: ISeriesApi<"Line">[] }[] = []; private pos: Position; private dot: HTMLElement;
  private bars: Bar[] = []; private key = ""; private inds: Ind[] = []; private sec = 900; private lv: { name: string; price: number }[] = [];
  private lines: IPriceLine[] = []; private lineKey = ""; private shown: number | null = null; private bar = 0; private hi = 0; private lo = 0; private raf = 0; private want: [number, number] | null = null; private view: [number, number] | null = null; private calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches; small = false; private cur: Bar[] = []; private waits: { side: 1 | -1; price: number }[] = [];
  /** On the stream: move in by itself when the price is close to the target or the stop. */
  auto = false; pt0: Point = { t: null, k: null }; private rev: { k: Ind; t: number } | null = null; private beat: ReturnType<typeof setInterval> | null = null; private z = 1; private zone: "" | "tp" | "sl" = ""; private lvl: HTMLElement;
  constructor(private el: HTMLElement, public big: boolean, private mini = 0) {   // mini: 1-4, a cell of the four-chart view; the logo is shown once
    const mono = '"Geist Variable", system-ui, sans-serif';
    this.chart = createChart(el, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#c3c8ca", fontSize: big ? 17 : mini ? 13 : 13, fontFamily: mono, attributionLogo: mini < 2 }, grid: { vertLines: { color: "rgba(255,255,255,.05)" }, horzLines: { color: "rgba(255,255,255,.05)" } }, crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.16 } }, timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 6, tickMarkFormatter: (t: Time, k: number) => (k < 3 ? DM(t as number) : HM(t as number)) }, localization: { timeFormatter: (t: Time) => FULL(t as number) }, handleScroll: !big && !mini, handleScale: !big && !mini });
    this.main = this.chart.addCandlestickSeries({ upColor: "transparent", downColor: "transparent", wickUpColor: "transparent", wickDownColor: "transparent", borderVisible: false, priceLineStyle: LineStyle.Dotted, priceLineColor: "#e8ebec", autoscaleInfoProvider: (base: () => AutoscaleInfo | null) => this.fit(base()) });
    this.vol = this.chart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false }); this.chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.88, bottom: 0 } });
    this.pos = new Position(this); this.main.attachPrimitive(this.pos); this.main.attachPrimitive(new Candles(this)); this.dot = document.createElement("i"); this.dot.className = "tv-dot"; el.appendChild(this.dot); this.lvl = document.createElement("i"); this.lvl.className = "tv-lvl"; el.appendChild(this.lvl);
  }
  /** The picture belongs to the candles: the entry stays in it, a stop or target only when it is near. The range glides to its new size. */
  private fit(a: AutoscaleInfo | null): AutoscaleInfo | null {
    if (!a?.priceRange) return a; let { minValue: lo, maxValue: hi } = a.priceRange; const n = hi - lo, t = this.pos?.t;
    if (!t) for (const w of this.waiting()) { if (w.p < lo && a.priceRange.minValue - w.p < n * 0.3) lo = w.p; if (w.p > hi && w.p - a.priceRange.maxValue < n * 0.3) hi = w.p; }
    if (t && n > 0) { const g = gapOf(t.symbol); for (const [p, far] of this.zone ? [[(this.zone === "tp" ? t.target : t.stop) - g, 9]] : [[t.entry - g, 1], [t.stop - g, 0.3], [t.target - g, 0.3]]) { if (p < lo && a.priceRange.minValue - p < n * far) lo = p; if (p > hi && p - a.priceRange.maxValue < n * far) hi = p; } }
    // the line on show counts too when it is not far; the candles keep most of the picture
    if (this.auto && !this.zone) for (const v of this.ends) { if (v < lo && a.priceRange.minValue - v < n * 0.4) lo = v; if (v > hi && v - a.priceRange.maxValue < n * 0.4) hi = v; }
    this.want = [lo, hi]; if (!this.view || this.calm || this.mini) this.view = this.want; else if (!this.raf && (this.view[0] !== lo || this.view[1] !== hi)) this.raf = requestAnimationFrame(this.step); return { ...a, priceRange: { minValue: this.view[0], maxValue: this.view[1] } };
  }
  /** The candles as they stand on the picture right now, the forming one on its way to the price. */
  drawn() { return this.cur; }
  /** Start of the candle a moment belongs to. */
  slot(t: number): UTCTimestamp { const b = this.bars; let i = b.length - 1; while (i > 0 && b[i].time > t) i--; return (b[i]?.time ?? t) as UTCTimestamp; }
  private pt = (b: Bar) => { const g = gapOf(this.key); return { time: b.time as UTCTimestamp, open: b.open - g, high: b.high - g, low: b.low - g, close: b.close - g }; };
  private vt = (b: Bar) => ({ time: b.time as UTCTimestamp, value: b.volume, color: b.close >= b.open ? "rgba(38,166,154,.38)" : "rgba(239,83,80,.38)" });
  set(bars: Bar[], key: string, sec: number, fresh: boolean) {
    this.bars = bars; this.sec = sec; this.shown = null; if (fresh || key !== this.key) this.view = null; if (key !== this.key) { this.key = key; this.main.applyOptions({ priceFormat: { type: "custom", minMove: 10 ** -dig(key), formatter: (p: number) => fpx(key, p + gapOf(key)) } }); }
    this.cur = bars.map((b) => ({ ...b, ...this.pt(b), time: b.time })); this.main.setData(bars.map(this.pt)); this.vol.setData(this.inds.includes("vol") ? bars.map(this.vt) : []); this.draw(); if (fresh) this.live(); this.wake();
  }
  /** The forming candle changed: it glides to the new price, so the chart is in motion and does not jump. */
  tick() {
    const L = this.bars[this.bars.length - 1]; if (!L) return; if (this.inds.includes("vol")) this.vol.update(this.vt(L));
    if (this.shown == null || L.time !== this.bar) { this.shown = L.time === this.bar || this.shown == null ? L.close : L.open; this.bar = L.time; this.hi = Math.max(L.open, this.shown); this.lo = Math.min(L.open, this.shown); }
    this.look(L.close); if (this.calm || this.mini || document.hidden) { this.shown = L.close; this.paint(L); return; } if (!this.raf) this.raf = requestAnimationFrame(this.step);
  }
  /** Prices also arrive without a tick: look again and let the picture move if it has to. */
  private wake() { const L = this.bars[this.bars.length - 1]; if (!L) return; this.look(L.close); if (!this.calm && !this.mini && !document.hidden && this.auto && this.z !== (this.zone ? 1.75 : 1) && !this.raf) this.raf = requestAnimationFrame(this.step); }
  /** Levels a rule is waiting for, while the account is flat. */
  wait(l: { side: 1 | -1; price: number }[]) { this.waits = l; this.main.applyOptions({}); }
  /** The candle at time t glows while it is read out; the line k is brought into the picture while it is explained. */
  point(t: number | null, k: Ind | null) { this.pt0 = { t, k }; if (this.beat) clearInterval(this.beat); this.beat = t != null && !this.calm ? setInterval(() => this.main.applyOptions({}), 90) : null; this.main.applyOptions({}); }
  glow() { return this.calm ? 1 : 0.5 + 0.5 * Math.sin(performance.now() / 420); }
  waiting() { const g = gapOf(this.key); return !this.pos || this.pos.t ? [] : this.waits.map((x) => ({ side: x.side, p: x.price - g })); }
  /** Moves in within the last 15% of the way to the target or the stop, and out again once 25% is left. */
  private look(px: number) { const t = this.pos.t; if (!t || !this.auto) { this.zone = ""; return; } const left = (p: number) => (p - px) / (p - t.entry), lim = (k: string) => (this.zone === k ? 0.25 : 0.15); this.zone = left(t.target) < lim("tp") ? "tp" : left(t.stop) < lim("sl") ? "sl" : ""; }
  private paint(L: Bar) { const s = this.shown ?? L.close; this.hi = Math.max(this.hi, s); this.lo = Math.min(this.lo, s); const done = s === L.close; const p = this.pt({ ...L, close: s, high: done ? L.high : Math.max(this.hi, L.open), low: done ? L.low : Math.min(this.lo, L.open) }), n = this.cur.length, now = { ...L, ...p, time: L.time }; if (n && this.cur[n - 1].time === L.time) this.cur[n - 1] = now; else { const q = this.bars[this.bars.length - 2]; if (n && q?.time === this.cur[n - 1].time) this.cur[n - 1] = { ...q, ...this.pt(q), time: q.time }; this.cur.push(now); } this.main.update(p); this.pos.px = s; this.onPaint(); }
  private step = () => {
    this.raf = 0; const L = this.bars[this.bars.length - 1]; if (!L) return; const d = L.close - (this.shown ?? L.close), eps = Math.abs(L.close) * 2e-6; this.shown = Math.abs(d) < eps ? L.close : (this.shown ?? L.close) + d * 0.14; let more = this.shown !== L.close;
    if (this.view && this.want) { const [a, b] = this.view, [p, q] = this.want, n = Math.max(q - p, 1e-9); if (Math.abs(a - p) + Math.abs(b - q) > n * 0.002) { this.view = [a + (p - a) * 0.12, b + (q - b) * 0.12]; more = true; } else this.view = this.want; }
    const goal = this.zone ? 1.75 : 1; if (this.z !== goal) { this.z = Math.abs(goal - this.z) < 0.004 ? goal : this.z + (goal - this.z) * 0.07; this.follow(); more = true; }
    this.paint(L); if (more) this.raf = requestAnimationFrame(this.step);
  };
  /** Back to the newest candle, large enough to see it move. */
  live() { this.view = null; this.follow(); }
  /** Keep the newest candle in its place. */
  follow() { const W = this.el.clientWidth; this.small = !this.big && W < 500; const w = W - (this.big ? 92 : 70), sp = (this.big ? 15 : this.mini ? 8 : this.small ? 10 : 13) * this.z, room = this.big ? 118 : this.mini ? 30 : this.small ? 88 : 124, L = this.bars.length; this.chart.timeScale().setVisibleLogicalRange({ from: L - (w - room) / sp, to: L + room / sp }); }
  /** Two key levels above and two below the price. */
  near() { if (!this.inds.includes("levels")) return []; const g = gapOf(this.key), px = this.bars[this.bars.length - 1]?.close ?? 0, up = this.lv.filter((l) => l.price >= px).sort((a, b) => a.price - b.price).slice(0, 2), dn = this.lv.filter((l) => l.price < px).sort((a, b) => b.price - a.price).slice(0, 2); return [...up.reverse(), ...dn].map((l) => ({ name: l.name, p: l.price - g })); }
  focus(t: number) { const i = this.bars.findIndex((b) => b.time + this.sec > t), r = this.chart.timeScale().getVisibleLogicalRange(); if (i < 0 || !r) return; const n = r.to - r.from; if (i < r.from || i > r.to) this.chart.timeScale().setVisibleLogicalRange({ from: i - n / 2, to: i + n / 2 }); }
  show(inds: Ind[], levels: { name: string; price: number }[]) { const v = this.inds.includes("vol") !== inds.includes("vol"), nu = this.auto && !this.calm && this.bars.length ? inds.find((k) => k !== "vol" && k !== "levels" && !this.inds.includes(k)) : undefined; this.inds = inds; if (nu) { const run = !!this.rev; this.rev = { k: nu, t: performance.now() }; if (!run) requestAnimationFrame(this.sweep); } this.lv = levels; if (v) this.vol.setData(inds.includes("vol") ? this.bars.map(this.vt) : []); this.draw(); }
  /** Newest values of the lines on the chart. */
  private ends: number[] = [];
  /** A line that was just switched on is drawn from left to right. */
  private sweep = () => { if (!this.rev) return; if (performance.now() - this.rev.t > 1300) this.rev = null; this.draw(); if (this.rev) requestAnimationFrame(this.sweep); };
  private draw() {
    const from = Math.max(0, Math.floor(this.chart.timeScale().getVisibleLogicalRange()?.from ?? 0)), q = this.rev ? Math.min(1, (performance.now() - this.rev.t) / 1200) : 1, till = this.rev ? from + (this.bars.length - from) * (1 - (1 - q) ** 3) : Infinity; this.ends = [];
    for (const e of this.extra.filter((x) => !this.inds.includes(x.k))) { e.s.forEach((s) => this.chart.removeSeries(s)); } this.extra = this.extra.filter((x) => this.inds.includes(x.k)); const g = gapOf(this.key);
    for (const k of this.inds) { const L = linesOf(k, this.bars); if (!L.length) continue; for (const l of L) { const v = l.v[l.v.length - 1]; if (v != null) this.ends.push(v - g); } let e = this.extra.find((x) => x.k === k); if (!e) { e = { k, s: L.map((l) => this.chart.addLineSeries({ color: l.c, lineWidth: this.big || this.auto ? 2 : 1, priceLineVisible: false, lastValueVisible: !this.big && !this.mini, crosshairMarkerVisible: false, priceFormat: { type: "custom", minMove: 0.00001, formatter: (p: number) => fpx(this.key, p + gapOf(this.key)) }, autoscaleInfoProvider: () => null })) }; this.extra.push(e); }
      L.forEach((l, i) => e!.s[i].setData(this.bars.flatMap((b, j) => (l.v[j] == null || (this.rev?.k === k && j > till) ? [] : [{ time: b.time as UTCTimestamp, value: l.v[j]! - g }])))); }
    this.main.applyOptions({});   // repaint, the key levels are drawn by the position layer
  }
  trades(tr: ShowTrade[], fx: number) {
    const mine = tr.filter((t) => t.symbol === this.key), first = this.bars[0]?.time ?? Infinity, was = this.pos.t?.id; this.pos.t = mine.filter((t) => !t.closed_at).sort((a, b) => +isTest(a) - +isTest(b))[0] ?? null; this.pos.fx = fx; this.pos.px = this.bars[this.bars.length - 1]?.close ?? 0;
    const t = this.pos.t, k = t ? `${t.id}|${t.stop}|${t.target}|${gapOf(t.symbol)}` : ""; if (k !== this.lineKey) { this.lineKey = k; this.lines.forEach((l) => this.main.removePriceLine(l)); const g = t ? gapOf(t.symbol) : 0; this.lines = t ? [[t.target, UP, LineStyle.Dashed], [t.entry, "#3d6bff", LineStyle.Solid], [t.stop, DOWN, LineStyle.Dashed]].map(([p, color, lineStyle]) => this.main.createPriceLine({ price: (p as number) - g, color: color as string, lineStyle: lineStyle as LineStyle, lineWidth: 1, axisLabelVisible: true, axisLabelTextColor: "#fff", title: "" })) : []; }
    const m: SeriesMarker<Time>[] = []; for (const t of mine) { const o = Date.parse(t.opened_at) / 1000, c = t.closed_at ? Date.parse(t.closed_at) / 1000 : 0, up = t.side === "buy"; if (o > first) m.push({ time: this.slot(o), position: up ? "belowBar" : "aboveBar", shape: up ? "arrowUp" : "arrowDown", color: "#5b85ff", text: "", size: this.big ? 1.3 : 1 }); if (c > first) m.push({ time: this.slot(c), position: up ? "aboveBar" : "belowBar", shape: "circle", color: Number(t.pnl) > 0 ? UP : DOWN, text: eur(Number(t.pnl), true) }); }
    if (was !== this.pos.t?.id && this.bars.length) this.live();
    this.wake(); this.main.setMarkers(m.sort((a, b) => (a.time as number) - (b.time as number)));
  }
  /** Height of a market price on the chart. */
  yOf = (p: number) => this.main.priceToCoordinate(p - gapOf(this.key));
  /** Keeps the breathing dot on the live price. */
  onPaint = () => { const L = this.bars[this.bars.length - 1]; if (!L || !this.dot) return; { const t = this.pos.t, v = this.zone && t ? this.main.priceToCoordinate((this.zone === "tp" ? t.target : t.stop) - gapOf(this.key)) : null; if (v != null) { this.lvl.dataset.k = this.zone; this.lvl.style.transform = `translateY(${v - 1}px)`; this.lvl.style.width = `${this.chart.timeScale().width()}px`; } else delete this.lvl.dataset.k; } const x = this.chart.timeScale().timeToCoordinate(L.time as UTCTimestamp), y = this.main.priceToCoordinate((this.shown ?? L.close) - gapOf(this.key)), on = x != null && y != null && x > 0 && x < this.chart.timeScale().width(); this.dot.style.opacity = on ? "1" : "0"; if (on) { this.dot.style.transform = `translate(${x}px,${y}px)`; this.dot.dataset.up = L.close >= L.open ? "1" : "0"; } };
  dispose() { this.rev = null; if (this.beat) clearInterval(this.beat); cancelAnimationFrame(this.raf); this.chart.remove(); this.dot.remove(); this.lvl.remove(); }
}
