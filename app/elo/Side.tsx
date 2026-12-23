"use client";
// The column next to the chart: small windows, everything at once, no tabs. On the stream the last window changes by itself.
import { useEffect, useMemo, useRef, useState } from "react";
import type { Bar } from "@/lib/market";
import { onTicks } from "@/lib/ticks";
import type { Read } from "@/lib/elo/candle";
import { labelOf, type Count, type Rating } from "@/lib/elo/rating";
import { eur, fpx, mkt } from "@/lib/elo/en";
import { dayRef, until, type Ev, type News } from "@/lib/elo/events";
import { openPnl, reason, stat, type ShowData, type ShowNote, type ShowTrade } from "@/lib/elo/show";

const hm = (t: string | number) => new Date(t).toLocaleTimeString("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
const dm = (t: string) => new Date(t).toLocaleDateString("en-GB", { timeZone: "Europe/Vienna", day: "numeric", month: "short" });
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const dir = (t: ShowTrade) => (t.side === "buy" ? "Long" : "Short");
export type SideProps = { air: boolean; d: ShowData | null; equity: number | null; px: number | null; market: string; now: number; read: Read | null; rating: Rating | null; sec: number; levels: { name: string; price: number }[]; news: News[]; events: Ev[]; pick: (e: Ev) => void; go: (k: string) => void };

function Position({ t, d, px, market }: { t: ShowTrade; d: ShowData; px: number | null; market: string }) {
  const here = t.symbol === market && px != null, p = here ? openPnl(t, px, d.fx) : Number(t.upnl ?? 0), at = here ? px : t.entry + ((t.side === "buy" ? 1 : -1) * p * d.fx) / t.qty, w = (x: number) => Math.max(0, Math.min(100, ((x - t.stop) / (t.target - t.stop)) * 100)), a = w(t.entry), b = w(at);
  return <div className="ps"><p><b>{mkt(t.symbol)} {dir(t).toLowerCase()}</b><strong className={p >= 0 ? "up" : "dn"}>{eur(p, true)}</strong></p>
    <span className="ds-tr" aria-hidden="true"><i data-up={b >= a} style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }} /><u style={{ left: `${a}%` }} /><s style={{ left: `${b}%` }} /></span>
    <small><em>SL {fpx(t.symbol, t.stop)}</em><em>Entry {fpx(t.symbol, t.entry)}</em><em>TP {fpx(t.symbol, t.target)}</em></small></div>;
}
function AccountCard({ d, equity, px, market, go, air }: SideProps) {
  const o = (d?.trades ?? []).filter((t) => !t.closed_at), s = stat(d?.trades ?? []), g = equity != null ? (equity / 100000 - 1) * 100 : 0;
  return <section className="win c-acc"><h2>Virtual account</h2><div className="eqt"><strong>{equity != null ? eur(equity) : "…"}</strong><em className={g >= 0 ? "up" : "dn"}>{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)}%</em><span>{s.n ? `${s.wins} won, ${s.n - s.wins} lost` : "started Dec 23"}</span></div>
    {o.length ? o.slice(0, 2).map((t) => (air ? <Position key={t.id} t={t} d={d!} px={px} market={market} /> : <button key={t.id} onClick={() => go(t.symbol)}><Position t={t} d={d!} px={px} market={market} /></button>)) : <p className="mute">No open position. Waiting for the next setup.</p>}</section>;
}
/** The candle that has just closed, drawn and named, with the time left of the current one. */
function CandleCard({ read, sec, market }: SideProps) {
  const [left, setLeft] = useState(0); useEffect(() => { const f = () => setLeft(sec - (Math.floor(Date.now() / 1000) % sec)); f(); const iv = setInterval(f, 1000); return () => clearInterval(iv); }, [sec]);
  const q = read?.bar, y = (p: number) => (q ? 4 + ((q.high - p) / (q.high - q.low || 1)) * 64 : 0), up = !!q && q.close >= q.open;
  return <section className="win c-can"><h2>Last {sec >= 3600 ? `${sec / 3600}H` : `${sec / 60}m`} candle<time>next in {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</time></h2>
    {read && q ? <div key={`${market}${read.t}`} className="cnd"><svg viewBox="0 0 34 72" aria-hidden="true" data-up={up}><path d={`M17 4V68`} /><rect x="7" width="20" rx="2.5" y={y(Math.max(q.open, q.close))} height={Math.max(2.5, Math.abs(y(q.open) - y(q.close)))} /></svg><div><b className={read.tone > 0 ? "up" : read.tone < 0 ? "dn" : ""}>{read.name}</b><p>{read.text}</p><small>{read.facts}</small></div></div> : <p className="mute">Waiting for the candle to close.</p>}</section>;
}
function Closed({ d, n }: { d: ShowData | null; n: number }) {
  const c = (d?.trades ?? []).filter((t) => t.closed_at).sort((a, b) => b.closed_at!.localeCompare(a.closed_at!)).slice(0, n);
  return <><h2>Last {n} closed trades</h2>{c.length ? <ul className="cl">{c.map((t) => <li key={t.id} title={reason(t)}><time>{dm(t.closed_at!)}</time><b>{mkt(t.symbol)} {dir(t).toLowerCase()}</b><span>{String(t.exit_reason).startsWith("stop") ? "stop loss" : String(t.exit_reason).startsWith("cél") ? "take profit" : "rule exit"}</span><strong className={Number(t.pnl) > 0 ? "up" : "dn"}>{eur(Number(t.pnl), true)}</strong></li>)}</ul> : <p className="mute">None yet. Every trade will be listed here, losers included.</p>}</>;
}
const Levels = ({ levels, px, market }: SideProps) => <><h2>Key levels, {mkt(market)}</h2><ul className="cl lv">{[...levels].sort((a, b) => Math.abs(a.price - (px ?? 0)) - Math.abs(b.price - (px ?? 0))).slice(0, 5).sort((a, b) => b.price - a.price).map((l) => <li key={l.name}><b>{l.name}</b><strong>{fpx(market, l.price)}</strong><span>{px ? `${l.price >= px ? "+" : "−"}${Math.abs((l.price / px - 1) * 100).toFixed(2)}%` : ""}</span></li>)}</ul></>;
const Calendar = ({ news, now }: SideProps) => <><h2>Economic calendar</h2><ul className="cl ca">{news.map((n) => <li key={n.key}><b>{n.name}</b><span>{n.when}</span><strong>{until(n.at - now)}</strong></li>)}</ul></>;
const Journal = ({ d }: SideProps) => <><h2>AI trading journal</h2><ul className="jo">{d!.lessons.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></>;

/** A needle between bearish and bullish. */
function Dial({ c, name, big }: { c: Count; name: string; big?: boolean }) {
  const a = Math.max(-1, Math.min(1, c.score)) * 82, arc = (f: number, t: number) => { const p = (g: number) => { const r = ((g - 90) * Math.PI) / 180; return `${(60 + 50 * Math.cos(r)).toFixed(1)} ${(58 + 50 * Math.sin(r)).toFixed(1)}`; }; return `M${p(f)}A50 50 0 0 1 ${p(t)}`; }, l = labelOf(c.score);
  return <figure className={big ? "dial big" : "dial"}><svg viewBox="0 0 120 66" aria-hidden="true">{[["#b3363a", -88, -57], ["#ff6b6b", -51, -20], ["#8b9496", -14, 14], ["#2fbfae", 20, 51], ["#1c8f82", 57, 88]].map(([k, f, t]) => <path key={String(f)} d={arc(Number(f), Number(t))} stroke={String(k)} />)}<g style={{ transform: `rotate(${a}deg)` }}><path className="ndl" d="M60 58V20" /></g><circle cx="60" cy="58" r="4.5" /></svg><figcaption><span>{name}</span><b className={c.score > 0.1 ? "up" : c.score < -0.1 ? "dn" : ""}>{l}</b></figcaption></figure>;
}
const Gauge = ({ rating: r, market, sec }: SideProps) => <><h2>Technical gauge, {mkt(market)} {sec >= 3600 ? `${sec / 3600}H` : `${sec / 60}m`}</h2><div className="dials"><Dial c={r!.osc} name="Oscillators" /><Dial c={r!.all} name="Summary" big /><Dial c={r!.ma} name="Averages" /></div><p className="tally"><span className="dn">{r!.all.down} down</span><span>{r!.all.flat} neutral</span><span className="up">{r!.all.up} up</span></p></>;

/** What the AI says, typed out; on the stream the newest first, then the others in turn. */
function Thinking({ d }: SideProps) {
  const notes = useMemo(() => { const a = d?.notes ?? [], x: ShowNote[] = [...a.filter((n) => n.kind === "gondolat" && n.symbol).slice(0, 3), ...a.filter((n) => n.kind === "gondolat" && !n.symbol).slice(0, 1), ...a.filter((n) => n.kind !== "gondolat").slice(0, 1)]; return x.sort((p, q) => q.ts.localeCompare(p.ts)); }, [d]);
  const [i, setI] = useState(0), [n, setN] = useState(0), newest = notes[0]?.id, note = notes[i % Math.max(1, notes.length)]; useEffect(() => { setI(0); }, [newest]);
  useEffect(() => {
    if (!note) return; const len = note.body.length, calm = still(); let k = calm ? len : 0; setN(k); const type = calm ? null : setInterval(() => { k = Math.min(len, k + 1); setN(k); if (k === len && type) clearInterval(type); }, 34), next = setTimeout(() => setI((x) => (x + 1) % notes.length), len * 34 + 14000);
    return () => { if (type) clearInterval(type); clearTimeout(next); };
  }, [note?.id, i, notes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = !!note && n < note.body.length, box = useRef<HTMLDivElement>(null); useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [n]);   // a long text follows the typing
  return <section className="win c-ai"><h2>AI trader, live<span className="eq" data-on={on} aria-hidden="true">{Array.from({ length: 9 }, (_, j) => <i key={j} style={{ animationDelay: `${-j * 0.37}s` }} />)}</span></h2>
    {note ? <div className="th-now" data-on={on} ref={box}><p><b>{note.title}</b><time>{hm(note.ts)}</time></p><span>{note.body.slice(0, n)}</span></div> : <p className="mute">Reading the market.</p>}</section>;
}
function Feed({ events, pick }: SideProps) {
  return <section className="win c-fd"><h2>Live feed</h2><ol>{[...events].reverse().slice(0, 14).map((e) => <li key={e.id}><button className="el-ev" data-k={e.kind} data-s={e.side} onClick={() => pick(e)}><time>{hm(e.t * 1000)}</time><b>{e.title}</b><span>{e.text}</span></button></li>)}{!events.length && <li className="mute">Reading the market.</li>}</ol></section>;
}
/** One window whose content changes every 14 seconds, so there is always something else to see. */
function Turning(p: SideProps) {
  const has = (p.d?.trades ?? []).some((t) => t.closed_at), pages = [p.rating && "gauge", has && "closed", p.levels.length && "levels", p.news.length && "calendar", (p.d?.lessons.length ?? 0) > 0 && "journal", !has && "closed"].filter(Boolean) as string[], [i, setI] = useState(0), k = pages[i % pages.length];
  useEffect(() => { const iv = setInterval(() => setI((x) => x + 1), 14000); return () => clearInterval(iv); }, []);
  return <section className="win c-tu"><div key={k}>{k === "gauge" ? <Gauge {...p} /> : k === "closed" ? <Closed d={p.d} n={5} /> : k === "levels" ? <Levels {...p} /> : k === "calendar" ? <Calendar {...p} /> : k === "journal" ? <Journal {...p} /> : null}</div></section>;
}
export function Side(p: SideProps) {
  if (p.air) return <><AccountCard {...p} /><Thinking {...p} /><CandleCard {...p} /><Turning {...p} /></>;
  return <><AccountCard {...p} /><CandleCard {...p} />{p.rating && <section className="win"><Gauge {...p} /></section>}<Feed {...p} /><section className="win"><Closed d={p.d} n={5} /></section>{!!p.levels.length && <section className="win"><Levels {...p} /></section>}<section className="win"><Calendar {...p} /></section>{!!p.d?.lessons.length && <section className="win"><Journal {...p} /></section>}</>;
}

/** Every market with its last 24 hours; prices flash as they tick. The percentage is today's change. */
export function Tape({ market, names, load }: { market: string; names: readonly (readonly [string, string])[]; load: (k: string) => Promise<Bar[]> }) {
  const [c, setC] = useState<Record<string, { s: number[]; ref: number }>>({}), [p, setP] = useState<Record<string, { v: number; f: number; n: number }>>({}), acc = useRef<Record<string, { v: number; f: number; n: number }>>({});
  useEffect(() => {
    let off = false; const get = () => names.forEach(([k]) => load(k).then((b) => { if (off || b.length < 2) return; setC((x) => ({ ...x, [k]: { s: b.slice(-97).map((q) => q.close), ref: dayRef(k, b, Date.now() / 1000) ?? b[0].close } })); acc.current[k] ??= { v: b[b.length - 1].close, f: 0, n: 0 }; if (k === "QQQ" || k === "NVDA" || k === "ANT") acc.current[k].v = b[b.length - 1].close; }).catch(() => null));
    get(); const a = setInterval(get, 180e3), b = setInterval(() => setP({ ...acc.current }), 700);
    const un = onTicks((o) => { for (const [k, v] of Object.entries(o)) { const w = acc.current[k]; if (v && w && w.v !== v) acc.current[k] = { v, f: v > w.v ? 1 : -1, n: w.n + 1 }; } });
    return () => { off = true; clearInterval(a); clearInterval(b); un(); };
  }, [names, load]);
  return <div className="mkts">{names.map(([k, n]) => { const b = c[k], q = p[k]; if (!b || !q) return <div key={k}><p>{n}</p><strong>…</strong></div>; const s = [...b.s.slice(0, -1), q.v], lo = Math.min(...s), hi = Math.max(...s), g = (q.v / b.ref - 1) * 100;
    return <div key={k} data-on={k === market} data-d={g < 0 ? -1 : 1}><p>{n}<span className={g < 0 ? "dn" : "up"}>{g < 0 ? "−" : "+"}{Math.abs(g).toFixed(2)}%</span></p><strong key={q.n} data-f={q.f}>{fpx(k, q.v)}</strong><svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d={s.map((v, i) => `${i ? "L" : "M"}${((i / (s.length - 1)) * 100).toFixed(1)} ${(24 - ((v - lo) / (hi - lo || 1)) * 22).toFixed(1)}`).join("")} /></svg></div>; })}</div>;
}
