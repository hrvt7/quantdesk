// The Alpaca paper account holds more than our strategies' trades: Ádám also trades there by hand. From the broker's filled orders this works out
// which position belongs to whom and what the hand trades made (Dec 24: they were visible only while open). Display only.
export type Fill = { symbol: string; side: "buy" | "sell"; qty: number; price: number; at: string; ours: string | null };
export type HandTrade = { id: string; symbol: string; side: "buy" | "sell"; qty: number; entry: number; exit: number; pnl: number; opened_at: string; closed_at: string };
/** ours: id of our trade this position came from, null = opened by hand; closing: an order for the whole of it is already waiting at the broker. */
export type OpenAt = { symbol: string; ours: string | null; closing: boolean; since: string };
export type BrokerView = { open: OpenAt[]; hand: HandTrade[] };

/** From flat to flat is one trade. If one of our orders took part it is ours and has its own row; the rest was done by hand. Crypto fees are taken in the coin, so a rest under half a percent counts as flat. */
export function handTrades(fills: Fill[], waiting: { symbol: string; side: string; qty: number }[] = []): BrokerView {
  const by = new Map<string, Fill[]>(); for (const f of [...fills].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) by.set(f.symbol, [...(by.get(f.symbol) ?? []), f]);
  const hand: HandTrade[] = [], open: OpenAt[] = [];
  for (const [symbol, list] of by) {
    let net = 0, cash = 0, inQ = 0, inV = 0, outQ = 0, outV = 0, top = 0, first: Fill | null = null, ours: string | null = null;
    for (const f of list) {
      first ??= f; ours ??= f.ours; const s = f.side === "buy" ? 1 : -1; net += s * f.qty; cash -= s * f.qty * f.price; top = Math.max(top, Math.abs(net));
      if (f.side === first.side) { inQ += f.qty; inV += f.qty * f.price; } else { outQ += f.qty; outV += f.qty * f.price; }
      if (outQ && Math.abs(net) <= top * 0.005) {
        if (!ours) hand.push({ id: `hand-${symbol}-${Date.parse(first.at)}`, symbol, side: first.side, qty: +top.toFixed(6), entry: inV / inQ, exit: outV / outQ, pnl: +cash.toFixed(2), opened_at: first.at, closed_at: f.at });
        net = cash = inQ = inV = outQ = outV = top = 0; first = null; ours = null;
      }
    }
    if (first) open.push({ symbol, ours, since: first.at, closing: waiting.some((w) => w.symbol === symbol && (w.side === "buy" ? 1 : -1) * net < 0 && w.qty >= Math.abs(net) * 0.995) });
  }
  return { open, hand: hand.sort((a, b) => Date.parse(b.closed_at) - Date.parse(a.closed_at)) };
}
