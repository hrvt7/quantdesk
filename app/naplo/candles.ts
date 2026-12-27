import { customSeriesDefaultOptions, type CustomData, type CustomSeriesOptions, type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type PaneRendererCustomData, type PriceToCoordinateConverter, type Time, type WhitespaceData } from "lightweight-charts";

export interface Candle extends CustomData<Time> { open: number; high: number; low: number; close: number }
type Target = Parameters<ICustomSeriesPaneRenderer["draw"]>[0];

/** Candles with rounded, shaded bodies. */
export class HrvtCandles implements ICustomSeriesPaneView<Time, Candle, CustomSeriesOptions> {
  hide = false;   // the line view keeps the series for prices and markers but draws no body
  private data: PaneRendererCustomData<Time, Candle> | null = null;
  private view: ICustomSeriesPaneRenderer = { draw: (t, price) => this.paint(t, price) };
  renderer() { return this.view; }
  update(d: PaneRendererCustomData<Time, Candle>) { this.data = d; }
  priceValueBuilder(p: Candle) { return [p.high, p.low, p.close]; }
  isWhitespace(p: Candle | WhitespaceData<Time>): p is WhitespaceData<Time> { return (p as Partial<Candle>).close === undefined; }
  defaultOptions() { return customSeriesDefaultOptions; }
  private paint(target: Target, price: PriceToCoordinateConverter) {
    const d = this.data; if (!d?.visibleRange || this.hide) return; const { from, to } = d.visibleRange;
    target.useBitmapCoordinateSpace(({ context: g, horizontalPixelRatio: hx, verticalPixelRatio: vy }) => {
      const w = Math.max(1, Math.round(d.barSpacing * 0.76 * hx)), wick = Math.max(1, Math.round(1.2 * hx));
      g.save();
      for (let i = from; i < to; i++) {
        const { x, originalData: o } = d.bars[i], a = price(o.open), b = price(o.close), h = price(o.high), l = price(o.low); if (a == null || b == null || h == null || l == null) continue;
        const up = o.close >= o.open, mid = Math.round(x * hx), left = mid - Math.floor(w / 2), top = Math.round(Math.min(a, b) * vy), bot = Math.max(top + Math.max(1, Math.round(vy)), Math.round(Math.max(a, b) * vy)), tall = bot - top;
        g.fillStyle = up ? "#35b583" : "#d9605b"; g.fillRect(mid - Math.floor(wick / 2), Math.round(h * vy), wick, Math.max(1, Math.round((l - h) * vy)));
        const s = g.createLinearGradient(0, top, 0, bot); s.addColorStop(up ? 0 : 1, up ? "#2fae7c" : "#d8514c"); s.addColorStop(up ? 1 : 0, up ? "#15694b" : "#8f2d2b");
        g.fillStyle = s; g.beginPath(); g.roundRect(left, top, w, tall, Math.min(3 * hx, w / 4, tall / 2)); g.fill();
      }
      g.restore();
    });
  }
}
