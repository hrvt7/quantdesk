// What the AI trader is waiting for (Dec 23, Ádám): the price at which one of its six rules would signal on the candle that is forming now.
// Every level is confirmed by the rule itself: a made-up close just beyond it goes through the same code that trades (lib/scalp.ts, lib/earlyrange.ts),
// so trend filters, time windows and "first breakout only" are never guessed here.
import { agree, earlyRange } from "../earlyrange";
import { marketOpen } from "../hours";
import { blackout, offHours } from "../macro";
import type { Bar } from "../market";
import { berlinMin, prepare, signal } from "../scalp";
import { macro } from "./en";
import type { NextView, Trigger } from "./near";
import { SHOW_RULES } from "./show";

type Facts = { held: boolean; stopped: boolean; busy: string[] };
const NY = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", hour: "2-digit", minute: "2-digit" });
const nyMin = (t: number) => { const p = NY.formatToParts(new Date(t * 1000)); return +p.find((x) => x.type === "hour")!.value * 60 + +p.find((x) => x.type === "minute")!.value; };
const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const day0 = (t: number) => Math.floor(t / 86400) * 86400;

const cand = (b: Bar[], n: number) => { const w = b.slice(-n); return [Math.max(...w.map((x) => x.high)), Math.min(...w.map((x) => x.low))] as const; };
/** The candle that is forming, as if it closed at p. */
const close = (b: Bar[], sec: number, now: number, p: number): Bar[] => { const o = b[b.length - 1].close; return [...b, { time: Math.floor(now / sec) * sec, open: o, close: p, high: Math.max(o, p), low: Math.min(o, p), volume: 1 }]; };

/** Levels on gold: b15 and b1h are closed candles, trends the four trends of lib/earlyrange.ts. */
export function goldTriggers(b15: Bar[], b1h: Bar[], trends: number[] | null, now: number): Trigger[] {
  const out: Trigger[] = [], add = (key: string, tf: "15m" | "1h", side: 1 | -1, price: number, ok: (x: Bar[]) => number | undefined) => {
    const b = tf === "15m" ? b15 : b1h, sec = tf === "15m" ? 900 : 3600; if (!Number.isFinite(price) || b.length < 220) return;
    const at = (p: number) => ok(close(b, sec, now, p + side * 0.05)) === side;
    // the trend filter includes the candle itself: with a flat average the level alone is not enough, but a longer candle is, so find where it starts
    if (!at(price)) { let lo = price, hi = price * (1 + side * 0.04); if (key === "flag" || key === "early_range" || !at(hi)) return; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (at(m)) hi = m; else lo = m; } price = hi; }
    out.push({ rule: key, name: SHOW_RULES.find((r) => r.strategy === key)!.name, tf, side, price: +price.toFixed(2), at: (Math.floor(now / sec) + 1) * sec });
  }, sig = (k: "flag" | "turtle55" | "day_range" | "orb") => (x: Bar[]) => signal(k, prepare(x), x.length - 1)?.side;
  const [h55, l55] = cand(b1h, 55); add("turtle55", "1h", 1, h55, sig("turtle55")); add("turtle55", "1h", -1, l55, sig("turtle55"));
  for (const s of [1, -1] as const) for (let n = 4; n <= 12; n++) { const [h, l] = cand(b1h, n), k = out.length; add("flag", "1h", s, s > 0 ? h : l, sig("flag")); if (out.length > k) break; }
  const slot = Math.floor(now / 900) * 900, d0 = slot - berlinMin(slot) * 60, night = b15.filter((x) => x.time >= d0 && x.time < d0 + 480 * 60);
  if (night.length >= 30 && slot >= d0 + 480 * 60) {
    const hi = Math.max(...night.map((x) => x.high)), lo = Math.min(...night.map((x) => x.low)), w = hi - lo;
    add("day_range", "15m", 1, hi, sig("day_range")); add("day_range", "15m", -1, lo, sig("day_range"));
    if (trends) for (const s of [1, -1] as const) if (agree(trends, s) >= 3) add("early_range", "15m", s, s > 0 ? lo + 0.75 * w : lo + 0.25 * w, (x) => earlyRange(x)?.side);
  }
  const o = day0(now) + 13.5 * 3600, op = b15.filter((x) => x.time >= o && x.time < o + 1800);
  if (op.length === 2) { add("orb", "15m", 1, Math.max(...op.map((x) => x.high)), sig("orb")); add("orb", "15m", -1, Math.min(...op.map((x) => x.low)), sig("orb")); }
  return out;
}
/** The Nasdaq rule, as in app/api/scalp/route.ts: first 15-minute close outside 9:30–9:45, before noon, in the direction of the 20-day average. dc: daily closes before today, newest first. */
export function nasdaqTriggers(b15: Bar[], dc: number[], now: number): Trigger[] {
  const slot = Math.floor(now / 900) * 900, m = nyMin(slot); if (m < 585 || m >= 720 || dc.length < 20) return [];
  const open = slot - (m - 570) * 60, first = b15.find((x) => x.time === open); if (!first || b15.some((x) => x.time > open && x.time < slot && (x.close > first.high || x.close < first.low))) return [];
  const side = dc[0] > dc.slice(0, 20).reduce((a, x) => a + x, 0) / 20 ? 1 : -1;
  return [{ rule: "orb_ny", name: SHOW_RULES.find((r) => r.strategy === "orb_ny")!.name, tf: "15m", side, price: side > 0 ? first.high : first.low, at: slot + 900 }];
}
/** What the account may still take of these levels, or the reason why nothing. */
export function nextView(k: "GOLD" | "QQQ", all: Trigger[], f: Facts, now: number): NextView {
  const no = (note: string): NextView => ({ list: [], note }), open = marketOpen(k, now);
  if (f.held) return no("I already have a trade on this market. I take the next setup only after it has closed.");
  if (k === "QQQ" && !open) { const m = nyMin(now), o = now - (now % 60) + (570 - m) * 60; return no(m < 570 && marketOpen("QQQ", o + 60) ? `Wall Street opens at ${hm(o)} Vienna time. I mark the first 15 minutes and wait for a close outside that range.` : "The stock market is closed. The next chance comes in the first hours of the next session."); }
  if (!open) return no("The market is closed. I wait for it to open again.");
  if (f.stopped) return no("My daily stop is reached. I take no new trades until tomorrow.");
  const e = blackout(k, now * 1000); if (e) return no(`${macro(e.key, e.name)} is close. I take no new trades until ${hm(Date.parse(e.at) / 1000 + 3600)} Vienna time.`);
  if (offHours(k, new Date(now * 1000))) return no("I open no new trades between 22:00 and 8:00 Vienna time. Open trades are still managed.");
  const list = all.filter((t) => !f.busy.includes(t.rule) && marketOpen(k, t.at - 1) && !offHours(k, new Date((t.at + 30) * 1000)) && !blackout(k, (t.at + 30) * 1000));
  if (list.length) return { list, note: null };
  if (k === "QQQ") { const m = nyMin(now); return no(m < 585 ? "The opening range is forming. After the first 15 minutes I wait for a close outside it." : m < 720 ? "Today's first breakout is already behind us. One chance a day, so I wait for tomorrow." : "The breakout window is over for today. The next one opens with the next session."); }
  return no("None of my rules can signal on the current candle. I wait for the next one.");
}
