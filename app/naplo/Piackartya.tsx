"use client";
import { useEffect, useMemo, useState } from "react";
import { MACRO } from "@/lib/macro";
import { loadBars, type Bar } from "@/lib/market";
import { held } from "@/lib/szintor";
import { KINDS, kindOf, type Item } from "@/lib/hirek";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import { score } from "@/lib/pontozas";
import { loadEven, useGap, type Quotes } from "./gap";
import Elemzes, { type Feed } from "./Elemzes";

const BP = { timeZone: "Europe/Budapest" } as const, hhmm = (t: number) => new Date(t).toLocaleTimeString("hu-HU", { ...BP, hour: "2-digit", minute: "2-digit" });
const until = (ms: number) => { const m = Math.round(ms / 6e4); return m < 60 ? `${m} perc múlva` : m < 2880 ? `${Math.round(m / 60)} óra múlva` : `${Math.round(m / 1440)} nap múlva`; };
/** Three five-minute candles make a quarter-hour one; a broken group at the start is dropped. */
export function quarters(b: Bar[]): Bar[] {
  const out: Bar[] = [];
  for (const x of b) { const t = Math.floor(x.time / 900) * 900, l = out[out.length - 1]; if (l && l.time === t) { l.high = Math.max(l.high, x.high); l.low = Math.min(l.low, x.low); l.close = x.close; l.volume += x.volume; } else out.push({ ...x, time: t }); }
  return out;
}
/** The lower half of a market card: quarter-hour direction, nearest levels, the next release and the freshest headline of this market. n staggers the loading so the sources are not asked all at once. */
export default function Reszlet({ k, n, now, trades, sync, st, el, elOn, setEl }: { k: string; n: number; now: number; trades: J.Trade[]; sync: Quotes; st: { tr: number[]; ch: number; typ: number; ratio: number | null; shut: boolean }; el: Feed; elOn: boolean; setEl: (on: boolean) => void }) {
  const inst = P.inst(k)!, fx = P.isFx(inst), { gap } = useGap(k, trades, sync), [b5, set5] = useState<Bar[]>([]), [news, setNews] = useState<Item[] | null>(null);
  useEffect(() => {
    if (fx) return; let stop = false; const load = () => { if (document.visibilityState === "visible") loadEven(k, inst.binance, "5m", 900).then((b) => { if (!stop) set5(b); }).catch(() => {}); };
    const first = setTimeout(load, n * 700), t = setInterval(load, 300000); return () => { stop = true; clearTimeout(first); clearInterval(t); };
  }, [inst, fx, n, k]);
  useEffect(() => {
    let stop = false; const load = () => { if (document.visibilityState === "visible") fetch(`/api/hirek?k=${encodeURIComponent(k)}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((x) => { if (!stop) setNews(x.items); }).catch(() => {}); };
    const first = setTimeout(load, 400 + n * 900), t = setInterval(load, 300000); return () => { stop = true; clearTimeout(first); clearInterval(t); };
  }, [k, n]);
  const done = useMemo(() => b5.filter((x) => x.time + 300 <= Date.now() / 1000), [b5]), m = useMemo(() => (done.length >= 260 ? held(done) : null), [done]), q = useMemo(() => { const v = quarters(done).slice(1); return v.length >= 210 ? J.trend(v) : 0; }, [done]);
  const f = (x: number) => (x + gap).toLocaleString("hu-HU", { minimumFractionDigits: inst.digits, maximumFractionDigits: inst.digits });
  const ev = MACRO.find((e) => Date.parse(e.at) > now && (e.hits.includes("*") || e.hits.includes(k))), top = news?.find((x) => x.feed === "piac") ?? news?.find((x) => kindOf(x.title, x.feed)) ?? null, kind = top ? kindOf(top.title, top.feed) : null;
  const big = MACRO.find((e) => e.impact === "magas" && Date.parse(e.at) > now && (e.hits.includes("*") || e.hits.includes(k))), hot = !!news?.some((x) => now - x.at < 3 * 36e5 && kindOf(x.title, x.feed) === "tamadas");
  const sc = st.shut ? null : score({ tr: [q, ...st.tr], ch: st.ch, typ: st.typ, ratio: st.ratio, soon: big ? (Date.parse(big.at) - now) / 36e5 : null, hot }), cls = (d: number) => (d > 0 ? "up" : d < 0 ? "dn" : "");
  return <div className="mkx">
    <Elemzes k={k} feed={el} gap={gap} on={elOn} setOn={setEl} trades={trades} />
    {sc ? <div className="pnt"><p className="pnw"><b className={cls(sc.side)}>{sc.word}</b><span>{sc.v > 0 ? "+" : sc.v < 0 ? "−" : ""}{Math.abs(sc.v)} pont</span></p>
      <div className="pnb" role="img" aria-label={`${sc.v} pont a −100 és +100 közötti skálán`}><i style={{ left: `${(sc.v + 100) / 2}%` }} /></div><p className="pne"><span>Esik</span><span>Emelkedik</span></p>
      <dl>{sc.rows.map((r) => <div key={r.key}><dt>{r.key}</dt><dd className="pns" aria-hidden="true">{Array.from({ length: r.of }, (_, i) => <i key={i} className={i < r.on ? cls(r.side) || "on" : ""} />)}</dd><dd>{r.word}</dd></div>)}</dl></div> : <p className="few">{st.shut ? "A piac zárva, nyitás után pontozom." : "Még kevés az adat a pontozáshoz."}</p>}
    <div className="tfs four">{["15 perc", "1 óra", "4 óra", "1 nap"].map((t, i) => { const d = [q, ...st.tr][i]; return <span key={t} className={cls(d)}>{t}<b>{d > 0 ? "föl" : d < 0 ? "le" : i === 0 && !fx && !done.length ? "…" : "nincs adat"}</b></span>; })}</div>
    {!fx && <dl className="kv"><div><dt>Tető</dt><dd>{m?.up ? f(m.up.price) : m ? "–" : "…"}</dd></div><div><dt>Padló</dt><dd>{m?.dn ? f(m.dn.price) : m ? "–" : "…"}</dd></div></dl>}
    {ev && <p className="mke"><b>{ev.name}</b><span>{until(Date.parse(ev.at) - now)}</span><i className={ev.impact === "magas" ? "hi" : ""}>{ev.impact === "magas" ? "nagy hatás" : "közepes hatás"}</i></p>}
    {top ? <p className="mkn"><time>{hhmm(top.at)}</time>{kind && <em>{KINDS[kind].label}</em>}<a href={top.url} target="_blank" rel="noopener noreferrer nofollow">{top.title}</a></p> : news && <p className="few">Ma nem jött ide tartozó hír.</p>}
  </div>;
}
