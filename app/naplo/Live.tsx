"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createChart, CrosshairMode, LineStyle, type IChartApi, type IPriceLine, type ISeriesApi, type SeriesMarker, type Time, type UTCTimestamp } from "lightweight-charts";
import { CHART_INSTRUMENTS, loadBars, streamInst, type Bar, type TF } from "@/lib/market";
import { marketOpen } from "@/lib/hours";
import * as J from "@/lib/naplo";
import { HrvtCandles } from "./candles";

const KEYS = ["BTC", "GOLD", "ETH", "SILVER", "EURUSD"], TFS = [["1m", "1p", 60], ["5m", "5p", 300], ["15m", "15p", 900], ["1h", "1ó", 3600], ["4h", "4ó", 14400], ["1d", "Nap", 86400]] as const;
const LAYERS = [["f", "Gyors átlag, 20", "#5ee0b5"], ["s", "Lassú átlag, 200", "#e9b949"], ["v", "Forgalom", "#5f736d"], ["d", "Tegnapi csúcs, mély", "#eef5f2"], ["t", "Kötéseim", "#58b6d8"]] as const;
type Key = (typeof LAYERS)[number][0];
const UP = "#3ddc97", DN = "#f2716b", BP = { timeZone: "Europe/Budapest" } as const, ts = (x: number) => x as UTCTimestamp;
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } }, keep = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const eur = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${J.unit.s}`;

export default function Live({ trades, now, first }: { trades: J.Trade[]; now: number; first?: string }) {
  const [key, setKey] = useState(() => first ?? read("naplo.ch.k", "BTC")), [tf, setTf] = useState<string>(() => read("naplo.ch.tf", "15m")), [on, setOn] = useState<Record<Key, boolean>>(() => ({ f: true, s: true, v: true, d: true, t: true, ...read("naplo.ch.on", {}) }));
  const [bars, setBars] = useState<Bar[]>([]), [err, setErr] = useState(false), [seen, setSeen] = useState(0), [hov, setHov] = useState<Bar | null>(null), [yd, setYd] = useState<{ h: number; l: number } | null>(null), [full, setFull] = useState(false);
  const inst = CHART_INSTRUMENTS.find((x) => x.key === key)!, sec = TFS.find(([k]) => k === tf)![2], dig = inst.digits, num = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: dig, maximumFractionDigits: dig });
  const box = useRef<HTMLDivElement>(null), ch = useRef<IChartApi | null>(null), c = useRef<ISeriesApi<"Custom"> | null>(null), f = useRef<ISeriesApi<"Line"> | null>(null), s = useRef<ISeriesApi<"Line"> | null>(null), v = useRef<ISeriesApi<"Histogram"> | null>(null), lines = useRef<IPriceLine[]>([]), fit = useRef(""), map = useRef(new Map<number, Bar>());
  useEffect(() => keep("naplo.ch.k", key), [key]); useEffect(() => keep("naplo.ch.tf", tf), [tf]); useEffect(() => keep("naplo.ch.on", on), [on]);

  useEffect(() => {
    if (!box.current) return;
    const clock = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t * 1000).toLocaleString("hu-HU", { ...BP, ...o });
    const x = createChart(box.current, {
      autoSize: true, layout: { background: { color: "transparent" }, textColor: "#93a8a1", fontFamily: '"Raleway Variable",Raleway,system-ui,sans-serif', fontSize: 12 },
      grid: { vertLines: { color: "rgba(255,255,255,.04)" }, horzLines: { color: "rgba(255,255,255,.04)" } }, rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.2 } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "rgba(255,255,255,.35)", labelBackgroundColor: "#1f3530" }, horzLine: { color: "rgba(255,255,255,.35)", labelBackgroundColor: "#1f3530" } },
      localization: { locale: "hu-HU", timeFormatter: (t: Time) => clock(t as number, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 8, tickMarkFormatter: (t: Time, k: number) => clock(t as number, k >= 3 ? { hour: "2-digit", minute: "2-digit" } : k === 2 ? { month: "short", day: "numeric" } : k === 1 ? { month: "short" } : { year: "numeric" }) },
    });
    v.current = x.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false }); x.priceScale("vol").applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } });
    c.current = x.addCustomSeries(new HrvtCandles(), { priceLineColor: "rgba(255,255,255,.45)", priceLineStyle: LineStyle.Dotted });
    s.current = x.addLineSeries({ color: "#e9b949", lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    f.current = x.addLineSeries({ color: "#5ee0b5", lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    x.subscribeCrosshairMove((p) => setHov(p.time ? map.current.get(p.time as number) ?? null : null));
    ch.current = x; return () => { ch.current = null; lines.current = []; x.remove(); };
  }, []);

  useEffect(() => {
    let stop = false; setBars([]); setErr(false); setHov(null); setYd(null);
    const load = () => loadBars(inst.binance, tf as TF, 1000).then((b) => { if (!stop) { setBars(b); setErr(false); setSeen(Date.now()); } }).catch(() => { if (!stop) setErr(true); });
    load(); loadBars(inst.binance, "1d", 3).then((d) => { const y = d[d.length - 2]; if (!stop && y) setYd({ h: y.high, l: y.low }); }).catch(() => {});
    const off = streamInst(inst, tf as TF, (b) => { if (stop) return; setSeen(Date.now()); setBars((a) => { const l = a[a.length - 1]; if (!l || b.time < l.time) return a; return b.time === l.time ? [...a.slice(0, -1), b] : [...a, b]; }); });
    const back = () => { if (document.visibilityState === "visible") load(); }, t = setInterval(load, 300000);   // a sleeping phone misses candles: fetch them again
    document.addEventListener("visibilitychange", back);
    return () => { stop = true; off(); clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [inst, tf]);

  const avg = useMemo(() => ({ f: J.average(bars, 20), s: J.average(bars, 200) }), [bars]);
  useEffect(() => {
    if (!c.current) return; map.current = new Map(bars.map((b) => [b.time, b]));
    c.current.applyOptions({ priceFormat: { type: "price", precision: dig, minMove: 10 ** -dig } });
    c.current.setData(bars.map((b) => ({ time: ts(b.time), open: b.open, high: b.high, low: b.low, close: b.close, color: b.close >= b.open ? "#23936a" : "#c24a45" })));
    const ln = (a: { time: number; value: number }[], show: boolean) => (show ? a.map((x) => ({ time: ts(x.time), value: x.value })) : []);
    f.current!.setData(ln(avg.f, on.f)); s.current!.setData(ln(avg.s, on.s));
    v.current!.setData(on.v ? bars.map((b) => ({ time: ts(b.time), value: b.volume, color: b.close >= b.open ? "rgba(61,220,151,.28)" : "rgba(242,113,107,.28)" })) : []);
    const id = `${key}${tf}`; if (bars.length && fit.current !== id) { fit.current = id; ch.current!.priceScale("right").applyOptions({ autoScale: true }); ch.current!.timeScale().applyOptions({ barSpacing: 13.5, rightOffset: 6 }); ch.current!.timeScale().scrollToRealTime(); }
  }, [bars, avg, on, dig, key, tf]);

  const mine = useMemo(() => trades.filter((t) => J.marketOf(t.sym) === key), [trades, key]), from = bars[0]?.time ?? 0, end = bars[bars.length - 1]?.time ?? 0;
  useEffect(() => {
    if (!c.current || !end) return; const m: SeriesMarker<Time>[] = [], put = (iso: string) => { const t = Date.parse(iso) / 1000; let r = 0; for (const b of bars) { if (b.time > t) break; r = b.time; } return t >= from && r ? r : null; };
    if (on.t) for (const t of mine) {
      const a = put(t.open), z = t.close ? put(t.close) : null, buy = t.side === "buy";
      if (a) m.push({ time: ts(a), position: buy ? "belowBar" : "aboveBar", shape: buy ? "arrowUp" : "arrowDown", color: "#58b6d8", text: `${buy ? "vétel" : "eladás"}${t.magic ? ", robot" : ""}` });
      if (z) m.push({ time: ts(z), position: buy ? "aboveBar" : "belowBar", shape: "circle", color: J.net(t) >= 0 ? UP : DN, text: eur(J.net(t)) });
    }
    c.current.setMarkers(m.sort((a, b) => (a.time as number) - (b.time as number)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, from, end, on.t]);
  useEffect(() => {
    const k = c.current; if (!k) return; lines.current.forEach((l) => k.removePriceLine(l)); lines.current = [];
    const add = (price: number | undefined, title: string, color: string, lineStyle = LineStyle.Dashed) => { if (price) lines.current.push(k.createPriceLine({ price, title, color, lineStyle, lineWidth: 1, axisLabelVisible: true })); };
    if (on.d && yd) { add(yd.h, "tegnapi csúcs", "rgba(238,245,242,.5)", LineStyle.SparseDotted); add(yd.l, "tegnapi mély", "rgba(238,245,242,.5)", LineStyle.SparseDotted); }
    if (on.t) for (const t of mine) if (!t.close) { add(t.in, t.side === "buy" ? "vétel" : "eladás", "#58b6d8"); add(t.sl, "stop", DN); add(t.tp, "cél", UP); }
  }, [mine, yd, on.d, on.t]);
  useEffect(() => { if (!full) return; const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); }; window.addEventListener("keydown", esc); document.body.style.overflow = "hidden"; return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = ""; }; }, [full]);

  const last = bars[bars.length - 1], b = hov ?? last, shut = !marketOpen(key, now / 1000), okx = inst.binance.startsWith("OKX:"), fresh = seen > 0 && now - seen < (okx ? 20000 : 15000), F = avg.f[avg.f.length - 1]?.value, S = avg.s[avg.s.length - 1]?.value, open = mine.filter((t) => !t.close);
  return (
    <section className={`cd lv ${full ? "full" : ""}`}>
      <div className="lvt">
        <div className="sg" role="group" aria-label="Piac">{KEYS.map((k) => <button key={k} aria-pressed={k === key} onClick={() => setKey(k)}>{CHART_INSTRUMENTS.find((x) => x.key === k)!.label}</button>)}</div>
        <div className="sg" role="group" aria-label="Gyertya hossza">{TFS.map(([k, l]) => <button key={k} aria-pressed={k === tf} onClick={() => setTf(k)}>{l}</button>)}</div>
        <button className="gh" onClick={() => setFull(!full)}>{full ? "Kicsinyít" : "Teljes képernyő"}</button>
      </div>
      <div className="lvh"><strong>{last ? num(last.close) : "–"}</strong><span className={`sy ${fresh && !shut ? "ok" : ""}`}><i />{err ? "Az árak most nem érhetők el" : shut ? "A piac zárva" : fresh ? "élő" : bars.length ? "vár az új árra" : "betöltés"}</span>
        {b && <dl><div><dt>Nyitó</dt><dd>{num(b.open)}</dd></div><div><dt>Csúcs</dt><dd>{num(b.high)}</dd></div><div><dt>Mély</dt><dd>{num(b.low)}</dd></div><div><dt>Záró</dt><dd className={b.close >= b.open ? "up" : "dn"}>{num(b.close)}</dd></div></dl>}</div>
      <div className="lvc" ref={box} role="img" aria-label={`${inst.label} gyertyagrafikon`} />
      <div className="lvl" role="group" aria-label="Rétegek">{LAYERS.map(([k, l, col]) => <button key={k} aria-pressed={on[k]} onClick={() => setOn({ ...on, [k]: !on[k] })}><i style={{ background: col }} />{l}{k === "f" && F ? <em>{num(F)}</em> : k === "s" && S ? <em>{num(S)}</em> : null}</button>)}</div>
      <p className="few">{F && S ? <>A gyors átlag a lassú <b>{F > S ? "fölött" : "alatt"}</b> van ezen az idősíkon. </> : null}{open.length ? `${open.length} nyitott kötésed van ezen a piacon. ` : ""}Az ár {okx ? "az OKX-ről jön, öt másodpercenként frissül" : "a Binance-ről jön, élőben"}. Az FTMO ára ettől kicsit eltér, ezért a kötéseid nem mindig ülnek pontosan a gyertyán.</p>
    </section>
  );
}
