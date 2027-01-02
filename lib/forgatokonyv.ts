// Scenarios drawn ahead of the market (Jan 2, Ádám: "Ilyen előre gondolt, felvázolt stratégiákat is készíthetne?"): once a morning per market, where the price may come to, what the stop and the target would be there, and a message when it gets there.
// Preparation, not a signal: a trade still needs a tested rule. Whether they are worth anything is measured live, by research/2027-01-02/forgatokonyvek/RULES.md, fixed before the first one went out.
import type { Zone } from "./coach";
import { n1 } from "./szam";

/** entry: the near edge of the zone, used for measuring. fixed: the target is a zone, not just twice the stop distance. big: +1 with the big direction, −1 against it, 0 there is none. at, until: seconds. */
export type Fk = { side: 1 | -1; lo: number; hi: number; n: number; entry: number; stop: number; target: number; fixed: boolean; big: 1 | 0 | -1; at: number; until: number };
export const FK_HOURS = 48;
/** a1: the average hourly move. bias: the big direction (daily and weekly trend agree), or 0. At most one zone above (a sell) and one below (a buy). */
export function scenarios(z: { above: Zone[]; below: Zone[] }, px: number, a1: number, bias: number, now: number): Fk[] {
  const out: Fk[] = [], all = [...z.above, ...z.below]; if (!(a1 > 0)) return out;
  for (const side of [-1, 1] as const) {   // −1: a sell at a zone above, +1: a buy at a zone below
    const zone = (side < 0 ? z.above : z.below).find((v) => { const d = side < 0 ? v.lo - px : px - v.hi; return d >= a1 && d <= 12 * a1; }); if (!zone) continue;
    const entry = side < 0 ? zone.lo : zone.hi, far = side < 0 ? zone.hi : zone.lo, stop = side < 0 ? Math.max(far + 0.25 * a1, entry + 2 * a1) : Math.min(far - 0.25 * a1, entry - 2 * a1), dist = Math.abs(stop - entry);
    const goal = all.map((v) => (side < 0 ? v.hi : v.lo)).filter((p) => side * (p - entry) >= 2 * dist).sort((a, b) => side * (a - b))[0];
    out.push({ side, lo: zone.lo, hi: zone.hi, n: zone.n, entry, stop, target: goal ?? entry + side * 2 * dist, fixed: goal != null, big: bias ? (bias === side ? 1 : -1) : 0, at: now, until: now + FK_HOURS * 3600 });
  }
  return out;
}
/** Has the price reached the near edge since the scenario was written? b: candles that opened after it. */
export const reached = (f: Fk, b: { high: number; low: number }[], px: number) => (f.side < 0 ? px >= f.entry || b.some((x) => x.high >= f.entry) : px <= f.entry || b.some((x) => x.low <= f.entry));
const BIG = { "1": "a nagy iránnyal", "0": "nincs nagy irány", "-1": "a nagy iránnyal szemben" } as const, rg = (f: Fk) => (n1(f.lo) === n1(f.hi) ? n1(f.lo) : `${n1(f.lo)}–${n1(f.hi)}`);
const line = (f: Fk) => `${f.side < 0 ? "⬆️ Ha fölmegy" : "⬇️ Ha leesik"} ${rg(f)}-ig (${f.n} fordulat): ${f.side < 0 ? "eladási" : "vételi"} zóna, ${BIG[String(f.big) as "1"]}. Stop ${n1(f.stop)}, cél ${n1(f.target)}${f.fixed ? "" : " (a stop távolságának kétszerese)"}.`;
export function fkText(name: string, px: number, bias: number, l: Fk[], now: number): string {
  return `🗺 <b>Forgatókönyv · ${name}</b> · ${new Date(now * 1000).toLocaleDateString("hu-HU", { timeZone: "Europe/Vienna", month: "long", day: "numeric" })}\nMost ${n1(px)}. Nagy irány: ${bias > 0 ? "fölfelé" : bias < 0 ? "lefelé" : "nincs, a napi és a heti trend nem egyezik"}.\n${l.map(line).join("\n")}\n\nKötés csak akkor, ha ott egy tesztelt szabály is jelez. Szólok, ha odaér. ${FK_HOURS} óráig érvényes.\nFelkészülés, nem jelzés. Nem befektetési tanács.`;
}
export const fkHitText = (name: string, f: Fk, px: number) => `📍 <b>${name} odaért a tervezett ${f.side < 0 ? "eladási" : "vételi"} zónához</b> · ${n1(px)}\nZóna ${rg(f)}, ${BIG[String(f.big) as "1"]}. A terv szerint stop ${n1(f.stop)}, cél ${n1(f.target)}.\nMost figyelj: kötés csak akkor, ha egy tesztelt szabály is ${f.side < 0 ? "eladást" : "vételt"} jelez.\n\nFelkészülés, nem jelzés. Nem befektetési tanács.`;
