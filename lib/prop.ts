import { closed, dayOf, type Trade } from "./naplo";

/** Exam guard: how much may still be lost before a prop account is over. Percentages are of the starting balance; the day turns at midnight in Prague/Budapest. */
export type Prop = { start: number; day: number; max: number; tell?: boolean };
export type Bar = { limit: number; floor: number; room: number; used: number };
export type Guard = { dayStart: number; daily: Bar; total: Bar; stops: null | { equity: number; daily: number; total: number; n: number; none: number; unknown: number }; level: 0 | 1 | 2 | 3 };
export type Sync = { at: string; balance: number; equity: number };

const paid = (t: Trade) => (t.fee ?? 0) + (t.swap ?? 0);
/** Money booked on the account today. Half of the commission is charged at the opening, the other half and the swap at the close. */
export function bookedToday(ts: Trade[], now: number) {
  const d = dayOf(new Date(now).toISOString()); let x = 0;
  for (const t of ts) { if (t.old) continue; const o = dayOf(t.open) === d; if (!t.close) { if (o) x += t.fee ?? 0; continue; } const f = (t.fee ?? 0) / 2; if (o) x += f; if (dayOf(t.close) === d) x += (t.pnl ?? 0) + f + (t.swap ?? 0); }
  return x;
}
/** Account money per one price unit and one lot, learned from the closed trade on the same market that moved the most. */
export function worth(ts: Trade[], sym: string) {
  const t = closed(ts).filter((x) => x.sym === sym && x.out != null && x.out !== x.in && x.pnl && x.lots > 0).sort((a, b) => Math.abs(b.out! - b.in) - Math.abs(a.out! - a.in))[0]; if (!t) return null;
  const v = t.pnl! / ((t.side === "buy" ? 1 : -1) * (t.out! - t.in) * t.lots); return v > 0 ? v : null;
}
export function guard(p: Prop, s: Sync, ts: Trade[], now: number): Guard {
  const dayStart = s.balance - bookedToday(ts, now), bar = (limit: number, floor: number, from: number): Bar => ({ limit, floor, room: s.equity - floor, used: Math.max(0, from - s.equity) / limit });
  const dl = (p.start * p.day) / 100, ml = (p.start * p.max) / 100, daily = bar(dl, dayStart - dl, dayStart), total = bar(ml, p.start - ml, p.start), op = ts.filter((t) => !t.close); let stops: Guard["stops"] = null;
  if (op.length) {
    let eq = s.balance, none = 0, unknown = 0;
    for (const t of op) { if (!t.sl) { none++; continue; } const v = worth(ts, t.sym); if (v == null) { unknown++; continue; } eq += (t.side === "buy" ? 1 : -1) * (t.sl - t.in) * v * t.lots + paid(t); }   // the closing half of the commission equals the one already charged
    stops = { equity: eq, daily: eq - daily.floor, total: eq - total.floor, n: op.length, none, unknown };
  }
  const low = Math.min(daily.room, total.room), u = Math.max(daily.used, total.used); return { dayStart, daily, total, stops, level: low <= 0 ? 3 : u >= 0.9 ? 2 : u >= 0.7 ? 1 : 0 };
}
/** One message a day for each step, and one when the stops together would cross a limit. sent: "day|level|stop" from last time. */
export function alarm(g: Guard, sent: string | null, now: number, cur: string): { text: string | null; mark: string } {
  const d = dayOf(new Date(now).toISOString()), [sd, sl, ss] = (sent ?? "").split("|"), was = sd === d ? +(sl ?? 0) : 0, stop = !!g.stops && !g.stops.none && !g.stops.unknown && Math.min(g.stops.daily, g.stops.total) <= 0, wasStop = sd === d && ss === "1", eur = (x: number) => `${x < 0 ? "−" : ""}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${cur}`;
  const rest = `Ma még ${eur(g.daily.room)} fér bele, összesen ${eur(g.total.room)}.`; let text: string | null = null;
  if (g.level > was) text = g.level === 3 ? `🛑 <b>Prop számla: elérted a határt</b>\n${g.daily.room <= 0 ? "A napi veszteséghatárt" : "A teljes veszteséghatárt"} az adataim szerint átlépted. Nézd meg a cég felületén is.` : `${g.level === 2 ? "🟥" : "🟧"} <b>Prop számla: közel a határ</b>\n${rest}`;
  else if (stop && !wasStop && g.level < 3) text = `🟧 <b>Prop számla: a stopjaid túl messze vannak</b>\nHa a nyitott kötéseid stopja mind kiüt, átlépsz egy határt. ${rest}`;
  return { text, mark: `${d}|${Math.max(was, g.level)}|${stop || wasStop ? 1 : 0}` };
}
