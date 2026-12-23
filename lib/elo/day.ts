// "Gold's day" on the stream (Dec 23, Ádám): what Asia, London and New York have done today, the dollar, and US interest rates. Pure functions; the data comes from app/api/elo/day.
import type { Bar } from "../market";
export type Session = { name: "Asia" | "London" | "New York"; from: number; to: number; range: number | null; move: number | null };
/** dollar: change against the euro today, percent. rate: the official US 10-year yield, its change to the day before in percentage points. bonds: today's change of a US Treasury fund (IEF), percent, only while New York trades: up means yields are falling. */
export type DayView = { sessions: Session[]; dollar: number | null; rate: { y: number; ch: number; day: string } | null; bonds: number | null };
const HOURS = [["Asia", "Asia/Tokyo", 9, 18], ["London", "Europe/London", 8, 17], ["New York", "America/New_York", 8, 17]] as const;
const part = (tz: string, t: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t * 1000)).map((x) => [x.type, +x.value])); return p.hour * 60 + p.minute; };
/** Start of the trading day at t: five in the afternoon in New York, when gold's daily break begins. */
export const dayStart = (t: number) => t - ((((part("America/New_York", t) - 17 * 60) % 1440) + 1440) % 1440) * 60 - (t % 60);
/** The three sessions of the trading day of the last bar. `now` may be later (weekend): then the last day stands. */
export function sessions(b15: Bar[], now: number): Session[] {
  const last = b15[b15.length - 1]; if (!last) return []; const ref = Math.min(now, last.time + 900), d0 = dayStart(ref - 1);
  return HOURS.map(([name, tz, a, z]) => {
    const from = d0 + ((((a * 60 - part(tz, d0)) % 1440) + 1440) % 1440) * 60, to = from + (z - a) * 3600, b = b15.filter((x) => x.time >= from && x.time < to);
    return { name, from, to, range: b.length ? Math.max(...b.map((x) => x.high)) - Math.min(...b.map((x) => x.low)) : null, move: b.length ? b[b.length - 1].close - b[0].open : null };
  });
}
export const isOpen = (s: Session, now: number) => now >= s.from && now < s.to;
/** The last two days of the Treasury's yield feed (XML). */
export function tenYear(xml: string): { y: number; ch: number; day: string } | null {
  const r = [...xml.matchAll(/<m:properties>([\s\S]*?)<\/m:properties>/g)].map((m) => ({ day: /NEW_DATE[^>]*>([\d-]{10})/.exec(m[1])?.[1] ?? "", y: Number(/BC_10YEAR[^>]*>([\d.]+)/.exec(m[1])?.[1]) })).filter((x) => x.day && x.y > 0).sort((a, b) => a.day.localeCompare(b.day));
  const a = r[r.length - 1], b = r[r.length - 2]; return a && b ? { y: a.y, ch: +(a.y - b.y).toFixed(2), day: a.day } : null;
}
