import { fromBroker } from "./piacok";
/** Private journal of trades made by hand (/naplo). Pure arithmetic: every number on the page comes from here and is explained there. */
export type Trade = { id: string; sym: string; side: "buy" | "sell"; lots: number; open: string; close?: string; in: number; out?: number; sl?: number; tp?: number; pnl?: number; fee?: number; swap?: number; magic?: number; src?: string; old?: boolean };   // old: made on an earlier account; stays in the statistics, does not count toward the limits of today
export type Feeling = "nyugodt" | "feszült" | "ideges" | "unott" | "eufórikus";
export type Note = { setup?: number; exec?: number; plan?: "igen" | "részben" | "nem"; feel?: Feeling; text?: string; tags?: string; why?: string; whyAt?: string };   // why: the reason for the entry; whyAt: when it was marked, so a mark made after the result can be told apart
export type Settings = { limit: number; cool: number; stop?: number; week?: number; maxDay?: number; watch?: boolean; noStops?: boolean; setups?: string[]; prop?: { start: number; day: number; max: number; tell?: boolean } };   // watch: tell on Telegram when a new hand trade breaks these rules; noStops: the source did not say whether there was a stop
/** The currency sign of the account being looked at. */
export const unit = { s: "€" };
export const DEFAULTS: Settings = { limit: 200, cool: 30, stop: 2, week: 1000, maxDay: 3 };   // week: the most the closed trades of a week may lose together; maxDay: trades opened a day (0 = no such rule). Jan 1, Ádám's ten rules
/** The three limits of Jan 1 (weekly loss, trades a day, target at least twice the stop) judge only trades opened from here on: a rule does not reach back before it was made. */
export const LIMITS_FROM = "2027-01-01T17:05:00Z";
export const RR_MIN = 2;   // € per trade; minutes to wait after a loss; losing trades after which the day is over (0 = no such rule)
export const FEELINGS: Feeling[] = ["nyugodt", "feszült", "ideges", "unott", "eufórikus"];
/** Ádám, Dec 26: the trades made before were without any system, nothing may be concluded from them. */
export const START = "2026-12-26T21:45:00Z"; // the one trade still open that night is in; everything before it is out
export const NEED = { some: 5, enough: 20 };

export const net = (t: Trade) => (t.pnl ?? 0) + (t.fee ?? 0) + (t.swap ?? 0);
export const closed = (ts: Trade[]) => ts.filter((t) => t.close).sort((a, b) => a.close!.localeCompare(b.close!));
export const fromStart = (ts: Trade[]) => ts.filter((t) => t.open >= START);
export const hand = (ts: Trade[]) => ts.filter((t) => !t.magic);   // a robot has no habits: flags, discipline and the briefing look at these only
export const byHand = (ts: Trade[]) => hand(fromStart(ts));
const ms = (s: string) => Date.parse(s), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
/** Budapest's distance from UTC in ms, asked once per hour of history: formatting every trade every time was the slow part. */
const shift = new Map<number, number>(), BP = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Budapest", hourCycle: "h23", day: "numeric", hour: "numeric" });
const local = (iso: string) => { const t = Date.parse(iso), k = Math.floor(t / 36e5); let o = shift.get(k); if (o == null) { const p = BP.formatToParts(k * 36e5), g = (x: string) => +p.find((y) => y.type === x)!.value, u = new Date(k * 36e5); o = (g("hour") - u.getUTCHours() + (g("day") === u.getUTCDate() ? 0 : 24)) * 36e5; shift.set(k, o); } return new Date(t + o); };
export const dayOf = (iso: string) => local(iso).toISOString().slice(0, 10);
export const hourOf = (iso: string) => local(iso).getUTCHours();
export const weekdayOf = (iso: string) => (new Date(`${dayOf(iso)}T12:00:00Z`).getUTCDay() + 6) % 7;   // 0 = Monday

export function stats(ts: Trade[]) {
  const c = closed(ts), n = c.map(net), w = n.filter((x) => x > 0), l = n.filter((x) => x < 0);
  let eq = 0, peak = 0, dd = 0; const curve = c.map((t, i) => { eq += n[i]; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq); return { t: t.close!, v: eq }; });
  return { n: c.length, wins: w.length, losses: l.length, net: sum(n), fees: sum(c.map((t) => (t.fee ?? 0) + (t.swap ?? 0))), pf: l.length ? sum(w) / -sum(l) : null, avgWin: w.length ? sum(w) / w.length : null, avgLoss: l.length ? sum(l) / l.length : null, exp: c.length ? sum(n) / c.length : null, dd, curve };
}

export type Flag = "bosszu" | "tul_nagy" | "lot_no" | "nincs_stop" | "terv_ellen" | "ratoltes" | "sok_kotes" | "heti_limit" | "rossz_arany";
/** Monday of the Budapest week a moment falls in. */
export const weekOf = (iso: string) => { const d = new Date(`${dayOf(iso)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - weekdayOf(iso)); return d.toISOString().slice(0, 10); };
/** Target over stop distance of a trade; null when one of them is missing or the stop is no longer a risk. */
export const ratioOf = (t: Trade) => { if (!t.sl || !t.tp) return null; const d = t.side === "buy" ? 1 : -1, risk = d * (t.in - t.sl), win = d * (t.tp - t.in); return risk > 0 && win > 0 ? win / risk : null; };
/** Hand trades opened on the day of `at`, up to it; and what the closed trades of its week have lost by then (0 when in profit). */
export const openedOn = (ts: Trade[], at: number) => { const d = dayOf(new Date(at).toISOString()); return hand(ts).filter((t) => !t.old && ms(t.open) <= at && dayOf(t.open) === d).length; };
export const weekLoss = (ts: Trade[], at: number) => { const w = weekOf(new Date(at).toISOString()); return Math.max(0, -sum(closed(hand(ts)).filter((t) => !t.old && t.open >= LIMITS_FROM && ms(t.close!) <= at && weekOf(t.close!) === w).map(net))); };
export const HABITS: Record<Flag, { name: string; how: string; fix: string }> = {
  bosszu: { name: "Bosszúkötés", how: "Egy bukó zárása után a türelmi időn belül nyitott új kötés.", fix: "Bukó után állj fel a géptől, amíg a türelmi idő le nem telik." },
  tul_nagy: { name: "Túl sokáig tartott bukó", how: "A bukó nagyobb lett a kötésenkénti határodnál. Csak a határ fölötti rész számít.", fix: "A stop nyitáskor kerüljön be, a határodhoz számolt lottal." },
  lot_no: { name: "Nagyobb lot bukó után", how: "Bukó után ugyanazon a piacon legalább másfélszeres lot.", fix: "Bukó után a lot maradjon ugyanakkora vagy kisebb." },
  nincs_stop: { name: "Stop nélkül", how: "A kötésen nem volt stop.", fix: "Stop nélkül ne nyíljon kötés." },
  terv_ellen: { name: "Terv ellen", how: "Te jelölted be, hogy nem a tervedet követted.", fix: "Írd le a tervet, mielőtt megnyomod a gombot." },
  ratoltes: { name: "Rátöltés mínuszban", how: "Új kötés ugyanabba az irányba, miközben a nyitott már mínuszban volt.", fix: "Mínuszos kötéshez ne adj hozzá újat." },
  sok_kotes: { name: "Túl sok kötés egy nap", how: "A napi kötésszámod fölött nyitott kötés.", fix: "Ha megvan a napi kötésszámod, zárd be a platformot." },
  heti_limit: { name: "Heti határ után nyitva", how: "Amikor nyitottad, a hét lezárt kötései már elvitték a heti határodat.", fix: "Ha a heti határ megvan, azon a héten nincs új kötés." },
  rossz_arany: { name: "Közeli cél", how: "A cél közelebb volt, mint a stop távolságának kétszerese.", fix: "Csak ott lépj be, ahol a cél legalább kétszer olyan messze van, mint a stop." },
};

/** Which habits apply to each trade. Only facts known from the record; no guess about the reason. */
export function flags(ts: Trade[], notes: Record<string, Note>, s: Settings): Map<string, Set<Flag>> {
  // one pass in time order: `done` walks the closes, `live` holds what is still open, so years of trades stay quick
  const o = hand(ts).map((t) => ({ t, a: ms(t.open), z: t.close ? ms(t.close) : Infinity })).sort((x, y) => x.a - y.a), out = new Map<string, Set<Flag>>();
  const ends = o.filter((x) => x.z < Infinity).sort((x, y) => x.z - y.z), perDay = new Map<string, number>(), perWeek = new Map<string, number>(), from = ms(LIMITS_FROM); let i = 0, live: typeof o = [], last: Trade | null = null;
  for (const x of o) {
    const { t, a } = x, f = new Set<Flag>(); while (i < ends.length && ends[i].z <= a && ends[i] !== x) { last = ends[i++].t; if (!last.old && ms(last.open) >= from) { const w = weekOf(last.close!); perWeek.set(w, (perWeek.get(w) ?? 0) + net(last)); } }
    if (a >= from && !t.old) { const d = dayOf(t.open), k = (perDay.get(d) ?? 0) + 1, r = ratioOf(t); perDay.set(d, k);
      if (s.maxDay && k > s.maxDay) f.add("sok_kotes"); if (s.week && -(perWeek.get(weekOf(t.open)) ?? 0) >= s.week) f.add("heti_limit"); if (r !== null && r < RR_MIN - 1e-9) f.add("rossz_arany"); }
    if (last && net(last) < 0) {
      if (a - ms(last.close!) < s.cool * 60e3) f.add("bosszu");
      if (last.sym === t.sym && t.lots >= 1.5 * last.lots - 1e-9) f.add("lot_no");
    }
    if (t.close && net(t) < -s.limit) f.add("tul_nagy");
    if (!t.sl && !s.noStops) f.add("nincs_stop");
    if (notes[t.id]?.plan === "nem") f.add("terv_ellen");
    const d = t.side === "buy" ? 1 : -1; live = live.filter((y) => y.z > a);
    if (live.some((y) => y.t.sym === t.sym && y.t.side === t.side && y.a < a && d * (t.in - y.t.in) < 0)) f.add("ratoltes");
    live.push(x); out.set(t.id, f);
  }
  return out;
}

export type Habit = { k: Flag; n: number; cost: number; ids: string[]; avg: number; other: number | null };
/** The price of a group of trades. Nothing when it made money together, nothing when the rest did no better; otherwise the shortfall against
 *  the rest's average, but never more than the group really lost. Without five other trades there is nothing to compare with: the plain loss. */
function price(x: Trade[], rest: Trade[]) {
  const lost = -sum(x.map(net)), other = rest.length >= NEED.some ? sum(rest.map(net)) / rest.length : null;
  return { avg: x.length ? -lost / x.length : 0, other, cost: lost <= 0 ? 0 : other == null ? lost : Math.min(lost, Math.max(0, lost + other * x.length)) };
}
/** cost per habit; in the total a trade counts once even when it shows several habits. */
export function habits(ts: Trade[], notes: Record<string, Note>, s: Settings) {
  const f = flags(ts, notes, s), c = closed(hand(ts));
  const list = (Object.keys(HABITS) as Flag[]).map((k): Habit => {
    const x = c.filter((t) => f.get(t.id)?.has(k));
    const p = price(x, c.filter((t) => !f.get(t.id)?.has(k)));
    return { k, n: x.length, ids: x.map((t) => t.id), ...p, ...(k === "tul_nagy" ? { cost: sum(x.map((t) => -net(t) - s.limit)), other: null } : {}) };
  }).filter((h) => h.n > 0).sort((a, b) => b.cost - a.cost);
  // the total: whole result of trades flagged for anything but size of loss, plus the excess of the remaining big losers
  const whole = c.filter((t) => [...(f.get(t.id) ?? [])].some((k) => k !== "tul_nagy")), ids = new Set(whole.map((t) => t.id));
  const rest = sum(c.filter((t) => !ids.has(t.id) && net(t) < -s.limit).map((t) => -net(t) - s.limit));
  return { list, total: Math.max(list[0]?.cost ?? 0, price(whole, c.filter((t) => !ids.has(t.id))).cost + rest) };   // never less than its dearest part
}

const WEIGHT: Record<Flag, number> = { bosszu: 25, lot_no: 20, nincs_stop: 25, tul_nagy: 20, terv_ellen: 25, ratoltes: 20, sok_kotes: 15, heti_limit: 25, rossz_arany: 10 };
/** 0–100 for one trade: 100 minus the weight of every habit in it. Never looks at whether it won. */
export const tradeScore = (f?: Set<Flag>) => Math.max(0, 100 - sum([...(f ?? [])].map((k) => WEIGHT[k])));
export const gradeOf = (x: number) => (x >= 95 ? "A" : x >= 75 ? "B" : x >= 55 ? "C" : x >= 35 ? "D" : "E");
export function discipline(ts: Trade[], notes: Record<string, Note>, s: Settings) {
  const f = flags(ts, notes, s), c = closed(hand(ts)); if (!c.length) return null;
  const x = c.map((t) => tradeScore(f.get(t.id))), r = x.slice(-20), wt = r.map((_, i) => i + 1);   // recent trades weigh more
  const calm = sum(r.map((v, i) => v * wt[i])) / sum(wt);
  return { score: sum(x) / x.length, n: c.length, calm, state: calm >= 90 ? "nyugodt" : calm >= 75 ? "stabil" : calm >= 60 ? "feszült" : calm >= 40 ? "törékeny" : "elszállt" };
}

export type Cell = { k: string; n: number; net: number };
export const DAYS = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
export const byWeekday = (ts: Trade[]): Cell[] => DAYS.map((k, i) => { const x = closed(ts).filter((t) => weekdayOf(t.open) === i); return { k, n: x.length, net: sum(x.map(net)) }; });
export const byHour = (ts: Trade[]): Cell[] => Array.from({ length: 8 }, (_, i) => { const x = closed(ts).filter((t) => Math.floor(hourOf(t.open) / 3) === i); return { k: `${i * 3}–${i * 3 + 3}`, n: x.length, net: sum(x.map(net)) }; });
export const byDay = (ts: Trade[]) => { const m = new Map<string, Cell>(); for (const t of closed(ts)) { const k = dayOf(t.close!), c = m.get(k) ?? { k, n: 0, net: 0 }; c.n++; c.net += net(t); m.set(k, c); } return m; };
/** Hand trades closed with a loss on the Budapest day of `at`, up to that moment, oldest first. */
export const lossesOn = (ts: Trade[], at: number) => { const d = dayOf(new Date(at).toISOString()); return closed(hand(ts)).filter((t) => !t.old && ms(t.close!) <= at && net(t) < 0 && dayOf(t.close!) === d); };
export const streak = (ts: Trade[]) => { const c = closed(ts); if (!c.length) return 0; const w = net(c[c.length - 1]) > 0; let n = 0; for (let i = c.length - 1; i >= 0 && net(c[i]) > 0 === w; i--) n++; return w ? n : -n; };

/** Part of the day in Budapest time; the hours go into the name so nothing is hidden. */
export const PARTS = [["Éjjel és Ázsia", 0, 8], ["London", 8, 15], ["New York", 15, 22], ["Késő este", 22, 24]] as const;
/** Where the money comes from and where it goes, along four plain dimensions. Everything after costs. */
export type Slice = { k: string; n: number; net: number; both: boolean };
export function slices(ts: Trade[]): { t: string; rows: Slice[] }[] {
  const c = closed(ts), hold = (t: Trade) => (ms(t.close!) - ms(t.open)) / 60e3, H: [string, number][] = [["5 percnél rövidebb", 5], ["5–30 perc", 30], ["fél–2 óra", 120], ["2–8 óra", 480], ["8 óránál hosszabb", Infinity]];
  const cut = (t: string, key: (x: Trade) => string, order?: string[]) => {
    const m = new Map<string, Trade[]>(); for (const x of c) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
    // both: the same sign in the first and the second half of its trades, a cheap test against one lucky or unlucky streak
    const rows = [...m].map(([k, x]) => { const h = Math.floor(x.length / 2), a = sum(x.slice(0, h).map(net)), b = sum(x.slice(h).map(net)); return { k, n: x.length, net: a + b, both: h > 0 && a * b > 0 }; });
    return { t, rows: order ? rows.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)) : rows.sort((a, b) => b.net - a.net) };
  };
  return [cut("Piac", (t) => t.sym), cut("Irány", (t) => (t.side === "buy" ? "Vétel" : "Eladás"), ["Vétel", "Eladás"]), cut("Nyitás ideje", (t) => { const h = hourOf(t.open), q = PARTS.find(([, f, u]) => h >= f && h < u)!; return `${q[0]}, ${q[1]}–${q[2]}`; }, PARTS.map(([k, f, u]) => `${k}, ${f}–${u}`)), cut("Meddig tartottad", (t) => H.find(([, u]) => hold(t) < u)![0], H.map(([k]) => k))];
}
/** The one kind of trade that took the most compared with the others (the commonest kind is not to blame for being common), and the result without it. Only from 20 trades, at least 5 of that kind and 5 left, and losing in both halves. */
export function leak(ts: Trade[]) {
  const c = closed(ts); if (c.length < NEED.enough) return null;
  const all = sum(c.map(net)), extra = (r: Slice) => r.net - (r.n * (all - r.net)) / (c.length - r.n);   // against the average of the rest
  const x = slices(ts).flatMap((d) => d.rows.map((r) => ({ ...r, t: d.t }))).filter((r) => r.net < 0 && r.both && r.n >= NEED.some && c.length - r.n >= NEED.some && extra(r) < 0).sort((a, b) => Math.max(a.net, extra(a)) - Math.max(b.net, extra(b)))[0];
  return x ? { ...x, all, without: all - x.net } : null;
}
/** Did the trade leave by its own stop or target, or by hand before either? Without both of them there is no plan to measure against. */
export function exitKind(t: Trade): "nyitott" | "terv nélkül" | "stop" | "cél" | "kézzel" {
  if (!t.close || t.out == null) return "nyitott"; const d = t.side === "buy" ? 1 : -1, e = t.out * 5e-5;
  if (t.sl && d * (t.out - t.sl) <= e) return "stop"; if (t.tp && d * (t.tp - t.out) <= e) return "cél"; return t.sl && t.tp ? "kézzel" : "terv nélkül";
}
export type WhatIf = { diff: number; end: "stop" | "cél" | "idő" | "fut"; at: number };
export const WAIT = 86400;
/** A trade closed by hand, left to its own stop and target instead. diff: how many euros more (or less) it would have brought.
 *  The candles come from another venue, so they are moved by the gap between the real exit price and that venue's price in the same minute.
 *  A candle that touches both counts as the stop. After a day without either, the price of that moment decides; until then it is still running. */
export function whatIf(t: Trade, bars: { time: number; open: number; high: number; low: number; close: number }[], now: number): WhatIf | null {
  if (exitKind(t) !== "kézzel" || !bars.length || !t.pnl || t.out === t.in) return null;
  const d = t.side === "buy" ? 1 : -1, z = ms(t.close!) / 1000, per = t.pnl / (d * (t.out! - t.in)), first = bars.filter((b) => b.time <= z).pop(); if (!first || !(per > 0)) return null;
  const gap = t.out! - (first.open + first.close) / 2, worth = (p: number) => d * (p - t.out!) * per, sl = t.sl!, tp = t.tp!; let last = first;
  for (const b of bars) {
    if (b.time <= first.time || b.time > z + WAIT) continue; last = b;
    if (d > 0 ? b.low + gap <= sl : b.high + gap >= sl) return { diff: worth(sl), end: "stop", at: b.time };
    if (d > 0 ? b.high + gap >= tp : b.low + gap <= tp) return { diff: worth(tp), end: "cél", at: b.time };
  }
  return { diff: worth(last.close + gap), end: now / 1000 >= z + WAIT ? "idő" : "fut", at: last.time };
}
/** Facts for the briefing on the habits page. Counts and sums from the record, no guess about reasons. */
export function briefing(all: Trade[], now: number) {
  const ts = hand(all);
  const c = closed(ts), o = [...ts].sort((x, y) => x.open.localeCompare(y.open)), today = dayOf(new Date(now).toISOString()), r: number[] = [];
  const ends = [...c].sort((x, y) => ms(x.close!) - ms(y.close!)), prev = new Map<string, Trade>(); let i = 0;
  for (const t of o) {   // the lot compared with the last closed trade on the same market, when that one lost
    while (i < ends.length && ms(ends[i].close!) <= ms(t.open) && ends[i] !== t) { prev.set(ends[i].sym, ends[i]); i++; }
    const last = prev.get(t.sym); if (last && net(last) < 0 && last.lots > 0) r.push(t.lots / last.lots);
  }
  const days = new Map<string, Trade[]>(), opened = new Map<string, number>();
  for (const t of c) days.set(dayOf(t.close!), [...(days.get(dayOf(t.close!)) ?? []), t]);
  for (const t of o) opened.set(dayOf(t.open), (opened.get(dayOf(t.open)) ?? 0) + 1);
  let turned = 0, back = 0;   // finished days that were in profit at some point and still closed in loss
  for (const [k, x] of days) { if (k === today) continue; let run = 0, peak = 0; for (const t of x) { run += net(t); peak = Math.max(peak, run); } if (peak > 0 && run < 0) { turned++; back += peak - run; } }
  const past = [...opened].filter(([k]) => k !== today).map(([, n]) => n), hrs = byHour(ts).filter((x) => x.n >= 5).sort((x, y) => y.net / y.n - x.net / x.n);
  const parts = PARTS.map(([k, f, u]) => { const x = c.filter((t) => hourOf(t.open) >= f && hourOf(t.open) < u); return { k: `${k}, ${f}–${u} óra`, n: x.length, wins: x.filter((t) => net(t) > 0).length, net: sum(x.map(net)) }; }).filter((x) => x.n >= 5).sort((x, y) => y.wins / y.n - x.wins / x.n);
  return { after: r.length ? { n: r.length, x: sum(r) / r.length } : null, turned, back, today: opened.get(today) ?? 0, usual: past.length ? sum(past) / past.length : null, best: hrs[0] ?? null, worst: hrs.length > 1 ? hrs[hrs.length - 1] : null, part: parts[0] ?? null, last: c[c.length - 1] ?? null };
}

/** The coach: sentences built from the record alone, nothing invented. */
export function coach(t: Trade, ts: Trade[], notes: Record<string, Note>, s: Settings) {
  const f = flags(ts, notes, s).get(t.id) ?? new Set<Flag>(), sc = tradeScore(f), good: string[] = [], bad = [...f].map((k) => HABITS[k].name + ": " + HABITS[k].fix), x = net(t);
  if (t.sl) good.push("Volt rajta stop.");
  if (t.close && x < 0 && x >= -s.limit) good.push("A bukó a határodon belül maradt.");
  if (!f.has("bosszu") && !f.has("lot_no")) good.push("Nem bukó utáni kapkodás volt.");
  if (notes[t.id]?.plan === "igen") good.push("A tervedet követted.");
  const head = !t.close ? "Még nyitva van, a jegy változhat." : x > 0 && sc < 75 ? "Nyert, de a döntés gyenge volt." : x > 0 ? "Nyert, és rendben is volt." : x < 0 && sc >= 75 ? "Bukott, de a döntés rendben volt." : x < 0 ? "Bukott, és a döntésen is volt mit javítani." : "Nullán zárt.";
  return { grade: gradeOf(sc), score: sc, head, good, bad };
}

/** One row per week, newest first. */
export function weeks(ts: Trade[], notes: Record<string, Note>, s: Settings) {
  const m = new Map<string, Trade[]>();
  for (const t of closed(ts)) { const d = new Date(`${dayOf(t.close!)}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - weekdayOf(t.close!)); const k = d.toISOString().slice(0, 10); m.set(k, [...(m.get(k) ?? []), t]); }
  return [...m].sort((a, b) => b[0].localeCompare(a[0])).map(([week, x]) => ({ week, st: stats(x), top: habits(x, notes, s).list.find((h) => h.cost > 0) ?? null, disc: discipline(x, notes, s)?.score ?? null }));
}

/** Moving average of the closes, from the first candle that has a full window. */
export function average(b: { time: number; close: number }[], n: number) { const out: { time: number; value: number }[] = []; let a = 0; for (let i = 0; i < b.length; i++) { a += b[i].close; if (i >= n) a -= b[i - n].close; if (i >= n - 1) out.push({ time: b[i].time, value: a / n }); } return out; }
/** Which chart a broker symbol belongs to. */
export const marketOf = fromBroker;

type B = { time: number; close: number };
const sma = (b: B[], n: number, i: number) => { if (i + 1 < n) return null; let a = 0; for (let j = i - n + 1; j <= i; j++) a += b[j].close; return a / n; };
/** 1 when the 20 average is above the 200 average on the last closed candle, -1 below, 0 without enough data */
export function trend(b: B[], i = b.length - 1) { const f = sma(b, 20, i), s = sma(b, 200, i); return f == null || s == null ? 0 : f > s ? 1 : -1; }
/** How often the 4h trend pointed the right way 24 hours later; samples do not overlap. */
export function trendRecord(b: B[], ahead = 6) { let n = 0, ok = 0; for (let i = 199; i + ahead < b.length; i += ahead) { const d = trend(b, i), m = b[i + ahead].close - b[i].close; if (!d || !m) continue; n++; if (d * m > 0) ok++; } return { n, ok }; }
export const lean = (ts: number[]) => { const v = sum(ts); return v >= 3 ? "Fölfelé" : v > 0 ? "Inkább föl" : v <= -3 ? "Lefelé" : v < 0 ? "Inkább le" : "Vegyes"; };

type HB = { time: number; high: number; low: number; close: number };
/** How lively a market is: its average true range over the last four closed hours, set against the same four hours of the past days of the same market. share: how many of those days were quieter (0–1); ratio: against their average. null: the market was not open all along, or there are fewer than twenty days. */
export function movement(h: HB[], open: (t: number) => boolean) {
  const at = new Map<number, number>(); for (let i = 1; i < h.length; i++) at.set(h[i].time, (Math.max(h[i].high, h[i - 1].close) - Math.min(h[i].low, h[i - 1].close)) / h[i - 1].close);
  const end = h[h.length - 1]?.time, win = (t: number) => { let a = 0; for (let k = 0; k < 4; k++) { const x = at.get(t - k * 3600); if (x == null || !open(t - k * 3600)) return null; a += x; } return a / 4; }; if (!end) return null;
  const x = win(end), past: number[] = []; for (let d = 1; end - d * 86400 >= h[0].time; d++) { const y = win(end - d * 86400); if (y != null) past.push(y); }
  return x == null || past.length < 20 ? null : { share: past.filter((y) => y < x).length / past.length, ratio: x / (sum(past) / past.length), days: past.length };
}
export const moveWord = (m: { share: number } | null) => (!m ? null : m.share < 1 / 3 ? "átlag alatt" : m.share > 2 / 3 ? "átlag fölött" : "átlagos");
/** The middle size of a 24-hour change on this market, in per cent. */
export function typicalDay(h: HB[]) { const c = new Map(h.map((x) => [x.time, x.close])), v = h.flatMap((x) => { const y = c.get(x.time - 86400); return y ? [Math.abs(x.close / y - 1) * 100] : []; }).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 0; }

/** Session clock in New York time, the same hours as the TradingView indicator. */
export const SESS = [["Ázsia", 20 * 60, 24 * 60], ["London", 2 * 60, 5 * 60], ["New York de.", 9 * 60 + 30, 12 * 60], ["New York du.", 13 * 60 + 30, 16 * 60]] as const;
/** Asia opens Sunday to Thursday evening in New York, the others Monday to Friday; outside that it counts down to the next real opening. */
export function sessions(now: number) {
  const ny = new Date(now), [h, m, sec] = ny.toLocaleTimeString("en-GB", { timeZone: "America/New_York" }).split(":").map(Number), q = h * 60 + m, wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(ny.toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "short" }));
  return SESS.map(([name, a, b], i) => {
    const day = (d: number) => { const x = (wd + d) % 7; return i ? x >= 1 && x <= 5 : x <= 4; }, on = day(0) && q >= a && q < b;
    let d = 0; if (!on) while (!day(d) || (d === 0 && q >= a)) d++;
    return { name, on, left: ((on ? b : a + d * 1440) - q) * 60 - sec };
  });
}

/** The chart's candles come from another market than the broker (gold: a futures-like contract, about 5 dollars higher on Dec 28), so every level on it would be off. How far the broker's price is from them:
 *  the median over the latest fills, each against the middle of its own one-minute candle. null: fewer than three fills there. */
export function brokerGap(trades: Pick<Trade, "open" | "in" | "close" | "out">[], m1: { time: number; high: number; low: number }[]): number | null {
  const at = new Map(m1.map((b) => [b.time, (b.high + b.low) / 2])), d: { t: number; x: number }[] = [];
  for (const q of trades) for (const [iso, p] of [[q.open, q.in], [q.close, q.out]] as const) { const t = iso ? Date.parse(iso) / 1000 : NaN, m = at.get(Math.floor(t / 60) * 60); if (m != null && p) d.push({ t, x: p - m }); }
  const x = d.sort((a, z) => z.t - a.t).slice(0, 25).map((q) => q.x).sort((a, z) => a - z); return x.length < 3 ? null : x.length % 2 ? x[x.length >> 1] : (x[x.length / 2 - 1] + x[x.length / 2]) / 2;
}
