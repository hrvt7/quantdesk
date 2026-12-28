// How big a position fits the trader's own loss limit (Dec 29, Ádám: "Csináld"). The same sum the chart's buy/sell drawing uses, made visible without drawing.
/** w: account money per one price unit and one lot; fee: both sides of the commission for one lot; step: smallest lot. Rounded down, so the loss never passes the limit. */
export function lotFor(risk: number, dist: number, w: number, fee = 0, step = 0.01): { lot: number; loss: number } | null {
  if (!(risk > 0) || !(dist > 0) || !(w > 0)) return null;
  const lot = Math.floor(risk / (dist * w + fee) / step + 1e-9) * step, r = Math.round(lot * 100) / 100; return { lot: r, loss: r * (dist * w + fee) };
}
/** What the same stop costs at another size: the number the trader is about to risk. */
export const lossAt = (lots: number, dist: number, w: number, fee = 0) => lots * (dist * w + fee);
