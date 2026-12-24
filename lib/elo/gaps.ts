// One trade, one set of prices (Dec 24, Ádám: "ilyen hibák ne legyenek többet"). The gap between the contract and spot moves all day, so a trade's own
// prices (entry, stop, target, exit) are printed with the gap of its opening: the signal, the stream, the picture and the closing post show the same numbers.
import type { Bar } from "../market";
type Row = { id: string; data: { gap?: unknown } | null };
/** Notes that may hold the opening gap of a trade: the decision, then the opening post. */
export const gapNotes = (id: string) => [`d-${id.replace(/^ELO-/, "")}`, `d2-${id.replace(/^A2-/, "")}`, `ch-o-${id}`];
export function withGap<T extends { id: string }>(trades: T[], notes: Row[] | null | undefined): (T & { gap?: number | null })[] {
  const g = new Map((notes ?? []).filter((n) => n.data?.gap != null && Number.isFinite(Number(n.data.gap))).map((n) => [n.id, Number(n.data!.gap)]));
  return trades.map((t) => { const k = gapNotes(t.id).find((x) => g.has(x)); return k ? { ...t, gap: g.get(k) } : t; });
}
/** The candles of a closed trade with the last one as it stood at the exit, so the picture shows price at the exit and nothing after it. */
export function untilExit(bars: Bar[], m1: Bar[], closedAt: string, exit: number, sec: number): Bar[] {
  const z = Date.parse(closedAt) / 1000, slot = Math.floor(z / sec) * sec, head = bars.filter((b) => b.time < slot), m = m1.filter((b) => b.time >= slot && b.time + 60 <= z), open = m[0]?.open ?? head[head.length - 1]?.close ?? exit;
  return [...head, { time: slot, open, high: Math.max(open, exit, ...m.map((b) => b.high)), low: Math.min(open, exit, ...m.map((b) => b.low)), close: exit, volume: 0 }];
}
