"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createChart, CrosshairMode, LineStyle, type IChartApi, type IPriceLine, type ISeriesApi, type SeriesMarker, type Time, type UTCTimestamp } from "lightweight-charts";
import { loadBars, loadBetween, streamInst, type Bar, type TF, SPOT_IX } from "@/lib/market";
import { barOpen, marketOpen } from "@/lib/hours";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import { worth } from "@/lib/prop";
import * as I from "@/lib/mutatok";
import { Board, clean, COLORS, type Draw, type Kind, type Tool } from "./board";
import { HrvtCandles } from "./candles";
import { levelsNow } from "@/lib/floor";
import { heard, useGap, type Quotes } from "./gap";
import Hirek, { Naptar } from "./Hirek";
import Lot from "./Lot";
import Kozel from "./Kozel";
import Szintor from "./Szintor";
import { cvd, dayLines, type Line } from "@/lib/napszintek";

const TFS = [["1m", "1p", 60], ["5m", "5p", 300], ["15m", "15p", 900], ["1h", "1ó", 3600], ["4h", "4ó", 14400], ["1d", "Nap", 86400]] as const;
type Key = I.IndKey;
type Prefs = { on: Key[]; len: Partial<Record<Key, number>>; view: "gyertya" | "heikin" | "vonal"; ver?: number };
const START: Prefs = { on: ["f", "s", "v", "d", "n", "k", "t"], len: {}, view: "gyertya", ver: 2 }, LOWER: Key[] = ["u", "r", "m", "x", "a"], NEW: Key[] = ["n", "h", "q", "u"];   // settings saved before Dec 27 evening get the four new ones once (Ádám asked for them on his chart)
const prefs = (v: unknown): Prefs => { const x = (v && typeof v === "object" ? v : {}) as Partial<Prefs>, ok = (k: unknown): k is Key => I.LIST.some((l) => l.k === k); return { ver: 3, on: Array.isArray(x.on) ? [...new Set([...x.on.filter(ok), ...(x.ver ? [] : NEW), ...((x.ver ?? 0) < 3 ? (["l"] as Key[]) : [])])] : START.on, len: Object.fromEntries(Object.entries(x.len ?? {}).filter(([k, n]) => ok(k) && Number.isInteger(n) && n! >= 2 && n! <= 500)), view: x.view === "heikin" || x.view === "vonal" ? x.view : "gyertya" }; };
const UP = "#3ddc97", DN = "#f2716b", BP = { timeZone: "Europe/Budapest" } as const, ts = (x: number) => x as UTCTimestamp;
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } }, keep = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const eur = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${J.unit.s}`;

/** A value that follows the user: kept in the browser at once, sent to the journal a moment later; the newer of the two wins. */
const base = (k: Key) => (I.LIST.find((l) => l.k === k) as { len?: number }).len ?? 0;
/** Forex pairs from the hourly table have nothing under an hour. */
const can = (k: string, tf: string) => !["1m", "5m", "15m"].includes(tf) || !P.isFx(P.inst(k)!);
const fresher = new Map<string, number>();   // when this page last changed a note, for browsers that keep nothing
const later = new Map<string, ReturnType<typeof setTimeout>>();
type Stamped = { at: number; v: unknown };
type Notes = Record<string, unknown>; type Save = (id: string, n: object) => Promise<boolean>;
const newest = (id: string, notes: Notes): Stamped | null => { const a = read<Stamped | null>(`naplo.n${id}`, null), b = notes[id] as Stamped | undefined; return b?.at && (!a?.at || b.at > a.at) ? b : a?.at ? a : null; };
const send = (id: string, v: unknown, save: Save) => { const x: Stamped = { at: Date.now(), v }; keep(`naplo.n${id}`, x); fresher.set(id, x.at); clearTimeout(later.get(id)); later.set(id, setTimeout(() => { later.delete(id); save(id, x).catch(() => {}); }, 1200)); };

const TOOLS: { k: Tool; n: string; d: string; how: string }[] = [
  { k: "kurzor", n: "Mutató", d: "M6 3l12 9-5.5 1L10 19z", how: "" },
  { k: "vonal", n: "Trendvonal", d: "M5 19L19 5M5 19m-1.8 0a1.8 1.8 0 103.6 0 1.8 1.8 0 10-3.6 0M19 5m-1.8 0a1.8 1.8 0 103.6 0 1.8 1.8 0 10-3.6 0", how: "Jelöld ki a két végét." },
  { k: "sugar", n: "Sugár", d: "M4 18L21 6M4 18m-1.8 0a1.8 1.8 0 103.6 0 1.8 1.8 0 10-3.6 0M12.5 12m-1.8 0a1.8 1.8 0 103.6 0 1.8 1.8 0 10-3.6 0", how: "Két pont, a másodikon túl is fut tovább." },
  { k: "nyil", n: "Nyíl", d: "M5 19L19 5M10 5h9v9", how: "Jelöld ki az elejét és a hegyét." },
  { k: "csatorna", n: "Csatorna", d: "M3 15L15 5M9 20L21 10", how: "Két pont az egyik vonal, a harmadik a szélessége." },
  { k: "viz", n: "Vízszintes szint", d: "M3 12h18M12 12m-2 0a2 2 0 104 0 2 2 0 10-4 0", how: "Bökj a szintre." },
  { k: "fugg", n: "Függőleges vonal", d: "M12 3v18M12 12m-2 0a2 2 0 104 0 2 2 0 10-4 0", how: "Bökj az időpontra." },
  { k: "zona", n: "Zóna", d: "M4 7h16v10H4z", how: "Jelöld ki a két átlós sarkát." },
  { k: "fibo", n: "Fibonacci-szintek", d: "M4 5h16M4 10h16M4 14h16M4 19h16", how: "A mozgás elejétől a végéig húzd." },
  { k: "vetel", n: "Vételi terv", d: "M4 4h16v9H4zM4 13h16v6H4zM12 10.5V6.5M10 8.5l2-2 2 2", how: "Bökj a belépőre, aztán húzd helyre a célt és a stopot." },
  { k: "eladas", n: "Eladási terv", d: "M4 5h16v6H4zM4 11h16v9H4zM12 13.5v4M10 15.5l2 2 2-2", how: "Bökj a belépőre, aztán húzd helyre a célt és a stopot." },
  { k: "meres", n: "Vonalzó", d: "M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2", how: "Két pont közt méri az árat, a százalékot és az időt." },
  { k: "szoveg", n: "Szöveg", d: "M5 6h14M12 6v13", how: "Bökj oda, ahová írnál." },
];
const NAME = Object.fromEntries(TOOLS.map((t) => [t.k, t.n])) as Record<Tool, string>;
const Ic = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const Act = ({ n, d, on, off, go }: { n: string; d: string; on?: boolean; off?: boolean; go: () => void }) => <button type="button" className="ib" data-tip={n} aria-label={n} aria-pressed={on} disabled={off} onClick={go}><Ic d={d} /></button>;
/** Time left of the running candle. */
export const left = (s: number) => { const x = Math.max(0, Math.ceil(s)), h = Math.floor(x / 3600), two = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${two(Math.floor(x / 60) % 60)}:${two(x % 60)}` : `${Math.floor(x / 60)}:${two(x % 60)}`; };

type PaneP = { did: string; bd: Board; solo: boolean; active: boolean; k: string; tf: string; setTf: (t: string) => void; act: () => void; vals: (v: Record<string, number | null>) => void; pf: Prefs; trades: J.Trade[]; now: number; notes: Notes; save: Save; risk: number; pick: (t: Tool) => void; sync: Quotes };
/** One window: its own market, candle length, countdown and drawings layer. */
function Pane({ did, bd, solo, active, k: key, tf: want, setTf, act, vals, pf, trades, now, notes, save, risk, pick, sync }: PaneP) {
  const [raw, setBars] = useState<Bar[]>([]), [err, setErr] = useState(false), [seen, setSeen] = useState(0), [hov, setHov] = useState<Bar | null>(null), [yd0, setYd] = useState<{ h: number; l: number; g: 0 | 1 } | null>(null), [text, setText] = useState(""), [early0, setEarly] = useState<Bar[]>([]), [dl0, setDl] = useState<{ l: Line[]; g: 0 | 1 }>({ l: [], g: 0 }), [ix, setIx] = useState<Bar[]>([]), { gap, live: now0 } = useGap(key, trades, sync);
  const on = useMemo(() => Object.fromEntries(pf.on.map((k) => [k, true])) as Partial<Record<Key, true>>, [pf.on]), len = (k: Key) => pf.len[k] ?? base(k), low = LOWER.filter((k) => on[k]), tf = can(key, want) ? want : "1h";
  const inst = P.inst(key)!, sec = TFS.find(([k]) => k === tf)![2], dig = inst.digits, num = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: dig, maximumFractionDigits: dig });
  // everything on the chart is moved to the broker's own price, so a level read here is the level in the trading program
  const lift = (l: Bar[]) => (gap ? l.map((b) => ({ ...b, open: b.open + gap, high: b.high + gap, low: b.low + gap, close: b.close + gap })) : l);
  // older candles: the exchange price stood at another distance from spot then (2 to 8 dollars on gold within weeks), so each candle moves by its own distance, measured on the spot candle of the same time
  const n0 = raw.length, t0 = raw[0]?.time, drift = useMemo(() => { if (!ix.length || raw.length < 4) return null; const at = new Map(ix.map((b) => [b.time, b.close])), d = new Map<number, number>(); let last: number | null = null;
    for (const b of raw.slice(0, -2)) { const c = at.get(b.time); if (c != null && Math.abs(c / b.close - 1) < 0.012) { last = c - b.close; d.set(b.time, last); } }
    if (last == null || d.size < raw.length / 2) return null; for (const [t, v] of d) d.set(t, v - last); return d; }, [ix, n0, t0]);   // eslint-disable-line react-hooks/exhaustive-deps -- counted again when a candle is added
  const liftAll = (l: Bar[]) => (drift ? l.map((b) => { const g = gap + (drift.get(b.time) ?? 0); return g ? { ...b, open: b.open + g, high: b.high + g, low: b.low + g, close: b.close + g } : b; }) : lift(l));
  // gold and silver: the exchange goes on through nights, weekends and holidays when the broker is closed; those flat candles are left out, so the averages and bands are the trading program's (Jan 1)
  const bars = useMemo(() => { const every = liftAll(raw), traded = every.filter((b) => barOpen(key, b.time, sec)), l = traded.length >= Math.min(250, every.length * 0.2) ? traded : every, z = l[l.length - 1]; if (!z || now0 === gap || z.time !== raw[raw.length - 1]?.time) return l; const close = z.close + now0 - gap; return [...l.slice(0, -1), { ...z, close, high: Math.max(z.high, close), low: Math.min(z.low, close) }]; }, [raw, gap, now0, drift]), early = useMemo(() => lift(early0), [early0, gap]), yd = useMemo(() => yd0 && { h: yd0.h + yd0.g * gap, l: yd0.l + yd0.g * gap }, [yd0, gap]), dl = useMemo(() => dl0.l.map((x) => ({ ...x, price: x.price + dl0.g * gap })), [dl0, gap]);   // eslint-disable-line react-hooks/exhaustive-deps
  const box = useRef<HTMLDivElement>(null), ch = useRef<IChartApi | null>(null), c = useRef<ISeriesApi<"Custom"> | null>(null), cv = useRef<HrvtCandles | null>(null), extra = useRef(new Map<string, ISeriesApi<"Line"> | ISeriesApi<"Histogram">>()), lines = useRef<IPriceLine[]>([]), fit = useRef(""), map = useRef(new Map<number, Bar>()), take = useRef(act); take.current = act;

  useEffect(() => {
    if (!box.current) return;
    const clock = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t * 1000).toLocaleString("hu-HU", { ...BP, ...o });
    const x = createChart(box.current, {
      autoSize: true, layout: { background: { color: "transparent" }, textColor: "#a39f98", fontFamily: '"Raleway Variable",Raleway,system-ui,sans-serif', fontSize: 12 },
      grid: { vertLines: { color: "rgba(255,255,255,.04)" }, horzLines: { color: "rgba(255,255,255,.04)" } }, rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.2 } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "rgba(255,255,255,.35)", labelBackgroundColor: "#302c24" }, horzLine: { color: "rgba(255,255,255,.35)", labelBackgroundColor: "#302c24" } },
      localization: { locale: "hu-HU", timeFormatter: (t: Time) => clock(t as number, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 8, tickMarkFormatter: (t: Time, k: number) => clock(t as number, k >= 3 ? { hour: "2-digit", minute: "2-digit" } : k === 2 ? { month: "short", day: "numeric" } : k === 1 ? { month: "short" } : { year: "numeric" }) },
    });
    cv.current = new HrvtCandles(); c.current = x.addCustomSeries(cv.current, { priceLineColor: "rgba(255,255,255,.45)", priceLineStyle: LineStyle.Dotted }); c.current.attachPrimitive(bd);
    x.subscribeCrosshairMove((p) => setHov(p.time ? map.current.get(p.time as number) ?? null : null));
    ch.current = x; const more = extra.current; return () => { ch.current = null; c.current = null; lines.current = []; more.clear(); x.remove(); };
  }, [bd]);

  // drawing: the chart gets the finger or the mouse only when no tool and no drawing wants it
  useEffect(() => {
    const el = box.current; if (!el) return; const b = bd; let mine = false, id = -1;
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: PointerEvent) => { if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return; take.current(); mine = b.press(at(e), e.pointerType !== "mouse"); id = e.pointerId; };
    const move = (e: PointerEvent) => { if (mine && e.pointerId === id) b.move(at(e), true); else if (e.pointerType === "mouse" && !e.buttons && el.contains(e.target as Node)) { b.move(at(e), false); el.classList.toggle("grab", b.tool === "kurzor" && !b.locked && !!b.hit(at(e), 7)); } };
    const up = (e: PointerEvent) => { if (mine && e.pointerId === id) { mine = false; b.lift(at(e)); } }, gone = (e: PointerEvent) => { if (mine && e.pointerId === id) { mine = false; b.drop(); } };
    const hold = (e: Event) => { if (mine) { e.stopPropagation(); if (e.cancelable && e.type !== "mousedown") e.preventDefault(); } };
    el.addEventListener("pointerdown", down, true); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", gone);
    for (const t of ["mousedown", "touchstart", "touchmove"]) el.addEventListener(t, hold, { capture: true, passive: false });
    return () => { el.removeEventListener("pointerdown", down, true); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", gone); for (const t of ["mousedown", "touchstart", "touchmove"]) el.removeEventListener(t, hold, true); };
  }, [bd]);
  // drawings of this market: the newer of what the browser and what the journal holds
  useEffect(() => { const n = newest(did, notes); bd.market = key; bd.open(clean(n?.v)); setText(""); if (n && n.at > ((notes[did] as Stamped | undefined)?.at ?? 0)) save(did, n).catch(() => {}); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [did, bd]);
  useEffect(() => { const n = notes[did] as Stamped | undefined; if (!n?.at || later.has(did) || n.at <= (fresher.get(did) ?? read<Stamped | null>(`naplo.n${did}`, null)?.at ?? 0)) return; keep(`naplo.n${did}`, n); bd.open(clean(n.v)); }, [notes, did, bd]);
  bd.fmt = num;
  bd.plan = (d: Draw) => {
    const sym = trades.find((t) => J.marketOf(t.sym) === key)?.sym, w = sym ? worth(trades, sym) : null; if (!sym || !w) return "";
    const f = J.closed(trades).filter((t) => t.sym === sym && t.lots > 0).slice(-1)[0], fee = f ? Math.abs(f.fee ?? 0) / f.lots : 0, lot = Math.floor((risk / (Math.abs(d.p[0][1] - d.p[2][1]) * w + fee)) * 100) / 100;
    return lot >= 0.01 ? `${lot.toLocaleString("hu-HU")} lot, bukó ${Math.round(risk).toLocaleString("hu-HU")} ${J.unit.s}` : `a legkisebb lot is több, mint ${Math.round(risk)} ${J.unit.s}`;
  };

  useEffect(() => {
    let stop = false; setBars([]); setErr(false); setHov(null); setYd(null); setDl({ l: [], g: 0 }); setIx([]);
    // yesterday's high and low and the opening prices are single old prices: read from the spot candles themselves (g 0), only without them from ours plus today's difference (g 1). Jan 1: they stood 1.5 to 2.3 dollars high
    const spot = SPOT_IX[key], lined = async (f: TF, n: number): Promise<{ b: Bar[]; g: 0 | 1 }> => { if (spot) try { const b = await loadBars(spot, f, n); if (b.length > n / 2) return { b, g: 0 }; } catch { /* ours below */ } return { b: await loadBars(inst.binance, f, n), g: 1 }; }, load = () => { if (spot) loadBars(spot, tf as TF, 1000).then((b) => { if (!stop) setIx(b); }).catch(() => {}); return loadBars(inst.binance, tf as TF, 1000).then((b) => { if (!stop) { setBars(b); setErr(false); setSeen(Date.now()); } }).catch(() => { if (!stop) setErr(true); }); }, days = () => { if (can(key, "15m")) lined("15m", 480).then(({ b, g }) => { if (!stop) setDl({ l: dayLines(b, Date.now() / 1000), g }); }).catch(() => {}); };
    load(); days(); lined((spot || inst.binance.startsWith("OKX:") ? "1Dutc" : "1d") as TF, 8).then(({ b, g }) => { const y = b.slice(0, -1).reverse().find((x) => { let h = 0; for (let t = x.time; t < x.time + 86400; t += 3600) if (marketOpen(key, t)) h++; return h >= 6; }); if (!stop && y) setYd({ h: y.high, l: y.low, g }); }).catch(() => {});
    const off = streamInst(inst, tf as TF, (b) => { if (stop) return; setSeen(Date.now()); heard(key, b.close); setBars((a) => { const l = a[a.length - 1]; if (!l || b.time < l.time) return a; return b.time === l.time ? [...a.slice(0, -1), b] : [...a, b]; }); });
    const back = () => { if (document.visibilityState === "visible") load(); }, t = setInterval(() => { load(); days(); }, 300000);   // a sleeping phone misses candles: fetch them again
    document.addEventListener("visibilitychange", back);
    return () => { stop = true; off(); clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [inst, tf]);   // eslint-disable-line react-hooks/exhaustive-deps

  const start = bars[0]?.time ?? 0;   // the average price of the day needs the day's candles from midnight UTC
  useEffect(() => { setEarly([]); if (!on.w || !start || start % 86400 === 0 || sec >= 3600) return; let stop = false; loadBetween(inst.binance, Math.floor(start / 86400) * 86400, start - 1).then((b) => { if (!stop) setEarly(b); }).catch(() => {}); return () => { stop = true; }; }, [on.w, start, sec, inst]);
  const pic = useMemo(() => {
    const cl = bars.map((b) => b.close), out: { id: string; pane: string; col: string; w: 1 | 2; d: I.Row; hist?: boolean; dash?: boolean; cols?: (string | null)[] }[] = [], L = (id: string, d: I.Row, col: string, pane = "right", w: 1 | 2 = 2, x = {}) => out.push({ id, d, col, pane, w, ...x }), C = (k: Key) => I.LIST.find((l) => l.k === k)!.col;
    if (on.v) out.push({ id: "v", pane: "vol", col: "", w: 1, hist: true, d: bars.map((b) => b.volume), cols: bars.map((b) => (b.close >= b.open ? "rgba(61,220,151,.28)" : "rgba(242,113,107,.28)")) });
    if (on.b) { const x = I.bands(cl, len("b")); L("b1", x.up, C("b"), "right", 1); L("b2", x.dn, C("b"), "right", 1); L("b0", x.mid, C("b"), "right", 1, { dash: true }); }
    if (on.c) { const x = I.channel(bars, len("c")); L("c1", x.up, C("c"), "right", 1); L("c2", x.dn, C("c"), "right", 1); }
    if (on.s) L("s", I.sma(cl, len("s")), C("s")); if (on.f) L("f", I.sma(cl, len("f")), C("f")); if (on.e) L("e", I.ema(cl, len("e")), C("e"));
    if (on.w && sec < 86400) { const d = I.vwap(bars, early); L("w", d, C("w"), "right", 2, { cols: bars.map((b, i) => (i && Math.floor(b.time / 86400) !== Math.floor(bars[i - 1].time / 86400) ? "transparent" : null)) }); }
    if (on.p) { const x = I.supertrend(bars, len("p")); L("p", x.line, UP, "right", 2, { cols: x.dir.map((d, i) => (i && d !== x.dir[i - 1] ? "transparent" : d === 1 ? UP : DN)) }); }
    if (on.r) L("r", I.rsi(cl, len("r")), C("r"), "r"); if (on.a) L("a", I.atr(bars, len("a")), C("a"), "a");
    if (on.u) L("u", cvd(bars), C("u"), "u");
    if (on.m) { const x = I.macd(cl); out.push({ id: "m2", pane: "m", col: "", w: 1, hist: true, d: x.hist, cols: x.hist.map((h) => ((h ?? 0) >= 0 ? "rgba(61,220,151,.4)" : "rgba(242,113,107,.4)")) }); L("m0", x.m, C("m"), "m"); L("m1", x.sig, "#e9b949", "m"); }
    if (on.x) { const x = I.stoch(bars, len("x")); L("x0", x.k, C("x"), "x"); L("x1", x.d, "#e9b949", "x"); }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bars, pf, early, sec]);
  const val = (id: string) => { const d = pic.find((p) => p.id === id)?.d; return d?.[d.length - 1] ?? null; };

  // the price keeps the top, every lower indicator gets its own strip under it
  const strip = low.length ? Math.min(0.17, 0.5 / low.length) : 0, foot = strip * low.length;
  useEffect(() => {
    const x = ch.current; if (!x) return; bd.foot = foot; x.priceScale("right").applyOptions({ scaleMargins: { top: 0.08 * (1 - foot), bottom: foot + (on.v ? 0.18 : 0.06) * (1 - foot) } });
  }, [bd, foot, on.v]);
  useEffect(() => {
    const x = ch.current, k = c.current; if (!x || !k) return; map.current = new Map(bars.map((b) => [b.time, b])); cv.current!.hide = pf.view === "vonal"; bd.setBars(bars, sec, dig);
    k.applyOptions({ priceFormat: { type: "price", precision: dig, minMove: 10 ** -dig } });
    k.setData((pf.view === "heikin" ? I.heikin(bars) : bars).map((b) => ({ time: ts(b.time), open: b.open, high: b.high, low: b.low, close: b.close, color: b.close >= b.open ? "#23936a" : "#c24a45" })));
    const all = pf.view === "vonal" ? [{ id: "line", pane: "right", col: "#f3f2f0", w: 2 as const, d: bars.map((b) => b.close) as I.Row }, ...pic] : pic, want = new Set(all.map((p) => p.id));
    for (const [id, q] of extra.current) if (!want.has(id)) { x.removeSeries(q); extra.current.delete(id); }
    for (const p of all as typeof pic) {
      let q = extra.current.get(p.id);
      if (!q) {
        const base = { priceScaleId: p.pane, lastValueVisible: false, priceLineVisible: false };
        q = p.hist ? x.addHistogramSeries({ ...base, priceFormat: { type: "volume" } }) : x.addLineSeries({ ...base, color: p.col, lineWidth: p.w, lineStyle: p.dash ? LineStyle.Dashed : LineStyle.Solid, crosshairMarkerVisible: false }); extra.current.set(p.id, q);
        const g = p.id === "r" ? [70, 30] : p.id === "x0" ? [80, 20] : p.id === "m0" ? [0] : []; for (const price of g) q.createPriceLine({ price, color: "rgba(255,255,255,.22)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "" });
        if (p.id === "r" || p.id === "x0") q.applyOptions({ autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
      }
      const pts: object[] = []; p.d.forEach((value, i) => { if (value != null) pts.push(p.cols?.[i] ? { time: ts(bars[i].time), value, color: p.cols[i] } : { time: ts(bars[i].time), value }); }); (q as ISeriesApi<"Line">).setData(pts as Parameters<ISeriesApi<"Line">["setData"]>[0]);
    }
    if (on.v) x.priceScale("vol").applyOptions({ scaleMargins: { top: (1 - foot) * 0.86, bottom: foot } });
    low.forEach((l, i) => { const top = 1 - foot + i * strip; x.priceScale(l).applyOptions({ scaleMargins: { top: top + strip * 0.2, bottom: Math.max(0, 1 - top - strip * 0.94) } }); });
    const id = `${key}${tf}`; if (bars.length && fit.current !== id) { fit.current = id; x.priceScale("right").applyOptions({ autoScale: true }); x.timeScale().applyOptions({ barSpacing: solo ? 13.5 : 9, rightOffset: 6 }); x.timeScale().scrollToRealTime(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bars, pic, dig, key, tf, foot]);

  const mine = useMemo(() => trades.filter((t) => J.marketOf(t.sym) === key), [trades, key]), from = bars[0]?.time ?? 0, end = bars[bars.length - 1]?.time ?? 0;
  useEffect(() => {
    if (!c.current || !end) return; const m: SeriesMarker<Time>[] = [], put = (iso: string) => { const t = Date.parse(iso) / 1000; let r = 0; for (const b of bars) { if (b.time > t) break; r = b.time; } return t >= from && r ? r : null; };
    if (on.t) {
      // more than two marks on one candle become a single one with the sum, otherwise a long candle length is all labels
      const at = new Map<number, { m: SeriesMarker<Time>; net: number | null }[]>(), add = (x: SeriesMarker<Time>, net: number | null) => at.set(x.time as number, [...(at.get(x.time as number) ?? []), { m: x, net }]);
      for (const t of mine) {
        const a = put(t.open), z = t.close ? put(t.close) : null, buy = t.side === "buy";
        if (a) add({ time: ts(a), position: buy ? "belowBar" : "aboveBar", shape: buy ? "arrowUp" : "arrowDown", color: "#58b6d8", text: solo ? `${buy ? "vétel" : "eladás"}${t.magic ? ", robot" : ""}` : undefined }, null);
        if (z) add({ time: ts(z), position: buy ? "aboveBar" : "belowBar", shape: "circle", color: J.net(t) >= 0 ? UP : DN, text: solo ? eur(J.net(t)) : undefined }, J.net(t));
      }
      for (const [time, l] of at) { const done = l.filter((x) => x.net != null), sum = done.reduce((q, x) => q + x.net!, 0); if (l.length <= 2) l.forEach((x) => m.push(x.m)); else m.push({ time: ts(time), position: "aboveBar", shape: "circle", color: !done.length ? "#58b6d8" : sum >= 0 ? UP : DN, text: done.length ? `${done.length} zárt kötés, ${eur(sum)}` : `${l.length} kötés` }); }
    }
    if (on.k) for (const x of I.breaks(end + sec > Date.now() / 1000 ? bars.slice(0, -1) : bars, key, tf)) m.push({ time: ts(bars[x.back].time), position: x.up ? "aboveBar" : "belowBar", shape: "square", color: "#e9b949", size: 0.6, text: solo || x.third ? I.breakText(x, key) : undefined });
    c.current.setMarkers(m.sort((a, b) => (a.time as number) - (b.time as number)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, from, end, on.t, on.k, key, tf, solo]);
  const shape = useMemo(() => (on.l ? levelsNow(end + sec > Date.now() / 1000 ? bars.slice(0, -1) : bars, sec) : []), [on.l, end, from, key, tf, gap]);   // eslint-disable-line react-hooks/exhaustive-deps -- closed candles only: counted again when a new one starts
  useEffect(() => {
    const k = c.current; if (!k) return; lines.current.forEach((l) => k.removePriceLine(l)); lines.current = [];
    const add = (price: number | undefined, title: string, color: string, lineStyle = LineStyle.Dashed) => { if (price) lines.current.push(k.createPriceLine({ price, title, color, lineStyle, lineWidth: 1, axisLabelVisible: true })); };
    if (on.d && yd) { add(yd.h, "tegnapi csúcs", "rgba(238,245,242,.5)", LineStyle.SparseDotted); add(yd.l, "tegnapi mély", "rgba(238,245,242,.5)", LineStyle.SparseDotted); }
    for (const x of dl) if (on[x.k]) add(x.price, x.title, I.LIST.find((l) => l.k === x.k)!.col, x.k === "q" ? LineStyle.Dotted : LineStyle.Dashed);
    for (const x of shape) add(x.price, x.broken ? (x.side === "padló" ? "letört padló" : "áttört tető") : x.n > 1 ? `${x.side}, ${x.n} fordulat` : x.side === "padló" ? "utolsó mély" : "utolsó csúcs", x.broken ? "rgba(127,209,199,.55)" : "#7fd1c7", x.broken ? LineStyle.Dotted : LineStyle.Solid);
    if (on.t) for (const t of mine) if (!t.close) { add(t.in, t.side === "buy" ? "vétel" : "eladás", "#58b6d8"); add(t.sl, "stop", DN); add(t.tp, "cél", UP); }
  }, [mine, yd, dl, shape, on.d, on.t, on.n, on.h, on.q]);
  // a price below the visible part would be drawn into the strips under the price: such a line is hidden until it comes back
  useEffect(() => {
    const x = ch.current, k = c.current, el = box.current; if (!x || !k || !el) return; let f = 0;
    const tidy = () => { f = 0; const h = (el.clientHeight - 28) * (1 - foot); for (const l of lines.current) { const y = k.priceToCoordinate(l.options().price), show = y == null || !foot || y <= h; if (l.options().lineVisible !== show) l.applyOptions({ lineVisible: show, axisLabelVisible: show }); } }, ask = () => { if (!f) f = requestAnimationFrame(tidy); };
    ask(); const t = setInterval(ask, 700); x.timeScale().subscribeVisibleLogicalRangeChange(ask); el.addEventListener("pointermove", ask); return () => { clearInterval(t); cancelAnimationFrame(f); el.removeEventListener("pointermove", ask); if (ch.current) x.timeScale().unsubscribeVisibleLogicalRangeChange(ask); };
  }, [foot, mine, yd, dl, shape, on.d, on.t, on.n, on.h, on.q, key, tf]);

  const axis = ch.current?.priceScale("right").width() ?? 60;
  const nums = JSON.stringify(Object.fromEntries(["f", "s", "e", "w", "p"].map((k) => [k, val(k)])));
  useEffect(() => { if (active) vals(JSON.parse(nums)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [nums, active]);
  const last = bars[bars.length - 1], b = hov ?? last, shut = !marketOpen(key, now / 1000), fresh = seen > 0 && now - seen < (P.isFx(inst) ? 100000 : inst.binance.startsWith("OKX:") ? 20000 : 15000), rest = last ? last.time + sec - now / 1000 : 0, red = last ? last.close < last.open : false, tool = TOOLS.find((t) => t.k === bd.tool)!, sel = bd.chosen;
  return (
    <div className={`cw ${solo ? "" : "sm"} ${active && !solo ? "cur" : ""}`}>
      <div className="ph">
        {!solo && <b className="pn">{inst.label}</b>}
        <div className="sg tf" role="group" aria-label={`${inst.label}, gyertya hossza`}>{TFS.map(([k, l]) => <button key={k} aria-pressed={k === tf} disabled={!can(key, k)} title={can(key, k) ? undefined : "Ehhez a devizapárhoz csak órás árunk van"} className={k === tf && last && !shut ? (red ? "red" : "grn") : ""} onClick={() => { act(); setTf(k); }}>{l}{k === tf && <small title="Ennyi van hátra a mostani gyertyából">{!last ? "…" : shut ? "zárva" : left(rest)}</small>}</button>)}</div>
        <div className="lvh"><strong>{last ? num(last.close) : "–"}</strong><span className={`sy ${fresh && !shut ? "ok" : ""}`} title={err ? "Az árak most nem érhetők el" : undefined}><i />{err ? (solo ? "Az árak most nem érhetők el" : "nincs ár") : shut ? (solo ? "A piac zárva" : "zárva") : fresh ? (P.isFx(inst) ? "óránként frissül" : "élő") : bars.length ? "vár az új árra" : "betöltés"}</span>
          {solo && b && <dl><div><dt>Nyitó</dt><dd>{num(b.open)}</dd></div><div><dt>Csúcs</dt><dd>{num(b.high)}</dd></div><div><dt>Mély</dt><dd>{num(b.low)}</dd></div><div><dt>Záró</dt><dd className={b.close >= b.open ? "up" : "dn"}>{num(b.close)}</dd></div></dl>}</div>
      </div>
      <div className="lvw">
          <div className={`lvc ${bd.tool !== "kurzor" ? "draw" : ""} p${low.length}`} ref={box} role="img" aria-label={`${inst.label} gyertyagrafikon`} />
          {bd.tool !== "kurzor" && !bd.writing && <p className="how"><b>{tool.n}.</b> {tool.how}<button className="ln" onClick={() => pick("kurzor")}>Mégse</button></p>}
          {sel && <div className="selb" role="group" aria-label={NAME[sel.k]}>{sel.k !== "vetel" && sel.k !== "eladas" && <>{COLORS.map((x) => <button key={x} className="dotc" aria-label="Szín" aria-pressed={sel.c === x} onClick={() => bd.style({ c: x })}><i style={{ background: x }} /></button>)}{sel.k !== "szoveg" && <button className="ib" aria-label="Vastagság" data-tip="Vastagság" onClick={() => bd.style({ w: (sel.w % 4) + 1 })}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12h16" stroke="currentColor" strokeWidth={sel.w * 1.4} strokeLinecap="round" /></svg></button>}</>}<button className="ib" aria-label="Törlés" data-tip="Törlés" onClick={() => bd.remove()}><Ic d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></button></div>}
          {bd.writing && <form className="wr" style={{ left: `min(${Math.round(bd.writing.x)}px, calc(100% - 236px))`, top: bd.writing.y - 22 }} onSubmit={(e) => { e.preventDefault(); bd.write(text); setText(""); }}><input autoFocus maxLength={80} placeholder="Írd ide" aria-label="Szöveg" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setText(""); pick("kurzor"); } }} onBlur={() => { bd.write(text); setText(""); }} /></form>}
          {low.map((k, i) => <div className="ax" key={`ax${k}`} style={{ top: `calc((100% - 28px) * ${1 - foot + i * strip})`, height: `calc((100% - 28px) * ${strip} + 1px)`, width: axis }}>{(k === "r" ? [70, 30] : k === "x" ? [80, 20] : []).map((v) => <span key={v} style={{ top: `${(0.2 + 0.74 * (1 - v / 100)) * 100}%` }}>{v}</span>)}</div>)}
          {low.map((k, i) => { const l = I.LIST.find((x) => x.k === k)!, a = val(k === "m" ? "m0" : k === "x" ? "x0" : k); return <div className="pl" key={k} style={{ top: `calc((100% - 28px) * ${1 - foot + i * strip})` }}><span>{l.n}{"len" in l ? ` ${len(k)}` : ""}</span>{k === "u" && a == null && bars.length > 0 && <small>ehhez a piachoz nincs adat</small>}{a != null && <b>{k === "u" ? Math.round(a).toLocaleString("hu-HU") : k === "a" || k === "m" ? num(a) : a.toLocaleString("hu-HU", { maximumFractionDigits: 1 })}</b>}</div>; })}
      </div>
    </div>
  );
}

type Win = { k: string; tf: string };
const wins = (KEYS: string[], first?: string): Win[] => { const v = read<Win[]>("naplo.ch.wins", []), k0 = first ?? v[0]?.k ?? read("naplo.ch.k", KEYS[0]), ok = (w?: Win) => !!w && KEYS.includes(w.k) && TFS.some(([t]) => t === w.tf); return ["15m", "1h", "4h", "1d"].map((tf, i) => (i === 0 ? { k: KEYS.includes(k0) ? k0 : KEYS[0], tf: ok(v[0]) ? v[0].tf : tf } : ok(v[i]) ? v[i] : { k: KEYS.includes(k0) ? k0 : KEYS[0], tf })); };
export default function Live({ fo, choose, trades, now, first, notes, save, risk, sync }: { sync: Quotes; fo: P.Follow; choose: () => void; trades: J.Trade[]; now: number; first?: string; notes: Notes; save: Save; risk: number }) {
  const KEYS = fo.list.map(([k]) => k), noteOf = (k: string) => P.noteOf(k, fo.slots) ?? "99";
  const [win0, setWin] = useState(() => { const w = wins(KEYS, first); return first && read("naplo.ch.one", true) ? w.map((x) => ({ ...x, k: first })) : w; }), [count, setCount] = useState<1 | 2 | 4>(() => { const n: number = read<number>("naplo.ch.count", 1); return n === 2 || n === 4 ? n : 1; }), [one, setOne] = useState<boolean>(() => read("naplo.ch.one", true)), [cur, setCur] = useState(0);
  const [pf, setPf] = useState<Prefs>(() => prefs(newest("10", notes)?.v ?? START)), [menu, setMenu] = useState(false), [full, setFull] = useState(false), [, bump] = useState(0), [vals, setVals] = useState<Record<string, number | null>>({});
  const win = win0.map((w) => (KEYS.includes(w.k) ? w : { ...w, k: KEYS[0] }));   // a market taken off the list leaves the windows too
  const set = useRef<Board[]>([]); if (!set.current.length) set.current = [0, 1, 2, 3].map(() => new Board()); const boards = set.current, at = cur < count ? cur : 0, bd = boards[at], key = win[at].k, inst = P.inst(key)!, sec = TFS.find(([k]) => k === (can(key, win[at].tf) ? win[at].tf : "1h"))![2];
  const on = useMemo(() => Object.fromEntries(pf.on.map((k) => [k, true])) as Partial<Record<Key, true>>, [pf.on]), len = (k: Key) => pf.len[k] ?? base(k), num = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: inst.digits, maximumFractionDigits: inst.digits });
  useEffect(() => keep("naplo.ch.wins", win), [win]); useEffect(() => keep("naplo.ch.count", count), [count]); useEffect(() => keep("naplo.ch.one", one), [one]);
  useEffect(() => { const n = notes["10"] as Stamped | undefined; if (!n?.at || later.has("10") || n.at <= (fresher.get("10") ?? read<Stamped | null>("naplo.n10", null)?.at ?? 0)) return; keep("naplo.n10", n); setPf(prefs(n.v)); }, [notes]);
  const put = (x: Partial<Prefs>) => { const v = { ...pf, ...x, ver: 3 }; setPf(v); send("10", v, save); }, flip = (k: Key) => put({ on: on[k] ? pf.on.filter((x) => x !== k) : [...pf.on, k] });
  const market = (k: string) => setWin((w) => w.map((x, i) => (one || i === at ? { ...x, k } : x)));
  // one set of tools for every window: the tool waits in all of them, the one that is touched uses it
  boards.forEach((b, i) => { b.onChange = (saved) => { const o = boards.filter((x) => x !== b); if (b.tool === "kurzor") o.forEach((x) => { if (x.tool !== "kurzor" || (b.sel && x.sel)) x.rest(); }); if (saved) { o.forEach((x, j) => { if (x.market === b.market && (i >= count || j < 4)) x.mirror(b); }); send(noteOf(b.market), b.list, save); } bump((x) => x + 1); }; });
  const pick = (t: Tool) => { boards.forEach((b) => { b.rest(); b.tool = t; if (t !== "kurzor" && t !== "meres") b.hidden = false; }); bump((x) => x + 1); }, all = (k: "magnet" | "locked" | "hidden") => { bd.toggle(k); boards.forEach((b) => { if (b !== bd) { if (k !== "magnet") b.sel = null; b.same(bd); } }); };
  const now2 = useRef({ bd, menu, pick }); now2.current = { bd, menu, pick };
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest?.("input,textarea,select")) return; const { bd: b, menu: m, pick: p } = now2.current; if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) b.redo(); else b.undo(); } else if ((e.key === "Delete" || e.key === "Backspace") && b.sel) { e.preventDefault(); b.remove(); } else if (e.key === "Escape") { if (m) setMenu(false); else if (b.sel || b.tool !== "kurzor") p("kurzor"); else setFull(false); } };
    window.addEventListener("keydown", down); return () => window.removeEventListener("keydown", down);
  }, []);
  useEffect(() => { if (!full) return; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, [full]);
  const shot = () => { const x = bd.photo(); if (!x) return; const o = document.createElement("canvas"); o.width = x.width; o.height = x.height; const g = o.getContext("2d")!; g.fillStyle = "#080807"; g.fillRect(0, 0, o.width, o.height); g.drawImage(x, 0, 0); o.toBlob((z) => { if (!z) return; const a = document.createElement("a"); a.href = URL.createObjectURL(z); a.download = `${key}-${win[at].tf}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); };
  const open = trades.filter((t) => !t.close && J.marketOf(t.sym) === key).length, F = vals.f, S = vals.s, okx = inst.binance.startsWith("OKX:");
  return (
    <section className={`cd lv n${count} ${full ? "full" : ""}`}>
      <div className="lvt">
        <div className="sg mkts" role="group" aria-label="Piac">{KEYS.map((k) => <button key={k} aria-pressed={k === key} onClick={() => market(k)}>{P.inst(k)!.label}</button>)}<button className="more" onClick={choose}>+ Piac</button></div>
        {count > 1 && <label className="ck"><input type="checkbox" checked={one} onChange={(e) => { setOne(e.target.checked); if (e.target.checked) setWin((w) => w.map((x) => ({ ...x, k: key }))); }} />Mindenhol ugyanaz a piac</label>}
        <div className="acts"><div className="sg lay" role="group" aria-label="Hány chart">{([[1, "Egy chart", "M4 5h16v14H4z"], [2, "Két chart", "M4 5h16v14H4zM12 5v14"], [4, "Négy chart", "M4 5h16v14H4zM12 5v14M4 12h16"]] as const).map(([n, l, d]) => <button key={n} aria-label={l} title={l} aria-pressed={count === n} onClick={() => { boards.forEach((b) => b.rest()); setCount(n); setCur(0); }}><Ic d={d} /></button>)}</div><button className="gh" aria-expanded={menu} onClick={() => setMenu(!menu)}>Indikátorok</button><Act n={full ? "Kicsinyít" : "Teljes képernyő"} d={full ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} go={() => setFull(!full)} /></div>
      </div>
      {menu && <><button className="veil" aria-label="Bezárás" onClick={() => setMenu(false)} /><div className="imenu" role="dialog" aria-label="Indikátorok">
        <header><h2>Indikátorok</h2><button className="ln" onClick={() => setMenu(false)}>Kész</button></header>
        <div className="sg" role="group" aria-label="Rajzmód">{([["gyertya", "Gyertya"], ["heikin", "Heikin Ashi"], ["vonal", "Vonal"]] as const).map(([k, l]) => <button key={k} aria-pressed={pf.view === k} onClick={() => put({ view: k })}>{l}</button>)}</div>
        {(["ar", "alul"] as const).map((g) => <section key={g}><h3>{g === "ar" ? "Az áron" : "Külön sávban, az ár alatt"}</h3>{I.LIST.filter((l) => l.g === g).map((l) => <div className="irow" key={l.k}><label><input type="checkbox" checked={!!on[l.k]} onChange={() => flip(l.k)} /><i style={{ background: l.col }} /><span><b>{l.n}</b><small>{l.why}</small></span></label>{"len" in l && on[l.k] && <input inputMode="numeric" aria-label={`${l.n}, hány gyertya`} title="Hány gyertyából számolja" key={len(l.k)} defaultValue={len(l.k)} onBlur={(e) => { const n = Math.round(+e.target.value); if (n >= 2 && n <= 500) put({ len: { ...pf.len, [l.k]: n } }); else e.target.value = String(len(l.k)); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />}</div>)}</section>)}
        <button className="ln" onClick={() => put(START)}>Alapbeállítás</button></div></>}
      <div className={`szg${can(key, "5m") ? " three" : " two"}`}>{can(key, "5m") && <Szintor key={key} k={key} trades={trades} now={now} sync={sync} small />}<Hirek key={`h${key}`} k={key} now={now} /><Naptar k={key} now={now} /></div>
      {key === "GOLD" && <Kozel trades={trades} now={now} sync={sync} />}
      <Lot key={`l${key}`} k={key} trades={trades} risk={risk} />
      <div className="lvm">
        <div className="tb" role="toolbar" aria-label="Rajzeszközök">{TOOLS.map((t) => <button key={t.k} type="button" className="ib" data-tip={t.n} aria-label={t.n} aria-pressed={bd.tool === t.k} onClick={() => pick(t.k)}><Ic d={t.d} /></button>)}<hr />
          <Act n="Mágnes: a gyertya széléhez ugrik" d="M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4zM6 8h4M14 8h4" on={bd.magnet} go={() => all("magnet")} /><Act n="Rajzok zárolása" d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" on={bd.locked} go={() => all("locked")} /><Act n="Rajzok elrejtése" d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 20L20 4" on={bd.hidden} go={() => all("hidden")} />
          <Act n="Visszavonás" d="M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3" off={!bd.can.undo} go={() => bd.undo()} /><Act n="Mégis" d="M16 5l4 4-4 4M20 9H10a5 5 0 000 10h3" off={!bd.can.redo} go={() => bd.redo()} /><Act n="Minden rajz törlése" d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" off={!bd.list.length} go={() => bd.clear()} /><Act n="Kép mentése" d="M4 8h4l1.5-3h5L16 8h4v11H4zM12 13m-3 0a3 3 0 106 0 3 3 0 10-6 0" go={shot} /></div>
        <div className="panes">{win.slice(0, count).map((w, i) => <Pane key={i} did={noteOf(w.k)} bd={boards[i]} solo={count === 1} active={i === at} k={w.k} tf={w.tf} setTf={(tf) => setWin((x) => x.map((y, j) => (j === i ? { ...y, tf } : y)))} act={() => setCur(i)} vals={setVals} pf={pf} trades={trades} now={now} notes={notes} save={save} risk={risk} pick={pick} sync={sync} />)}</div>
      </div>
      <div className="lvl" role="group" aria-label="Bekapcsolt indikátorok">{I.LIST.filter((l) => on[l.k]).map((l) => { const a = vals[l.k]; return <button key={l.k} aria-label={`${l.n} kikapcsolása`} onClick={() => flip(l.k)}><i style={{ background: l.col }} />{l.n}{"len" in l ? `, ${len(l.k)}` : ""}{a != null ? <em>{num(a)}</em> : null}<span aria-hidden="true">×</span></button>; })}<button className="add" onClick={() => setMenu(true)}>+ Indikátor</button></div>
      <p className="few">{F && S ? <>A gyors átlag a lassú <b>{F > S ? "fölött" : "alatt"}</b> van ezen az idősíkon. </> : null}{on.w && sec >= 86400 ? "A VWAP egy napon belül számol, a napi gyertyákon nincs értelme. " : ""}{open ? `${open} nyitott kötésed van ezen a piacon. ` : ""}Az ár {P.isFx(inst) ? "a Twelve Data-tól jön, óránként frissül" : okx ? "az OKX-ről jön, élőben" : "a Binance-ről jön, élőben"}. A brókered árához igazítom, ezért pár tizeddel eltérhet attól, amit a telefonodon látsz.</p>
    </section>
  );
}
