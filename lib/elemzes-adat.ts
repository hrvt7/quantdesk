import { marketOpen } from "./hours";
// Where the numbers of a live reading come from. Server only: the public market-data pages of OKX and Binance, no key, no account.
// Metals and crypto are read on the OKX perpetual (it publishes who hits the market and the open interest); the euro has prices alone.
import type { Bar } from "./market";
import { analyse, type Book, type Flow, type Input, type Note, type Rel } from "./elemzes";

const O = "https://www.okx.com/api/v5", B = "https://data-api.binance.vision/api/v3";
type Mkt = { okx?: string; ct?: number; deep?: boolean; spot?: string; rel: [key: string, up: string, dn: string, of?: string][]; week?: boolean };
/** ct: one contract in units of the metal or coin (OKX instrument list, checked Dec 29). spot: the feed the journal draws, when it is not the perpetual itself. week: closed at the weekend. */
export const MARKETS: Record<string, Mkt> = {
  GOLD: { okx: "XAU-USDT-SWAP", ct: 0.001, week: true, rel: [["SILVER", "Az ezüst is emelkedik", "Az ezüst is esik"], ["EURUSD", "A dollár gyengül", "A dollár erősödik", "az euró"]] },
  SILVER: { okx: "XAG-USDT-SWAP", ct: 0.01, week: true, rel: [["GOLD", "Az arany is emelkedik", "Az arany is esik"], ["EURUSD", "A dollár gyengül", "A dollár erősödik", "az euró"]] },
  BTC: { okx: "BTC-USDT-SWAP", ct: 0.01, deep: true, spot: "BTCUSDT", rel: [["ETH", "Az Ethereum is emelkedik", "Az Ethereum is esik"]] },
  ETH: { okx: "ETH-USDT-SWAP", ct: 0.1, deep: true, spot: "ETHUSDT", rel: [["BTC", "A Bitcoin is emelkedik", "A Bitcoin is esik"]] },
  EURUSD: { spot: "EURUSDT", week: true, rel: [] },
};
const get = async (u: string) => { const r = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(`${new URL(u).pathname} ${r.status}`); return r.json(); };
const okx = async <T,>(path: string): Promise<T[]> => { const j = await get(`${O}/${path}`); if (j.code !== "0") throw new Error(`${path.split("?")[0]} ${j.msg}`); return j.data as T[]; };
const soft = <T,>(p: Promise<T>): Promise<T | undefined> => p.catch(() => undefined);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Friday 23:00 to Monday 00:00 in Vienna: metals and currencies stand still, what trades then says nothing. */
export function weekend(now: number): boolean { const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now)), d = p.find((x) => x.type === "weekday")!.value, h = +p.find((x) => x.type === "hour")!.value; return d === "Sat" || d === "Sun" || (d === "Fri" && h >= 23); }

type Raw = { bars: Bar[]; flow?: Flow[]; oi?: { t: number; v: number }[]; book?: Book; crowd?: { all: number; top: number }; liq?: { t: number; long: boolean; usd: number }[]; shift: number };
async function read(k: string): Promise<Raw> {
  const m = MARKETS[k];
  if (!m.okx) { const r = (await get(`${B}/klines?symbol=${m.spot}&interval=5m&limit=300`)) as unknown[][]; return { bars: r.map((x) => ({ time: Math.floor(Number(x[0]) / 1000), open: +(x[1] as string), high: +(x[2] as string), low: +(x[3] as string), close: +(x[4] as string), volume: +(x[5] as string) })), shift: 0 }; }
  const i = m.okx, fam = i.replace("-SWAP", "");
  const [c, fl, oi, all, top, bk, lq, sp] = await Promise.all([
    okx<string[]>(`market/candles?instId=${i}&bar=5m&limit=300`),
    soft(okx<string[]>(`rubik/stat/taker-volume-contract?instId=${i}&period=5m&unit=1&limit=100`)),   // [time, sell, buy] in contracts: checked against the trade tape
    soft(okx<string[]>(`rubik/stat/contracts/open-interest-history?instId=${i}&period=5m&limit=30`)),
    soft(okx<string[]>(`rubik/stat/contracts/long-short-account-ratio-contract?instId=${i}&period=5m&limit=1`)),
    soft(okx<string[]>(`rubik/stat/contracts/long-short-position-ratio-contract-top-trader?instId=${i}&period=5m&limit=1`)),
    soft(okx<{ bids: string[][]; asks: string[][] }>(m.deep ? `market/books-full?instId=${i}&sz=5000` : `market/books?instId=${i}&sz=400`)),
    soft(okx<{ details: { ts: string; posSide: string; sz: string; bkPx: string }[] }>(`public/liquidation-orders?instType=SWAP&instFamily=${fam}&state=filled&limit=100`)),
    m.spot ? soft(get(`${B}/ticker/price?symbol=${m.spot}`) as Promise<{ price: string }>) : undefined,
  ]);
  const bars = c.map((x) => ({ time: Math.floor(+x[0] / 1000), open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +x[5] })).reverse(), px = bars[bars.length - 1].close, side = (l: string[][]) => l.map((x) => [+x[0], +x[1]] as [number, number]);
  return {
    bars, shift: sp && +sp.price > 0 ? +sp.price - px : 0,
    flow: fl?.map((x) => ({ t: Math.floor(+x[0] / 1000), sell: +x[1], buy: +x[2] })), oi: oi?.map((x) => ({ t: Math.floor(+x[0] / 1000), v: +x[1] })),
    crowd: all?.[0] && top?.[0] ? { all: +all[0][1], top: +top[0][1] } : undefined, book: bk?.[0] ? { bids: side(bk[0].bids), asks: side(bk[0].asks) } : undefined,
    liq: lq?.flatMap((z) => z.details.map((d) => ({ t: Math.floor(+d.ts / 1000), long: d.posSide === "long", usd: +d.sz * (m.ct ?? 1) * +d.bkPx }))),
  };
}
/** Half an hour of a related market against its own usual half hour. */
function half(b: Bar[], now: number): { ch: number; z: number } | null {
  const d = b.filter((x) => x.time + 300 <= now / 1000), c = d.map((x) => x.close); if (c.length < 60 || now / 1000 - d[d.length - 1].time > 900) return null;
  const all = c.slice(6).map((v, i) => Math.abs(v / c[i] - 1)).sort((a, z) => a - z), usual = all[all.length >> 1], ch = c[c.length - 1] / c[c.length - 7] - 1; return usual > 0 ? { ch: ch * 100, z: ch / usual } : null;
}
/** Every market's reading at once. One market failing leaves the others standing. */
export async function readAll(now: number, keys: string[] = Object.keys(MARKETS)): Promise<{ notes: Note[]; failed: Record<string, string> }> {
  const raw: Record<string, Raw> = {}, failed: Record<string, string> = {}, shut = weekend(now);
  for (const [n, k] of keys.entries()) { if (n && MARKETS[k].okx) await wait(450); try { raw[k] = await read(k); } catch (e) { failed[k] = e instanceof Error ? e.message : String(e); } }   // the statistics pages allow five questions in two seconds
  const notes = Object.entries(raw).map(([k, r]) => {
    const m = MARKETS[k], off = !!m.week && (shut || !marketOpen(k, now / 1000)), /* holidays too, not only weekends */ rel: Rel[] = [];
    for (const [key, up, dn, of] of m.rel) { const o = raw[key]; if (!o || (MARKETS[key].week && shut)) continue; const h = half(o.bars, now); if (h) rel.push({ key, up, dn, of, ...h }); }
    const x: Input = { k, now, bars: r.bars, flow: r.flow, oi: r.oi, book: r.book, crowd: r.crowd, liq: r.liq, rel, shift: r.shift, shut: off };
    return analyse(x);
  });
  return { notes, failed };
}
