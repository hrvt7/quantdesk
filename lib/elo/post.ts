// What the public Telegram channel gets: every opening and every closing of the public account, losers too. English, dollars, short.
// The words "paper account" stay in every post (Dec 23): posts get forwarded, and dollar results without them would read as real money.
import { CODE, fpx } from "./en";
import { isTest, reason, ruleOf, type ShowTrade } from "./show";
export type PostTrade = ShowTrade & { init_stop?: number | null };
const esc = (s: string) => s.replace(/[<>&]/g, " ").trim();
const usd = (x: number) => `${x < 0 ? "−" : "+"}$${Math.abs(Math.round(x)).toLocaleString("en-US")}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
export function held(from: string, to: string) { const m = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return [d && `${d}d`, h && `${h}h`, !d && m % 60 && `${m % 60}m`].filter(Boolean).join(" "); }
const head = (t: PostTrade) => `${CODE[t.symbol] ?? t.symbol} ${t.side === "buy" ? "LONG" : "SHORT"}`;
/** Rows in equal columns: name, price, money. */
function table(rows: [string, string, string?][]) { const a = Math.max(...rows.map((r) => r[0].length)) + 2, b = Math.max(...rows.map((r) => r[1].length)), c = Math.max(...rows.map((r) => r[2]?.length ?? 0)); return `<pre>${rows.map((r) => `${r[0].padEnd(a)}${r[1].padStart(b)}${r[2] ? `   ${r[2].padStart(c)}` : ""}`).join("\n")}</pre>`; }
export function openPost(t: PostTrade, why?: string) {
  const e = Number(t.entry), s = Number(t.init_stop ?? t.stop), g = Number(t.target), q = Number(t.qty), risk = Math.abs(e - s);
  return [`${t.side === "buy" ? "📈" : "📉"} <b>${head(t)}</b>`, table([["Entry", fpx(t.symbol, e)], ["Stop", fpx(t.symbol, s), usd(-risk * q)], ["Target", fpx(t.symbol, g), usd(Math.abs(g - e) * q)]]),
    [ruleOf(t)?.name, t.timeframe, `${clock(t.opened_at)} Vienna`].filter(Boolean).join(" · "), ...(why ? [`<blockquote>${esc(why)}</blockquote>`] : []), `<i>Paper account${isTest(t) ? ", test size" : ""}</i>`].join("\n");
}
export function closePost(t: PostTrade, all: PostTrade[], startUsd: number, balanceUsd: number) {
  const done = all.filter((x) => x.closed_at), won = done.filter((x) => Number(x.pnl) > 0).length, p = Number(t.pnl), ch = (balanceUsd / startUsd - 1) * 100;
  return [`${p >= 0 ? "✅" : "❌"} <b>${head(t)}  ${usd(p)}</b>`, table([["Entry", fpx(t.symbol, Number(t.entry))], ["Exit", t.exit == null ? "?" : fpx(t.symbol, Number(t.exit))], ["Held", held(t.opened_at, t.closed_at!)]]),
    reason(t), "", `<b>${won} won, ${done.length - won} lost</b> · account ${ch < 0 ? "−" : "+"}${Math.abs(ch).toFixed(2)}%`, "<i>Paper account</i>"].join("\n");
}
