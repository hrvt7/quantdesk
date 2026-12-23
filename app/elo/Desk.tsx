"use client";
import { useState } from "react";
import { eur, fpx, mkt } from "@/lib/elo/en";
import { SHOW_RULES, openPnl, reason, ruleOf, stat, type ShowData, type ShowTrade } from "@/lib/elo/show";

const num = (x: number, d = 2) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(d)}`;
const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Europe/Vienna", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const live = (t: ShowTrade, d: ShowData, px: number | null, market: string) => (t.symbol === market && px != null ? openPnl(t, px, d.fx) : Number(t.upnl ?? 0));
const rate = (n: number, wins: number) => (n ? `${Math.round((wins / n) * 100)}% win rate, ${n} trade${n > 1 ? "s" : ""}` : "no closed trades yet");

/** Where the price stands between the stop and the target. */
function Track({ t, px }: { t: ShowTrade; px: number }) {
  const w = (x: number) => Math.max(0, Math.min(100, ((x - t.stop) / (t.target - t.stop)) * 100)), a = w(t.entry), b = w(px);
  return <span className="ds-tr" aria-hidden="true"><i data-up={b >= a} style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }} /><u style={{ left: `${a}%` }} /><s style={{ left: `${b}%` }} /></span>;
}
function Open({ t, d, px, market }: { t: ShowTrade; d: ShowData; px: number | null; market: string }) {
  const p = live(t, d, px, market), at = t.symbol === market && px != null ? px : t.entry + ((t.side === "buy" ? 1 : -1) * p * d.fx) / t.qty;
  return <div className="ds-op"><b>{mkt(t.symbol)}, {t.side === "buy" ? "Long" : "Short"}</b><strong className={p >= 0 ? "up" : "dn"}>{eur(p, true)}</strong><span>{ruleOf(t)?.name}, entry {fpx(t.symbol, t.entry)}</span><Track t={t} px={at} /><small><em>SL {fpx(t.symbol, t.stop)}</em><em>TP {fpx(t.symbol, t.target)}</em></small></div>;
}
const Closed = ({ t }: { t: ShowTrade }) => <li className="ds-cl"><b>{mkt(t.symbol)}, {t.side === "buy" ? "Long" : "Short"}</b><strong className={Number(t.pnl) > 0 ? "up" : "dn"}>{eur(Number(t.pnl), true)}</strong><span>{ruleOf(t)?.name}, {when(t.closed_at!)}</span><p>{reason(t)}</p></li>;

export function Account({ d, px, market, go }: { d: ShowData | null; px: number | null; market: string; go: (k: string) => void }) {
  if (!d) return <div className="ds"><p className="el-empty">Account data is unavailable right now.</p></div>;
  const o = d.trades.filter((t) => !t.closed_at), c = d.trades.filter((t) => t.closed_at), s = stat(d.trades);
  return <div className="ds" tabIndex={0}>
    <h3>Open positions</h3>
    {o.length ? o.map((t) => <button key={t.id} onClick={() => go(t.symbol)}><Open t={t} d={d} px={px} market={market} /></button>) : <p className="ds-n">Flat. The AI is waiting for the next signal from its six strategies.</p>}
    <h3>Closed trades</h3>
    <p className="ds-n">{s.n ? `${rate(s.n, s.wins)}, net P&L ${eur(s.pnl, true)} after costs.` : "None yet. The account started on December 23 with €100,000. Every trade stays on record, losers included."}</p>
    {!!c.length && <ul>{c.map((t) => <Closed key={t.id} t={t} />)}</ul>}
    <h3>AI alpha vs. taking every signal</h3>
    <p className="ds-n">{d.ai.judged ? <><strong className={d.ai.r >= 0 ? "up" : "dn"}>{num(d.ai.r)}R</strong> over {d.ai.judged} resolved signals, compared with trading every signal at full size. 1R is the amount risked per trade.</> : "No resolved signals yet. This will show whether its decisions beat simply taking every signal."}</p>
    {!!d.lessons.length && <><h3>Trading journal</h3><ul className="ds-le">{d.lessons.map((x) => <li key={x}>{x}</li>)}</ul></>}
  </div>;
}

export function Rules({ d }: { d: ShowData | null }) {
  const [on, setOn] = useState<string | null>(null);
  return <div className="ds" tabIndex={0}><p className="ds-n">The AI picks from these signals. Backtests describe the past; none of these is proven live yet.</p>
    {SHOW_RULES.map((r) => { const tr = (d?.trades ?? []).filter((t) => ruleOf(t)?.key === r.key), s = stat(tr), sel = on === r.key, c = tr.filter((t) => t.closed_at); return <section key={r.key} className="ds-ru" data-on={sel}>
      <button aria-expanded={sel} onClick={() => setOn(sel ? null : r.key)}><b>{r.name}</b><span>{mkt(r.symbol)}, {r.tf === "1h" ? "1H" : "15m"}</span><em>{s.n ? `Live: ${rate(s.n, s.wins)}, avg ${num(s.avgR)}R` : "Live: no closed trades yet"}</em></button>
      {sel && <div><p>{r.how}</p><p>Backtest: {r.bt[0]} trades, expectancy {num(r.bt[1])}R per trade after costs.</p>{s.n > 0 && s.n < 30 && <p>Fewer than 30 trades: not statistically meaningful yet.</p>}{!!c.length && <ul>{c.map((t) => <Closed key={t.id} t={t} />)}</ul>}</div>}
    </section>; })}</div>;
}

/** The right side of the picture that goes out on the stream. */
export function Air({ d, equity, pct, up, px, now, market }: { d: ShowData | null; equity: number | null; pct: string; up: boolean; px: number | null; now: number; market: string }) {
  const o = (d?.trades ?? []).filter((t) => !t.closed_at), s = stat(d?.trades ?? []), t = (d?.notes ?? []).slice(0, 3), last = d?.trades.find((x) => x.closed_at);
  return <div className="air">
    <div className="air-eq"><span>AI trader, virtual account</span><strong>{equity != null ? eur(equity) : "…"}</strong><em className={up ? "up" : "dn"}>{pct}</em><small>{s.n ? rate(s.n, s.wins) : "Started December 23 with €100,000"}</small></div>
    <div className="air-op">{o.length ? o.slice(0, 2).map((x) => <Open key={x.id} t={x} d={d!} px={px} market={market} />) : <p>No open position.{last ? ` Last trade: ${mkt(last.symbol)}, ${eur(Number(last.pnl), true)}.` : " Waiting for the next signal."}</p>}</div>
    <div className="air-th"><h2>What the AI is thinking</h2><ol>{t.map((n) => <li key={n.id} data-k={n.kind}><p><b>{n.title}</b><time>{new Date(n.ts).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" })}</time></p><span>{n.body}</span></li>)}</ol></div>
    <p className="air-foot"><time>{now ? new Date(now).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" }) : ""}</time>Virtual money, live prices. Not investment advice.</p>
  </div>;
}
