// What the live page (/elo) writes in its timeline and draws on the chart. Pure functions: closed bars in, events and drawings out.
import { levelsOf, type Level } from "../advisor";
import { BT_REF } from "../btref";
import { MACRO, fmtHu } from "../macro";
import type { Bar } from "../market";
import { NAMES, fpx, mkt } from "../names";
import { detect } from "../patterns";
import { adxSeries, regimeSeries, type Regime } from "../regime";
import { SCALPS, berlinMin } from "../scalp";
import { reason, ruleOf, type ShowData } from "./show";

export type Ev = { id: string; t: number; kind: "belépő" | "zárás" | "szerkezet" | "szint" | "piac" | "hír" | "ai"; side: -1 | 0 | 1; title: string; text: string; price?: number; note?: string; good?: boolean; entry?: Entry };
export type Entry = { t: number; side: 1 | -1; entry: number; stop: number; target: number | null };
export type Rule = { id: string; strategy: string; timeframe: string; side: string; entry: number; stop: number; init_stop: number | null; target: number; status: string; opened_at: string; closed_at: string | null; exit_reason: string | null; r: number | null };
export type Draw =
  | { id: string; kind: "line"; a: { t: number; p: number }; b: { t: number; p: number }; label: string }
  | { id: string; kind: "shelf"; p: number; label: string }
  | { id: string; kind: "mark"; t: number; p: number; side: 1 | -1; label: string }
  | ({ id: string; kind: "zone" } & Entry);

/** Backtest of rules that are not in BT_REF: [trades, average R after costs]. Sources: research/2026-12-23. */
const EXTRA: Record<string, [number, number]> = { c_engulf: [0, -0.28], c_hammer: [0, -0.43], c_doji: [0, -0.26], c_star: [0, -0.27], c_harami: [0, -0.42], c_tweezer: [0, -0.4], c_piercing: [0, -0.27], c_three: [0, -0.08], c_marubozu: [0, -0.23], confluence: [1687, 0.038], early_range: [645, 0.132] };
export function record(strategy: string, symbol: string, tf: string): { n: number; avg: number } | null {
  const c = BT_REF[`${strategy}|${symbol}|${tf}`] ?? EXTRA[strategy]; return c ? { n: c[0], avg: c[1] } : null;
}
/** Rules shown as entries by default: a positive backtest with enough trades. None of them is proven live. */
export const candidate = (c: { n: number; avg: number } | null) => !!c && c.avg > 0.05 && c.n >= 100;
const r2 = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(2).replace(".", ",")}R`;
export function recordText(c: { n: number; avg: number } | null) {
  if (!c) return "Ehhez a szabályhoz nincs visszateszt.";
  const base = `Visszateszt díjakkal: ${c.n ? `${c.n.toLocaleString("hu-HU")} kötés, ` : ""}átlag ${r2(c.avg)}.`;
  return c.avg <= 0 ? `${base} Eddig veszteséges szabály.` : `${base} Élőben még nem bizonyított.`;
}
const IDEA: Record<string, string> = { ...Object.fromEntries(SCALPS.map((s) => [s.key, s.idea])), early_range: "az ár elérte az éjszakai sáv külső negyedét, és a négy trendből legalább három ebbe az irányba mutat", confluence: "több egymástól független jelcsoport ugyanarra mutat" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TFN: Record<string, string> = { "5m": "5 perces", "15m": "15 perces", "1h": "1 órás", "4h": "4 órás", "1d": "napi" };
const EXIT: Record<string, string> = { stop: "elérte a stopot", cél: "elérte a célt" };

/** Entries and exits of the lab's rules on this market. */
export function ruleEvents(rows: Rule[], key: string): Ev[] {
  const out: Ev[] = [];
  for (const x of rows) {
    const s = x.side === "buy" ? 1 : -1, name = NAMES[x.strategy] ?? x.strategy, rec = record(x.strategy, key, x.timeframe), good = candidate(rec), stop = Number(x.init_stop ?? x.stop), e = Number(x.entry);
    const far = Math.abs(Number(x.target) - e) > 12 * Math.abs(e - stop), target = far ? null : Number(x.target), t = Date.parse(x.opened_at) / 1000;   // trailing-stop rules carry a placeholder target
    out.push({ id: `in-${x.id}`, t, kind: "belépő", side: s, price: e, good, title: `${s > 0 ? "Vételi" : "Eladási"} jel: ${name}`, text: `${cap((IDEA[x.strategy] ?? "a szabály feltételei teljesültek").replace(/\s*\((teszt|arany)[^)]*\)/g, ""))}. ${cap(TFN[x.timeframe] ?? x.timeframe)} grafikon.`, note: recordText(rec), entry: { t, side: s, entry: e, stop, target } });
    if (x.closed_at) { const r = Number(x.r ?? 0); out.push({ id: `out-${x.id}`, t: Date.parse(x.closed_at) / 1000, kind: "zárás", side: r > 0.02 ? 1 : r < -0.02 ? -1 : 0, good, title: `Lezárva: ${name}`, text: `${s > 0 ? "A vételi" : "Az eladási"} jel ${EXIT[x.exit_reason ?? ""] ?? "a szabálya szerint zárult"}. Eredmény díjakkal: ${r2(r)}.` }); }
  }
  return out;
}

/** The public account on one market: what its AI trader thought and decided, and how its trades ended. */
export function showEvents(d: ShowData, key: string): Ev[] {
  const out: Ev[] = [], byLab = new Map(d.trades.map((t) => [t.id.replace(/^ELO-/, ""), t]));
  for (const n of d.notes) {
    if (n.symbol && n.symbol !== key) continue;
    const tr = n.kind === "döntés" ? byLab.get(n.id.replace(/^d-/, "")) : undefined, s = n.side === "buy" ? 1 : -1;
    out.push({ id: n.id, t: Date.parse(n.ts) / 1000, kind: tr ? "belépő" : "ai", side: tr ? s : 0, good: true, title: n.kind === "gondolat" && n.symbol ? "Az AI gondolata" : n.title, text: n.body, price: tr?.entry,
      note: n.rule ? `A jelet adó szabály: ${n.rule}.` : undefined, entry: tr ? { t: Date.parse(tr.opened_at) / 1000, side: s, entry: tr.entry, stop: tr.stop, target: tr.target } : undefined });
  }
  for (const t of d.trades) if (t.symbol === key && t.closed_at) { const p = Number(t.pnl); out.push({ id: `out-${t.id}`, t: Date.parse(t.closed_at) / 1000, kind: "zárás", side: p > 0 ? 1 : -1, good: true, title: `Lezárva: ${ruleOf(t)?.name ?? t.strategy}, ${eur(p, true)}`, text: reason(t), price: t.exit ?? undefined }); }
  return out;
}
export const eur = (x: number, sign = false) => `${x < 0 ? "−" : sign ? "+" : ""}${Math.abs(Math.round(x)).toLocaleString("hu-HU", { useGrouping: true }).replace(/^(\d)\s?(\d{3})$/, "$1 $2")} €`;

const SIG: Record<string, (up: boolean) => [string, string, string]> = {
  Trendvonal: (u) => ["Trendvonal-törés", u ? "Az ár az eső ellenállási vonal fölött zárt." : "Az ár az emelkedő támaszvonal alatt zárt.", "Törés"],
  CHoCH: (u) => [u ? "Fordulat felfelé" : "Fordulat lefelé", u ? "Eső szerkezet után az utolsó csúcs fölött zárt (CHoCH)." : "Emelkedő szerkezet után az utolsó mélypont alatt zárt (CHoCH).", "Fordulat"],
  BOS: (u) => [u ? "Új csúcs, folytatódó emelkedés" : "Új mélypont, folytatódó esés", u ? "Az emelkedő szerkezet legutóbbi csúcsa fölött zárt (BOS)." : "A csökkenő szerkezet legutóbbi mélypontja alatt zárt (BOS).", u ? "Új csúcs" : "Új mélypont"],
  Háromszög: (u) => ["Kitörés a háromszögből", u ? "A szűkülő sávból felfelé zárt ki." : "A szűkülő sávból lefelé zárt ki.", "Kitörés"],
};
export const STATE: Record<Regime, { title: string; text: string }> = {
  oldalazás: { title: "Oldalazik", text: "Nincs érdemi trend, az ár egy sávban mozog." },
  trend_fel: { title: "Emelkedő trend", text: "A mozgásnak ereje van, felfelé." },
  trend_le: { title: "Csökkenő trend", text: "A mozgásnak ereje van, lefelé." },
  átmeneti: { title: "Átmeneti", text: "Se tiszta trend, se tiszta oldalazás." },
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
  for (const s of d.segs) if (s.kind !== "level") draws.push({ id: `l-${s.label}-${s.a.time}`, kind: "line", a: { t: s.a.time, p: s.a.value }, b: { t: s.b.time, p: s.b.value }, label: s.kind === "trend" ? (s.label.startsWith("Ell") ? "ellenállás" : "támasz") : "háromszög" });
  const reg = regimeSeries(bars), adx = adxSeries(bars);
  // a change counts once the new state has held for three bars, so a flicker does not fill the timeline
  let cur: Regime | null = null;
  for (let i = Math.max(3, from); i < reg.length; i++) if (reg[i] !== cur && reg[i] === reg[i - 1] && reg[i] === reg[i - 2]) {
    if (cur) ev.push({ id: `reg-${bars[i].time}`, t: bars[i].time + sec, kind: "piac", side: reg[i] === "trend_fel" ? 1 : reg[i] === "trend_le" ? -1 : 0, title: reg[i] === "oldalazás" ? "Oldalazni kezdett a piac" : `Váltás: ${STATE[reg[i]].title.toLowerCase()}`, text: STATE[reg[i]].text, price: bars[i].close });
    cur = reg[i];
  }
  const levels = levelsOf(b15, d1, now, key), px = bars[bars.length - 1].close, day = Math.floor(now / 86400) * 86400;
  for (const l of levels) {
    // yesterday's and last week's levels are known from midnight UTC, tonight's range from 8:00
    const known = l.name.startsWith("éjszakai") ? now - berlinMin(now) * 60 - (now % 60) + 8 * 3600 : day;
    for (let i = 1; i < bars.length; i++) { if (bars[i].time < known) continue; const a = bars[i - 1].close - l.price, b = bars[i].close - l.price; if (a * b < 0) ev.push({ id: `lvl-${l.name}-${bars[i].time}`, t: bars[i].time + sec, kind: "szint", side: b > 0 ? 1 : -1, title: `${b > 0 ? "Fölé" : "Alá"} zárt: ${l.name}`, text: `A szint ${fpx(key, l.price)}.`, price: l.price }); }
  }
  [...levels].sort((a, b) => Math.abs(a.price - px) - Math.abs(b.price - px)).slice(0, 4).forEach((l) => draws.push({ id: `s-${l.name}-${l.price}`, kind: "shelf", p: l.price, label: l.name }));
  return { events: ev, draws, regime: reg[reg.length - 1] ?? "átmeneti", adx: adx[adx.length - 1], levels };
}

export type News = { key: string; name: string; at: number; when: string; high: boolean };
export function newsFor(key: string, nowMs: number, n = 3): News[] {
  return MACRO.filter((e) => Date.parse(e.at) > nowMs - 30 * 60e3 && (e.hits.includes("*") || e.hits.includes(key))).slice(0, n).map((e) => ({ key: e.key, name: e.name, at: Date.parse(e.at), when: fmtHu(e.at), high: e.impact === "magas" }));
}
/** News already due becomes part of the timeline: one hour before it, and when it comes out. */
export function newsEvents(key: string, nowMs: number): Ev[] {
  const out: Ev[] = [];
  for (const e of MACRO) { const at = Date.parse(e.at); if (!(e.hits.includes("*") || e.hits.includes(key)) || at < nowMs - 24 * 3600e3) continue;
    if (nowMs >= at - 3600e3) out.push({ id: `pre-${e.key}`, t: (at - 3600e3) / 1000, kind: "hír", side: 0, title: `Egy óra múlva: ${e.name}`, text: `${mkt(key)}: ilyenkor hirtelen, nagy mozgás jöhet mindkét irányba.` });
    if (nowMs >= at) out.push({ id: `now-${e.key}`, t: at / 1000, kind: "hír", side: 0, title: `Most jelenik meg: ${e.name}`, text: "Az első percek mozgása gyakran visszafordul." }); }
  return out;
}
export const until = (ms: number) => { const m = Math.max(0, Math.round(ms / 60e3)), h = Math.floor(m / 60); return h >= 48 ? `${Math.round(h / 24)} nap múlva` : h ? `${h} óra ${m % 60} perc múlva` : m ? `${m} perc múlva` : "most"; };
