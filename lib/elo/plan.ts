// What the stream shows one after the other. Three minutes each, one minute for a market that is closed.
// While gold is closed (weekends, holidays, the hour after 23:00) nothing closed is shown at all: Bitcoin fills the time.
import { marketOpen } from "../hours";
import type { TF } from "../market";
export type Cell = { k: string; tf: TF };
const row = (k: string, ...tf: TF[]): Cell[] => tf.map((t) => ({ k, tf: t })), each = (tf: TF, ...k: string[]): Cell[] => k.map((x) => ({ k: x, tf }));
export const FOUR: Cell[] = [...row("GOLD", "15m", "1h"), ...row("QQQ", "15m", "1h")], GOLD4 = row("GOLD", "5m", "15m", "1h", "4h"), BTC4 = row("BTC", "5m", "15m", "1h", "4h");
const PLAN: Cell[][] = [row("GOLD", "15m"), row("GOLD", "1h"), FOUR, row("QQQ", "15m"), GOLD4, row("GOLD", "5m"), row("QQQ", "1h"), row("GOLD", "4h")];
const QUIET: Cell[][] = [row("BTC", "15m"), BTC4, row("BTC", "1h"), row("BTC", "5m"), row("BTC", "4h")];
/** The markets of the public page (Dec 23, Ádám: gold and the Nasdaq, the ones it trades). Bitcoin only while gold is closed, so the picture never stands still. */
export const onShow = (t: number) => (marketOpen("GOLD", t) ? ["GOLD", "QQQ"] : ["GOLD", "QQQ", "BTC"]);
export type Shot = { cells: Cell[]; ms: number };
/** The shot number `step` at unix second t. */
export function shot(step: number, t: number): Shot {
  const gold = marketOpen("GOLD", t), list = gold ? PLAN : QUIET.filter((c) => c.every((x) => marketOpen(x.k, t))), cells = list[step % list.length];
  return { cells, ms: cells.length > 1 || marketOpen(cells[0].k, t) ? 180e3 : 60e3 };
}
