// Reads one closed candle: which classic shape it is, and what that shape says. Shapes describe what happened; our tests found no edge in trading them.
import type { Bar } from "../market";
export type Read = { t: number; name: string; tone: -1 | 0 | 1; text: string; facts: string; bar: Bar; ch?: number; size?: number; vol?: number };
/** b: closed candles, oldest first; the last one is described. */
export function readCandle(b: Bar[]): Read | null {
  const i = b.length - 1; if (i < 21) return null; const q = b[i], p = b[i - 1], rng = q.high - q.low || 1e-9, body = Math.abs(q.close - q.open), up = q.close > q.open, hi = q.high - Math.max(q.open, q.close), lo = Math.min(q.open, q.close) - q.low;
  let avg = 0, vol = 0; for (let j = i - 20; j < i; j++) { avg += (b[j].high - b[j].low) / 20; vol += b[j].volume / 20; } const size = rng / (avg || rng), v = vol ? q.volume / vol : 0, before = b[i - 1].close - b[i - 6].close, fell = before < -avg, rose = before > avg, pb = Math.abs(p.close - p.open), pUp = p.close > p.open;
  let name = up ? "Bullish candle" : "Bearish candle", tone: -1 | 0 | 1 = up ? 1 : -1, text = up ? "Buyers finished the candle in control." : "Sellers finished the candle in control.";
  const set = (n: string, t: -1 | 0 | 1, x: string) => { name = n; tone = t; text = x; };
  if (body / rng < 0.1) { if (lo > rng * 0.65) set("Dragonfly doji", 1, "Sellers pushed price down, buyers took all of it back."); else if (hi > rng * 0.65) set("Gravestone doji", -1, "Buyers pushed price up, sellers took all of it back."); else set("Doji", 0, "Open and close are almost equal. Neither side won."); }
  else if (pb > avg * 0.15 && body > pb && up !== pUp && Math.max(q.open, q.close) >= Math.max(p.open, p.close) && Math.min(q.open, q.close) <= Math.min(p.open, p.close)) set(up ? "Bullish engulfing" : "Bearish engulfing", up ? 1 : -1, up ? "The body swallows the previous red candle. Buyers took over." : "The body swallows the previous green candle. Sellers took over.");
  else if (lo > body * 2 && hi < body && size > 0.6) set(rose ? "Hanging man" : "Hammer", rose ? -1 : 1, rose ? "A long lower wick after a rise. Sellers have started to show up." : "A long lower wick. Buyers rejected the lower prices.");
  else if (hi > body * 2 && lo < body && size > 0.6) set(fell ? "Inverted hammer" : "Shooting star", fell ? 1 : -1, fell ? "A long upper wick after a fall. Buyers made a first attempt." : "A long upper wick. Sellers rejected the higher prices.");
  else if (body / rng > 0.88 && size > 0.9) set(up ? "Bullish marubozu" : "Bearish marubozu", up ? 1 : -1, up ? "Almost no wicks. Buyers were in control from open to close." : "Almost no wicks. Sellers were in control from open to close.");
  else if (q.high <= p.high && q.low >= p.low) set("Inside bar", 0, "It stayed within the previous candle. The market is coiling.");
  else if (size > 1.7) set(up ? "Wide-range bullish candle" : "Wide-range bearish candle", up ? 1 : -1, up ? "An unusually large move up." : "An unusually large move down.");
  else if (body / rng < 0.35 && hi > body && lo > body) set("Spinning top", 0, "Wicks on both sides and a small body. The market is undecided.");
  else if (size < 0.5) set("Narrow-range candle", 0, "Much smaller than usual. The market is quiet.");
  const ch = (q.close / q.open - 1) * 100;
  return { t: q.time, name, tone, text, bar: q, ch, size, vol: v, facts: `${ch < 0 ? "−" : "+"}${Math.abs(ch).toFixed(2)}%, range ${size.toFixed(1)}x${v > 0 ? `, volume ${v.toFixed(1)}x average` : " average"}` };
}
