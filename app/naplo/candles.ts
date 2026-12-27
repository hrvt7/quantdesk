import { customSeriesDefaultOptions, type CustomData, type CustomSeriesOptions, type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type PaneRendererCustomData, type PriceToCoordinateConverter, type Time, type WhitespaceData } from "lightweight-charts";

export interface Candle extends CustomData<Time> { open: number; high: number; low: number; close: number }
type Target = Parameters<ICustomSeriesPaneRenderer["draw"]>[0];
const WORD = "HRVT";
/** How many letters of the word fit in a body, and how far the next one has already appeared (0–1). */
export function letters(body: number, line: number) { const n = Math.max(0, Math.min(WORD.length, (body - line * 0.3) / line)); return { full: Math.floor(n), part: n % 1 }; }

/** Candles with rounded, shaded bodies; the name is written down the body in white, one letter for a short one, all four for a long one. */
export class HrvtCandles implements ICustomSeriesPaneView<Time, Candle, CustomSeriesOptions> {
  private data: PaneRendererCustomData<Time, Candle> | null = null;
  private view: ICustomSeriesPaneRenderer = { draw: (t, price) => this.paint(t, price) };
  renderer() { return this.view; }
  update(d: PaneRendererCustomData<Time, Candle>) { this.data = d; }
  priceValueBuilder(p: Candle) { return [p.high, p.low, p.close]; }
  isWhitespace(p: Candle | WhitespaceData<Time>): p is WhitespaceData<Time> { return (p as Partial<Candle>).close === undefined; }
  defaultOptions() { return customSeriesDefaultOptions; }
  private paint(target: Target, price: PriceToCoordinateConverter) {
    const d = this.data; if (!d?.visibleRange) return; const { from, to } = d.visibleRange;
    target.useBitmapCoordinateSpace(({ context: g, horizontalPixelRatio: hx, verticalPixelRatio: vy }) => {
      const w = Math.max(1, Math.round(d.barSpacing * 0.76 * hx)), wick = Math.max(1, Math.round(1.2 * hx)), size = Math.min(w * 0.82, 20 * hx), line = size * 1.12, write = size >= 7 * hx;
      g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${size}px "Raleway Variable",Raleway,system-ui,sans-serif`;
      for (let i = from; i < to; i++) {
        const { x, originalData: o } = d.bars[i], a = price(o.open), b = price(o.close), h = price(o.high), l = price(o.low); if (a == null || b == null || h == null || l == null) continue;
        const up = o.close >= o.open, mid = Math.round(x * hx), left = mid - Math.floor(w / 2), top = Math.round(Math.min(a, b) * vy), bot = Math.max(top + Math.max(1, Math.round(vy)), Math.round(Math.max(a, b) * vy)), tall = bot - top;
        g.fillStyle = up ? "#35b583" : "#d9605b"; g.fillRect(mid - Math.floor(wick / 2), Math.round(h * vy), wick, Math.max(1, Math.round((l - h) * vy)));
        const s = g.createLinearGradient(0, top, 0, bot); s.addColorStop(up ? 0 : 1, up ? "#2fae7c" : "#d8514c"); s.addColorStop(up ? 1 : 0, up ? "#15694b" : "#8f2d2b");
        g.fillStyle = s; g.beginPath(); g.roundRect(left, top, w, tall, Math.min(3 * hx, w / 4, tall / 2)); g.fill();
        if (!write) continue;
        const { full, part } = letters(tall, line), n = Math.min(WORD.length, full + (full ? 1 : 0)), y = top + Math.max(line * 0.15, (tall - WORD.length * line) / 2) + line / 2; if (!full) continue;
        g.save(); g.beginPath(); g.rect(left, top, w, tall); g.clip();
        for (let k = 0; k < n; k++) { g.fillStyle = `rgba(255,255,255,${k < full ? 0.95 : 0.95 * part * part})`; g.fillText(WORD[k], left + w / 2, y + k * line); }
        g.restore();
      }
      g.restore();
    });
  }
}
