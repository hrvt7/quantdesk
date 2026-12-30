// How far each of the chosen gold rules is from its signal (Dec 30, Ádám: "azt tudjuk előre látni, melyik van a legközelebb?"): the nearest close of the candle that is forming now at which the rule itself would signal.
// Nothing is guessed: made-up closes go through the same code that trades (lib/scalp.ts, lib/earlyrange.ts, lib/elszaladt.ts). A candle must really close there; touching the price is not enough.
import { agree, earlyRange } from "./earlyrange";
import { emaChase } from "./elszaladt";
import type { Bar } from "./market";
import { berlinMin, prepare, signal, type ScalpKey } from "./scalp";

export type Tf = "15m" | "1h" | "4h";
export type Rule = { key: string; tf: Tf; name: string; wait: string; help?: string };
export const RULES: Rule[] = [
  { key: "early_range", tf: "15m", name: "Korai sávbelépés", wait: "Az éjszakai sáv szélső negyedére vár.", help: "early_range" },
  { key: "day_range", tf: "15m", name: "Napi sávkitörés", wait: "Az éjszakai sáv szélére vár.", help: "day_range" },
  { key: "orb", tf: "15m", name: "New York-i nyitási sáv", wait: "A délutáni nyitás első fél órájának szélére vár.", help: "orb" },
  { key: "flag", tf: "1h", name: "Zászló", wait: "Nagy lökés utáni szűk pihenőre, aztán kitörésre vár.", help: "flag" },
  { key: "turtle55", tf: "1h", name: "Teknős 55", wait: "Az utolsó 55 óra csúcsára vagy mélypontjára vár.", help: "turtle55" },
  { key: "macd_cross", tf: "1h", name: "MACD-keresztezés", wait: "A MACD fordulására vár, a 200-as átlag irányába." },
  { key: "donchian", tf: "4h", name: "20 gyertyás kitörés", wait: "Az utolsó 20 négyórás gyertya csúcsára vagy mélypontjára vár." },
  { key: "ema_pullback", tf: "4h", name: "EMA 20 visszahúzás", wait: "Trendben a 20-as átlag érintésére és továbbindulásra vár." },
  { key: "ema_chase", tf: "15m", name: "Elszaladt ár", wait: "Friss 20/50-es kereszteződés utáni nagy lendületre vár." },
  { key: "ema_chase", tf: "1h", name: "Elszaladt ár", wait: "Friss 20/50-es kereszteződés utáni nagy lendületre vár." },
];
export const SEC: Record<Tf, number> = { "15m": 900, "1h": 3600, "4h": 14400 };
export type Near = { rule: Rule; hit: { side: 1 | -1; price: number; stop: number; target: number } | null; at: number };
const REACH = 0.015, STEPS = 30;
type Sig = { side: 1 | -1; stop: number; target: number };
/** Closed candles b, the one forming now, its price as if it closed at p. */
const shut = (b: Bar[], now: Bar, p: number): Bar[] => [...b, { ...now, close: p, high: Math.max(now.high, p), low: Math.min(now.low, p) }];

/** bars: per timeframe the closed candles and the forming one (last). trends: the four trends of lib/earlyrange.ts. Both directions are searched up to `reach` away; the nearer one is given, with the stop and the target the rule would set there. */
export function nearest(bars: Record<Tf, Bar[]>, trends: number[] | null, list: Rule[] = RULES, reach = REACH): Near[] {
  const out: Near[] = [];
  for (const tf of ["15m", "1h", "4h"] as Tf[]) {
    const all = bars[tf], cur = all[all.length - 1], b = all.slice(-300, -1), rules = list.filter((r) => r.tf === tf); if (!cur || b.length < 220) continue;
    const at = cur.time + SEC[tf], px = cur.close, memo = new Map<number, Bar[]>(), prep = new Map<number, ReturnType<typeof prepare>>();
    const ask = (r: Rule, p: number): Sig | null => {
      if (r.key === "ema_chase") return emaChase([...all.slice(0, -1), { ...cur, close: p, high: Math.max(cur.high, p), low: Math.min(cur.low, p) }]);
      let x = memo.get(p); if (!x) memo.set(p, (x = shut(b, cur, p)));
      if (r.key === "early_range") { const e = earlyRange(x); return e && trends && agree(trends, e.side) >= 3 ? e : null; }
      let q = prep.get(p); if (!q) prep.set(p, (q = prepare(x))); return signal(r.key as ScalpKey, q, x.length - 1) as Sig | null;
    };
    for (const r of rules) {
      let hit: Near["hit"] = null; const m = r.tf === "15m" ? berlinMin(cur.time) : 0;
      if (!(r.key === "day_range" || r.key === "early_range") || (m >= 480 && m < 960)) {
        const s0 = ask(r, px); if (s0) hit = { side: s0.side, price: px, stop: s0.stop, target: s0.target };
        for (let i = 1; !hit && i <= STEPS; i++) {
          const found = ([1, -1] as const).map((d) => { const p = px * (1 + (d * reach * i) / STEPS), s = ask(r, p); if (!s) return null;
            let far = p, near = px * (1 + (d * reach * (i - 1)) / STEPS); for (let k = 0; k < 9; k++) { const mid = (far + near) / 2; if (ask(r, mid)?.side === s.side) far = mid; else near = mid; } const z = ask(r, far)!; return { side: z.side, price: far, stop: z.stop, target: z.target }; }).filter((x) => x !== null);
          if (found.length) hit = found.sort((a, c) => Math.abs(a.price - px) - Math.abs(c.price - px))[0];
        }
      }
      out.push({ rule: r, hit, at });
    }
  }
  return out.sort((a, c) => (a.hit ? 0 : 1) - (c.hit ? 0 : 1));
}
