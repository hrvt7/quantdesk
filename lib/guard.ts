// Checks on the AI analyst's own trade ideas before they are opened (Dec 22). Pure functions, no I/O.
type B = { close: number };
export const MIN_R = 1;                                   // nearest target at least 1 R away
const BREAK = /BOS|CHoCH|t[öő]rés|break/i;                // the setup name claims a break of a level
const METALS = ["GOLD", "SILVER"];

/** A break counts only if the last closed candle is beyond the level and an earlier one closed on the other side. */
export function brokeLevel(bars: B[], level: number, side: number, look = 60) {
  const c = bars.slice(-look).map((b) => b.close);
  if (!c.length || !Number.isFinite(level) || level <= 0) return false;
  return side * (c[c.length - 1] - level) > 0 && c.slice(0, -1).some((x) => side * (x - level) <= 0);
}

/** Returns why the idea must not be opened, or null. `targets` are the ones already filtered to >= MIN_R. */
export function rejectIdea(o: { symbol: string; side: number; setup: string; brokenLevel?: number | null; bars: B[]; targets: number[]; open: { symbol: string; side: string }[] }): string | null {
  const has = o.brokenLevel != null && Number.isFinite(Number(o.brokenLevel)) && Number(o.brokenLevel) > 0;
  if (BREAK.test(o.setup) && !has) return "törésre hivatkozik, de nem adta meg az áttört szintet";
  if (has && !brokeLevel(o.bars, Number(o.brokenLevel), o.side)) return `a(z) ${o.brokenLevel} szintet a záróár nem törte át (utolsó záró: ${o.bars.at(-1)?.close})`;
  if (!o.targets.length) return `nincs legalább ${MIN_R}R távolságra lévő cél`;
  if (METALS.includes(o.symbol)) {
    const dir = o.side > 0 ? "buy" : "sell";
    if (o.open.some((t) => t.symbol !== o.symbol && METALS.includes(t.symbol) && t.side === dir)) return "a másik nemesfémben már van azonos irányú kötés";
  }
  return null;
}
