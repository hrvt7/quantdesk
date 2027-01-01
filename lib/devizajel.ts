// Signals on the other main currency pairs (Jan 1, Ádám saw the lab's open currency trades: "ezekről miért nem jött Telegram-értesítés?").
// Before adding them the long test was read pair by pair (Yahoo 1h, 2024-03 → 2026-12, lib/btref.ts): no rule is proven on any pair (t >= 2: none),
// and the average of all cells is negative on every pair (−6 … −11 € per 100 € risked). So only the cells that made at least +5 € on at least
// 100 trades are announced: 11 cells on 7 pairs, none on GBP/USD and EUR/JPY. Short text: entry, stop, target, the test's numbers. Never more than half risk.
import { BT_REF } from "./btref";
import { COST_MAX, costShare } from "./costs";
import { TF } from "./coach";
import { jelName, twin } from "./jelzes";

export const FX_TOLD: [string, string, number][] = [["GBPUSD", "GBP/USD", 5], ["USDJPY", "USD/JPY", 3], ["AUDUSD", "AUD/USD", 5], ["USDCAD", "USD/CAD", 5], ["USDCHF", "USD/CHF", 5], ["NZDUSD", "NZD/USD", 5], ["EURJPY", "EUR/JPY", 3], ["GBPJPY", "GBP/JPY", 3]];
export const FX_MIN_R = 0.05, FX_MIN_N = 100;
/** Announced on these pairs: at least +5 € per 100 € risked on at least 100 trades of the long test on that very pair and timeframe. */
export const fxTold = (rule: string, m: string, tf: string) => { const c = BT_REF[`${rule}|${m}|${tf}`]; return !twin(rule) && FX_TOLD.some(([k]) => k === m) && !!c && c[0] >= FX_MIN_N && c[1] >= FX_MIN_R; };
export type FxTrade = { id: string; symbol: string; strategy: string; timeframe: string; side: string; entry: number | string; stop: number | string; init_stop: number | string | null; target: number | string | null; r?: number | string | null; opened_at: string; closed_at?: string | null; exit_reason?: string | null };
const HM = (ms: number) => new Date(ms).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const meta = (m: string) => FX_TOLD.find(([k]) => k === m)!, px = (m: string, x: number | string) => Number(x).toLocaleString("hu-HU", { minimumFractionDigits: meta(m)[2], maximumFractionDigits: meta(m)[2] });
const eur = (r: number) => `${r < 0 ? "−" : "+"}${Math.round(Math.abs(r) * 100)} €`;
/** May this trade be announced: a cell that passed, and costs that take no more than the usual share of the risk. */
export const fxWorth = (t: FxTrade) => fxTold(t.strategy, t.symbol, t.timeframe) && costShare(t.symbol, Number(t.entry), Number(t.init_stop ?? t.stop)) <= COST_MAX;
export function fxOpenText(t: FxTrade, luck = ""): string {
  const [n, r] = BT_REF[`${t.strategy}|${t.symbol}|${t.timeframe}`], sell = t.side === "sell";
  return `<b>Coach · ${meta(t.symbol)[1]} ${sell ? "ELADÁS" : "VÉTEL"}</b> · ${HM(Date.parse(t.opened_at))}\n${jelName(t.strategy)} (${TF[t.timeframe] ?? t.timeframe})\nBelépő ${px(t.symbol, t.entry)} · stop ${px(t.symbol, t.init_stop ?? t.stop)}${t.target != null ? ` · cél ${px(t.symbol, t.target)}` : ""}\n<b>Legfeljebb fél kockázattal</b>\nHosszú teszt ezen a páron: ${n} kötés, átlag ${eur(r)} 100 € kockázatra. Nem bizonyított.${luck ? `\n${luck}` : ""}\n\nTerv, te döntesz. Nem befektetési tanács.`;
}
export function fxCloseText(t: FxTrade): string {
  const r = Number(t.r), why = t.exit_reason === "stop" ? "Stop." : t.exit_reason === "cél" ? "Cél." : t.exit_reason ? `${t.exit_reason[0].toUpperCase()}${t.exit_reason.slice(1)}.` : "Lezárult.";
  return `<b>${r > 0 ? "✅" : "❌"} ${meta(t.symbol)[1]}, lezárult: ${jelName(t.strategy)}, ${t.side === "sell" ? "eladás" : "vétel"}</b>\n${why} 100 € kockázatra, költséggel együtt ${eur(r)} lett volna.\n\nTerv, te döntesz. Nem befektetési tanács.`;
}
/** What to send now: openings of the last twenty minutes and endings of the last hour, so nothing stale goes out after a pause. */
export function fxDue(rows: FxTrade[], now: number, luck: (t: FxTrade) => string = () => ""): { id: string; kind: "signal" | "end"; text: string; side: 1 | -1 }[] {
  const out: { id: string; kind: "signal" | "end"; text: string; side: 1 | -1 }[] = [];
  for (const t of rows) { if (!fxWorth(t)) continue; const side = t.side === "sell" ? -1 : 1;
    if (!t.closed_at && now - Date.parse(t.opened_at) < 20 * 60e3) out.push({ id: `${t.symbol}~fx-o-${t.id}`, kind: "signal", text: fxOpenText(t, luck(t)), side });
    if (t.closed_at && t.r != null && now - Date.parse(t.closed_at) < 60 * 60e3 && now - Date.parse(t.opened_at) < 30 * 86400e3) out.push({ id: `${t.symbol}~fx-c-${t.id}`, kind: "end", text: fxCloseText(t), side }); }
  return out;
}
