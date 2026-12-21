// Weekly stock scanner. Backtest (107 large US stocks/ETFs, 2016–2026, weekly, long, stop under the signal week's low,
// target 2R, max 13 weeks): weekly hammer +0.18R/trade (79 of 107 stocks positive, every period positive),
// weekly bullish RSI divergence +0.21R (weaker in bear years); "every week long" baseline +0.05R.
// Hammer on a trendline or at the value-area low added nothing over a plain hammer.
import type { SupabaseClient } from "@supabase/supabase-js";
import { UNIVERSE } from "./universe";

type W = { t: number; o: number; h: number; l: number; c: number; v: number };
const hammer = (w: W) => {
  const rng = w.h - w.l, body = Math.abs(w.c - w.o);
  if (rng <= 0) return false;
  const lw = Math.min(w.o, w.c) - w.l, uw = w.h - Math.max(w.o, w.c);
  return lw >= 2 * Math.max(body, rng * 0.05) && uw <= 0.35 * rng && w.c - w.l >= 0.6 * rng;
};
const atr = (W: W[], i: number, n = 14) => { let s = 0; for (let k = i - n + 1; k <= i; k++) s += Math.max(W[k].h, W[k - 1].c) - Math.min(W[k].l, W[k - 1].c); return s / n; };
function rsi(W: W[], n = 14) {
  const r: (number | null)[] = W.map(() => null); let g = 0, l = 0;
  for (let i = 1; i < W.length; i++) {
    const ch = W[i].c - W[i - 1].c, up = Math.max(ch, 0), dn = Math.max(-ch, 0);
    if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
    if (i >= n) r[i] = l > 0 ? 100 - 100 / (1 + g / l) : 100;
  }
  return r;
}
const isPivLow = (W: W[], j: number, k: number) => j - k >= 0 && j + k < W.length && W.slice(j - k, j + k + 1).every((x) => W[j].l <= x.l);

export type WSig = { id: string; s: string; k: "w_hammer" | "w_rsidiv"; w: number; e: number; st: number; tg: number; note: string; q: number };
export function weeklySignals(sym: string, W: W[]): WSig[] {
  const i = W.length - 1; if (i < 30) return [];
  const A = atr(W, i), w = W[i], out: WSig[] = [];
  // q: signal strength for ranking (hammer: lower-wick share of the range; divergence: 1 + RSI gain/50)
  const mk = (k: WSig["k"], stop: number, note: string, q: number) => {
    const risk = w.c - stop; if (risk <= 0 || risk > 3 * A) return;
    out.push({ id: `${k}-${sym}-${w.t}`, s: sym, k, w: w.t, e: w.c, st: stop, tg: w.c + 2 * risk, note, q });
  };
  if (hammer(w)) mk("w_hammer", w.l - 0.1 * A, "heti kalapács", (Math.min(w.o, w.c) - w.l) / (w.h - w.l));
  const R = rsi(W), b = i - 2;
  if (isPivLow(W, b, 2) && R[b] != null) {
    for (let a = b - 8; a >= Math.max(2, b - 52); a--) {
      if (!isPivLow(W, a, 2) || R[a] == null) continue;
      if (W[b].l < W[a].l && R[b]! > R[a]! + 3 && R[a]! < 40) { mk("w_rsidiv", W[b].l - 0.1 * A, `bullish RSI divergencia (RSI ${R[a]!.toFixed(0)}→${R[b]!.toFixed(0)}, ár ${W[a].l.toFixed(2)}→${W[b].l.toFixed(2)})`, 1 + (R[b]! - R[a]!) / 50); break; }
    }
  }
  return out;
}

// weekly bars from stock_daily, only fully finished weeks (week start + 5 days must be in the past)
export async function loadWeekly(sb: SupabaseClient, weeks = 110): Promise<Record<string, W[]>> {
  const { data, error } = await sb.rpc("stock_weekly", { weeks });
  if (error) throw new Error(error.message);
  const now = Date.now() / 1000, out: Record<string, W[]> = {};
  for (const [s, rows] of Object.entries((data ?? {}) as Record<string, number[][]>))
    out[s] = rows.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v })).filter((w) => w.t + 5 * 86400 <= now - 3600);
  return out;
}

export async function scanWeekly(sb: SupabaseClient, token: string) {
  const all = await loadWeekly(sb), sigs: WSig[] = [];
  for (const s of UNIVERSE) if (all[s]) sigs.push(...weeklySignals(s, all[s]));
  if (sigs.length) await sb.rpc("stock_signal_write", { token, rows: sigs.map(({ q: _q, ...x }) => x) });
  return { sigs, n: UNIVERSE.filter((s) => all[s]?.length).length };
}

// Alpaca daily bars (SIP, adjusted) for a few symbols since `from`, written to stock_daily
export async function refreshStocks(sb: SupabaseClient, token: string, syms: string[], from: string) {
  const key = process.env.ALPACA_API_KEY_ID ?? "", secret = process.env.ALPACA_API_SECRET_KEY ?? "";
  const rows: { s: string; t: number; o: number; h: number; l: number; c: number; v: number }[] = [];
  await Promise.all(syms.map(async (s) => {
    const q = new URLSearchParams({ timeframe: "1Day", start: from, limit: "10000", feed: "sip", adjustment: "all", sort: "asc" });
    const r = await fetch(`https://data.alpaca.markets/v2/stocks/${encodeURIComponent(s)}/bars?${q}`, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
    if (!r.ok) return;
    const j = (await r.json()) as { bars: { t: string; o: number; h: number; l: number; c: number; v: number }[] | null };
    for (const b of j.bars ?? []) rows.push({ s, t: Math.floor(Date.parse(b.t) / 1000), o: b.o, h: b.h, l: b.l, c: b.c, v: b.v });
  }));
  if (rows.length) await sb.rpc("stock_write", { token, rows });
  return rows.length;
}

// forward result of open weekly signals: entry next week's open, stop/target/13-week limit on weekly bars (stop first if both)
export async function settleWeekly(sb: SupabaseClient, all: Record<string, W[]>) {
  const { data } = await sb.from("stock_signals").select("*").is("result_r", null);
  const done: { id: string; r: number; w: number }[] = [];
  for (const x of (data ?? []) as { id: string; symbol: string; week: number; stop: number; target: number }[]) {
    const W = all[x.symbol]; if (!W) continue;
    const i = W.findIndex((w) => w.t === x.week); if (i < 0 || i + 1 >= W.length) continue;
    const e = W[i + 1].o, risk = e - x.stop; if (risk <= 0) { done.push({ id: x.id, r: 0, w: W[i + 1].t }); continue; }
    const tg = e + 2 * risk;
    for (let j = i + 1; j < W.length; j++) {
      const w = W[j];
      if (w.l <= x.stop) { done.push({ id: x.id, r: (Math.min(x.stop, w.o) - e) / risk, w: w.t }); break; }
      if (w.h >= tg) { done.push({ id: x.id, r: (Math.max(tg, w.o) - e) / risk, w: w.t }); break; }
      if (j - i >= 13) { done.push({ id: x.id, r: (w.c - e) / risk, w: w.t }); break; }
    }
  }
  return done;
}

// latest trade price per symbol (Alpaca snapshots); empty on failure
export async function lastPrices(syms: string[]): Promise<Record<string, number>> {
  if (!syms.length) return {};
  const key = process.env.ALPACA_API_KEY_ID ?? "", secret = process.env.ALPACA_API_SECRET_KEY ?? "";
  try {
    const r = await fetch(`https://data.alpaca.markets/v2/stocks/snapshots?symbols=${syms.map(encodeURIComponent).join(",")}&feed=iex`, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
    if (!r.ok) return {};
    const j = (await r.json()) as Record<string, { latestTrade?: { p: number } }>;
    return Object.fromEntries(Object.entries(j).filter(([, v]) => v?.latestTrade?.p).map(([k, v]) => [k, v.latestTrade!.p]));
  } catch { return {}; }
}
