// What the live page (/elo) writes in its timeline and draws on the chart. Pure functions: closed bars in, events and drawings out.
import { levelsOf, type Level } from "../advisor";
import { MACRO } from "../macro";
import type { Bar } from "../market";
import { day as when, eur, fpx, level, macro, mkt } from "./en";
import { marketOpen } from "../hours";
import { detect } from "../patterns";
import { adxSeries, regimeSeries, type Regime } from "../regime";
import { berlinMin } from "../scalp";
import { reason, type ShowData } from "./show";

export type Ev = { id: string; t: number; kind: "belépő" | "zárás" | "szerkezet" | "szint" | "piac" | "hír" | "ai"; side: -1 | 0 | 1; title: string; text: string; price?: number; note?: string; good?: boolean; entry?: Entry };
export type Entry = { t: number; side: 1 | -1; entry: number; stop: number; target: number | null };
export type Draw =
  | { id: string; kind: "line"; a: { t: number; p: number }; b: { t: number; p: number }; label: string }
  | { id: string; kind: "shelf"; p: number; label: string }
  | { id: string; kind: "mark"; t: number; p: number; side: 1 | -1; label: string }
  | ({ id: string; kind: "zone" } & Entry);

/** The public account on one market: what its AI trader thought and decided, and how its trades ended. */
export function showEvents(d: ShowData, key: string): Ev[] {
  const out: Ev[] = [], byLab = new Map(d.trades.map((t) => [t.id.replace(/^ELO-/, ""), t]));
  for (const n of d.notes) {
    if (n.symbol && n.symbol !== key) continue;
    const tr = n.kind === "döntés" ? byLab.get(n.id.replace(/^d-/, "")) : undefined, s = n.side === "buy" ? 1 : -1;
    out.push({ id: n.id, t: Date.parse(n.ts) / 1000, kind: tr ? "belépő" : "ai", side: tr ? s : 0, good: true, title: n.kind === "gondolat" && n.symbol ? "AI Commentary" : n.title, text: n.body, price: tr?.entry,
      entry: tr ? { t: Date.parse(tr.opened_at) / 1000, side: s, entry: tr.entry, stop: tr.stop, target: tr.target } : undefined });
  }
  for (const t of d.trades) if (t.symbol === key && t.closed_at) { const p = Number(t.pnl); out.push({ id: `out-${t.id}`, t: Date.parse(t.closed_at) / 1000, kind: "zárás", side: p > 0 ? 1 : -1, good: true, title: `Closed: ${mkt(key)} ${t.side === "buy" ? "long" : "short"}, ${eur(p, true)}`, text: reason(t), price: t.exit ?? undefined }); }
  return out;
}

const SIG: Record<string, (up: boolean) => [string, string, string]> = {
  Trendvonal: (u) => ["Trendline Break", u ? "Closed above descending resistance." : "Closed below ascending support.", "TL Break"],
  CHoCH: (u) => [u ? "Bullish Change of Character" : "Bearish Change of Character", u ? "Closed above the last swing high of a bearish structure." : "Closed below the last swing low of a bullish structure.", "CHoCH"],
  BOS: (u) => [u ? "Bullish Break of Structure" : "Bearish Break of Structure", u ? "Closed above the last swing high. The uptrend continues." : "Closed below the last swing low. The downtrend continues.", "BOS"],
  Háromszög: (u) => ["Triangle Breakout", u ? "Closed above the triangle." : "Closed below the triangle.", "Breakout"],
};
export const STATE: Record<Regime, { title: string; text: string }> = {
  oldalazás: { title: "Ranging", text: "No directional strength. Price is rotating inside a range." },
  trend_fel: { title: "Uptrend", text: "Directional strength to the upside." },
  trend_le: { title: "Downtrend", text: "Directional strength to the downside." },
  átmeneti: { title: "Transition", text: "Neither a clean trend nor a clean range." },
};

export type Scene = { events: Ev[]; draws: Draw[]; regime: Regime; adx: number; levels: Level[] };
/** Everything read from the closed bars of the chosen timeframe. */
export function read(bars: Bar[], sec: number, b15: Bar[], d1: Bar[], key: string, now: number): Scene {
  const d = detect(bars), ev: Ev[] = [], draws: Draw[] = [], from = bars.length - 160;
  // a trend line and the structure often break on the same candle: one message, the stronger title
  const rank = ["CHoCH", "Háromszög", "BOS", "Trendvonal"], groups = new Map<string, typeof d.sigs>(); for (const s of d.sigs.filter((x) => x.t >= from)) { const k = `${s.time}|${s.side}`; groups.set(k, [...(groups.get(k) ?? []), s].sort((a, b) => rank.indexOf(a.pattern) - rank.indexOf(b.pattern))); }
  const sigs = [...groups.values()];
  for (const g of sigs.slice(-14)) {
    const s = g[0], title = SIG[s.pattern](s.side > 0)[0], text = g.map((x) => SIG[x.pattern](x.side > 0)[1]).join(" "); ev.push({ id: `sig-${s.pattern}-${s.time}-${s.side}`, t: s.time + sec, kind: "szerkezet", side: s.side, title, text, price: s.price });
  }
  for (const [s] of sigs.slice(-6)) draws.push({ id: `m-${s.pattern}-${s.time}-${s.side}`, kind: "mark", t: s.time, p: s.price, side: s.side, label: `${SIG[s.pattern](s.side > 0)[2]} ${s.side > 0 ? "↑" : "↓"}` });
  for (const s of d.segs) if (s.kind !== "level") draws.push({ id: `l-${s.label}-${s.a.time}`, kind: "line", a: { t: s.a.time, p: s.a.value }, b: { t: s.b.time, p: s.b.value }, label: s.kind === "trend" ? (s.label.startsWith("Ell") ? "Resistance" : "Support") : "Triangle" });
  const reg = regimeSeries(bars), adx = adxSeries(bars);
  // a change counts once the new state has held for three bars, so a flicker does not fill the timeline
  let cur: Regime | null = null;
  for (let i = Math.max(3, from); i < reg.length; i++) if (reg[i] !== cur && reg[i] === reg[i - 1] && reg[i] === reg[i - 2]) {
    if (cur) ev.push({ id: `reg-${bars[i].time}`, t: bars[i].time + sec, kind: "piac", side: reg[i] === "trend_fel" ? 1 : reg[i] === "trend_le" ? -1 : 0, title: reg[i] === "oldalazás" ? "Market is now ranging" : `Regime shift: ${STATE[reg[i]].title}`, text: STATE[reg[i]].text, price: bars[i].close });
    cur = reg[i];
  }
  const levels = levelsOf(b15, d1, now, key), px = bars[bars.length - 1].close, day = Math.floor(now / 86400) * 86400;
  for (const l of levels) {
    // yesterday's and last week's levels are known from midnight UTC, tonight's range from 8:00
    const known = l.name.startsWith("éjszakai") ? now - berlinMin(now) * 60 - (now % 60) + 8 * 3600 : day;
    for (let i = 1; i < bars.length; i++) { if (bars[i].time < known) continue; const a = bars[i - 1].close - l.price, b = bars[i].close - l.price; if (a * b < 0) ev.push({ id: `lvl-${l.name}-${bars[i].time}`, t: bars[i].time + sec, kind: "szint", side: b > 0 ? 1 : -1, title: `Closed ${b > 0 ? "above" : "below"} ${level(l.name)}`, text: `Key level at ${fpx(key, l.price)}.`, price: l.price }); }
  }
  [...levels].sort((a, b) => Math.abs(a.price - px) - Math.abs(b.price - px)).slice(0, 4).forEach((l) => draws.push({ id: `s-${l.name}-${l.price}`, kind: "shelf", p: l.price, label: level(l.name) }));
  return { events: ev, draws, regime: reg[reg.length - 1] ?? "átmeneti", adx: adx[adx.length - 1], levels: levels.map((l) => ({ ...l, name: level(l.name) })) };
}

export type News = { key: string; name: string; at: number; when: string; high: boolean };
export function newsFor(key: string, nowMs: number, n = 3): News[] {
  return MACRO.filter((e) => Date.parse(e.at) > nowMs - 30 * 60e3 && (e.hits.includes("*") || e.hits.includes(key))).slice(0, n).map((e) => ({ key: e.key, name: macro(e.key, e.name), at: Date.parse(e.at), when: when(e.at), high: e.impact === "magas" }));
}
/** News already due becomes part of the timeline: one hour before it, and when it comes out. */
export function newsEvents(key: string, nowMs: number): Ev[] {
  const out: Ev[] = [];
  for (const e of MACRO) { const at = Date.parse(e.at); if (!(e.hits.includes("*") || e.hits.includes(key)) || at < nowMs - 24 * 3600e3) continue;
    if (nowMs >= at - 3600e3) out.push({ id: `pre-${e.key}`, t: (at - 3600e3) / 1000, kind: "hír", side: 0, title: `In 1 hour: ${macro(e.key, e.name)}`, text: `Expect a volatility spike in ${mkt(key)}, in either direction.` });
    if (nowMs >= at) out.push({ id: `now-${e.key}`, t: at / 1000, kind: "hír", side: 0, title: `Released now: ${macro(e.key, e.name)}`, text: "The first move often reverses." }); }
  return out;
}
/** The next big US release with what it is and why gold cares, for the countdown. The dates are published long before (lib/macro.ts). */
const BIG: Record<string, [string, string]> = {
  pce: ["Inflation as the Fed measures it. It moves rates, and with them gold.", "The inflation number the Federal Reserve watches most. It moves rate expectations, and gold pays no interest, so rates matter to it."],
  cpi: ["US consumer prices. A surprise moves the dollar and gold.", "Consumer prices in the US. A surprise moves rate expectations, and with them the dollar and gold."],
  nfp: ["New US jobs last month. It moves rates, and with them gold.", "How many jobs the US added last month. Strong numbers can keep rates higher for longer, and that often weighs on gold."],
  fomc: ["The Fed sets US interest rates. Gold pays none, so it reacts.", "The Federal Reserve sets its interest rate. Gold pays no interest, so it reacts to every hint about rates."],
};
export type Big = { key: string; name: string; at: number; short: string; why: string };
export function nextBig(nowMs: number): Big | null { const e = MACRO.filter((x) => BIG[x.key.split("-")[0]] && Date.parse(x.at) > nowMs).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0]; return e ? { key: e.key, name: macro(e.key, e.name), at: Date.parse(e.at), short: BIG[e.key.split("-")[0]][0], why: BIG[e.key.split("-")[0]][1] } : null; }
/** 15d 03:21:09, or 03:21:09 on the last day. */
export const clockTo = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), z = (x: number) => String(x).padStart(2, "0"); return `${d ? `${d}d ` : ""}${z(Math.floor(s / 3600) % 24)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; };
export const until = (ms: number) => { const m = Math.max(0, Math.round(ms / 60e3)), h = Math.floor(m / 60); return h >= 48 ? `in ${Math.round(h / 24)}d` : h ? `in ${h}h ${m % 60}m` : m ? `in ${m}m` : "now"; };

const STOCK = new Set(["QQQ", "NVDA", "V", "ANT"]);
/** The price "today" is measured from, the way brokers show it: gold and currencies from the New York close (17:00), shares from the last session's close, crypto from midnight UTC. */
export function dayRef(key: string, b15: Bar[], now: number): number | null {
  const d = new Date(now * 1000), utc = Math.floor(now / 86400) * 86400; let at = utc;
  if (key === "GOLD" || key === "EURUSD") { const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" }).format(d), cut = Math.floor(now / 3600) * 3600 - ((h - 17 + 24) % 24) * 3600; at = cut; }
  if (STOCK.has(key)) { const L = b15[b15.length - 1]; if (!L) return null; at = L.time; for (let i = b15.length - 1; i > 0; i--) if (b15[i].time - b15[i - 1].time > 4 * 3600) { at = b15[i].time; break; } }
  for (let i = b15.length - 1; i >= 0; i--) if (b15[i].time + 900 <= at && ((key !== "GOLD" && key !== "EURUSD") || marketOpen("GOLD", b15[i].time + 450))) return b15[i].close;
  return null;
}
