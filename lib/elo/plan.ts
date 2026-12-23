// What the stream shows one after the other. Three minutes each, one minute for a market that is closed.
// While gold is closed (weekends, holidays, the hour after 23:00) nothing closed is shown at all: Bitcoin fills the time.
import { marketOpen } from "../hours";
import type { TF } from "../market";
export type Cell = { k: string; tf: TF };
const row = (k: string, ...tf: TF[]): Cell[] => tf.map((t) => ({ k, tf: t })), each = (tf: TF, ...k: string[]): Cell[] => k.map((x) => ({ k: x, tf }));
export const FOUR = each("15m", "GOLD", "NVDA", "ANT", "BTC"), GOLD4 = row("GOLD", "5m", "15m", "1h", "4h"), FOUR1H = each("1h", "GOLD", "QQQ", "BTC", "EURUSD"), BTC4 = row("BTC", "5m", "15m", "1h", "4h");
const PLAN: Cell[][] = [row("GOLD", "15m"), FOUR, row("NVDA", "1h"), row("V", "1h"), row("ANT", "1h"), row("GOLD", "1h"), GOLD4, row("BTC", "1h"), row("QQQ", "15m"), FOUR1H, row("GOLD", "4h"), BTC4, row("EURUSD", "1h")];
const QUIET: Cell[][] = [row("BTC", "15m"), BTC4, row("EURUSD", "15m"), row("BTC", "1h"), row("BTC", "5m"), row("EURUSD", "1h"), row("BTC", "4h")];
export type Shot = { cells: Cell[]; ms: number };
/** The shot number `step` at unix second t. */
export function shot(step: number, t: number): Shot {
  const gold = marketOpen("GOLD", t), list = gold ? PLAN : QUIET.filter((c) => c.every((x) => marketOpen(x.k, t))), cells = list[step % list.length];
  return { cells, ms: cells.length > 1 || marketOpen(cells[0].k, t) ? 180e3 : 60e3 };
}
