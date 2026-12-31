import type { Bar } from "./market";
import { setups, type Setup } from "./kisopres";
// The deeper entry after a swept low, the turn and the gap (research/2026-12-31/ote-belepo; Ádám's reel "Stopped out. Then it ran", Dec 31: "Igen").
// Long side, sells are the mirror. The leg runs from the bottom of the sweep to the highest price before the first return to its half. A limit order waits where the
// lowest gap and 62–79 % of the leg overlap; stop 15 % of the leg under it, target the top of the leg. A new high before the fill cancels it.
// 2009–2026 gold 1h, 8–22 Vienna: 351 trades, 26 % winners, +0.35R after costs; the best of 40 cells and not the main test written down beforehand: not proven. Lab only, a tenth of the risk.
export const OTE = { key: "ote_gap", name: "Mély visszahúzás a résbe", tf: "1h", risk: 0.1, maxBars: 96, life: 48, hours: 48 };
export type Ote = { side: 1 | -1; entry: number; stop: number; target: number; low: number; filled: number; id: number };   // filled: time of the candle that reached the entry; id: time of the hour the setup was made
const flip = (b: Bar[]): Bar[] => b.map((x) => ({ ...x, open: -x.open, high: -x.low, low: -x.high, close: -x.close }));
/** One setup on hourly candles b, followed on finer candles f (5m). null: no order, cancelled, or not reached yet. */
export function follow(b: Bar[], s: Setup, f: Bar[]): Omit<Ote, "side" | "id"> | null {
  const from = b[s.at].time + 3600, i0 = Math.max(0, s.at - 60); let m = i0; for (let i = i0; i <= s.at; i++) if (b[i].low < b[m].low) m = i;
  let top = -Infinity; for (let i = m; i <= s.at; i++) top = Math.max(top, b[i].high);
  let k = f.findIndex((x) => x.time >= from); if (k < 0 || f[k].time - from > 3 * 86400) return null;
  const bars = (t: number, n: number) => { let c = 0, last = -1; return (x: Bar) => { const h = Math.floor(x.time / 3600); if (x.time >= t && h !== last) { last = h; c++; } return c <= n; }; };   // counted in trading hours, as the test did
  const born = bars(from, OTE.hours); let half = false;
  for (; k < f.length; k++) { if (!born(f[k])) return null; top = Math.max(top, f[k].high); if (f[k].low <= (s.low + top) / 2) { half = true; break; } }
  if (!half) return null; const leg = top - s.low; if (leg < s.atr) return null;
  const zoneTop = top - 0.62 * leg, zoneLow = top - 0.79 * leg, entry = Math.min(s.hi, zoneTop), stop = entry - 0.15 * leg;
  if (entry <= Math.max(s.lo, zoneLow) || entry - stop < 0.25 * s.atr) return null;
  const alive = bars(f[k].time, OTE.life); for (let j = k; j < f.length; j++) { if (!alive(f[j])) return null; if (f[j].low <= entry) return { entry, stop, target: top, low: s.low, filled: f[j].time }; if (j > k && f[j].high > top) return null; }
  return null;
}
/** Setups young enough to matter, both sides; empty most of the time, so the finer candles are loaded only when needed. */
export function live(h1: Bar[]): { side: 1 | -1; s: Setup; id: number; b: Bar[] }[] {
  return ([1, -1] as const).flatMap((side) => { const b = side > 0 ? h1 : flip(h1); return setups(b).filter((s) => s.at >= b.length - OTE.hours - OTE.life - 2).map((s) => ({ side, s, id: b[s.at].time, b })); });
}
/** Every order reached so far among the live setups. */
export function reached(l: ReturnType<typeof live>, fine: Bar[]): Ote[] {
  const up = fine, dn = l.some((x) => x.side < 0) ? flip(fine) : [];
  return l.flatMap(({ side, s, id, b }) => { const x = follow(b, s, side > 0 ? up : dn); return x ? [{ ...x, side, id, entry: side * x.entry, stop: side * x.stop, target: side * x.target, low: side * x.low }] : []; });
}
