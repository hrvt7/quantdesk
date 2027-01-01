// Prices in the Coach's texts: gold with one digit, other markets with as many as they need. The texts are put together without waiting in between, so one setting for the text being written is enough.
let D = 1, R = 0; const DIG: Record<string, [number, number]> = { GOLD: [1, 0], BTC: [0, 0], ETH: [1, 0], SILVER: [2, 1], EURUSD: [4, 3],
  "i:US30": [0, 0], "i:US100": [0, 0], "i:US500": [1, 0], "i:DAX": [0, 0], "i:JP225": [0, 0], "i:XPT": [1, 0], "i:XPD": [1, 0], "i:XCU": [3, 2], "i:CL": [2, 1], "i:BZ": [2, 1], "i:NG": [3, 2],
  GBPUSD: [4, 3], USDCHF: [4, 3], USDCAD: [4, 3], AUDUSD: [4, 3], NZDUSD: [4, 3], EURGBP: [4, 3], USDJPY: [2, 1], EURJPY: [2, 1], GBPJPY: [2, 1], AUDJPY: [2, 1],
  "c:SOL": [2, 1], "c:XRP": [4, 3], "c:BNB": [1, 0], "c:DOGE": [5, 4], "c:ADA": [4, 3], "c:LINK": [3, 2], "c:LTC": [2, 1], "c:AVAX": [3, 2] };
/** What a distance is measured in: dollars, except on indices and currency pairs. */
export const unitOf = (key: string) => (/^[A-Z]{6}$/.test(key) && key !== "SILVER" ? "" : /^i:(US30|US100|US500|DAX|JP225)$/.test(key) ? " pont" : " $");
export const digitsOf = (key: string) => DIG[key] ?? DIG.GOLD;
/** Runs f with the digits of this market. */
export function priced<T>(key: string, f: () => T): T { const was: [number, number] = [D, R]; [D, R] = digitsOf(key); try { return f(); } finally { [D, R] = was; } }
const say = (v: number, d: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: Math.abs(v) >= 10000 });
export const n1 = (v: number) => say(v, D);
/** Rounded, for areas. */
export const p0 = (v: number) => say(v, R);
