import type { IChartApi, ISeriesApi, ISeriesPrimitive, ISeriesPrimitivePaneRenderer, ISeriesPrimitivePaneView, Logical, SeriesAttachedParameter, Time } from "lightweight-charts";
import type { Bar } from "@/lib/market";

/** Drawings on the own chart. A point is a moment and a price, so a drawing keeps its place on every candle length. */
export type Kind = "vonal" | "sugar" | "nyil" | "csatorna" | "viz" | "fugg" | "zona" | "fibo" | "vetel" | "eladas" | "szoveg";
export type Tool = Kind | "kurzor" | "meres";
export type Pt = [number, number];
export type Draw = { i: string; k: Kind; p: Pt[]; c: string; w: number; s?: string };
export const NEED: Record<Kind, number> = { vonal: 2, sugar: 2, nyil: 2, csatorna: 3, viz: 1, fugg: 1, zona: 2, fibo: 2, vetel: 1, eladas: 1, szoveg: 1 };
export const COLORS = ["#eef5f2", "#5ee0b5", "#f2716b", "#e9b949", "#58b6d8", "#c79bf2"];
export const FIBS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const UP = "#3ddc97", DN = "#f2716b", MAX = 60;
type XY = { x: number; y: number };

/** Candle number of a moment, with a fraction between two candles; before the first and after the last one it runs on by the candle length. */
export function place(t: number, b: { time: number }[], sec: number) {
  const n = b.length; if (!n) return 0; if (t <= b[0].time) return (t - b[0].time) / sec; if (t >= b[n - 1].time) return n - 1 + (t - b[n - 1].time) / sec;
  let a = 0, z = n - 1; while (z - a > 1) { const m = (a + z) >> 1; if (b[m].time <= t) a = m; else z = m; } return a + Math.min(1, (t - b[a].time) / (b[z].time - b[a].time));
}
export function moment(i: number, b: { time: number }[], sec: number) {
  const n = b.length; if (!n) return 0; if (i <= 0) return b[0].time + Math.round(i * sec); if (i >= n - 1) return b[n - 1].time + Math.round((i - n + 1) * sec); const a = Math.floor(i); return Math.round(b[a].time + (i - a) * (b[a + 1].time - b[a].time));
}
/** Distance from a point to a stretch from a to b; ray: it runs on beyond b. */
export function away(p: XY, a: XY, b: XY, ray = false) { const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; let t = q ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / q : 0; t = Math.max(0, ray ? t : Math.min(1, t)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); }
/** Only what is well-formed comes back from storage. */
export function clean(v: unknown): Draw[] { return (Array.isArray(v) ? v : []).filter((d): d is Draw => !!d && typeof d.i === "string" && d.k in NEED && Array.isArray(d.p) && d.p.length === (d.k === "vetel" || d.k === "eladas" ? 3 : NEED[d.k as Kind]) && d.p.every((x: unknown) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)) && typeof d.c === "string" && Number.isFinite(d.w)).slice(-MAX); }

export class Board implements ISeriesPrimitive<Time> {
  list: Draw[] = []; tool: Tool = "kurzor"; sel: string | null = null; magnet = true; locked = false; hidden = false; color = COLORS[0];
  writing: (XY & { p: Pt }) | null = null; market = "";
  /** Share of the height under the price area, where the lower indicators are. */
  foot = 0; plan: (d: Draw) => string = () => ""; fmt: (x: number) => string = String;
  onChange: (saved: boolean) => void = () => {};
  private bars: Bar[] = []; private sec = 900; private digits = 2; private chart: IChartApi | null = null; private series: ISeriesApi<"Custom"> | null = null; private draw: () => void = () => {};
  private draft: Draw | null = null; private ruler: [Pt, Pt] | null = null; private step = 0; private down: XY | null = null; private grab: { d: Draw; h: number; from: Draw; at: XY; moved: boolean } | null = null;
  private past: Draw[][] = []; private next: Draw[][] = [];
  private view: ISeriesPrimitivePaneView = { zOrder: () => "top", renderer: () => this.paint };
  attached(p: SeriesAttachedParameter<Time>) { this.chart = p.chart as unknown as IChartApi; this.series = p.series as unknown as ISeriesApi<"Custom">; this.draw = p.requestUpdate; }
  detached() { this.chart = null; this.series = null; this.draw = () => {}; }
  paneViews() { return [this.view]; }
  updateAllViews() { /* everything is worked out while painting */ }

  setBars(b: Bar[], sec: number, digits: number) { this.bars = b; this.sec = sec; this.digits = digits; this.draw(); }
  /** Another market, or what came from the server. */
  open(l: Draw[]) { this.list = l; this.past = []; this.next = []; this.sel = null; this.stop(); }
  pick(t: Tool) { this.stop(); this.sel = null; this.tool = t; if (t !== "kurzor" && t !== "meres") this.hidden = false; this.tell(false); }
  /** Another chart took over: no tool and nothing chosen here, without telling anyone. */
  rest() { this.draft = null; this.ruler = null; this.step = 0; this.down = null; this.grab = null; this.writing = null; this.tool = "kurzor"; this.sel = null; this.draw(); }
  /** The same market in another window: same drawings, same undo steps. */
  mirror(b: Board) { this.list = b.list; this.past = [...b.past]; this.next = [...b.next]; if (!this.chosen) this.sel = null; this.draw(); }
  same(b: Board) { this.magnet = b.magnet; this.locked = b.locked; this.hidden = b.hidden; this.color = b.color; this.draw(); }
  photo() { return this.chart?.takeScreenshot() ?? null; }
  stop() { this.draft = null; this.ruler = null; this.step = 0; this.down = null; this.grab = null; this.writing = null; this.tool = "kurzor"; this.tell(false); }
  get can() { return { undo: this.past.length > 0, redo: this.next.length > 0 }; }
  get chosen() { return this.list.find((d) => d.i === this.sel) ?? null; }
  private tell(saved: boolean) { this.draw(); this.onChange(saved); }
  private put(l: Draw[]) { this.past = [...this.past.slice(-49), this.list]; this.next = []; this.list = l; this.tell(true); }
  undo() { const l = this.past.pop(); if (!l) return; this.next.push(this.list); this.list = l; this.sel = null; this.tell(true); }
  redo() { const l = this.next.pop(); if (!l) return; this.past.push(this.list); this.list = l; this.sel = null; this.tell(true); }
  remove(id = this.sel) { if (id) { this.sel = null; this.put(this.list.filter((d) => d.i !== id)); } }
  clear() { if (this.list.length) { this.sel = null; this.put([]); } }
  style(x: Partial<Pick<Draw, "c" | "w">>) { if (x.c) this.color = x.c; const id = this.sel; if (id) this.put(this.list.map((d) => (d.i === id ? { ...d, ...x } : d))); else this.tell(false); }
  toggle(k: "magnet" | "locked" | "hidden") { this[k] = !this[k]; if (k !== "magnet") this.sel = null; this.tell(false); }
  write(s: string) { const w = this.writing; this.writing = null; this.tool = "kurzor"; if (w && s.trim()) this.add({ ...this.make("szoveg", w.p), s: s.trim().slice(0, 80) }); else this.tell(false); }

  // ---- where things are
  private get size() { const e = this.chart!.chartElement(), t = this.chart!.timeScale(); return { w: t.width(), h: (e.clientHeight - t.height()) * (1 - this.foot) }; }
  private xy([t, p]: Pt): XY { const x = this.chart!.timeScale().logicalToCoordinate(place(t, this.bars, this.sec) as Logical), y = this.series!.priceToCoordinate(p); return { x: x ?? -1e4, y: y ?? -1e4 }; }
  private pt({ x, y }: XY, snap = this.magnet): Pt | null {
    const i = this.chart?.timeScale().coordinateToLogical(x), p = this.series?.coordinateToPrice(y); if (i == null || p == null || !this.bars.length) return null; let v = p as number;
    if (snap) { const b = this.bars[i as number]; if (b) { let m = 14; for (const q of [b.high, b.low, b.open, b.close]) { const d = Math.abs(this.series!.priceToCoordinate(q)! - y); if (d < m) { m = d; v = q; } } } }
    return [moment(i as number, this.bars, this.sec), +v.toFixed(this.digits)];
  }
  private inside(a: XY) { const s = this.size; return a.x >= 0 && a.x < s.w && a.y >= 0 && a.y < s.h; }
  handles(d: Draw): XY[] { const q = d.p.map((p) => this.xy(p)); return d.k === "zona" ? [q[0], q[1], { x: q[0].x, y: q[1].y }, { x: q[1].x, y: q[0].y }] : d.k === "vetel" || d.k === "eladas" ? [q[0], q[1], { x: q[1].x, y: q[2].y }] : d.k === "szoveg" ? [] : q; }
  hit(a: XY, tol: number): { d: Draw; h: number } | null {
    if (this.hidden) return null; const s = this.chosen; if (s) { const h = this.handles(s).findIndex((p) => Math.hypot(p.x - a.x, p.y - a.y) < tol + 5); if (h >= 0) return { d: s, h }; }
    const near = (d: Draw) => {
      const q = d.p.map((p) => this.xy(p)), [m, n] = q, box = (x0: number, x1: number, y0: number, y1: number) => a.x > Math.min(x0, x1) - tol && a.x < Math.max(x0, x1) + tol && a.y > Math.min(y0, y1) - tol && a.y < Math.max(y0, y1) + tol;
      switch (d.k) {
        case "viz": return Math.abs(a.y - m.y) < tol; case "fugg": return Math.abs(a.x - m.x) < tol; case "sugar": return away(a, m, n, true) < tol;
        case "vonal": case "nyil": return away(a, m, n) < tol;
        case "csatorna": { const o = this.gap(q); return away(a, m, n) < tol || away(a, { x: m.x, y: m.y + o }, { x: n.x, y: n.y + o }) < tol; }
        case "szoveg": return box(m.x, m.x + (d.s ?? "").length * 9 + 8, m.y - 10, m.y + 10);
        case "fibo": return box(m.x, n.x, m.y, n.y) || away(a, m, n) < tol;
        case "zona": return box(m.x, n.x, m.y, n.y); default: return box(m.x, n.x, q[1].y, q[2].y);
      }
    };
    for (let i = this.list.length - 1; i >= 0; i--) if (near(this.list[i])) return { d: this.list[i], h: -1 }; return null;
  }
  private gap(q: XY[]) { const [m, n, o] = q; if (!o) return 0; const t = n.x === m.x ? 0 : (o.x - m.x) / (n.x - m.x); return o.y - (m.y + t * (n.y - m.y)); }

  // ---- drawing by hand: press, pull and let go, or one tap for every point
  private make(k: Kind, p: Pt): Draw { return { i: Math.random().toString(36).slice(2, 9), k, p: Array.from({ length: Math.min(2, NEED[k]) }, () => p), c: this.color, w: 2 }; }
  private add(d: Draw) { this.draft = null; this.step = 0; this.tool = "kurzor"; this.sel = d.i; this.put([...this.list, d].slice(-MAX)); }
  private range() { const b = this.bars.slice(-15); return b.reduce((a, x) => a + x.high - x.low, 0) / (b.length || 1); }
  press(a: XY, touch: boolean): boolean {
    if (!this.chart || !this.inside(a)) return false; const tol = touch ? 14 : 7;
    if (this.tool === "kurzor") {
      if (this.ruler) { this.ruler = null; this.tell(false); }
      const h = this.locked ? null : this.hit(a, tol), id = h?.d.i ?? null; if (id !== this.sel) { this.sel = id; this.tell(false); } if (!h) return false;
      this.grab = { d: h.d, h: h.h, from: h.d, at: a, moved: false }; return true;
    }
    const p = this.pt(a, this.tool !== "meres" && this.magnet); if (!p) return true; this.down = a;
    if (this.tool === "meres") { if (this.step === 0) { this.ruler = [p, p]; this.step = 1; } else { this.ruler = [this.ruler![0], p]; this.step = 2; } this.draw(); return true; }
    if (this.tool === "szoveg") return true;
    const k = this.tool;
    if (k === "vetel" || k === "eladas") {
      const u = (k === "vetel" ? 1 : -1) * this.range() * 1.5, e = p[1], end = moment(place(p[0], this.bars, this.sec) + Math.max(8, Math.round(this.size.w * 0.2 / (this.chart.timeScale().options().barSpacing))), this.bars, this.sec), r = (x: number) => +x.toFixed(this.digits);
      this.add({ ...this.make(k, p), p: [p, [end, r(e + 2 * u)], [end, r(e - u)]] }); this.down = null; return true;
    }
    if (!this.draft) { this.draft = this.make(k, p); this.step = NEED[k] === 1 ? 0 : 1; } else this.draft = { ...this.draft, p: this.draft.p.map((x, i) => (i === this.step ? p : x)) };
    this.draw(); return true;
  }
  move(a: XY, pressed: boolean) {
    if (!this.chart) return; const s = this.size, q = { x: Math.max(0, Math.min(s.w - 1, a.x)), y: Math.max(0, Math.min(s.h - 1, a.y)) };
    if (this.grab) { this.pull(q); return; }
    if (this.ruler && this.step === 1 && (pressed || !this.down)) { const p = this.pt(q, false); if (p) { this.ruler = [this.ruler[0], p]; this.draw(); } return; }
    if (this.draft) { const p = this.pt(q); if (p) { this.draft = { ...this.draft, p: this.draft.p.map((x, i) => (i === this.step ? p : x)) }; this.draw(); } }
  }
  lift(a: XY) {
    if (this.grab) { const g = this.grab; this.grab = null; if (g.moved) { const l = this.list; this.list = l.map((d) => (d.i === g.from.i ? g.from : d)); this.put(l); } return; }
    const d = this.down; if (!d) return; this.down = null; const pulled = Math.hypot(a.x - d.x, a.y - d.y) > 8;
    if (this.tool === "meres") { if (this.step === 2 || pulled) { this.step = 0; this.tool = "kurzor"; this.tell(false); } return; }
    if (this.tool === "szoveg") { const p = this.pt(d); if (p) { this.writing = { ...d, p }; this.tell(false); } return; }   // on letting go: pressing would take the focus from the field
    const w = this.draft; if (!w) return; const n = NEED[w.k]; if (n === 1) { this.add(w); return; }
    if (this.step === 1 && !pulled && this.xy(w.p[0]).x === this.xy(w.p[1]).x && w.p[0][1] === w.p[1][1]) return;   // the first tap: the end is still to come
    if (this.step + 1 >= n) this.add(w); else { this.draft = { ...w, p: [...w.p, w.p[1]] }; this.step++; this.draw(); }
  }
  /** The browser took the finger away (a call, a system gesture): put back what was being moved. */
  drop() { const g = this.grab; this.grab = null; this.down = null; if (g) { this.list = this.list.map((d) => (d.i === g.from.i ? g.from : d)); this.draw(); } }
  private pull(a: XY) {
    const g = this.grab!, f = g.from; if (!g.moved && Math.hypot(a.x - g.at.x, a.y - g.at.y) < 4) return; g.moved = true; let p: Pt[];
    if (g.h >= 0) {
      const n = this.pt(a); if (!n) return; p = f.p.map((x) => [...x] as Pt);
      if (f.k === "zona") { const [ti, pi] = [[0, 0], [1, 1], [0, 1], [1, 0]][g.h]; p[ti][0] = n[0]; p[pi][1] = n[1]; }
      else if (f.k === "vetel" || f.k === "eladas") { const up = f.k === "vetel" ? 1 : -1, tick = 10 ** -this.digits, side = (x: number, y: number, s: number) => (s > 0 ? Math.max(x, y + tick) : Math.min(x, y - tick)); if (g.h === 0) { if ((n[1] - p[1][1]) * up < 0 && (n[1] - p[2][1]) * up > 0) p[0][1] = n[1]; if (n[0] < p[1][0]) p[0][0] = n[0]; } else { p[g.h][1] = +side(n[1], p[0][1], g.h === 1 ? up : -up).toFixed(this.digits); if (n[0] > p[0][0]) { p[1][0] = n[0]; p[2][0] = n[0]; } } }
      else p[g.h] = n;
    } else {
      const u = this.pt(g.at, false), v = this.pt(a, false); if (!u || !v) return; const di = place(v[0], this.bars, this.sec) - place(u[0], this.bars, this.sec), dp = v[1] - u[1];
      p = f.p.map(([t, x]) => [moment(place(t, this.bars, this.sec) + di, this.bars, this.sec), +(x + dp).toFixed(this.digits)]);
    }
    g.d = { ...f, p }; this.list = this.list.map((d) => (d.i === f.i ? g.d : d)); this.draw();
  }

  // ---- painting
  private paint: ISeriesPrimitivePaneRenderer = { draw: (target) => target.useMediaCoordinateSpace(({ context: g, mediaSize }) => {
    if (!this.chart || !this.series || !this.bars.length) return; const W = mediaSize.width, H = mediaSize.height * (1 - this.foot);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.lineCap = "round"; g.lineJoin = "round"; g.textBaseline = "middle";
    if (!this.hidden) for (const d of this.list) this.one(g, d, W, H, d.i === this.sel); if (this.draft) this.one(g, this.draft, W, H, true); if (this.ruler) this.measure(g, W, H); g.restore();
  }) };
  private pill(g: CanvasRenderingContext2D, s: string, x: number, y: number, bg: string, W: number, H: number, fg = "#07110e") { g.font = '600 12px "Raleway Variable",Raleway,system-ui,sans-serif'; const w = g.measureText(s).width + 14, l = Math.max(4, Math.min(W - w - 4, x - w / 2)), t = Math.max(2, Math.min(H - 24, y - 11)); g.fillStyle = bg; g.beginPath(); g.roundRect(l, t, w, 22, 6); g.fill(); g.fillStyle = fg; g.textAlign = "left"; g.fillText(s, l + 7, t + 11.5); }
  private one(g: CanvasRenderingContext2D, d: Draw, W: number, H: number, on: boolean) {
    let say = () => {}; const q = d.p.map((p) => this.xy(p)), [a, b] = q, line = (m: XY, n: XY) => { g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(n.x, n.y); g.stroke(); }; g.strokeStyle = d.c; g.fillStyle = d.c; g.lineWidth = d.w; g.font = '600 12px "Raleway Variable",Raleway,system-ui,sans-serif';
    const far = (m: XY, n: XY): XY => { const dx = n.x - m.x, dy = n.y - m.y, l = Math.hypot(dx, dy) || 1, k = (W + H) * 4; return { x: m.x + (dx / l) * k, y: m.y + (dy / l) * k }; };
    switch (d.k) {
      case "vonal": line(a, b); break; case "sugar": line(a, far(a, b)); break;
      case "nyil": { line(a, b); const r = Math.atan2(b.y - a.y, b.x - a.x), s = 9 + d.w * 2; for (const o of [2.6, -2.6]) line(b, { x: b.x + Math.cos(r + o) * s, y: b.y + Math.sin(r + o) * s }); break; }
      case "csatorna": { const o = this.gap(q); line(a, b); if (q[2]) { const m = { x: a.x, y: a.y + o }, n = { x: b.x, y: b.y + o }; line(m, n); g.globalAlpha = 0.1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(n.x, n.y); g.lineTo(m.x, m.y); g.fill(); g.globalAlpha = 0.6; g.lineWidth = 1; g.setLineDash([5, 5]); line({ x: a.x, y: a.y + o / 2 }, { x: b.x, y: b.y + o / 2 }); g.setLineDash([]); g.globalAlpha = 1; } break; }
      case "viz": line({ x: 0, y: a.y }, { x: W, y: a.y }); g.textAlign = "right"; g.fillText(this.fmt(d.p[0][1]), W - 8, a.y - 10); break;
      case "fugg": line({ x: a.x, y: 0 }, { x: a.x, y: H }); break;
      case "zona": { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y); g.globalAlpha = 0.14; g.fillRect(x, y, w, h); g.globalAlpha = 1; g.lineWidth = Math.max(1, d.w - 1); g.strokeRect(x, y, w, h); break; }
      case "fibo": { const [p, r] = d.p, x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x); g.globalAlpha = 0.45; g.lineWidth = 1; g.setLineDash([4, 4]); line(a, b); g.setLineDash([]); let was: number | null = null; const roomy = x1 - x0 > 70 && Math.abs(b.y - a.y) > 110;
        for (const f of FIBS) { const v = r[1] + (p[1] - r[1]) * f, y = this.xy([p[0], v]).y; if (was != null) { g.globalAlpha = f === 0.618 ? 0.16 : 0.06; g.fillRect(x0, Math.min(was, y), x1 - x0, Math.abs(y - was)); } g.globalAlpha = f === 0.5 || f === 0.618 || f === 0 || f === 1 ? 1 : 0.65; g.lineWidth = d.w > 1 ? d.w - 0.5 : 1; line({ x: x0, y }, { x: x1, y }); if (roomy) { g.textAlign = "left"; g.fillText(`${String(f).replace(".", ",")}  ${this.fmt(v)}`, x0 + 6, y - 9); } was = y; } g.globalAlpha = 1; break; }
      case "szoveg": { g.font = '600 16px "Raleway Variable",Raleway,system-ui,sans-serif'; g.textAlign = "left"; g.fillText(d.s ?? "", a.x + 4, a.y); if (on) { g.globalAlpha = 0.5; g.lineWidth = 1; g.strokeRect(a.x - 1, a.y - 13, g.measureText(d.s ?? "").width + 10, 26); g.globalAlpha = 1; } break; }
      default: { const s = q[2], x0 = Math.min(a.x, b.x), w = Math.abs(b.x - a.x), e = d.p[0][1], pc = (v: number) => `${(Math.abs(v / e - 1) * 100).toLocaleString("hu-HU", { maximumFractionDigits: 2 })}%`, k = Math.abs(d.p[1][1] - e) / (Math.abs(e - d.p[2][1]) || 1), mid = x0 + w / 2, tall = b.y < s.y;
        for (const [y, c] of [[b.y, UP], [s.y, DN]] as const) { g.globalAlpha = 0.16; g.fillStyle = c; g.fillRect(x0, Math.min(a.y, y), w, Math.abs(y - a.y)); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 1.5; line({ x: x0, y }, { x: x0 + w, y }); } g.strokeStyle = "#eef5f2"; line({ x: x0, y: a.y }, { x: x0 + w, y: a.y });
        if (w < 70 && !on) break;   // on a long candle length the plan is only a sliver: its numbers show when it is chosen
        say = () => { this.pill(g, `Cél ${this.fmt(d.p[1][1])}, ${pc(d.p[1][1])}`, mid, b.y + (tall ? -14 : 14), UP, W, H); const t = this.plan(d); this.pill(g, `Stop ${this.fmt(d.p[2][1])}, ${pc(d.p[2][1])}`, mid, s.y + (tall ? 14 : -14), DN, W, H); this.pill(g, `1 : ${k.toLocaleString("hu-HU", { maximumFractionDigits: 1 })}${t ? `   ${t}` : ""}`, mid, a.y, "#eef5f2", W, H); }; }
    }
    if (on) this.dots(g, d); say();
  }
  private dots(g: CanvasRenderingContext2D, d: Draw) {
    for (const h of this.handles(d)) { g.beginPath(); g.arc(h.x, h.y, 5, 0, 7); g.fillStyle = "#07110e"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#eef5f2"; g.stroke(); }
  }
  private measure(g: CanvasRenderingContext2D, W: number, H: number) {
    const [p, r] = this.ruler!, a = this.xy(p), b = this.xy(r), up = r[1] >= p[1], c = up ? UP : DN, n = Math.round(place(r[0], this.bars, this.sec) - place(p[0], this.bars, this.sec)), m = Math.abs(n) * this.sec / 60, d = r[1] - p[1];
    g.globalAlpha = 0.14; g.fillStyle = c; g.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 1.5; for (const [x0, y0, x1, y1] of [[(a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y], [a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    const time = m >= 1440 ? `${(m / 1440).toLocaleString("hu-HU", { maximumFractionDigits: 1 })} nap` : m >= 60 ? `${(m / 60).toLocaleString("hu-HU", { maximumFractionDigits: 1 })} óra` : `${m} perc`;
    this.pill(g, `${up ? "+" : "−"}${this.fmt(Math.abs(d))}  ${up ? "+" : "−"}${Math.abs((d / p[1]) * 100).toLocaleString("hu-HU", { maximumFractionDigits: 2 })}%  ${Math.abs(n)} gyertya, ${time}`, (a.x + b.x) / 2, b.y + (up ? -16 : 16), c, W, H);
  }
}
