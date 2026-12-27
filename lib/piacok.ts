// Every market the journal can show. A key alone is enough to load its prices:
// c:SOL = Binance spot, o:HYPE = OKX crypto, s:NVDA = OKX share (New York hours), i:US100 = OKX index, oil or metal (futures hours), w:SAMSUNG = OKX, no fixed hours, EURGBP = forex table.
import { CHART_INSTRUMENTS, FX_MORE, FX_PAIRS, type Instrument } from "./market";

export type Group = "kripto" | "reszveny" | "index" | "deviza";
export const GROUPS: [Group, string][] = [["index", "Index, olaj, fém"], ["deviza", "Deviza"], ["reszveny", "Részvény"], ["kripto", "Kripto"]];
export type Pick = [key: string, digits?: number];
export type Item = { k: string; l: string; t: string; d: number; g: Group };

export const START = ["BTC", "GOLD", "ETH", "SILVER", "EURUSD"], MOST = 12;
const OTHER: Record<string, [string, number]> = { US100: ["Nasdaq 100", 0], US500: ["S&P 500", 1], JP225: ["Nikkei 225", 0], CL: ["Olaj, WTI", 2], BZ: ["Olaj, Brent", 2], NG: ["Földgáz", 3], XPT: ["Platina", 1], XPD: ["Palládium", 1], XCU: ["Réz", 4] };
export const COINS: Record<string, [string, number]> = { SOL: ["Solana", 2], XRP: ["XRP", 4], BNB: ["BNB", 2], DOGE: ["Dogecoin", 5], ADA: ["Cardano", 4], LTC: ["Litecoin", 2], LINK: ["Chainlink", 2], AVAX: ["Avalanche", 2], DOT: ["Polkadot", 3], BCH: ["Bitcoin Cash", 1], TRX: ["Tron", 4], TON: ["Toncoin", 3], SUI: ["Sui", 4], SHIB: ["Shiba Inu", 8], PEPE: ["Pepe", 8], UNI: ["Uniswap", 3], NEAR: ["Near", 3], ATOM: ["Cosmos", 3], XLM: ["Stellar", 4], ETC: ["Ethereum Classic", 2], FIL: ["Filecoin", 3], APT: ["Aptos", 3], ARB: ["Arbitrum", 4], OP: ["Optimism", 4], AAVE: ["Aave", 2], ALGO: ["Algorand", 4], HBAR: ["Hedera", 5], ICP: ["Internet Computer", 3], VET: ["VeChain", 5], ZEC: ["Zcash", 2], DASH: ["Dash", 2], XTZ: ["Tezos", 3], INJ: ["Injective", 3], TAO: ["Bittensor", 1], WIF: ["dogwifhat", 3], BONK: ["Bonk", 8], RENDER: ["Render", 3], FET: ["Fetch.ai", 4] };
export const SHARES: Record<string, string> = { AAPL: "Apple", MSFT: "Microsoft", NVDA: "Nvidia", GOOGL: "Google", AMZN: "Amazon", META: "Meta", TSLA: "Tesla", AMD: "AMD", INTC: "Intel", NFLX: "Netflix", AVGO: "Broadcom", TSM: "TSMC", ASML: "ASML", ARM: "Arm", MU: "Micron", QCOM: "Qualcomm", ORCL: "Oracle", CRM: "Salesforce", ADBE: "Adobe", IBM: "IBM", CSCO: "Cisco", DELL: "Dell", PLTR: "Palantir", COIN: "Coinbase", MSTR: "Strategy", HOOD: "Robinhood", GME: "GameStop", AMC: "AMC", JPM: "JPMorgan", BAC: "Bank of America", GS: "Goldman Sachs", V: "Visa", PYPL: "PayPal", BRKB: "Berkshire Hathaway", KO: "Coca-Cola", PEP: "PepsiCo", MCD: "McDonald's", WMT: "Walmart", COST: "Costco", NKE: "Nike", DIS: "Disney", JNJ: "Johnson & Johnson", PFE: "Pfizer", LLY: "Eli Lilly", NVO: "Novo Nordisk", UNH: "UnitedHealth", MRK: "Merck", MRNA: "Moderna", ABBV: "AbbVie", AMGN: "Amgen", GILD: "Gilead", XOM: "Exxon Mobil", OXY: "Occidental", GE: "GE Aerospace", SHOP: "Shopify", SNOW: "Snowflake", CRWD: "CrowdStrike", PANW: "Palo Alto Networks", NET: "Cloudflare", NOW: "ServiceNow", SMCI: "Super Micro", RIVN: "Rivian", NIO: "NIO", BIDU: "Baidu", JD: "JD.com", PDD: "PDD (Temu)", SONY: "Sony", SOFI: "SoFi", RDDT: "Reddit", DKNG: "DraftKings", RKLB: "Rocket Lab", IONQ: "IonQ", MARA: "MARA", RIOT: "Riot", CRCL: "Circle", SNDK: "SanDisk", WDC: "Western Digital", MRVL: "Marvell", TXN: "Texas Instruments", AMAT: "Applied Materials", LRCX: "Lam Research", KLAC: "KLA", APP: "AppLovin", TTWO: "Take-Two", ZM: "Zoom", NOK: "Nokia", BB: "BlackBerry", ANTHROPIC: "Anthropic", CATERPILLAR: "Caterpillar", QQQ: "Nasdaq 100 alap", SPY: "S&P 500 alap", IWM: "Russell 2000 alap", TLT: "Hosszú amerikai állampapír alap", SMH: "Félvezető alap", XLE: "Energia alap", XLF: "Bank alap", USO: "Olaj alap", IBIT: "Bitcoin alap" };
/** Not a New York listing, or none yet: no fixed hours are claimed for these. */
const FREE = new Set("SAMSUNG SKHYNIX HYUNDAI LGELECTRONICS NAVER HANMI KIOXIA MURATA SOFTBANK TENCENT MEITUAN KUAISHOU XIAOMI LENOVO POPMART WUXIBIO MINIMAX ZHIPU GIGADEV CXMT UNITREE MOONSHOT KBLAMINATES BYD ZHONGJI CSOPSKHYNIX2L CSOPSAMSUNG2L KR200 SHEIN OPENAI SPCX H100".split(" "));
const FREE_NAME: Record<string, string> = { SAMSUNG: "Samsung", SKHYNIX: "SK Hynix", HYUNDAI: "Hyundai", TENCENT: "Tencent", XIAOMI: "Xiaomi", SOFTBANK: "SoftBank", BYD: "BYD", KR200: "Kospi 200", OPENAI: "OpenAI", SPCX: "SpaceX", LENOVO: "Lenovo" };

const fixed = new Map([...CHART_INSTRUMENTS.filter((x) => !x.stock), ...FX_MORE].map((x) => [x.key, x])), made = new Map<string, Instrument>();
/** The market of a key, always the same object for the same key; null when the key means nothing. */
export function inst(key: string, digits?: number): Instrument | null {
  const f = fixed.get(key); if (f) return f; const m = /^([coisw]):([A-Z0-9]{1,20})$/.exec(key); if (!m) return null;
  const old = made.get(key); if (old && (digits == null || old.digits === digits)) return old; if (old) { old.digits = digits!; return old; }
  const [, p, t] = m, x: Instrument = { key, label: p === "i" ? OTHER[t]?.[0] ?? t : p === "s" ? SHARES[t] ?? t : p === "w" ? FREE_NAME[t] ?? t : COINS[t]?.[0] ?? t, sub: p === "c" ? `${t}/USDT · élő` : `${t} · OKX`, binance: p === "c" ? `${t}USDT` : `OKX:${t}-USDT-SWAP`, digits: digits ?? (p === "i" ? OTHER[t]?.[1] : p === "c" || p === "o" ? COINS[t]?.[1] ?? 4 : 2) ?? 2 };
  made.set(key, x); return x;
}
export const isFx = (i: Instrument) => i.binance.startsWith("FX:");
export const ticker = (key: string) => key.replace(/^[coisw]:/, "");

const ALIAS: [RegExp, string][] = [[/^(XAUUSD|GOLD)/, "GOLD"], [/^(XAGUSD|SILVER)/, "SILVER"], [/^BTCUSD/, "BTC"], [/^ETHUSD/, "ETH"], [/^(US100|NAS100|USTEC|NDX|NQ100|USTECH)/, "i:US100"], [/^(US500|SPX500|SP500|SPX)/, "i:US500"], [/^(JP225|JPN225|NIKKEI|NI225)/, "i:JP225"], [/^(USOIL|XTIUSD|WTI|USOUSD)/, "i:CL"], [/^(UKOIL|XBRUSD|BRENT|UKOUSD)/, "i:BZ"], [/^(XNGUSD|NATGAS|NGAS)/, "i:NG"], [/^XPTUSD/, "i:XPT"], [/^XPDUSD/, "i:XPD"], [/^(XCUUSD|COPPER)/, "i:XCU"]];
const PAIRS = new Set(["EURUSD", ...FX_PAIRS, ...FX_MORE].map((x) => (typeof x === "string" ? x : x.key)));
/** Which of our markets a broker's symbol belongs to, whatever the broker adds to the end of it. */
export function fromBroker(sym: string): string | null {
  const s = sym.toUpperCase().replace(/^[#.]/, ""), a = ALIAS.find(([r]) => r.test(s)); if (a) return a[1];
  if (PAIRS.has(s.slice(0, 6)) && !/^[A-Z]{4}/.test(s.slice(6))) return s.slice(0, 6);
  const c = /^([A-Z0-9]{2,6}?)USDT?(?![A-Z]{3})/.exec(s); if (c && COINS[c[1]]) return `c:${c[1]}`;
  const h = s.split(/[._\-+]/)[0]; return SHARES[h] ? `s:${h}` : null;
}
/** What to follow when nothing was chosen yet: the trader's own markets, once there are three of them, otherwise the usual five. */
export function suggest(syms: string[]): Pick[] {
  const n = new Map<string, number>(); for (const s of syms) { const k = fromBroker(s); if (k) n.set(k, (n.get(k) ?? 0) + 1); }
  const own = [...n].sort((a, b) => b[1] - a[1]).map(([k]) => k); return (own.length >= 3 ? own.slice(0, 5) : START).map((k) => [k]);
}
export type Follow = { list: Pick[]; slots: Record<string, number> };
export function follow(v: unknown): Follow | null {
  const x = v as Partial<Follow> | null; if (!x || !Array.isArray(x.list)) return null; const seen = new Set<string>();
  const list = x.list.filter((p): p is Pick => Array.isArray(p) && typeof p[0] === "string" && !!inst(p[0], Number.isInteger(p[1]) && p[1]! >= 0 && p[1]! <= 10 ? p[1] : undefined) && !seen.has(p[0]) && !!seen.add(p[0])).slice(0, MOST);
  return list.length ? { list, slots: Object.fromEntries(Object.entries(x.slots ?? {}).filter(([, n]) => Number.isInteger(n) && n >= 17 && n <= 99)) } : null;
}
/** Every followed market gets its own note for the drawings, and keeps it when it is taken off the list. The usual five have 11–15. */
export function withSlots(list: Pick[], old: Record<string, number>): Follow {
  const slots = { ...old }, used = new Set(Object.values(slots)); let n = 17;
  for (const [k] of list) if (!START.includes(k) && slots[k] == null) { while (used.has(n)) n++; if (n > 99) break; slots[k] = n; used.add(n); }
  return { list, slots };
}
export const noteOf = (key: string, slots: Record<string, number>) => (START.includes(key) ? String([11, 12, 13, 14, 15][START.indexOf(key)]) : slots[key] ? String(slots[key]) : null);

const DEC = (tick: string) => { const t = tick.includes("e-") ? Number(tick).toFixed(12) : tick; return t.includes(".") ? t.split(".")[1].replace(/0+$/, "").length : 0; };
const NOT = new Set("USDC FDUSD TUSD USDP DAI BUSD USD1 USDE XUSD BFUSD RLUSD EUR EURI AEUR U PAXG XAUT BTC ETH WBTC WBETH BNSOL USDT GBP AUD TRY BRL".split(" "));
type Okx = { instId: string; instCategory: string; tickSz: string; state: string; settleCcy: string }; type Bin = { baseAsset: string; quoteAsset: string; status: string; filters: { filterType: string; tickSize?: string }[] };
/** The whole list out of the two exchanges' own lists, the busiest first within a group. */
export function catalogue(okx: Okx[], bin: Bin[], vol: Map<string, number>): Item[] {
  const out: (Item & { v: number })[] = [], add = (k: string, g: Group, d: number, v: number) => { const i = inst(k, d); if (i) out.push({ k, l: i.label, t: ticker(k), d: i.digits, g, v }); };
  for (const x of [...FX_PAIRS, ...FX_MORE]) out.push({ k: x.key, l: x.label, t: x.key, d: x.digits, g: "deviza", v: 0 });
  for (const [k, g, v] of [["GOLD", "index", 9e18], ["SILVER", "index", 8e18], ["BTC", "kripto", 9e18], ["ETH", "kripto", 8e18], ["EURUSD", "deviza", 1]] as [string, Group, number][]) { const i = inst(k)!; out.push({ k, l: i.label, t: { GOLD: "XAUUSD", SILVER: "XAGUSD" }[k] ?? k, d: i.digits, g, v }); }
  const spot = new Set<string>();
  for (const b of bin) { if (b.quoteAsset !== "USDT" || b.status !== "TRADING" || NOT.has(b.baseAsset) || !/^[A-Z0-9]{1,20}$/.test(b.baseAsset)) continue; spot.add(b.baseAsset); add(`c:${b.baseAsset}`, "kripto", DEC(b.filters.find((f) => f.filterType === "PRICE_FILTER")?.tickSize ?? "0.01"), vol.get(`${b.baseAsset}USDT`) ?? 0); }
  for (const o of okx) {
    const t = o.instId.split("-")[0]; if (o.state !== "live" || o.settleCcy !== "USDT" || t === "XAU" || t === "XAG" || !/^[A-Z0-9]{1,20}$/.test(t)) continue; const d = DEC(o.tickSz), v = vol.get(o.instId) ?? 0;
    if (o.instCategory === "1") { if (!spot.has(t) && !NOT.has(t)) add(`o:${t}`, "kripto", d, v); }
    else if (OTHER[t]) add(`i:${t}`, "index", OTHER[t][1], v + 1e12); else if (FREE.has(t)) add(`w:${t}`, t === "KR200" ? "index" : "reszveny", d, v); else if (o.instCategory === "3") add(`s:${t}`, "reszveny", d, v + (SHARES[t] ? 1e9 : 0));
  }
  const order = GROUPS.map(([g]) => g); return out.sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g) || b.v - a.v).map(({ k, l, t, d, g }) => ({ k, l, t, d, g }));
}
const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s/.,-]/g, "");
/** Search by name, ticker or the broker's own symbol; what starts with the words comes first. */
export function search(all: Item[], q: string, g: Group | null): Item[] {
  const x = flat(q), pool = g && !x ? all.filter((i) => i.g === g) : all; if (!x) return pool; const own = fromBroker(q);
  const rank = (i: Item) => { const t = flat(i.t), l = flat(i.l); return i.k === own || t === x ? 0 : l.startsWith(x) || t.startsWith(x) ? 1 : l.includes(x) || t.includes(x) ? 2 : 9; };
  return pool.map((i, n) => ({ i, n, r: rank(i) })).filter((y) => y.r < 9).sort((a, b) => a.r - b.r || a.n - b.n).map((y) => y.i);
}
