// What the public Telegram channel gets: every opening and every closing of the public account, losers too. English, dollars first.
import { fpx, eur, mkt } from "./en";
import { isTest, reason, ruleOf, type ShowTrade } from "./show";
export type PostTrade = ShowTrade & { init_stop?: number | null };
const esc = (s: string) => s.replace(/[<>&]/g, " ").trim();
/** Results are kept in dollars; perEur is the fixed rate of the account. */
const money = (usd: number, perEur: number, sign = true) => `${usd < 0 ? "−" : sign ? "+" : ""}$${Math.abs(Math.round(usd)).toLocaleString("en-US")} (${eur(usd / perEur, sign)})`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
export function held(from: string, to: string) { const m = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return [d && `${d}d`, h && `${h}h`, !d && m % 60 && `${m % 60}m`].filter(Boolean).join(" "); }
const FOOT = "<i>Virtual account. Not financial advice.</i>";
const head = (t: PostTrade) => `${mkt(t.symbol)} ${t.side === "buy" ? "long" : "short"}`;
export function openPost(t: PostTrade, perEur: number, why?: string) {
  const e = Number(t.entry), s = Number(t.init_stop ?? t.stop), g = Number(t.target), q = Number(t.qty);
  return [`${t.side === "buy" ? "🔼" : "🔽"} <b>${head(t)} opened</b>${isTest(t) ? " · test trade, small size" : ""}`, "",
    `Entry: <b>${fpx(t.symbol, e)}</b> at ${clock(t.opened_at)} Vienna`, `Stop: ${fpx(t.symbol, s)} · at risk ${money(-Math.abs(e - s) * q, perEur)}`, `Target: ${fpx(t.symbol, g)} · ${money(Math.abs(g - e) * q, perEur)}`,
    ...(ruleOf(t) ? [`Setup: ${ruleOf(t)!.name}, ${t.timeframe}`] : []), ...(why ? ["", `AI: ${esc(why)}`] : []), "", FOOT].join("\n");
}
export function closePost(t: PostTrade, perEur: number, all: PostTrade[], balanceUsd: number) {
  const done = all.filter((x) => x.closed_at), won = done.filter((x) => Number(x.pnl) > 0).length, b = balanceUsd / perEur, p = Number(t.pnl);
  return [`${p >= 0 ? "🟢" : "🔴"} <b>${head(t)} closed: ${money(p, perEur)}</b>`, "",
    `${fpx(t.symbol, Number(t.entry))} → ${t.exit == null ? "?" : fpx(t.symbol, Number(t.exit))} · held ${held(t.opened_at, t.closed_at!)}`, reason(t), "",
    `Account: ${eur(b)} (started with €100,000)`, `Closed trades: ${done.length} · won ${won}, lost ${done.length - won}`, "", FOOT].join("\n");
}
