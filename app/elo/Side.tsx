"use client";
// The column next to the chart: small windows, everything at once, no tabs. On the stream the last window changes by itself.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Bar } from "@/lib/market";
import { onTicks } from "@/lib/ticks";
import type { Read } from "@/lib/elo/candle";
import { labelOf, type Count, type Rating } from "@/lib/elo/rating";
import { eur, fpx, gapOf, mkt, ownPx, tpx } from "@/lib/elo/en";
import { clockTo, dayRef, nextBig, until, type Ev, type News } from "@/lib/elo/events";
import { isTest, openPnl, reason, stat, type ShowData, type ShowTrade } from "@/lib/elo/show";
import { nearest, type Trigger } from "@/lib/elo/near";
import type { Say, Seen } from "@/lib/elo/talk";
import { endings, excursion, type Call, type Desk } from "@/lib/elo/desk";
import { SHOW_RULES } from "@/lib/elo/show";
import { liqSum, onLiq, usd } from "@/lib/elo/liq";
import type { Ind } from "@/lib/elo/tvchart";
import { Talk } from "./Talk";

const hm = (t: string | number) => new Date(t).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const dm = (t: string) => new Date(t).toLocaleDateString("en-GB", { timeZone: "Europe/Vienna", day: "numeric", month: "short" });
const dir = (t: ShowTrade) => (t.side === "buy" ? "Long" : "Short");
export type SideProps = { air: boolean; wide: boolean; d: ShowData | null; equity: number | null; px: number | null; market: string; now: number; read: Read | null; rating: Rating | null; sec: number; shut: boolean; levels: { name: string; price: number }[]; news: News[]; events: Ev[]; pick: (e: Ev) => void; go: (k: string) => void; seen: Seen; hang: boolean };

const B: Record<string, [string, string]> = { GOLD: ["Au", "#ffc04a"], QQQ: ["NQ", "#6f9bff"], NVDA: ["NV", "#8fd14f"], V: ["Vi", "#5fc9f0"], ANT: ["An", "#e39a72"], BTC: ["\u20bf", "#ff9d3c"], EURUSD: ["\u20ac", "#b69bff"] };
/** Round sign of a market. */
export const Badge = ({ k }: { k: string }) => <i className="bdg" aria-hidden="true" style={{ background: B[k]?.[1] }}>{B[k]?.[0]}</i>;
/** A row of slanted ticks: lit between two points (0 to 100), a white one where the value stands. */
/** Lit steps from one point to another, and one white marker that glides: a single element, so it can neither vanish between two steps nor stay behind (Dec 24, seen on a phone). */
function Ticks({ from, to, up, n = 34, mid }: { from: number; to: number; up: boolean; n?: number; mid?: boolean }) { const i = (x: number) => Math.round((x / 100) * (n - 1)), a = i(Math.min(from, to)), b = i(Math.max(from, to)); return <span className="tk" data-up={up} data-mid={mid || undefined} aria-hidden="true">{Array.from({ length: n }, (_, j) => <i key={j} data-on={from !== to && j >= a && j <= b} />)}<u style={{ transform: `translateX(${Math.max(1, Math.min(99, to))}%)` }} /></span>; }

/** The way from the stop (left) to the target (right) as a row of small candles: lit from the entry to the price, green in profit, red in loss, and the one where the price stands now glows (Dec 24, Ádám: no extra marker, no entry line). Their shapes are decoration, not prices. */
const SHAPE = [[5, 11, 3, 4], [3, 9, 4, 2], [6, 13, 2, 3], [2, 10, 5, 3], [4, 7, 3, 5], [1, 13, 2, 4], [5, 9, 5, 2]];
function Way({ from, to, up, n = 26 }: { from: number; to: number; up: boolean; n?: number }) {
  const cell = (x: number) => Math.max(0, Math.min(n - 1, Math.floor((x / 100) * n))), a = cell(from), z = cell(to), lo = Math.min(a, z), hi = Math.max(a, z);
  return <span className="way" data-up={up} aria-hidden="true"><svg viewBox={`0 0 ${n * 10} 24`} preserveAspectRatio="none">{Array.from({ length: n }, (_, j) => { const now = j === z, [y, h, w, b] = now ? [4, 14, 3, 4] : SHAPE[(j * 3) % 7]; return <g key={j} data-on={j >= lo && j <= hi} data-now={now || undefined}><rect x={j * 10 + 4.3} y={Math.max(0, y - w)} width="1.4" height={h + w + b} /><rect x={j * 10 + (now ? 1 : 1.6)} y={y} width={now ? 8 : 6.8} height={h} rx="1.4" /></g>; })}</svg></span>;
}
function Position({ t, d, px, market }: { t: ShowTrade; d: ShowData; px: number | null; market: string }) {
  const here = t.symbol === market && px != null, p = here ? openPnl(t, px, d.fx) : Number(t.upnl ?? 0), at = here ? ownPx(t, px) : t.entry + ((t.side === "buy" ? 1 : -1) * p * d.fx) / t.qty, w = (x: number) => Math.max(0, Math.min(100, ((x - t.stop) / (t.target - t.stop)) * 100)), a = w(t.entry), b = w(at);
  const left = b >= a ? (100 - b) / (100 - a || 1) : b / (a || 1), near = left < 0.2 ? (b >= a ? "tp" : "sl") : undefined;   // the last fifth of the way: the card starts to breathe in the colour of the side that is close
  const x = excursion(t, d.fx);
  return <div className="ps" data-near={near} data-up={p >= 0} style={{ "--g": (0.25 + 0.75 * (1 - left)).toFixed(2) } as React.CSSProperties}><p><b><Badge k={t.symbol} />{mkt(t.symbol)} {dir(t).toLowerCase()}{isTest(t) && <i className="tst">Test</i>}{near && <i className="nr">{near === "tp" ? "Close to target" : "Close to stop"}</i>}</b><strong className={p >= 0 ? "up" : "dn"}>{eur(p, true)}</strong></p>
    <Way from={a} to={b} up={p >= 0} />
    <small><em>SL {tpx(t, t.stop)}</em><em style={{ left: `${Math.max(33, Math.min(67, a))}%` }}>Entry {tpx(t, t.entry)}</em><em>TP {tpx(t, t.target)}</em></small>{x && <small className="exc"><span>Best so far {eur(x.best, true)}</span><span>Worst so far {eur(x.worst, true)}</span></small>}</div>;
}
/** The account from its first trade until now, as a faint line behind the balance. */
function Curve({ d, equity }: { d: ShowData | null; equity: number | null }) {
  let v = d?.start ?? 100000; const y = [v, ...(d?.trades ?? []).filter((t) => t.closed_at).sort((a, b) => a.closed_at!.localeCompare(b.closed_at!)).map((t) => (v += Number(t.pnl))), equity ?? v]; if (y.length < 3) return null; const lo = Math.min(...y), hi = Math.max(...y), q = y.map((p, i) => `${((i / (y.length - 1)) * 100).toFixed(1)} ${(34 - ((p - lo) / (hi - lo || 1)) * 28).toFixed(1)}`).join("L");
  return <svg className="crv" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d={`M${q}L100 40L0 40Z`} /><path d={`M${q}`} /></svg>;
}
function AccountCard({ d, equity, px, market, go, air }: SideProps) {
  const o = (d?.trades ?? []).filter((t) => !t.closed_at).sort((a, b) => +isTest(a) - +isTest(b) || +(b.symbol === market) - +(a.symbol === market)), s = stat(d?.trades ?? []), g = equity != null ? (equity / (d?.start ?? 100000) - 1) * 100 : 0;
  return <section className="pn c-acc"><div className="bal"><Curve d={d} equity={equity} /><h2>{d?.name ?? "Virtual account"}<em>{s.n ? `${s.wins} won, ${s.n - s.wins} lost` : `since ${dm(`${d?.started ?? "2026-12-23"}T12:00Z`)}`}</em></h2><div className="eqt"><strong>{equity != null ? eur(equity) : "…"}</strong><em className={g >= 0 ? "up" : "dn"}>{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)}%</em></div></div>
    {o.length ? o.slice(0, air ? 3 : 2).map((t, i) => (air && i ? <p className="ps1" key={t.id}><b><Badge k={t.symbol} />{mkt(t.symbol)} {dir(t).toLowerCase()}{isTest(t) && <i className="tst">Test</i>}</b><strong className={(t.symbol === market && px != null ? openPnl(t, px, d!.fx) : Number(t.upnl ?? 0)) >= 0 ? "up" : "dn"}>{eur(t.symbol === market && px != null ? openPnl(t, px, d!.fx) : Number(t.upnl ?? 0), true)}</strong></p> : air ? <Position key={t.id} t={t} d={d!} px={px} market={market} /> : <button key={t.id} onClick={() => go(t.symbol)}><Position t={t} d={d!} px={px} market={market} /></button>)) : <p className="mute">No open position. Waiting for a setup.</p>}{o.length > (air ? 3 : 2) && <p className="more">{o.slice(air ? 3 : 2).map((t) => `${mkt(t.symbol)} ${dir(t).toLowerCase()} ${eur(Number(t.upnl ?? 0), true)}`).join(", ")}</p>}</section>;
}
const Verb = ({ c }: { c: Call }) => <b className="vd" data-c={c}>{c}</b>;
/** How past trades of the nearest rule ended, what they made on average, and the spread now. For the first 15 minutes after a signal: what was decided, and what the shadow check says. */
function DeskRow({ desk, rule, now }: { desk: Desk; rule: string | null; now: number }) {
  const l = desk.last && now - desk.last.at < 15 * 60e3 ? desk.last : null, e = rule ? endings(rule) : null, bt = SHOW_RULES.find((r) => r.strategy === rule)?.bt, wide = desk.spread != null && desk.spread > desk.limit, sp = desk.spread == null ? "No fresh spread" : `Spread $${desk.spread.toFixed(2)}${wide ? ", too wide" : ""}`;
  if (l) return <div className="dk"><p><Verb c={l.call} /><span>{l.side > 0 ? "Long" : "Short"} signal, {hm(l.at)}</span></p>{l.shadow && <small>Shadow check: {l.shadow.call === l.call ? "same decision" : l.shadow.call === "TRADE" ? "would have traded" : "would have rejected"}. {l.shadow.why}</small>}</div>;
  return <div className="dk">{e && bt && <><i className="en" aria-hidden="true"><u data-k="t" style={{ flex: e.target }} /><u data-k="o" style={{ flex: e.time }} /><u data-k="s" style={{ flex: e.stop }} /></i><p className="enl"><span className="up">{e.target}% target</span><span>{e.time}% time limit</span><span className="dn">{e.stop}% stop</span></p></>}
    <small>{bt && <span>{SHOW_RULES.find((r) => r.strategy === rule)!.name.replace("Overnight Range", "Overnight")}, past avg <b className={bt[1] >= 0 ? "up" : "dn"}>{eur(bt[1] * desk.risk, true)}</b></span>}<span className={wide ? "dn" : undefined}>{sp}</span></small></div>;
}
/** What the AI trader waits for on this market: the nearest close that would give it a signal up and down, and how far price is from it. */
function Waiting({ market, px, seen }: SideProps) {
  const v = seen.next?.[market], [t, setT] = useState(0); useEffect(() => { const f = () => setT(Date.now() / 1000); f(); const iv = setInterval(f, 1000); return () => clearInterval(iv); }, []);
  const held = !!v?.after || (seen.d?.trades ?? []).some((x) => !x.closed_at && x.symbol === market); if (!v || (held && !v.list.length)) return null;   // with a trade open the card shows where the next one would start (Dec 24, Ádám)
  const { up, dn } = nearest(v.list), far = (x: Trigger) => x.side * (x.price - px!), one = px == null ? null : !up || (dn && far(dn) < far(up)) ? dn : up, s = one ? Math.max(0, Math.ceil(one.at - t)) : 0, span = px == null ? 1 : px * 0.006;
  const lo = dn?.price ?? (up && px != null ? Math.min(px, up.price) - span : 0), hi = up?.price ?? (dn && px != null ? Math.max(px, dn.price) + span : 1), at = px == null ? 50 : Math.max(0, Math.min(100, ((px - lo) / (hi - lo || 1)) * 100)), away = (x: Trigger) => (far(x) <= 0 ? "now beyond it" : `$${far(x).toFixed(far(x) < 10 ? 2 : 1)} away`), near = !held && !!one && px != null && far(one) < px * 0.0008;
  const End = ({ x }: { x: Trigger | null }) => x && <div data-s={x.side}><b>{x.side > 0 ? "Long above" : "Short below"} {fpx(market, x.price)}</b><span>{held && far(x) > 0 ? `$${far(x).toFixed(1)}` : away(x)}</span></div>;
  return <section className="pn c-wt" data-near={near || undefined} data-held={held || undefined}><h2>{held ? "Next setup, after this trade" : "What I am waiting for"}{!held && v.desk && !(v.desk.last && t * 1000 - v.desk.last.at < 15 * 60e3) && <Verb c="WAIT" />}{one && <time>{one.tf === "1h" ? "1H" : one.tf} close in {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</time>}</h2>
    {one ? <><div className="wt"><End x={dn} /><End x={up} /></div><Ticks from={50} to={at} up={at >= 50} n={41} mid /><p hidden={held}>{far(one) <= 0 ? `Price is beyond the level. If the candle closes there, my ${one.name} rule signals a ${one.side > 0 ? "long" : "short"}.` : `Nearest: ${one.name}. It needs a ${one.tf === "1h" ? "1H" : one.tf} candle close ${one.side > 0 ? "above" : "below"} the level.`}</p></> : <p>{v.note ?? "Reading the levels."}</p>}{v.desk && t > 0 && (!!one || !!v.desk.last) && !held && <DeskRow desk={v.desk} rule={one?.rule ?? null} now={t * 1000} />}</section>;
}
/** The candle that has just closed, drawn and named, with the time left of the current one. */
function CandleCard({ read, sec, market, shut }: SideProps) {
  const [left, setLeft] = useState(0); useEffect(() => { const f = () => setLeft(sec - (Math.floor(Date.now() / 1000) % sec)); f(); const iv = setInterval(f, 1000); return () => clearInterval(iv); }, [sec]);
  const q = read?.bar, y = (p: number) => (q ? 4 + ((q.high - p) / (q.high - q.low || 1)) * 64 : 0), up = !!q && q.close >= q.open;
  return <section className="pn c-can"><h2>Last {sec >= 3600 ? `${sec / 3600}H` : `${sec / 60}m`} candle<time>{shut ? "market closed" : `next in ${left >= 3600 ? `${Math.floor(left / 3600)}:` : ""}${String(Math.floor(left / 60) % 60).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`}</time></h2>
    {read && q ? <div key={`${market}${read.t}`} className="cnd"><svg viewBox="0 0 34 72" aria-hidden="true" data-up={up}><path d={`M17 4V68`} /><rect x="7" width="20" rx="2.5" y={y(Math.max(q.open, q.close))} height={Math.max(2.5, Math.abs(y(q.open) - y(q.close)))} /></svg><div><b className={read.tone > 0 ? "up" : read.tone < 0 ? "dn" : ""}>{read.name}</b><p>{read.text}</p><small>{read.facts}</small></div></div> : <p className="mute">Waiting for the candle to close.</p>}</section>;
}
function Closed({ d, n }: { d: ShowData | null; n: number }) {
  const c = (d?.trades ?? []).filter((t) => t.closed_at).sort((a, b) => b.closed_at!.localeCompare(a.closed_at!)).slice(0, n);
  return <><h2>Last {n} closed trades</h2>{c.length ? <ul className="cl">{c.map((t) => <li key={t.id} title={reason(t)}><time>{dm(t.closed_at!)}</time><b>{mkt(t.symbol)} {dir(t).toLowerCase()}{isTest(t) && <i className="tst">Test</i>}</b><span>{String(t.exit_reason).startsWith("stop") ? "SL" : String(t.exit_reason).startsWith("cél") ? "TP" : "Exit"}</span><strong className={Number(t.pnl) > 0 ? "up" : "dn"}>{eur(Number(t.pnl), true)}</strong></li>)}</ul> : <p className="mute">None yet. Every trade will be listed here, losers included.</p>}</>;
}
const Levels = ({ levels, px, market }: SideProps) => <><h2>Key levels, {mkt(market)}</h2><ul className="cl lv">{[...levels].sort((a, b) => Math.abs(a.price - (px ?? 0)) - Math.abs(b.price - (px ?? 0))).slice(0, 4).sort((a, b) => b.price - a.price).map((l) => <li key={l.name}><b>{l.name}</b><strong>{fpx(market, l.price)}</strong><span>{px ? `${l.price >= px ? "+" : "−"}${Math.abs((l.price / px - 1) * 100).toFixed(2)}%` : ""}</span></li>)}</ul></>;
const Calendar = ({ news, now }: SideProps) => <><h2>Economic calendar</h2><ul className="cl ca">{news.map((n) => <li key={n.key}><b>{n.name}</b><span>{n.when}</span><strong>{until(n.at - now)}</strong></li>)}</ul></>;
/** The week's band as a rail with the price on it, and how the earlier weeks ended. */
function WeekCard({ d, px }: SideProps) {
  const w = d!.week!, q = w.close ?? (px != null ? px - gapOf("GOLD") : w.ref), span = w.hi - w.lo, at = Math.max(1, Math.min(99, ((q - w.lo + span * 0.12) / (span * 1.24)) * 100)), f = (x: number) => Math.round(x).toLocaleString("en-US"), inside = q >= w.lo && q <= w.hi;
  return <><h2>This week's range<time>{w.close == null ? "said on Monday" : w.hit ? "ended inside" : "ended outside"}</time></h2><div className="wk"><i aria-hidden="true"><b /><u data-in={inside} style={{ left: `${at}%` }} /></i><p><span>{f(w.lo)}</span><strong>{f(q)}</strong><span>{f(w.hi)}</span></p><small>From the last 20 days. About 3 of 4 weeks end inside.{w.n ? ` So far: ${w.hits} of ${w.n}.` : ""}</small></div></>;
}
/** Seconds to the next big US release. */
function Countdown() {
  const [t, setT] = useState(0); useEffect(() => { const f = () => setT(Date.now()); f(); const iv = setInterval(f, 500); return () => clearInterval(iv); }, []); const b = t ? nextBig(t) : null; if (!b) return null;
  return <><h2>Next big US release<time>{new Date(b.at).toLocaleString("en-GB", { timeZone: "Europe/Vienna", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time></h2><div className="cd"><p><b>{b.name.replace(/^US /, "")}</b><strong>{clockTo(b.at - t)}</strong></p><small>{b.short}</small></div></>;
}
const Journal = ({ d }: SideProps) => <><h2>AI trading journal</h2><ul className="jo">{d!.lessons.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></>;

const tone = (x: number) => (x > 0.1 ? "up" : x < -0.1 ? "dn" : "");
/** Twenty-seven capsules from bearish to bullish, lit up to the verdict, and two rails for what it is made of. */
function Gauge({ rating, market, sec }: SideProps) {
  const r = rating!, N = 27, to = Math.round(((Math.max(-1, Math.min(1, r.all.score)) + 1) / 2) * (N - 1)), hue = (i: number) => { const x = i / (N - 1), m = (a: number[], b: number[], t: number) => a.map((v, j) => Math.round(v + (b[j] - v) * t)).join(","); return `rgb(${x < 0.5 ? m([255, 95, 95], [255, 192, 74], x * 2) : m([255, 192, 74], [47, 203, 178], x * 2 - 1)})`; };
  const Rail = ({ c, name }: { c: Count; name: string }) => <li><p><span>{name}</span><b className={tone(c.score)}>{labelOf(c.score)}</b></p><Ticks from={50} to={50 + Math.max(-1, Math.min(1, c.score)) * 50} up={c.score >= 0} n={22} /></li>;
  return <><h2>Technical gauge<time>{mkt(market)} {sec >= 3600 ? `${sec / 3600}H` : `${sec / 60}m`}</time></h2><div className="gg"><figure><svg viewBox="0 0 120 66" aria-hidden="true">{Array.from({ length: N }, (_, i) => <rect key={i} x="58.1" y="1" width="3.8" height="17" rx="1.9" fill={i <= to ? hue(i) : "#36373b"} transform={`rotate(${-88 + (i * 176) / (N - 1)} 60 60)`} style={{ transitionDelay: `${i * 22}ms` }} />)}</svg><figcaption data-two={labelOf(r.all.score).includes(" ")}><b className={tone(r.all.score)}>{labelOf(r.all.score).split(" ").map((w) => <u key={w}>{w}</u>)}</b><span>{r.all.up} up, {r.all.down} down</span></figcaption></figure><ul><Rail c={r.osc} name="Oscillators" /><Rail c={r.ma} name="Averages" /></ul></div></>;
}

function Feed({ events, pick }: SideProps) {
  return <section className="pn c-fd"><h2>Live feed</h2><ol>{[...events].reverse().slice(0, 14).map((e) => <li key={e.id}><button className="el-ev" data-k={e.kind} data-s={e.side} onClick={() => pick(e)}><time>{hm(e.t * 1000)}</time><b>{e.title}</b><span>{e.text}</span></button></li>)}{!events.length && <li className="mute">Reading the market.</li>}</ol></section>;
}
function Liquidations() {
  const [, re] = useState(0); useEffect(() => onLiq(() => re((x) => x + 1)), []); const s = liqSum();
  return <><h2>Bitcoin liquidations<time>last {s.min >= 59 ? "hour" : `${s.min} min`}</time></h2><div className="lq"><p><span>Longs closed</span><strong className="dn">{usd(s.long)}</strong></p><i aria-hidden="true"><u style={{ flex: s.long || 1 }} /><u style={{ flex: s.short || 1 }} /></i><p><span>Shorts closed</span><strong className="up">{usd(s.short)}</strong></p><small>{s.top && `Biggest: ${s.top.long ? "long" : "short"}, ${usd(s.top.usd)} at ${fpx("BTC", s.top.px)}`}</small></div></>;
}
/** One window whose content changes every 14 seconds, so there is always something else to see. */
function Turning(p: SideProps & { want: string | null }) {
  const [some, setSome] = useState(false); useEffect(() => onLiq(() => setSome(true)), []);
  const has = (p.d?.trades ?? []).some((t) => t.closed_at), big = nextBig(p.now || Date.now()), last = !!big && big.at - p.now < 15 * 60e3, pages = last && p.now ? ["next"] : [p.rating && "gauge", p.d?.week && p.market === "GOLD" && "week", has && "closed", big && "next", p.levels.length && "levels", p.news.length && "calendar", some && p.market === "BTC" && "liq", (p.d?.lessons.length ?? 0) > 0 && "journal", !has && "closed"].filter(Boolean) as string[], [i, setI] = useState(0), k = p.want && pages.includes(p.want) ? p.want : pages[i % pages.length];
  useEffect(() => { const iv = setInterval(() => setI((x) => x + 1), 14000); return () => clearInterval(iv); }, []);
  return <section className="pn c-tu"><s key={i} aria-hidden="true" /><div key={k}>{k === "gauge" ? <Gauge {...p} /> : k === "closed" ? <Closed d={p.d} n={5} /> : k === "levels" ? <Levels {...p} /> : k === "calendar" ? <Calendar {...p} /> : k === "liq" ? <Liquidations /> : k === "journal" ? <Journal {...p} /> : k === "week" ? <WeekCard {...p} /> : k === "next" ? <Countdown /> : null}</div></section>;
}
export function Side(p: SideProps & { say?: (w: Say["where"] | null) => void; play?: (id: string | null, ms: number, ind?: Ind) => void }) {
  const [w, setW] = useState<Say["where"] | null>(null), { say, play } = p, at = useCallback((x: Say["where"] | null, id?: string, ms?: number, ind?: Ind) => { setW(x); play?.(id ?? null, ms ?? 0, ind); }, [play]); useEffect(() => { say?.(w); }, [w, say]);
  if (p.air) return <div className="talk" data-say={w ?? undefined}><AccountCard {...p} /><Waiting {...p} /><Talk seen={p.seen} auto={p.hang} at={at} /><CandleCard {...p} /><Turning {...p} want={w} /></div>;
  return <><AccountCard {...p} /><Waiting {...p} /><CandleCard {...p} />{p.rating && <section className="pn"><Gauge {...p} /></section>}<Feed {...p} /><section className="pn"><Closed d={p.d} n={5} /></section>{!!p.levels.length && <section className="pn"><Levels {...p} /></section>}{p.d?.week && p.market === "GOLD" && <section className="pn"><WeekCard {...p} /></section>}<section className="pn"><Countdown /></section><section className="pn"><Calendar {...p} /></section>{!!p.d?.lessons.length && <section className="pn"><Journal {...p} /></section>}</>;
}

/** Every market with its last 24 hours; prices flash as they tick. The percentage is today's change. */
export function Tape({ market, names, load }: { market: string; names: readonly (readonly [string, string])[]; load: (k: string) => Promise<Bar[]> }) {
  const [c, setC] = useState<Record<string, { s: number[]; ref: number }>>({}), [p, setP] = useState<Record<string, { v: number; f: number; n: number }>>({}), acc = useRef<Record<string, { v: number; f: number; n: number }>>({});
  useEffect(() => {
    let off = false; const get = () => names.forEach(([k]) => load(k).then((b) => { if (off || b.length < 2) return; setC((x) => ({ ...x, [k]: { s: b.slice(-97).map((q) => q.close), ref: dayRef(k, b, Date.now() / 1000) ?? b[0].close } })); acc.current[k] ??= { v: b[b.length - 1].close, f: 0, n: 0 }; if (["QQQ", "NVDA", "V", "ANT"].includes(k)) acc.current[k].v = b[b.length - 1].close; }).catch(() => null));
    get(); const a = setInterval(get, 180e3), b = setInterval(() => setP({ ...acc.current }), 700);
    const un = onTicks((o) => { for (const [k, v] of Object.entries(o)) { const w = acc.current[k]; if (v && w && w.v !== v) acc.current[k] = { v, f: v > w.v ? 1 : -1, n: w.n + 1 }; } });
    return () => { off = true; clearInterval(a); clearInterval(b); un(); };
  }, [names, load]);
  return <div className="mkts" style={{ gridTemplateColumns: `repeat(${names.length},1fr)` }}>{names.map(([k, n]) => { const b = c[k], q = p[k]; if (!b || !q) return <div key={k}><p><Badge k={k} /><u>{n}</u></p><strong>…</strong></div>; const s = [...b.s.slice(0, -1), q.v], lo = Math.min(...s), hi = Math.max(...s), g = (q.v / b.ref - 1) * 100;
    return <div key={k} data-on={k === market} data-d={g < 0 ? -1 : 1}><p><Badge k={k} /><u>{n}</u><span className={g < 0 ? "dn" : "up"}>{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)}%</span></p><strong key={q.n} data-f={q.f}>{fpx(k, q.v)}</strong><svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path className="ar" d={`${s.map((v, i) => `${i ? "L" : "M"}${((i / (s.length - 1)) * 100).toFixed(1)} ${(24 - ((v - lo) / (hi - lo || 1)) * 22).toFixed(1)}`).join("")}L100 26L0 26Z`} /><path d={s.map((v, i) => `${i ? "L" : "M"}${((i / (s.length - 1)) * 100).toFixed(1)} ${(24 - ((v - lo) / (hi - lo || 1)) * 22).toFixed(1)}`).join("")} /></svg></div>; })}</div>;
}
