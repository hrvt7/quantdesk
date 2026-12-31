// His own open positions of one market, followed with the plan of lib/poz.ts. MT5 only.
import { zones } from "@/lib/coach";
import type { Bar } from "@/lib/market";
import type { Trade } from "@/lib/naplo";
import { marketOf } from "@/lib/naplo";
import { ownOf, ownStart, ownStep, ownTurn, packs, planFrom, planId, rungs, turnOf, turns, type Own, type Pos } from "@/lib/poz";
import { priced } from "@/lib/szam";
export type Say = (id: string, kind: string, text: string, more?: object) => Promise<boolean>;
const vol = (b: Bar[], n = 14) => { let s = 0; for (let i = b.length - n; i < b.length; i++) s += Math.max(b[i].high, b[i - 1].close) - Math.min(b[i].low, b[i - 1].close); return s / n; };
/** now15: 15m candles with the one forming now; perDollar: account money of one lot for a move of one, 0 when it is not known for this market. */
export async function follow(o: { m: string; trades: Trade[]; seen: string[]; h1: Bar[]; now15: Bar[]; m15: Bar[]; px: number; nowS: number; perDollar: number; cur: string; say: Say; tell: (t: string) => Promise<unknown> }): Promise<Own[]> {
  const { m, h1, px, nowS } = o, pre = m === "GOLD" ? "" : `${m}~`, own: Own[] = [];
  const all = o.trades.filter((t) => !t.close && !t.magic && marketOf(t.sym) === m).map((t): Pos => ({ id: t.id, side: t.side === "buy" ? 1 : -1, lots: t.lots, entry: t.in, stop: t.sl || null, at: Math.floor(Date.parse(t.open) / 1000), src: "mt5" })), seen = o.seen.filter((x) => x.startsWith(`${pre}own|`)).map((x) => x.slice(pre.length));
  for (const k of packs(all)) {
    const turn = turnOf(h1, k.side), d0 = k.list.filter((p) => p.stop !== null && k.side * (p.entry - p.stop) > 0).map((p) => Math.abs(p.entry - p.stop!)), dist = Math.max(1.5 * vol(o.m15), d0.length ? d0.reduce((a, x) => a + x, 0) / d0.length : turn !== null && k.side * (k.avg - turn) > 0 ? Math.abs(k.avg - turn) : 0);
    // the plan made for this pack before, also when its first position has been closed since but the others were already open then
    const old = seen.map((id) => ({ id, p: planFrom(id) })).filter((x) => x.p && x.p.key === k.key && (k.list.some((q) => q.id === x.p!.pid) || o.trades.some((t) => t.id === x.p!.pid && t.close && Date.parse(t.close) / 1000 >= k.from.at))).sort((a, b) => b.p!.at - a.p!.at)[0];
    const steps = old?.p?.steps ?? rungs({ side: k.side, entry: k.avg, dist, px }, zones(h1.slice(-500), k.avg, 8)), at = old?.p?.at ?? nowS, id = old?.id ?? planId(k, steps, nowS), far = [px, ...o.now15.filter((x) => x.time >= at).map((x) => (k.side > 0 ? x.high : x.low))].reduce((a, x) => (k.side * (x - a) > 0 ? x : a)), hits = steps.filter((x) => k.side * (far - x) >= 0).length;
    if (!old) await o.say(pre + id, "own", priced(m, () => ownStart(k, steps)), { side: k.side });
    const tell = async (key: string, text: string) => { if (await o.say(key, "own", text, { side: k.side })) await o.tell(`🧠 ${text}\n\nTerv, te döntesz. Nem befektetési tanács.`).catch(() => false); };
    if (hits && !o.seen.includes(`${pre}ostep${hits}-${id}`)) await tell(`${pre}ostep${hits}-${id}`, priced(m, () => ownStep(k, steps, hits)));
    const last = h1.at(-1); if (hits && last && last.time + 3600 > at && turns(h1, k.side, 0).length) await tell(`${pre}oturn-${id}`, priced(m, () => ownTurn(k, last.close)));
    own.push(priced(m, () => ownOf(k, steps, hits, { px, perDollar: o.perDollar, cur: o.cur, turn })));
  }
  return own;
}
