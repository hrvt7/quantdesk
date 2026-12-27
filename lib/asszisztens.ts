// The assistant on the market cards of the journal (Dec 27, Ádám). Direction, levels and dates are computed here from closed candles and our calendar: always fresh, never invented, no cost.
// The news written by the model waits for his API budget: research/2026-12-27/ai-hirek.
import type { Bar } from "./market";
import { MACRO, type MacroEvent } from "./macro";
import { marketOpen } from "./hours";

export type Level = { px: number; name: string };
/** The nearest price above and below that the market itself has set: extremes of the last trading day, of the last five and of the last twenty. d1: daily candles, the last one may still be open. */
export function levels(d1: Bar[], key: string, px: number, now: number): { up: Level | null; dn: Level | null } {
  const d = d1.filter((x) => x.time + 86400 <= now && marketOpen(key, x.time + 43200)), out: Level[] = [];
  for (const [n, name] of [[1, "az előző kereskedési nap"], [5, "az utolsó 5 nap"], [20, "az utolsó 20 nap"]] as const) { const w = d.slice(-n); if (w.length < n) continue; out.push({ px: Math.max(...w.map((x) => x.high)), name: `${name} csúcsa` }, { px: Math.min(...w.map((x) => x.low)), name: `${name} mélypontja` }); }
  const up = out.filter((x) => x.px > px).sort((a, b) => a.px - b.px)[0] ?? null, dn = out.filter((x) => x.px < px).sort((a, b) => b.px - a.px)[0] ?? null; return { up, dn };
}
/** The next release that touches this market. */
export const nextEvent = (key: string, nowMs: number): MacroEvent | null => MACRO.find((e) => (e.hits.includes("*") || e.hits.includes(key)) && Date.parse(e.at) > nowMs) ?? null;
const SHORT: Record<string, string> = { fomc: "Fed-döntés", minutes: "Fed-jegyzőkönyv", ecb: "EKB-döntés", boj: "japán kamatdöntés", pce: "USA infláció (PCE)", nfp: "USA munkaerőpiac", cpi: "USA infláció", ppi: "USA termelői árak" };
export const shortName = (e: MacroEvent) => SHORT[e.key.split("-")[0]] ?? e.name;
/** "ma", "holnap", a weekday within six days, otherwise the date. */
export function dayWord(at: number, now: number) {
  const day = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/Budapest" }), n = Math.round((Date.parse(day(at)) - Date.parse(day(now))) / 864e5);
  if (n <= 0) return "ma"; if (n === 1) return "holnap"; const f = (o: Intl.DateTimeFormatOptions) => new Date(at).toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest", ...o });
  return n <= 6 ? ({ hétfő: "hétfőn", kedd: "kedden", szerda: "szerdán", csütörtök: "csütörtökön", péntek: "pénteken", szombat: "szombaton", vasárnap: "vasárnap" } as Record<string, string>)[f({ weekday: "long" })] ?? f({ weekday: "long" }) : f({ month: "short", day: "numeric" });
}
const W = (x: number) => (x > 0 ? "fölfelé" : x < 0 ? "lefelé" : "");
/** What the three directions say, in one sentence. tr: 1 hour, 4 hours, 1 day. */
export function directions(tr: number[]) {
  const n = ["egy órán", "négy órán", "napin"], up = n.filter((_, i) => tr[i] > 0), dn = n.filter((_, i) => tr[i] < 0), join = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(", ")} és ${x[x.length - 1]}` : x[0]), cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  if (!up.length && !dn.length) return "Még nincs elég gyertya az irányhoz."; if (up.length === 3 || dn.length === 3) return `Egy órán, négy órán és napin is ${W(tr[1])} mutat.`;
  if (!up.length || !dn.length) return `${cap(join(up.length ? up : dn))} ${up.length ? "fölfelé" : "lefelé"} mutat.`; const big = tr[1] > 0 ? [up, "fölfelé", dn, "lefelé"] : [dn, "lefelé", up, "fölfelé"]; return `${cap(join(big[0] as string[]))} ${big[1]}, ${join(big[2] as string[])} ${big[3]} mutat.`;
}
