"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadBars, streamInst, type Bar, type TF } from "@/lib/market";
import { barOpen, marketOpen } from "@/lib/hours";
import { quarterRange } from "@/lib/floor";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import { events, held, nowLine, ORZO, say } from "@/lib/szintor";
import { loadEven, useGap, type Quotes } from "./gap";

const KEY = "naplo.szintor.hang", hhmm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
let ctx: AudioContext | null = null;
const wake = () => { try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); } catch { /* no sound here */ } };
/** Whether the voice is switched on, also for the news. */
export const loudOn = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
/** Two soft tones, then the sentence read out. */
export function ring(up: boolean, text: string) {
  try { if (ctx?.state === "running") for (const [i, f] of (up ? [660, 880] : [660, 495]).entries()) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.17; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.34); } } catch { /* silent */ }
  try { const u = new SpeechSynthesisUtterance(text); u.lang = "hu-HU"; const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("hu")); if (v) u.voice = v; setTimeout(() => speechSynthesis.speak(u), 450); } catch { /* no voice here */ }
}
/** Watches the levels of one market and says in one sentence what to look at; loud only when a five-minute candle has decided at a level that held before. */
export default function Szintor({ k, trades, now, sync, small = false, btn = true }: { k: string; trades: J.Trade[]; now: number; sync: Quotes; small?: boolean; btn?: boolean }) {
  const inst = P.inst(k)!, { gap, live: off } = useGap(k, trades, sync), [b5, set5] = useState<Bar[]>([]), [h1, setH1] = useState<Bar[]>([]), [loud, setLoud] = useState(false), [more, setMore] = useState(false), told = useRef<number | null>(null);
  const num = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: inst.digits, maximumFractionDigits: inst.digits }), f = (x: number) => num(x + gap);
  useEffect(() => { const read = () => setLoud(loudOn()); read(); window.addEventListener("naplo-hang", read); return () => window.removeEventListener("naplo-hang", read); }, []);   // several strips share one switch
  useEffect(() => {
    let stop = false; const load = () => { loadEven(k, inst.binance, "5m", 900).then((b) => { if (!stop) set5(b); }).catch(() => {}); loadEven(k, inst.binance, "1h", 300).then((b) => { if (!stop) setH1(b); }).catch(() => {}); };
    load(); const off = streamInst(inst, "5m" as TF, (b) => { if (!stop && barOpen(k, b.time, ORZO.sec)) set5((a) => { const l = a[a.length - 1]; if (!l || b.time < l.time - ORZO.sec) return a; const i = a.length - 1; if (b.time === l.time) return [...a.slice(0, -1), b]; if (b.time > l.time) return [...a, b]; return a[i - 1]?.time === b.time ? [...a.slice(0, i - 1), b, l] : a; }); });
    const back = () => { if (document.visibilityState === "visible") load(); }, t = setInterval(load, 300000); document.addEventListener("visibilitychange", back);
    return () => { stop = true; off(); clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [inst, k]);
  // a phone blocks sound until it is touched once; the screen stays on while the voice is on
  useEffect(() => {
    if (!loud) return; window.addEventListener("pointerdown", wake); let lock: { release: () => Promise<void> } | null = null, off = false;
    const hold = () => { if (document.visibilityState === "visible") (navigator as unknown as { wakeLock?: { request: (x: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((x) => { if (off) x.release().catch(() => {}); else lock = x; }).catch(() => {}); };
    hold(); document.addEventListener("visibilitychange", hold); return () => { off = true; window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hold); lock?.release().catch(() => {}); };
  }, [loud]);
  const live = b5[b5.length - 1], end = live && live.time + ORZO.sec > now / 1000 ? live : null, shut = !marketOpen(k, now / 1000);
  const done = useMemo(() => (end ? b5.slice(0, -1) : b5), [b5, end]), stamp = done.length ? `${done.length}|${done[done.length - 1].time}|${done[done.length - 1].close}` : "";
  const calc = useMemo(() => { if (done.length < ORZO.back) return null; const t = done[done.length - 1].time, day = J.dayOf(new Date(t * 1000).toISOString()); return { m: held(done), u: quarterRange(done, ORZO.sec * 15)[done.length - 1], ev: events(done, t - 86400).filter((e) => J.dayOf(new Date(e.at * 1000).toISOString()) === day).reverse() }; }, [stamp]);   // eslint-disable-line react-hooks/exhaustive-deps -- closed candles only
  const top = calc?.ev[0];
  useEffect(() => {
    if (!calc) return; const t = top?.at ?? 0; if (told.current == null) { told.current = t; return; } if (!top || t <= told.current) return; told.current = t;
    if (loud && Date.now() / 1000 - t < 3 * ORZO.sec) { const s = say(top, (x) => Math.round(x + gap).toString(), h1); ring((top.side === "tető") === (top.kind === "tores"), `${P.inst(k)!.label}. ${s.head}.`); }
  }, [calc, top, loud, gap, h1, k]);
  const hang = btn ? <button className="gh" aria-pressed={loud} onClick={() => { const v = !loud; setLoud(v); try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* private mode */ } window.dispatchEvent(new Event("naplo-hang")); if (v) { wake(); setTimeout(() => ring(true, "Rendben, szólok."), 80); } }}>{loud ? "Hang bekapcsolva" : "Szóljon hangosan"}</button> : null;
  const name = small ? <div className="szf"><h3>Szintek · {inst.label}</h3>{hang}</div> : null;
  if (!calc || !live) return <div className={`szo${small ? " sm" : ""}`}>{name}<p className="szs">Nézem a szinteket…</p></div>;
  const rest = Math.max(0, Math.ceil(live.time + ORZO.sec - now / 1000)), px = live.close + off - gap, n = shut ? null : nowLine(calc.m, px, calc.u, f, `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, "0")}`, end);
  if (n && n.tone !== "folotte" && n.tone !== "kozel") n.hint = "Itt nincs mit nézni. Szólok, ha történik valami.";
  const list = calc.ev.slice(0, more ? undefined : small ? 1 : 2), few = small ? 1 : 2, way = (x: number) => num(Math.abs(x));
  return <div className={`szo ${n?.tone ?? ""}${small ? " sm" : ""}`}>
    {name}<div className="szt"><div role="status"><p className="szs">{n ? n.text : "A piac zárva."}</p>{n && !(small && n.tone === "csend") && <p className="szh">{n.hint}</p>}</div>
      <dl><div><dt>Tető</dt><dd>{calc.m.up ? f(calc.m.up.price) : "–"}</dd><dd>{calc.m.up ? `${way(calc.m.up.price - px)} ${calc.m.up.price >= px ? "van fölötte" : "ennyivel fölötte jár"}` : ""}</dd></div><div><dt>Padló</dt><dd>{calc.m.dn ? f(calc.m.dn.price) : "–"}</dd><dd>{calc.m.dn ? `${way(px - calc.m.dn.price)} ${px >= calc.m.dn.price ? "van alatta" : "ennyivel alatta jár"}` : ""}</dd></div></dl>
      {!small && hang}</div>
    {list.length > 0 && <ul>{list.map((e) => { const s = say(e, f, h1); return <li key={`${e.at}${e.level}`} className={(e.side === "tető") === (e.kind === "tores") ? "up" : "dn"}><time>{hhmm(e.at + ORZO.sec)}</time><p><b>{s.head}.</b> {s.body}</p></li>; })}</ul>}
    <p className="few">{calc.ev.length > few && <button className="ln" onClick={() => setMore(!more)}>{more ? "Kevesebb" : `Ma mind a ${calc.ev.length}`}</button>} {small ? "" : `Azt írja le, mi történt, nem azt, mi lesz${k === "GOLD" ? ": aranyon az ilyen áttörések nagyjából fele ment tovább" : ""}.`}</p>
  </div>;
}
