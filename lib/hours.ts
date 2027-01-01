// Real market hours, so a trade's time limit counts the bars a broker chart would show (as the backtests do), not the clock.
// Shares: New York 9:30–16:00. Metals: Sun 18:00 – Fri 17:00 New York with a daily break 17–18. Forex: Sun 17:00 – Fri 17:00. Crypto: always.

/** Trades opened from this moment use real bars for the time limit and gap-aware stops; earlier ones keep the old rules (Dec 22, 18:15 Vienna). */
export const REAL_FROM = Date.parse("2026-12-22T17:15:00Z");
export const realRules = (openedAt: string | undefined | null) => !!openedAt && Date.parse(openedAt) >= REAL_FROM;

type Kind = "crypto" | "metal" | "fx" | "stock";
const CRYPTO = new Set(["BTC", "ETH", "BNB", "XRP", "LTC", "ADA", "SOL", "LINK", "DOGE", "AVAX"]);
export const kindOf = (key: string): Kind => (key[1] === ":" ? (key[0] === "s" ? "stock" : key[0] === "i" ? "metal" : "crypto") : CRYPTO.has(key) ? "crypto" : key === "GOLD" || key === "SILVER" ? "metal" : /^[A-Z]{6}$/.test(key) ? "fx" : "stock");

// NYSE full holidays and early closes (13:00); metals and forex: Christmas and New Year's Day, metals also Good Friday
const NYSE = new Set(["2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"]);
const EARLY = new Set(["2026-12-24", "2027-11-26"]);
const SPOT = new Set(["2026-12-25", "2027-01-01"]), METAL = new Set([...SPOT, "2027-03-26", "2027-12-24"]);
// Gold on US holidays (CME schedule, checked Dec 24, 2026): the minute of the New York day when it closes early. The evening before a full holiday has no session either.
const METAL_EARLY: Record<string, number> = { "2026-12-24": 825, "2027-01-18": 870, "2027-02-15": 870, "2027-05-31": 870, "2027-06-18": 780, "2027-07-05": 870, "2027-09-06": 870, "2027-11-25": 870, "2027-11-26": 885 };

/** New York UTC offset in hours: daylight time from the 2nd Sunday of March to the 1st Sunday of November. */
export function nyOffset(t: number) {
  const y = new Date(t * 1000).getUTCFullYear();
  const sun = (m: number, n: number, h: number) => { const d = new Date(Date.UTC(y, m, 1)).getUTCDay(); return Date.UTC(y, m, 1 + ((7 - d) % 7) + 7 * (n - 1), h) / 1000; };
  return t >= sun(2, 2, 7) && t < sun(10, 1, 6) ? -4 : -5;
}

/** Is the market of this symbol open at unix second t? */
export function marketOpen(key: string, t: number): boolean {
  const k = kindOf(key); if (k === "crypto") return true;
  const d = new Date((t + nyOffset(t) * 3600) * 1000), wd = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes(), day = d.toISOString().slice(0, 10);
  if (k === "stock") return wd >= 1 && wd <= 5 && !NYSE.has(day) && m >= 570 && m < (EARLY.has(day) ? 780 : 960);
  if (wd === 6 || (wd === 5 && m >= 1020) || (wd === 0 && m < (k === "metal" ? 1080 : 1020))) return false;
  if ((k === "metal" ? METAL : SPOT).has(day)) return false;
  if (m >= 1020 && (k === "metal" ? METAL : SPOT).has(new Date(d.getTime() + 864e5).toISOString().slice(0, 10))) return false;
  return k !== "metal" || m < Math.min(1020, METAL_EARLY[day] ?? 1020) || m >= 1080;
}
/** Minute of the New York day at which US shares close: 16:00, or 13:00 on a short day. An intraday rule must be out by then. */
export const stockCloseMin = (day: string) => (EARLY.has(day) ? 780 : 960);
/** Closed, or closing within the hour: brokers pull their prices before a close (Dec 24, 2026: 16 dollars between bid and ask on gold), so nothing new is opened. */
export const closingSoon = (key: string, t: number) => kindOf(key) === "metal" && (!marketOpen(key, t) || !marketOpen(key, t + 3600));

/** Does the bar [t, t + sec) contain any trading time? */
export function barOpen(key: string, t: number, sec: number) {
  if (kindOf(key) === "crypto") return true;
  for (let x = t; x < t + sec; x += 900) if (marketOpen(key, x)) return true;
  return sec >= 1800 ? false : marketOpen(key, t + sec - 1);
}

/** Only the candles in which the market's broker trades. Gold, silver and EUR/USD come from exchanges that go on through nights, weekends and holidays; those flat candles bend every average, band and 55-candle high (Jan 1, 2027). */
export const traded = <T extends { time: number }>(key: string, b: T[], sec: number): T[] => (kindOf(key) === "crypto" ? b : b.filter((x) => barOpen(key, x.time, sec)));

/** Moment when the max-th real bar after the entry bar closes: the time limit of the trade. */
export function limitAt(key: string, sec: number, entryBar: number, max: number) {
  let t = entryBar, n = 0;
  for (let k = 0; n < max && k < 20000; k++) { t += sec; if (barOpen(key, t, sec)) n++; }
  return t + sec;
}
/** The time limit of a stored trade: real bars for new trades, the clock for earlier ones and for the AI demo's own trades. */
const CLOCK = new Set(["ai_demo", "orderflow", "szerkezet"]);
export function tradeLimit(o: { symbol: string; strategy?: string; entry_bar: number; max_bars: number; opened_at?: string }, sec: number) {
  return realRules(o.opened_at) && !CLOCK.has(String(o.strategy)) ? limitAt(o.symbol, sec, Number(o.entry_bar), Number(o.max_bars)) : Number(o.entry_bar) + (Number(o.max_bars) + 1) * sec;
}
/** Stop fill: at the stop, or at the open when the market opened beyond it (a broker fills a gap at the worse price). */
export const stopFill = (side: number, stop: number, open: number) => (side > 0 ? Math.min(stop, open) : Math.max(stop, open));
