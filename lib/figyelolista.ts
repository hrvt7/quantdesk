// The market watch (Jan 1, Ádám: "az US30-at nézzük akkor ugyanígy, és az összes többi releváns piacot, ami kereskedhető és népszerű … devizák, minden crypto, metal"):
// the same plan as on gold (lib/terv.ts) for some thirty markets, worked out from closed hourly candles every quarter of an hour. Nothing is announced: no rule has been tested on most of them.
export type Group = "index" | "fem" | "energia" | "deviza" | "kripto";
export const GROUPS: [Group, string][] = [["index", "Index"], ["fem", "Fém"], ["energia", "Energia"], ["deviza", "Deviza"], ["kripto", "Kripto"]];
/** ix: the exchange's dollar index (spot, as brokers quote); y: Yahoo symbol; otherwise the forex table. */
export type Watch = { k: string; l: string; t: string; g: Group; ix?: string; y?: string };
const w = (g: Group, k: string, l: string, t: string, ix?: string, y?: string): Watch => ({ k, l, t, g, ix, y });
export const WATCH: Watch[] = [
  w("index", "i:US30", "Dow Jones 30", "US30", undefined, "YM=F"), w("index", "i:US100", "Nasdaq 100", "US100", "US100-USD"), w("index", "i:US500", "S&P 500", "US500", "US500-USD"), w("index", "i:DAX", "DAX 40", "GER40", undefined, "^GDAXI"), w("index", "i:JP225", "Nikkei 225", "JP225", undefined, "^N225"),
  w("fem", "GOLD", "Arany", "XAUUSD", "XAU-USD"), w("fem", "SILVER", "Ezüst", "XAGUSD", "XAG-USD"), w("fem", "i:XPT", "Platina", "XPTUSD", "XPT-USD"), w("fem", "i:XPD", "Palládium", "XPDUSD", "XPD-USD"), w("fem", "i:XCU", "Réz", "XCUUSD", "XCU-USD"),
  w("energia", "i:CL", "Olaj, WTI", "USOIL", "WTI-USD"), w("energia", "i:BZ", "Olaj, Brent", "UKOIL", "BRENT-USD"), w("energia", "i:NG", "Földgáz", "NATGAS", "NG-USD"),
  ...([["EURUSD", "Euró / dollár"], ["GBPUSD", "Font / dollár"], ["USDJPY", "Dollár / jen"], ["USDCHF", "Dollár / frank"], ["USDCAD", "Dollár / kanadai"], ["AUDUSD", "Ausztrál / dollár"], ["NZDUSD", "Új-zélandi / dollár"], ["EURJPY", "Euró / jen"], ["GBPJPY", "Font / jen"], ["EURGBP", "Euró / font"], ["AUDJPY", "Ausztrál / jen"]] as const).map(([k, l]) => w("deviza", k, l, k, undefined, k === "EURUSD" ? "EURUSD=X" : undefined)),
  w("kripto", "BTC", "Bitcoin", "BTCUSD", "BTC-USD"), w("kripto", "ETH", "Ethereum", "ETHUSD", "ETH-USD"), ...([["SOL", "Solana"], ["XRP", "XRP"], ["BNB", "BNB"], ["DOGE", "Dogecoin"], ["ADA", "Cardano"], ["LINK", "Chainlink"], ["LTC", "Litecoin"], ["AVAX", "Avalanche"]] as const).map(([k, l]) => w("kripto", `c:${k}`, l, `${k}USD`, `${k}-USD`)),
];
