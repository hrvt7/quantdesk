// Posts between two trades (Dec 24, Ádám): a level is close, it came to nothing, a signal was passed, a trade is halfway, the morning and the evening.
// Written from numbers only: no model, no cost, nothing made up. A heads-up is not a trade and says so.
import { fpx, ownPx, tpx } from "./en";
import type { Trigger } from "./near";
import { clock, usd, type PostTrade } from "./post";
import { openPnl } from "./show";

export const CLOSE = 0.0008, MAX_HEADS = 4, PAPER = "<i>Paper account</i>";
const TF = (tf: string) => (tf === "1h" ? "1H" : tf), at = (s: number) => clock(new Date(s * 1000).toISOString()), px = (p: number) => fpx("GOLD", p), dist = (x: number) => `$${x.toFixed(x < 10 ? 1 : 0)}`;
export type Heads = { rule: string; name: string; tf: string; side: 1 | -1; price: number; at: number };
/** The level worth a heads-up: price is within 0.08% of it (about $3 on gold), not beyond it yet, and the candle still has at least three minutes. */
export function headsUp(list: Trigger[], p: number, now: number): Heads | null {
  const far = (t: Trigger) => t.side * (t.price - p); return list.filter((t) => far(t) > 0 && far(t) <= p * CLOSE && t.at - now >= 180 && t.at - now <= (t.tf === "1h" ? 1500 : 720)).sort((a, b) => far(a) - far(b))[0] ?? null;
}
export const headsPost = (h: Heads, p: number) => [`👀 <b>Getting close: XAU/USD ${h.side > 0 ? "LONG" : "SHORT"}</b>`, `Gold is at ${px(p)}, ${dist(Math.abs(h.price - p))} ${h.side > 0 ? "below" : "above"} the level of my ${h.name} rule.`, `It needs a ${TF(h.tf)} candle close ${h.side > 0 ? "above" : "below"} <b>${px(h.price)}</b>. The candle closes at ${at(h.at)} Vienna.`, "", "<i>Heads-up only, no trade yet. Paper account</i>"].join("\n");
/** The candle of a heads-up has closed without a signal. null = it did close beyond the level, so this is not the story to tell. */
export function missPost(h: Heads, close: number): string | null {
  const short = h.side * (h.price - close); if (short <= 0) return null;
  return [`➖ <b>No trade.</b> The ${TF(h.tf)} candle closed at ${px(close)}, ${dist(short)} short of ${px(h.price)}.`, "The rule needs the close, a touch is not enough. I stay out and keep watching.", PAPER].join("\n");
}
export const passPost = (side: string, why: string) => [`✋ <b>Signal, but no trade: XAU/USD ${side === "buy" ? "LONG" : "SHORT"}</b>`, why.replace(/[<>&]/g, " "), PAPER].join("\n");
/** Once per trade each: half of the way to the target, three quarters of the way to the stop. */
export function wayPost(t: PostTrade, p: number): { k: "half" | "stop"; text: string } | null {
  const e = Number(t.entry), s = Number(t.init_stop ?? t.stop), g = Number(t.target), q = ownPx(t, p), up = (q - e) / (g - e), dn = (q - e) / (s - e), m = usd(openPnl(t, p, 1)), head = `XAU/USD ${t.side === "buy" ? "LONG" : "SHORT"}`;
  if (up >= 0.5) return { k: "half", text: [`🎯 <b>${head}: halfway to the target, ${m}</b>`, `Gold is at ${px(p)}. Target ${tpx(t, g)}, stop ${tpx(t, s)}. Both stay where they are.`, PAPER].join("\n") };
  if (dn >= 0.75) return { k: "stop", text: [`⚠️ <b>${head}: close to the stop, ${m}</b>`, `Gold is at ${px(p)}, the stop is at ${tpx(t, s)}. I do not move it: the risk was fixed before the entry.`, PAPER].join("\n") };
  return null;
}
export const morningPost = (hi: number, lo: number, p: number, open: PostTrade | null) => [`☀️ <b>Gold this morning: ${px(p)}</b>`, `The overnight range is ${px(lo)} to ${px(hi)}, ${dist(hi - lo)} wide. Price is ${p > hi ? "above it" : p < lo ? "below it" : `in the ${p > (hi + lo) / 2 ? "upper" : "lower"} half`}.`, open ? `I am already ${open.side === "buy" ? "long" : "short"} from ${tpx(open, Number(open.entry))}, so I take no new trade until that one is closed.` : "My rules look for new trades from now until 22:00 Vienna.", PAPER].join("\n");
export function eveningPost(day: PostTrade[], open: PostTrade | null, p: number, move: number | null, balance: number, start: number) {
  const n = day.length, sum = day.reduce((a, t) => a + Number(t.pnl), 0), won = day.filter((t) => Number(t.pnl) > 0).length, ch = (balance / start - 1) * 100;
  return [`🌙 <b>Day over: ${n ? `${n} trade${n > 1 ? "s" : ""} closed, ${usd(sum)}` : "no trade closed"}</b>`, ...(n ? [`${won} won, ${n - won} lost.`] : []), `Gold is at ${px(p)}${move == null ? "" : `, ${move < 0 ? "down" : "up"} ${dist(Math.abs(move))} today`}.`, open ? `Still open: ${open.side === "buy" ? "long" : "short"} from ${tpx(open, Number(open.entry))}, ${usd(openPnl(open, p, 1))} right now.` : "No open position.", `Account ${ch < 0 ? "−" : "+"}${Math.abs(ch).toFixed(2)}% since the start.`, PAPER].join("\n");
}
