import { kindOf, marketOpen } from "@/lib/hours";
import { MINED_NAMES } from "@/lib/mined";
import { OWN_NAMES } from "@/lib/own";
import { SCALPS } from "@/lib/scalp";

export const NAMES: Record<string, string> = { ...Object.fromEntries(SCALPS.map((s) => [s.key, s.name])), confluence: "Közös döntés", sweep_gap: "Kisöprés és rés", shift_pull: "Arany visszahúzás 5 perces váltás után", ote_gap: "Mély visszahúzás a résbe", sweep_gap_q: "Kisöprés és rés, negyedórás belépő", ote_gap_q: "Mély visszahúzás, negyedórás megerősítés", early_range: "Korai sávbelépés", rebound: "Visszapattanás pánik után", front_run: "Szint előtti belépés", push16: "Órás lendület", dovy_list: "Dovy listája, Nasdaq", noise_band: "Nasdaq zajsáv", big_candle: "Nagy gyertya, négyórás", break_three: "Órás sávkitörés, három zárással", toll_break: "Vám utáni kitörés", floor_break: "Reggeli padlótörés", floor_break60: "Reggeli padlótörés, friss padlóval", two_shift: "Két váltás, két 50 %", two_shift_early: "Két váltás, korai forduló", two_shift_half: "Két váltás, egyszerű 50 %", ema_chase: "Elszaladt ár (20/50)", donchian_early: "20 gyertyás kitörés, előbb", turtle55_early: "Teknős 55, előbb", nr7: "NR7: szűk nap utáni kitörés", supertrend: "Supertrend, csak vétel", ma_cross: "Átlagkereszt, lassú vonallal", ma_cross_calm: "Átlagkereszt, nyugodt piacon", ma_cross_wait: "Átlagkereszt, kivárással", ma_cross_4h: "Átlagkereszt, négyórás", ma_cross_4h_calm: "Átlagkereszt, négyórás, nyugodt piacon", btc_break20: "Bitcoin 20 napos kitörés", btc_break20_low: "Bitcoin kitörés az átlag alatt", trend_pause: "Arany trend, kivárással", turtle55_trend: "Teknős 55, csak trenddel", ...MINED_NAMES, ...OWN_NAMES, ...Object.fromEntries([["flag", "Zászló"], ["turtle55", "Teknős 55"], ["day_range", "Napi sávkitörés"], ["orb", "NY nyitási sáv"], ["early_range", "Korai sávbelépés"]].map(([k, n]) => [`${k}_35`, `${n}, távoli célok (3R/5R)`])), liq_cascade: "Likvidációs hullám", oi_follow: "OI-emelkedés eséskor", oi_capit: "OI-kapituláció", crowd_long: "Tömeg túl longban", ai_demo: "AI elemző", kezi: "Kézi", orderflow: "Orderflow", szerkezet: "Szerkezet-kitörés", funding: "Finanszírozási ráta", toptrader: "Nagy traderek túl longban", orb_ny: "NY nyitási sáv (QQQ)", orb_ny5: "NY nyitási sáv, 5p (QQQ)" };
const MKT: Record<string, string> = { GOLD: "Arany", SILVER: "Ezüst", EURUSD: "EUR/USD", BTC: "Bitcoin", ETH: "Ethereum", BNB: "BNB", XRP: "XRP", LTC: "Litecoin", ADA: "Cardano", SOL: "Solana", NVDA: "Nvidia", V: "Visa", ANT: "Anthropic", QQQ: "Nasdaq-100", GLD: "Arany (GLD)", SLV: "Ezüst (SLV)" };
export const mkt = (s: string) => MKT[s] ?? s.replace(/^(...)(...)$/, "$1/$2");

// fixed decimals per market, so a column never mixes 1,4407 with 1,439
const DIG: Record<string, number> = { BTC: 0, ETH: 2, BNB: 2, XRP: 4, LTC: 2, ADA: 5, SOL: 2, GOLD: 1, SILVER: 2, NVDA: 2, V: 2, ANT: 2, QQQ: 2, GLD: 2, SLV: 2 };
export const dig = (s: string) => DIG[s] ?? (s.includes("JPY") ? 3 : s === "USDMXN" ? 4 : 5);
export const n2 = (x: number, d = 2) => x.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" } as Intl.NumberFormatOptions);
export const fpx = (s: string, v: number) => n2(v, dig(s));
export const sgn = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "");
export const money = (x: number, cur: string, d?: number) => `${sgn(x)}${n2(Math.abs(x), d ?? (Math.abs(x) >= 1000 ? 0 : 2))} ${cur}`;
export const rTxt = (x: number, d = 2) => `${sgn(x)}${n2(Math.abs(x), d)}R`;
export const when = (iso: string) => new Date(iso).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** Live result of an open trade: the browser's price when there is one, otherwise the server's last mark (shares, forex). */
export function liveOf(r: { account?: string; symbol: string; side: string; entry: number; stop?: number; init_stop?: number | null; qty: number; remaining?: number | null; realized?: number | null; mark?: number | null; upnl?: number | null; upnl_r?: number | null }, px: Record<string, number>) {
  const p = r.account === "alpaca" && !(kindOf(r.symbol) === "stock" && marketOpen(r.symbol, Date.now() / 1000)) ? 0 : px[r.symbol];   // Alpaca rows: live price in the session, else the broker's own price and P/L
  if (!p) return { px: r.mark != null ? Number(r.mark) : null, pnl: Number(r.upnl ?? 0), r: Number(r.upnl_r ?? 0) };
  const side = r.side === "buy" ? 1 : -1, risk = Math.abs(Number(r.entry) - Number(r.init_stop ?? r.stop ?? r.entry)) || 1, rem = r.remaining == null ? 1 : Number(r.remaining);
  const pnl = Number(r.realized ?? 0) + side * (p - Number(r.entry)) * Number(r.qty) * rem;
  return { px: p, pnl, r: Number(r.qty) ? pnl / (risk * Number(r.qty)) : 0 };
}
