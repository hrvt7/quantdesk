// Private Telegram notices for every gold signal (Dec 30, Ádám: "amikor észrevesz valamit, mindig küldjön értesítést … belépő, célok, stop … én majd eldöntöm").
// A notice, not an order: it says what the rule saw and where it would enter, stop and take profit, with the long test's result next to it, good or bad.
// Since 16:20 the same day only rules that do not lose in the long test (pays). So the patterns on 5m candles (fiveMin) and the fast double bottom / top on 1m and 5m (fastDouble) are parked: tested, not called
// (research/2026-12-30/gyors-dupla-alj: it loses over 17 years, −0.09R, and the message says so).
import { BT_REF } from "./btref";
import type { Bar } from "./market";
import { CANDLES } from "./candles";
import { NAMES } from "./names";
import { berlinMin, prepare, signal, type ScalpKey } from "./scalp";

export type Jel = { rule: string; tf: string; side: 1 | -1; entry: number; stop: number; targets: number[] };
export const JEL_FROM = Date.parse("2026-12-30T14:40:00Z");             // closings are reported only for trades opened after this
export const FIVE: ScalpKey[] = ["double_top", "flag", "head_shoulders", "rsi_div", "turtle55"];
export const OWN_MSG = new Set(["m_morning", "push16", "two_shift", "two_shift_half"]);      // these already have their own private messages
export const twin = (rule: string) => /_35$|_trend$/.test(rule);        // the same entry as the original rule, with other targets or a filter

/** Drawable patterns on closed 5m candles (oldest first, at least 260). */
export function fiveMin(b: Bar[]): Jel[] {
  if (b.length < 260) return [];
  const p = prepare(b), i = b.length - 1;
  return FIVE.flatMap((k) => { const s = signal(k, p, i), e = b[i].close; return s && Math.abs(e - s.stop) > 0.0003 * e ? [{ rule: k, tf: "5m", side: s.side, entry: e, stop: s.stop, targets: [s.target] }] : []; });
}

/** Average day range of the last 14 full days (Vienna days, hourly candles). */
export function dayRange(h1: Bar[], today: number): number | null {
  const d = new Map<number, { h: number; l: number; n: number }>();
  for (const x of h1) { const k = Math.round((x.time - berlinMin(x.time) * 60) / 3600), y = d.get(k); if (y) { y.h = Math.max(y.h, x.high); y.l = Math.min(y.l, x.low); y.n++; } else d.set(k, { h: x.high, l: x.low, n: 1 }); }
  const now = Math.round((today - berlinMin(today) * 60) / 3600), r = [...d].filter(([k, y]) => k < now && y.n > 5).sort((a, c) => a[0] - c[0]).slice(-14).map(([, y]) => y.h - y.l);
  return r.length >= 5 ? r.reduce((a, c) => a + c, 0) / r.length : null;
}

/** Fast double bottom / top after a big move, if the last closed candle is the one that breaks the neck. before: today's low and high ahead of the first candle in b. */
export function fastDouble(b: Bar[], adr: number, before?: { low: number; high: number }): (Omit<Jel, "rule" | "tf"> & { first: number }) | null {
  const n = b.length, sec = n > 1 ? Math.min(b[1].time - b[0].time, b[n - 1].time - b[n - 2].time) : 60, day = (t: number) => Math.round((t - berlinMin(t) * 60) / 3600);
  for (const d of [1, -1] as const) {
    const H = (i: number) => (d > 0 ? b[i].high : -b[i].low), L = (i: number) => (d > 0 ? b[i].low : -b[i].high), C = (i: number) => d * b[i].close;
    let p1 = -1, low = 0, nk = -Infinity, ni = -1, m2 = Infinity, mi = -1, drop = 0, D = day(b[0].time), dl = before ? (d > 0 ? before.low : -before.high) : Infinity;
    for (let i = 0; i < n; i++) {
      const k = day(b[i].time); if (k !== D) { D = k; dl = Infinity; }
      if (p1 >= 0 && b[i].time - b[p1].time > 14400) p1 = -1;
      if (p1 >= 0) {
        const h = nk - low, ok = ni - p1 >= 2 && h >= 0.15 * drop;
        if (L(i) < low && !(ok && low - L(i) <= 0.25 * h && i - p1 >= 5)) p1 = -1;
        else if (i > ni && L(i) < m2 && ok) { m2 = L(i); mi = i; }
        if (p1 >= 0) {
          if (ok && mi > ni && mi - p1 >= 5 && m2 <= low + 0.25 * h) {
            if (C(i) > nk && i > mi) {
              if (i === n - 1) { const e = C(i), st = Math.min(low, m2) - 0.1 * h; return { side: d, entry: d * e, stop: d * st, targets: [d * (e + 2 * (e - st))], first: b[p1].time }; }
              p1 = -1;
            }
          } else if (H(i) > nk) { nk = H(i); ni = i; m2 = Infinity; mi = -1; }
        }
      }
      if (L(i) < dl) {
        dl = L(i);
        if (p1 < 0 && b[i].time - b[0].time >= 14400 - sec) {
          let hh = -Infinity; for (let j = i; j >= 0 && b[j].time > b[i].time - 14400; j--) hh = Math.max(hh, H(j));
          if (hh - L(i) >= 0.5 * adr) { p1 = i; low = L(i); nk = -Infinity; ni = -1; m2 = Infinity; mi = -1; drop = hh - L(i); }
        }
      }
    }
  }
  return null;
}

const SEEN: Record<string, (s: number) => string> = {
  fast_double: (s) => (s > 0 ? "Nagy esés után két alj ugyanott, és a gyertya a köztük lévő csúcs fölött zárt." : "Nagy emelkedés után két csúcs ugyanott, és a gyertya a köztük lévő mélypont alatt zárt."),
  double_top: (s) => (s > 0 ? "Két alj ugyanott, és a gyertya a nyakvonal fölött zárt." : "Két csúcs ugyanott, és a gyertya a nyakvonal alatt zárt."),
  flag: (s) => `Nagy lökés ${s > 0 ? "felfelé" : "lefelé"}, szűk pihenő, és most kitört belőle.`,
  turtle55: (s) => `Az utolsó 55 gyertya ${s > 0 ? "csúcsa fölött" : "mélypontja alatt"} zárt.`,
  donchian: (s) => `Az utolsó 20 gyertya ${s > 0 ? "csúcsa fölött" : "mélypontja alatt"} zárt.`,
  day_range: (s) => `Az éjszakai sáv (0–8 óra) ${s > 0 ? "fölött" : "alatt"} zárt, a trend is arra megy.`,
  early_range: (s) => `Az éjszakai sáv ${s > 0 ? "felső" : "alsó"} negyedében zárt, legalább 3 irány a 4-ből arra mutat.`,
  orb: (s) => `A New York-i nyitás első fél órájának sávja ${s > 0 ? "fölött" : "alatt"} zárt.`,
  rsi_div: (s) => (s > 0 ? "Mélyebb alj, de erősebb RSI." : "Magasabb csúcs, de gyengébb RSI."),
  head_shoulders: (s) => (s > 0 ? "Fordított fej-váll, áttörte a nyakvonalat." : "Fej-váll, letörte a nyakvonalat."),
  pd_sweep: (s) => `Átszúrta a tegnapi ${s > 0 ? "mélypontot" : "csúcsot"}, de visszazárt.`,
  fvg: (s) => `Visszajött a mozgás közben hagyott résbe, ${s > 0 ? "emelkedő" : "eső"} trendben.`,
  inside_bar: (s) => `Egy szűk belső gyertya után ${s > 0 ? "felfelé" : "lefelé"} tört ki.`,
  ema_pullback: (s) => `${s > 0 ? "Emelkedő" : "Eső"} trendben visszajött a 20-as átlaghoz, és onnan továbbment.`,
  fib_pullback: (s) => `${s > 0 ? "Emelkedő" : "Eső"} trendben visszajött a mozgás 50–62 %-ához.`,
  macd_cross: (s) => `A MACD ${s > 0 ? "felfelé" : "lefelé"} keresztezett, a 200-as átlag irányába.`,
  ema_chase: (s) => `A 20-as és az 50-es átlag friss kereszteződése után nagyon elszaladt ${s > 0 ? "felfelé" : "lefelé"}. Ilyenkor gyakran megy tovább.`,
  ema_cross: (s) => `A 9-es átlag ${s > 0 ? "a 21-es fölé" : "a 21-es alá"} ment, a trend irányába.`,
};
// [trades, average R after costs] where the lab's table has no cell: research/2026-12-30, early-range, own rules
const REF: Record<string, [number, number]> = { "fast_double|1m": [1990, -0.091], "fast_double|5m": [1056, -0.082], "double_top|5m": [959, -0.01], "flag|5m": [757, -0.256], "head_shoulders|5m": [707, -0.124], "rsi_div|5m": [101, -0.1], "turtle55|5m": [2020, -0.128],
  "early_range|15m": [645, 0.13], "stairs|1h": [526, 0.15], "second_chance|1h": [593, 0.14], "trend_pause|4h": [142, 0.37], "supertrend|1h": [216, 0.25], "ema_chase|15m": [540, 0.164], "ema_chase|1h": [215, 0.233], "nr7|15m": [101, 0.12], "break_three|1h": [401, 0.09], "confluence|4h": [0, 0.04], "floor_break|1m": [185, 0.25] };
const n1 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: "always" } as Intl.NumberFormatOptions), n0 = (v: number) => Math.round(v).toLocaleString("hu-HU", { useGrouping: "always" } as Intl.NumberFormatOptions);
const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const TFN: Record<string, string> = { "1m": "1 perces", "5m": "5 perces", "15m": "15 perces", "1h": "1 órás", "4h": "4 órás", "1d": "napi" };
export const jelName = (r: string) => (r === "fast_double" ? "Gyors dupla alj / csúcs" : NAMES[r] ?? r);
export const refOf = (rule: string, tf: string): [number, number] | null => { const c = BT_REF[`${rule}|GOLD|${tf}`]; return REF[`${rule}|${tf}`] ?? (c ? [c[0], c[1]] : null); };
/** The long test in one line: euros per trade at 100 € of risk. */
export function past(rule: string, tf: string): string {
  const cd = CANDLES.find((x) => x.key === rule)?.idea.match(/teszt: ([−+-]?)([\d,]+)R/), cr = cd ? (cd[1] === "+" || !cd[1] ? 1 : -1) * Math.round(Number(cd[2].replace(",", ".")) * 100) : null;   // candle patterns were tested over all markets together (research/2026-12-23/candles)
  if (cr !== null) return `${cr >= 5 ? "🟢 Teszt: hosszú távon pluszos" : cr <= -5 ? "🔴 Teszt: hosszú távon veszít" : "🟡 Teszt: hosszú távon nagyjából nulla"} (${cr > 0 ? "+" : cr < 0 ? "−" : ""}${Math.abs(cr)} € kötésenként, 100 € kockázattal, minden piacon együtt)`;
  const r = refOf(rule, tf); if (!r) return "⚪ Teszt: még nincs elég adat";
  const e = Math.round(r[1] * 100);
  return `${e >= 5 ? "🟢 Teszt: hosszú távon pluszos" : e <= -5 ? "🔴 Teszt: hosszú távon veszít" : "🟡 Teszt: hosszú távon nagyjából nulla"} (${e > 0 ? "+" : e < 0 ? "−" : ""}${Math.abs(e)} € kötésenként, 100 € kockázattal, ${r[0] ? `${n0(r[0])} kötés` : "kevés adat"})`;
}
/** Only rules that do not lose in the long gold test send a notice (Dec 30, Ádám: "csak a hosszú teszten nem vesztesek"); an unknown result counts as no. */
export const pays = (rule: string, tf: string) => !rule.startsWith("c_") && (refOf(rule, tf)?.[1] ?? -1) >= 0;
const rank = (x: Jel) => (CANDLES.some((c) => c.key === x.rule) ? -0.3 : refOf(x.rule, x.tf)?.[1] ?? -0.04);
const open50 = (x: Jel, t: number) => Math.abs(t - x.entry) > 20 * Math.abs(x.entry - x.stop);     // rules without a target store a far one
/** One private message for the signals of one direction at one moment, the best tested first. gap: contract price minus broker price. */
export function jelText(list: Jel[], at: number, gap: number | null): string {
  const g = gap ?? 0, p = (v: number) => n1(v - g), L = [...list].sort((a, b) => rank(b) - rank(a)), s = L[0].side;
  const one = (x: Jel) => {
    const k = Math.abs(x.entry - x.stop), t = x.targets.filter((v) => !open50(x, v)), cd = CANDLES.find((c) => c.key === x.rule)?.idea.split(/;| \(/)[0], seen = SEEN[x.rule]?.(x.side) ?? (cd ? `Gyertyaminta: ${cd}.` : undefined);
    return `<b>${jelName(x.rule)}</b> · ${TFN[x.tf] ?? x.tf}\n${seen ? `${seen}\n` : ""}\n➡️ Belépő: <b>${p(x.entry)}</b>\n🛑 Stop: <b>${p(x.stop)}</b> (${n1(k)} $)\n${t.length ? t.map((v, i) => `🎯 ${t.length > 1 ? `${i + 1}. cél` : "Cél"}: <b>${p(v)}</b> (${n1(Math.abs(v - x.entry))} $)`).join("\n") : "🎯 Cél: nincs fix cél, a szabály a stopot húzza"}\n0,10 lot: stop −${n0(k * 10)} $${t.length ? `, cél +${n0(Math.abs(t[t.length - 1] - x.entry) * 10)} $` : ""}\n${past(x.rule, x.tf)}`;
  };
  return `${s > 0 ? "📈 <b>Arany VÉTEL</b>" : "📉 <b>Arany ELADÁS</b>"} · ${hm(at)}${L.length > 1 ? ` · ${L.length} szabály` : ""}\n\n${L.map(one).join("\n\n———\n\n")}\n\n${gap === null ? "A tőzsdei arany ára, az MT5 pár dollárral eltér." : "MT5-árak. Más platformon a zárójeles távolságot számold a belépődtől."}\nCsak jelzés, te döntesz. Nem befektetési tanács.`;
}
/** What became of the noticed lab trades, one short silent message. */
export function endText(list: { rule: string; tf: string; side: 1 | -1; entry: number; exit: number; why: string }[], at: number): string {
  return `⬜ <b>Arany, lezárult jelek</b> · ${hm(at)}\n\n${list.map((x) => { const m = x.side * (x.exit - x.entry); return `${m >= 0 ? "✅" : "❌"} <b>${jelName(x.rule)}</b> · ${TFN[x.tf] ?? x.tf} ${x.side > 0 ? "vétel" : "eladás"}\n${x.why}: ${m >= 0 ? "+" : "−"}${n1(Math.abs(m))} $ mozgás, 0,10 lottal kb. ${m >= 0 ? "+" : "−"}${n0(Math.abs(m) * 10)} $`; }).join("\n")}`;
}
