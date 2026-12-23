// The public account (Dec 23, Ádám): one clean virtual account from 100 000 €, shown on /elo and on the live stream.
// Rules were written down before the first trade: research/2026-12-23/show-account/RULES.md. Trades are never deleted and the account is never reset.
export const SHOW_ID = "elo", SHOW_EUR = 100_000, SHOW_RISK = 0.01, TEST_RISK = 0.0025;
export type ShowRule = { key: string; strategy: string; symbol: string; tf: string; name: string; how: string; bt: [number, number]; test?: true };
/** In order of priority when two signal in the same minute. bt: [trades, average R after costs]. */
export const SHOW_RULES: ShowRule[] = [
  { key: "flag:GOLD:1h", strategy: "flag", symbol: "GOLD", tf: "1h", name: "Flag Breakout", how: "A tight consolidation after an impulse leg. Enters when price breaks out in the direction of the impulse.", bt: [145, 0.32] },
  { key: "turtle55:GOLD:1h", strategy: "turtle55", symbol: "GOLD", tf: "1h", name: "55-Bar Donchian Breakout", how: "The Turtle system: enters on the highest or lowest close in 55 bars, in the direction of the breakout.", bt: [474, 0.093] },
  { key: "early_range:GOLD:15m", strategy: "early_range", symbol: "GOLD", tf: "15m", name: "Overnight Range Early Entry", how: "Enters as price approaches the edge of the overnight range, if at least three of four trend timeframes agree.", bt: [645, 0.132] },
  { key: "day_range:GOLD:15m", strategy: "day_range", symbol: "GOLD", tf: "15m", name: "Overnight Range Breakout", how: "First breakout of the overnight range, in the direction of the trend. Flat by 21:00 Vienna time.", bt: [581, 0.109] },
  { key: "orb:GOLD:15m", strategy: "orb", symbol: "GOLD", tf: "15m", name: "NY Opening Range Breakout", how: "Breakout of the first 30 minutes of the New York session, in the direction of the trend.", bt: [556, 0.103] },
  { key: "orb_ny:QQQ:15m", strategy: "orb_ny", symbol: "QQQ", tf: "15m", name: "Nasdaq Opening Range Breakout", how: "Breakout of the first 15 minutes of the cash session, in the direction of the daily trend. Flat by the close.", bt: [601, 0.115] },
];
/** Unproven rules at a quarter of a percent (Dec 23, Ádám: more trades to watch, losers too). About break-even in the backtest; expected result: zero. Shown as "Test". */
const T = (strategy: string, symbol: string, tf: string, name: string, how: string, n: number, r: number): ShowRule => ({ key: `${strategy}:${symbol}:${tf}`, strategy, symbol, tf, name, how, bt: [n, r], test: true });
const FIB = "In a trend, waits for a pullback into the 50 to 61.8 percent zone and targets the previous swing.", DON = "Enters on a new 20-bar high or low.", MAC = "Enters when the MACD crosses its signal line in the direction of the 200-period average.", INS = "Enters when price closes outside the bigger candle that contained the inside bar.";
export const TEST_RULES: ShowRule[] = [
  T("macd_cross", "GOLD", "4h", "MACD Trend Cross", MAC, 372, 0.13), T("inside_bar", "GOLD", "4h", "Inside Bar Breakout", INS, 365, 0.097), T("donchian", "GOLD", "4h", "20-Bar Breakout", DON, 871, 0.055), T("macd_cross", "GOLD", "1h", "MACD Trend Cross", MAC, 1582, -0.001),
  T("head_shoulders", "GOLD", "15m", "Head and Shoulders", "Enters when price breaks the neckline of a head and shoulders pattern.", 624, -0.021),
  T("bb_fade", "EURUSD", "4h", "Bollinger Band Fade", "Enters after a close outside the Bollinger Bands and targets the middle band.", 112, -0.068), T("fib_pullback", "EURUSD", "1h", "Fibonacci Pullback", FIB, 567, 0.07),
  T("inside_bar", "BTC", "4h", "Inside Bar Breakout", INS, 295, 0), T("donchian", "BTC", "4h", "20-Bar Breakout", DON, 455, 0.013), T("fib_pullback", "BTC", "1h", "Fibonacci Pullback", FIB, 667, -0.01), T("double_top", "BTC", "15m", "Double Top and Bottom", "Enters when price breaks the neckline of a double top or double bottom, with the bigger trend.", 1010, -0.002),
  T("inside_bar", "NVDA", "1h", "Inside Bar Breakout", INS, 146, 0.039), T("macd_cross", "NVDA", "1h", "MACD Trend Cross", MAC, 131, 0.03), T("donchian", "NVDA", "1h", "20-Bar Breakout", DON, 281, -0.012),
  // Visa (Dec 23 evening, Ádám): of the 17 rules measured on it only these three were not clearly negative
  T("ema_pullback", "V", "1h", "EMA Pullback", "In a trend, enters when price pulls back to its moving average and turns again.", 157, -0.01), T("fvg", "V", "1h", "Fair Value Gap", "Enters when price returns into a gap left by a fast move, in the direction of that move.", 74, -0.02), T("head_shoulders", "V", "1h", "Head and Shoulders", "Enters when price breaks the neckline of a head and shoulders pattern.", 39, 0.117),
  T("turtle55", "QQQ", "1h", "55-Bar Donchian Breakout", "Enters on the highest or lowest close in 55 bars.", 115, 0.076),
];
export const ALL_RULES = [...SHOW_RULES, ...TEST_RULES];
export const ruleOf = (t: { strategy: string; symbol: string; timeframe: string }) => ALL_RULES.find((r) => r.strategy === t.strategy && r.symbol === t.symbol && r.tf === t.timeframe);
export const isTest = (t: { strategy: string; symbol: string; timeframe: string }) => !!ruleOf(t)?.test;
/** A market has one place for a proven trade and one for a test trade. */
export const placeOf = (t: { strategy: string; symbol: string; timeframe: string }) => `${t.symbol}${isTest(t) ? ":test" : ""}`;

/** Daily stop since midnight in Vienna: −3R in total or three losses in a row; test trades have their own, −4R or six. */
export function dayStopped(rs: number[], test = false) { let s = 0; for (const r of rs) s = r < 0 ? s + 1 : 0; return s >= (test ? 6 : 3) || rs.reduce((a, b) => a + b, 0) <= (test ? -4 : -3); }

type Sig = { strategy: unknown; symbol: unknown; timeframe: unknown };
/** Which of this minute's signals the account takes: listed rules only, one position per place (`held` holds places). */
export function pickShow<T extends Sig>(signals: T[], held: Iterable<string>, blocked: (symbol: string) => boolean): T[] {
  const busy = new Set(held), out: T[] = [];
  for (const r of ALL_RULES) for (const s of signals) {
    const place = `${r.symbol}${r.test ? ":test" : ""}`;
    if (s.strategy !== r.strategy || s.symbol !== r.symbol || s.timeframe !== r.tf || busy.has(place) || blocked(r.symbol)) continue;
    busy.add(place); out.push(s);
  }
  return out;
}

export type ShowTrade = { id: string; strategy: string; symbol: string; timeframe: string; side: "buy" | "sell"; qty: number; entry: number; stop: number; target: number; opened_at: string; closed_at: string | null; exit: number | null; pnl: number | null; r: number | null; exit_reason: string | null; upnl: number | null };
/** Money is in euro; fx is the fixed USD per euro the account was opened with. */
export type ShowData = { started: string; fx: number; balance: number; trades: ShowTrade[]; notes: ShowNote[]; ai: { judged: number; changed: number; r: number }; lessons: string[]; gap: number | null };
export type ShowNote = { id: string; ts: string; kind: "gondolat" | "döntés" | "tanulság"; symbol: string | null; side: string | null; title: string; body: string; weight: number | null; rule: string | null; src: { url: string; title: string }[]; talk?: { title: string; text: string }[] };
export type Stat = { n: number; wins: number; pnl: number; avgR: number };
export function stat(tr: ShowTrade[]): Stat { const c = tr.filter((t) => t.closed_at), n = c.length; return { n, wins: c.filter((t) => Number(t.pnl) > 0).length, pnl: c.reduce((a, t) => a + Number(t.pnl), 0), avgR: n ? c.reduce((a, t) => a + Number(t.r), 0) / n : 0 }; }
/** Result of an open trade at a price, in euro, before the closing costs. */
export const openPnl = (t: ShowTrade, px: number, fx: number) => ((t.side === "buy" ? 1 : -1) * (px - t.entry) * t.qty) / fx;
/** Why a trade ended, in a sentence. */
export function reason(t: ShowTrade) {
  const w = String(t.exit_reason ?? "");
  if (w.startsWith("stop")) return t.side === "buy" ? "Price reversed lower and hit the stop loss." : "Price reversed higher and hit the stop loss.";
  if (w.startsWith("cél")) return "Take profit hit.";
  if (w.startsWith("időkorlát")) return "Time stop: the maximum holding period expired, closed at market.";
  return "Closed by the strategy's exit signal.";
}
