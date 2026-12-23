"use client";
// The window that comes up over the chart on the stream when something happens on the account: a trade opened or closed, a signal skipped, big news close.
import { eur, fpx, mkt } from "@/lib/elo/en";
import { isTest, openPnl, reason, ruleOf, type ShowData, type ShowTrade } from "@/lib/elo/show";
import type { News } from "@/lib/elo/events";

export type Pop = { id: string; symbol: string; tf?: string; tone: 1 | -1 | 0; head: string; title: string; big?: string; rows?: [string, string, string, number][]; text: string; test?: boolean };
const dir = (t: ShowTrade) => (t.side === "buy" ? "long" : "short");
export const popOpen = (t: ShowTrade, fx: number, test = false): Pop => ({ id: `o${t.id}`, symbol: t.symbol, tf: t.timeframe, tone: t.side === "buy" ? 1 : -1, head: isTest(t) ? "New test trade" : "New trade", title: `${mkt(t.symbol)} ${dir(t)}`, rows: [["Entry", fpx(t.symbol, t.entry), "", 0], ["Take profit", fpx(t.symbol, t.target), eur(openPnl(t, t.target, fx), true), 1], ["Stop loss", fpx(t.symbol, t.stop), eur(openPnl(t, t.stop, fx), true), -1]], text: `${ruleOf(t)?.name ?? ""}${isTest(t) ? ". An unproven rule, traded at a quarter of the usual size." : ""}`, test });
export const popClose = (t: ShowTrade, test = false): Pop => { const w = String(t.exit_reason ?? ""); return { id: `c${t.id}`, symbol: t.symbol, tf: t.timeframe, tone: Number(t.pnl) > 0 ? 1 : -1, head: w.startsWith("cél") ? "Take profit hit" : w.startsWith("stop") ? "Stop loss hit" : "Trade closed", title: `${mkt(t.symbol)} ${dir(t)}`, big: eur(Number(t.pnl), true), text: reason(t), test }; };
/** What is new since the last look; `seen` remembers it. The first look only takes stock. */
export function popsOf(d: ShowData, seen: Set<string>, first: boolean): Pop[] {
  const out: Pop[] = [], add = (p: Pop) => { if (seen.has(p.id)) return; seen.add(p.id); if (!first) out.push(p); };
  for (const t of d.trades) { add(popOpen(t, d.fx)); if (t.closed_at) add(popClose(t)); }
  for (const n of d.notes) if (n.kind === "döntés" && n.symbol && Number(n.weight) === 0) add({ id: `n${n.id}`, symbol: n.symbol, tone: 0, head: "AI trader decision", title: n.title, text: n.body });
  return out.filter((p) => !(p.id[0] === "o" && out.some((q) => q.id === `c${p.id.slice(1)}`)));
}
export const popNews = (n: News, symbol: string): Pop => ({ id: `e${n.key}`, symbol, tone: 0, head: "High-impact news in 5 minutes", title: n.name, text: "Expect fast moves and wider spreads around the release." });

export function Alert({ p }: { p: Pop }) {
  return <div className="pop" role="status" data-tone={p.tone} key={p.id}><div><h2>{p.head}{p.test && <span>Example, not a real trade</span>}</h2><p className="pop-t">{p.title}{p.big && <strong className={p.tone > 0 ? "up" : "dn"}>{p.big}</strong>}</p>
    {p.rows && <dl>{p.rows.map(([a, b, c, s]) => <div key={a}><dt>{a}</dt><dd>{b}</dd><dd className={s > 0 ? "up" : "dn"}>{c}</dd></div>)}</dl>}{p.text && <p className="pop-x">{p.text}</p>}</div></div>;
}
