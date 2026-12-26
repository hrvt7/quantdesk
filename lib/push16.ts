// "Órás lendület", gold, 1h, LAB ONLY, a tenth of the usual lab risk (Dec 26, Ádám: search the 15 years for a pattern of our own).
// When gold has moved more than 1.2 x ATR14 x 4 (the square root of 16) over the last 16 trading hours, enter that way at the close of the hour, 8:00 to 20:00 Vienna.
// Stop 2 ATR14, target twice the risk, out after 48 trading hours. The move is a state, not an event: after an exit the rule may enter again at once, as in the test.
// research/2026-12-26/sajat-minta (mom.txt), after FTMO fees and overnight costs, without slippage: +0.086R 2009–2020 (798 trades), +0.067R 2021–2025 (433), +0.063R 2026 (80); 1231 trades of 15 years t 1.9.
// Picked afterwards out of about 525 000 variants: NOT proven. Review after 40 closed trades.
import type { Bar } from "./market";
import { goldBars } from "./supertrend";

export const PUSH = { key: "push16", risk: 0.1, maxBars: 48, back: 16, min: 1.2 };
export type Push = { side: 1 | -1; entry: number; stop: number; target: number; size: number };
/** The state at the last closed 1h candle; bars oldest first, weekend quotes are dropped here. size: the move in ATR14 x 4. */
export function push16(all: Bar[]): Push | null {
  const b = goldBars(all), i = b.length - 1; if (i < 60) return null;
  let a = 0; for (let k = i - 13; k <= i; k++) a += Math.max(b[k].high, b[k - 1].close) - Math.min(b[k].low, b[k - 1].close); a /= 14;
  if (!(a > 0)) return null;
  const x = (b[i].close - b[i - PUSH.back].close) / (a * Math.sqrt(PUSH.back)); if (Math.abs(x) <= PUSH.min) return null;
  const side = x > 0 ? 1 : -1, entry = b[i].close; return { side, entry, stop: entry - side * 2 * a, target: entry + side * 4 * a, size: Math.abs(x) };
}
