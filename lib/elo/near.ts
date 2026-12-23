// The small part of lib/elo/next.ts that the page itself needs.
export type Trigger = { rule: string; name: string; tf: string; side: 1 | -1; price: number; at: number };
/** list: levels that would signal at the close of a candle (`at`, unix s); note: why there are none. */
export type NextView = { list: Trigger[]; note: string | null };
/** The nearest level on each side. One that price is already beyond counts too: it only needs the close. */
export function nearest(list: Trigger[]): { up: Trigger | null; dn: Trigger | null } {
  const by = (s: number) => list.filter((t) => t.side === s).sort((a, b) => s * (a.price - b.price))[0] ?? null; return { up: by(1), dn: by(-1) };
}
