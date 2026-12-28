// "Szintőr": watches the levels the way Ádám does by hand (Dec 28: "folyamatosan figyeli, mint én… csak kiírja, hogy most itt erre kell figyelni"), stays silent in between. It only describes; it never trades and never sends a message.
// Levels: turns on 5-minute candles that held at least twice (levelsNow). An event needs a closed 5-minute candle: closed beyond the level, or reached it and closed clearly back.
// Not a signal: see research/2026-12-28/szintor for what came after such events in the past.
import type { Bar } from "./market";
import { hourTrend, levelsNow, PIV, quarterRange, type Level } from "./floor";

export const ORZO = { sec: 300, back: 260, turns: 2, away: 0.12, beyond: 0.03, touch: 0.03, near: 0.12, again: 3600 } as const;
export type Ev = { at: number; kind: "tores" | "vissza"; side: Level["side"]; level: number; close: number; next: number | null; unit: number };
type Mark = { up: Level | null; dn: Level | null };
const alive = (b: Bar[]) => levelsNow(b.slice(-ORZO.back), ORZO.sec).filter((x) => !x.broken);
/** The nearest level over and under the price. */
export function around(b: Bar[], px: number): Mark { const l = alive(b); return { up: l.filter((x) => x.side === "tető" && x.price >= px).sort((a, z) => a.price - z.price)[0] ?? null, dn: l.filter((x) => x.side === "padló" && x.price <= px).sort((a, z) => z.price - a.price)[0] ?? null }; }
/** The same two levels, but held: a level stays put to the cent until a candle closes beyond it, or a nearer one that turned at least twice has formed (Dec 28, Ádám: "az nem egy fix pont kéne hogy legyen?").
 *  Replayed from a fixed midnight, so it gives the same answer whenever the page is opened. */
export function held(b: Bar[]): Mark {
  const last = b[b.length - 1], from = Math.floor(last.time / 86400) * 86400 - 86400; let up: Level | null = null, dn: Level | null = null, i = b.findIndex((x) => x.time >= from); i = Math.max(ORZO.back, i);
  if (i >= b.length) return around(b, last.close);
  for (; i < b.length; i++) {
    // levels can only appear where a turn has just been confirmed, so the other candles are skipped
    const px = b[i].close, j = i - PIV; if (up && dn && px <= up.price && px >= dn.price && ![1, -1].some((y) => { const v = (x: Bar) => (y > 0 ? x.low : -x.high); return b.slice(j - PIV, i + 1).every((x) => v(x) >= v(b[j])); })) continue;
    const d = b.slice(Math.max(0, i - ORZO.back + 1), i + 1), m = around(d, px), u = quarterRange(d, ORZO.sec * 15)[d.length - 1];
    const next = (old: Level | null, q: Level | null, y: 1 | -1) => { if (!old || y * (px - old.price) > 0) return q; if (!q) return old; const nearer = y * (old.price - q.price); return Math.abs(nearer) <= 0.3 * u ? (q.n > old.n ? { ...old, n: q.n } : old) : nearer > 0 && q.n >= ORZO.turns ? q : old; };
    up = next(up, m.up, 1); dn = next(dn, m.dn, -1);
  }
  return { up, dn };
}
/** Events on closed candles from the given time on, oldest first. One level speaks once an hour, unless it breaks after having held. */
export function events(b: Bar[], from: number): Ev[] {
  const out: Ev[] = [];
  for (let i = ORZO.back; i < b.length; i++) {
    const x = b[i]; if (x.time < from || x.time - b[i - 1].time > 3 * ORZO.sec) continue;
    const had = b.slice(i - ORZO.back, i), u = quarterRange(had, ORZO.sec * 15)[had.length - 1]; if (!(u > 0)) continue;
    const hit: Ev[] = [];
    for (const l of alive(had)) {
      const y = l.side === "tető" ? 1 : -1, over = y * (x.close - l.price), tip = y * ((y > 0 ? x.high : x.low) - l.price);
      const kind = over >= ORZO.beyond * u ? "tores" : tip >= -ORZO.touch * u && over <= -ORZO.away * u ? "vissza" : null; if (!kind || (l.n < ORZO.turns && kind === "vissza") || l.n < ORZO.turns) continue;
      if (out.some((e) => e.side === l.side && Math.abs(e.level - l.price) <= 0.3 * u && x.time - e.at < ORZO.again && (e.kind === kind || e.kind === "tores"))) continue;
      hit.push({ at: x.time, kind, side: l.side, level: l.price, close: x.close, next: null, unit: u });
    }
    // two levels in one candle: the farther broken one says it all
    const best = hit.filter((e) => e.kind === "tores").sort((a, z) => (a.side === "tető" ? z.level - a.level : a.level - z.level))[0] ?? hit[0]; if (!best) continue;
    const up = (best.side === "tető") === (best.kind === "tores"), m = around(b.slice(Math.max(0, i - ORZO.back), i + 1), x.close); best.next = (up ? m.up : m.dn)?.price ?? null; out.push(best);
  }
  return out;
}
export type Now = { tone: "csend" | "kozel" | "folotte"; text: string; hint: string };
/** One sentence about this very moment: where the price is and what to wait for. left: seconds until the running candle closes. */
export function nowLine(m: Mark, px: number, u: number, f: (x: number) => string, left: string, live: Bar | null): Now {
  const c = ([["tető", m.up, 1], ["padló", m.dn, -1]] as const).filter(([, l]) => l).map(([n, l, y]) => ({ n, l: l!, y, d: y * (l!.price - px) })).sort((a, z) => a.d - z.d)[0];
  if (!c) return { tone: "csend", text: "Most nincs a közelben szint.", hint: "Várok, amíg kialakul egy." };
  const it = f(c.l.price), side = c.y > 0 ? "fölött" : "alatt", back = c.y > 0 ? "alá" : "fölé", tip = live ? c.y * ((c.y > 0 ? live.high : live.low) - c.l.price) : -1;
  if (c.d < 0) return { tone: "folotte", text: `A ${it} ${side} jár, de a gyertya még nem zárt.`, hint: `${left} van hátra a zárásig. Ha ${side} zár, áttörte. Ha visszahúzzák, csak szúrás volt.` };
  if (tip >= 0) return { tone: "folotte", text: `Megszúrta a ${it} szintet, és visszament ${back}.`, hint: `${left} van hátra a zárásig, az dönti el.` };
  if (c.d <= ORZO.near * u) return { tone: "kozel", text: `Közelít a ${it} szinthez, ez a ${c.n}.`, hint: `Még ${f(c.d)} van hátra. Az számít, hogy ${side} zár-e a gyertya, nem a szúrás.` };
  return { tone: "csend", text: m.up && m.dn ? "A két szint között jár." : `A ${c.n} messze van még.`, hint: "Itt nincs mit nézni, szólok, ha közelít." };
}
export function say(e: Ev, f: (x: number) => string, h1: Bar[]): { head: string; body: string } {
  const broke = e.kind === "tores", up = (e.side === "tető") === broke, past = h1.filter((x) => x.time + 3600 <= e.at + ORZO.sec), t = past.length >= 250 ? hourTrend(past) : 0;
  return { head: broke ? `Áttörte a ${f(e.level)} szintet ${up ? "fölfelé" : "lefelé"}` : `Visszafordult a ${f(e.level)} szintről ${up ? "fölfelé" : "lefelé"}`,
    body: `${f(e.close)} volt a záróár.${e.next != null ? ` A következő ${up ? "tető" : "padló"} ${f(e.next)}.` : ""}${t ? ` Az órás irány ${t > 0 ? "fölfelé" : "lefelé"} mutat${(t > 0) === up ? ", ezzel egyezik" : ", ez azzal szemben megy"}.` : ""}` };
}
