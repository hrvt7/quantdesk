// Rebound after a panic (Dec 25, 2026, Ádám): ten large coins, a virtual 1000 $ portfolio, 100 $ per coin. Measurement only, no real orders.
// A coin that has lost 15 % or more in 24 hours (closed hourly bars) is bought in the next hour and sold 24 hours later. No stop. One trade per coin in 14 days.
// Test: research/2026-12-25/why. The live run also shows what the test could not: the price a 100 $ order really gets from the order book in a panic.
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadBars, type Bar } from "./market";

export const REB = { drop: 0.15, hold: 24 * 3600, wait: 336 * 3600, usd: 100, start: 1000, fee: 0.001, testTrade: 3.75 };
export const REB_COINS = [["ETH", "Ethereum"], ["SOL", "Solana"], ["XRP", "XRP"], ["DOGE", "Dogecoin"], ["ADA", "Cardano"], ["DOT", "Polkadot"], ["XLM", "Stellar"], ["LINK", "Chainlink"], ["LTC", "Litecoin"], ["AVAX", "Avalanche"]] as const;
export const coinName = (s: string) => REB_COINS.find((c) => c[0] === s)?.[1] ?? s;
export type Reb = { id: string; symbol: string; signal_at: string; drop_pct: number; ref: number; usd: number; qty: number; entry: number; entry_at: string; fee: number; low: number | null; mark: number | null; exit_ref: number | null; exit: number | null; exit_at: string | null; pnl: number | null; status: string };

/** The fall over the last 24 hours at the hour that has just closed, or null if a bar is missing. */
export function fall(b: Bar[], hour: number): number | null {
  const now = b.find((x) => x.time === hour - 3600), old = b.find((x) => x.time === hour - 25 * 3600);
  return now && old && old.close > 0 ? now.close / old.close - 1 : null;
}
/** Average price a market order gets from the order book: spend `usd` on the asks, or sell `qty` into the bids. Null if the book is too thin. */
export function fill(levels: [number, number][], want: { usd?: number; qty?: number }): { price: number; qty: number } | null {
  let usd = 0, qty = 0;
  for (const [p, q] of levels) {
    const take = want.usd != null ? Math.min(q, (want.usd - usd) / p) : Math.min(q, want.qty! - qty);
    usd += take * p; qty += take;
    if (want.usd != null ? usd >= want.usd - 1e-9 : qty >= want.qty! * (1 - 1e-9)) return { price: usd / qty, qty };
  }
  return null;
}
const book = async (s: string) => {
  const r = await fetch(`https://data-api.binance.vision/api/v3/depth?symbol=${s}USDT&limit=100`, { cache: "no-store" }); if (!r.ok) throw new Error(`depth ${r.status}`);
  const j = (await r.json()) as { bids: [string, string][]; asks: [string, string][] }, f = (x: [string, string][]) => x.map(([p, q]) => [+p, +q] as [number, number]);
  return { bids: f(j.bids), asks: f(j.asks) };
};
const usd = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(2).replace(".", ",")} $`, px = (x: number) => String(+x.toPrecision(6)).replace(".", ",");
const NOTE = "Próbaportfólió, virtuális pénz.";

/** Every minute: closes what is 24 hours old, marks the rest, and in the first five minutes of an hour looks for new falls. */
export async function runRebound(sb: SupabaseClient, token: string, say: (t: string) => Promise<unknown>, nowS = Math.floor(Date.now() / 1000)) {
  const { data, error } = await sb.from("rebound_trades").select("*").order("signal_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Reb[], was = rows.filter((r) => r.status === "nyitott").length; let opened = 0, closed = 0;
  await Promise.all(rows.filter((r) => r.status === "nyitott").map(async (r) => {
    const b = await book(r.symbol).catch(() => null); if (!b?.bids.length) return;
    if (nowS < Date.parse(r.signal_at) / 1000 + REB.hold) { await sb.rpc("rebound_mark", { token, r: { id: r.id, mark: b.bids[0][0] } }); return; }
    const f = fill(b.bids, { qty: Number(r.qty) }); if (!f) return;
    const fee = f.price * f.qty * REB.fee, { data: done } = await sb.rpc("rebound_mark", { token, r: { id: r.id, exit: f.price, exit_ref: b.bids[0][0], fee } });
    if (!done) return; closed++;
    const pnl = Number(r.qty) * (f.price - Number(r.entry)) - Number(r.fee) - fee;
    await say(`${pnl >= 0 ? "✅" : "🔻"} <b>Visszapattanás · ${coinName(r.symbol)} eladva: ${usd(pnl)}</b>\nVétel ${px(Number(r.entry))} $, eladás ${px(f.price)} $, 24 óra után.\n${NOTE}`).catch(() => false);
  }));
  const hour = Math.floor(nowS / 3600) * 3600;
  if (nowS - hour < 300) await Promise.all(REB_COINS.map(async ([s, name]) => {
    const last = rows.find((r) => r.symbol === s); if (last && hour - Date.parse(last.signal_at) / 1000 < REB.wait) return;
    const d = fall(await loadBars(`${s}USDT`, "1h", 27).catch(() => []), hour); if (d === null || d > -REB.drop) return;
    const b = await book(s).catch(() => null), f = b && fill(b.asks, { usd: REB.usd }); if (!b || !f) return;
    const { data: isNew } = await sb.rpc("rebound_open", { token, r: { id: `RB-${s}-${hour}`, symbol: s, signal_at: new Date(hour * 1000).toISOString(), drop_pct: +(100 * d).toFixed(2), ref: b.asks[0][0], usd: REB.usd, qty: f.qty, entry: f.price, fee: REB.usd * REB.fee } });
    if (!isNew) return; opened++;
    await say(`🟢 <b>Visszapattanás · ${name} VÉTEL</b>\n24 óra alatt ${(100 * d).toFixed(1).replace(".", ",").replace("-", "−")}%-ot esett.\n100 $ értékben, ${px(f.price)} $ áron, eladás 24 óra múlva, stop nincs.\n${NOTE}`).catch(() => false);
  }));
  return { opened, closed, open: was + opened - closed };
}
