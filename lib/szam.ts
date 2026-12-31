// Prices in the Coach's texts: gold with one digit, other markets with as many as they need. The texts are put together without waiting in between, so one setting for the text being written is enough.
let D = 1, R = 0; const DIG: Record<string, [number, number]> = { GOLD: [1, 0], BTC: [0, 0], ETH: [1, 0], SILVER: [2, 1], EURUSD: [4, 3] };
export const digitsOf = (key: string) => DIG[key] ?? DIG.GOLD;
/** Runs f with the digits of this market. */
export function priced<T>(key: string, f: () => T): T { const was: [number, number] = [D, R]; [D, R] = digitsOf(key); try { return f(); } finally { [D, R] = was; } }
const say = (v: number, d: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: Math.abs(v) >= 10000 });
export const n1 = (v: number) => say(v, D);
/** Rounded, for areas. */
export const p0 = (v: number) => say(v, R);
