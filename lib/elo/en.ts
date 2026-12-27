// English for the public page and its AI trader (Dec 23, Ádám: the page is in English with professional terms). The rest of the app stays Hungarian.
import { dig } from "../names";
const MKT: Record<string, string> = { GOLD: "Gold", SILVER: "Silver", EURUSD: "EUR/USD", BTC: "Bitcoin", ETH: "Ethereum", QQQ: "Nasdaq 100", NVDA: "Nvidia", V: "Visa", ANT: "Anthropic" };
export const mkt = (s: string) => MKT[s] ?? s;
/** Exchange-style code shown next to the name. */
export const CODE: Record<string, string> = { GOLD: "XAU/USD", BTC: "BTC/USD", ETH: "ETH/USD", EURUSD: "EUR/USD", QQQ: "QQQ", NVDA: "NVDA", V: "V", ANT: "ANT" };
/** Gap between the contract our data comes from and the price people see (lib/elo/spot.ts). Every printed price goes through fpx, so it is taken off here. */
const GAP: Record<string, number> = {};
export const setGap = (s: string, v: number | null | undefined) => { if (v != null && Number.isFinite(v)) GAP[s] = v; };
export const gapOf = (s: string) => GAP[s] ?? 0;
export const fpx = (s: string, v: number) => (v - gapOf(s)).toLocaleString("en-US", { minimumFractionDigits: dig(s), maximumFractionDigits: dig(s) });
/** A trade's own price (entry, stop, target, exit): printed with the gap of its opening, so it never changes later. Use this, never fpx, for prices of a trade. */
export const tgap = (t: { symbol: string; gap?: number | null }) => t.gap ?? gapOf(t.symbol);
export const tpx = (t: { symbol: string; gap?: number | null }, v: number) => fpx(t.symbol, v - tgap(t) + gapOf(t.symbol));
export const eur = (x: number, sign = false) => `${x < 0 ? "−" : sign ? "+" : ""}€${Math.abs(Math.round(x)).toLocaleString("en-US")}`;
export const TREND = ["1H", "4H", "Daily", "Weekly"];
const A: Record<string, string> = { éjszakai: "Overnight", "előző napi": "Previous Day", "múlt heti": "Previous Week" };
export const level = (n: string) => n.replace(/^(éjszakai|előző napi|múlt heti) (csúcs|mélypont)$/, (_, a: string, b: string) => `${A[a]} ${b === "csúcs" ? "High" : "Low"}`);
const N: Record<string, string> = { fomc: "FOMC Rate Decision", minutes: "FOMC Minutes", ecb: "ECB Rate Decision", boj: "BoJ Rate Decision", pce: "US PCE Inflation & GDP", nfp: "US Nonfarm Payrolls", cpi: "US CPI Inflation", ppi: "US PPI" };
export const macro = (key: string, name: string) => N[key.split("-")[0]] ?? name;
export const day = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/Vienna", weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
