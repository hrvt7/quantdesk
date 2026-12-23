"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INSTRUMENTS, TF_SEC, loadBars, type Bar, type TF } from "@/lib/market";
import { marketOpen } from "@/lib/hours";
import { fpx } from "@/lib/names";
import { supabase } from "@/lib/supabase";
import { onTicks } from "@/lib/ticks";
import { STATE, newsEvents, newsFor, read, ruleEvents, until, type Ev, type Rule, type Scene } from "@/lib/elo/events";
import type { EloScene } from "@/lib/elo/scene";

const MARKETS = [["GOLD", "Arany"], ["BTC", "Bitcoin"], ["ETH", "Ether"], ["EURUSD", "EUR/USD"]] as const;
const TFS = [["5m", "5p"], ["15m", "15p"], ["1h", "1ó"], ["4h", "4ó"]] as const;
type Key = (typeof MARKETS)[number][0];
const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit" });
const dayOf = (t: number) => { const d = new Date(t * 1000), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? "Ma" : d.toDateString() === y.toDateString() ? "Tegnap" : d.toLocaleDateString("hu-HU", { month: "long", day: "numeric" }); };

export default function Elo() {
  const [key, setKey] = useState<Key>("GOLD"), [tf, setTf] = useState<TF>("15m"), [three, setThree] = useState(true), [open, setOpen] = useState(false), [all, setAll] = useState(false), [away, setAway] = useState(false), [newsOpen, setNewsOpen] = useState(false);
  const [sc, setSc] = useState<Scene | null>(null), [rules, setRules] = useState<Rule[]>([]), [liveEv, setLiveEv] = useState<Ev[]>([]), [sel, setSel] = useState<string | null>(null), [toasts, setToasts] = useState<Ev[]>([]), [unread, setUnread] = useState(0);
  const [px, setPx] = useState<number | null>(null), [ref0, setRef0] = useState<number | null>(null), [now, setNow] = useState(0), [state, setState] = useState<"load" | "ok" | "err">("load"), [no3d, setNo3d] = useState(false), [loadedFor, setLoadedFor] = useState(""), [rulesFor, setRulesFor] = useState("");
  const cv = useRef<HTMLCanvasElement>(null), over = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null), head = useRef<HTMLElement>(null), panel = useRef<HTMLElement>(null), list = useRef<HTMLOListElement>(null), scene = useRef<EloScene | null>(null);
  const bars = useRef<Bar[]>([]), side = useRef<{ b15: Bar[]; d1: Bar[] }>({ b15: [], d1: [] }), known = useRef<Set<string> | null>(null), levels = useRef<Scene["levels"]>([]), hit = useRef<Record<string, number>>({}), lastPx = useRef<number | null>(null), openRef = useRef(open), keyRef = useRef(key), stick = useRef(true), allWas = useRef(false);
  openRef.current = open; keyRef.current = key;
  const inst = INSTRUMENTS.find((x) => x.key === key)!, id = `${key}-${tf}`, [ready, setReady] = useState(false);

  // start: remembered market, open panel on a wide screen, 3D scene
  useEffect(() => {
    try { const m = localStorage.getItem("elo:m"); if (m && MARKETS.some((x) => x[0] === m)) setKey(m as Key); } catch { /* private mode */ }
    setOpen(window.innerWidth >= 1000); setNow(Date.now()); const iv = setInterval(() => setNow(Date.now()), 15000); let dead = false;
    import("@/lib/elo/scene").then(({ EloScene: S }) => {
      if (dead || !cv.current || !over.current) return;
      try { scene.current = new S(cv.current, over.current, (p) => fpx(keyRef.current, p), matchMedia("(prefers-reduced-motion: reduce)").matches); scene.current.onPan = setAway; (window as unknown as { __elo?: EloScene }).__elo = scene.current; } catch { setNo3d(true); }
      setReady(true);
    }).catch(() => { setNo3d(true); setReady(true); });
    return () => { dead = true; clearInterval(iv); scene.current?.dispose(); scene.current = null; };
  }, []);

  // the chart keeps to the part of the screen that is not covered
  const fit = useCallback(() => {
    const r = root.current, h = head.current; if (!r || !h) return; const W = r.clientWidth, H = r.clientHeight, phone = W < 760, p = panel.current, axis = keyRef.current === "BTC" ? 64 : 70;
    const t = h.getBoundingClientRect().bottom + (phone ? 20 : 26);
    scene.current?.resize(W, H, phone ? { l: 6, t, r: axis, b: p ? H - p.offsetTop + 34 : 110 } : { l: 28, t, r: axis + 14 + (openRef.current && p ? W - p.offsetLeft : 0), b: 62 });
  }, []);
  useEffect(() => { if (!ready) return; fit(); const o = new ResizeObserver(fit); if (root.current) o.observe(root.current); if (head.current) o.observe(head.current); return () => o.disconnect(); }, [ready, fit, open, key, newsOpen]);
  useEffect(() => { scene.current?.view(three); }, [three, ready]);

  const compute = useCallback((k: Key, t: TF) => {
    const n = Date.now() / 1000, sec = TF_SEC[t], closed = bars.current.filter((b) => b.time + sec <= n && (k !== "GOLD" || marketOpen(k, b.time + sec / 2))); if (closed.length < 80) return;
    const s = read(closed, sec, side.current.b15, side.current.d1, k, n); levels.current = s.levels; setSc(s);
  }, []);

  // bars: load, then ticks between two reloads
  useEffect(() => {
    if (!ready) return; let off = false; const sec = TF_SEC[tf]; setState("load"); setSc(null); setLiveEv([]); setSel(null); setToasts([]); setUnread(0); known.current = null; bars.current = []; lastPx.current = null; hit.current = {};
    try { localStorage.setItem("elo:m", key); } catch { /* private mode */ }
    const day = inst.binance.startsWith("OKX:") ? ("1Dutc" as TF) : ("1d" as TF);
    const load = async () => {
      const [b, b15, d1] = await Promise.all([loadBars(inst.binance, tf, 500), loadBars(inst.binance, "15m", 300), loadBars(inst.binance, day, 40)]); if (off) return;
      bars.current = b; side.current = { b15, d1 }; const D = Math.floor(Date.now() / 864e5) * 86400; setRef0(d1.filter((x) => x.time < D).at(-1)?.close ?? null); setPx(b[b.length - 1].close);
      scene.current?.data(b, sec, true); compute(key, tf); setLoadedFor(id); setState("ok");
    };
    load().catch(() => { if (!off) setState("err"); });
    const tick = (p: number) => {
      const b = bars.current; if (!b.length) return; const slot = Math.floor(Date.now() / 1000 / sec) * sec, L = b[b.length - 1];
      if (slot > L.time) { b.push({ time: slot, open: p, high: p, low: p, close: p, volume: 0 }); if (b.length > 560) b.shift(); scene.current?.data(b, sec, false); setTimeout(() => !off && compute(key, tf), 400); }
      else { L.close = p; L.high = Math.max(L.high, p); L.low = Math.min(L.low, p); scene.current?.wake(); }
      setPx(p); const was = lastPx.current; lastPx.current = p; if (was == null) return;
      for (const l of levels.current) if ((was - l.price) * (p - l.price) < 0 && Date.now() - (hit.current[l.name] ?? 0) > 15 * 60e3) { hit.current[l.name] = Date.now(); const t = Date.now() / 1000, u = p > l.price; setLiveEv((e) => [...e, { id: `live-${l.name}-${Math.round(t)}`, t, kind: "szint", side: 0, title: `Az ár elérte: ${l.name}`, text: `${u ? "Alulról" : "Felülről"} érte el a ${fpx(key, l.price)} szintet. Áttörés csak akkor, ha a gyertya is túl zár rajta.`, price: l.price }]); }
    };
    const un = onTicks((o) => { if (o[key]) tick(o[key]); });
    const iv = setInterval(async () => {
      if (document.hidden) return;
      if (bars.current.length < 80) { load().catch(() => { if (!off) setState("err"); }); return; }   // the first load failed: try again
      try { const [n, b15] = await Promise.all([loadBars(inst.binance, tf, 4), loadBars(inst.binance, "15m", 100)]); if (off) return; const b = bars.current; for (const x of n) { const i = b.findIndex((q) => q.time === x.time); if (i >= 0) b[i] = x; else if (x.time > b[b.length - 1].time) b.push(x); } side.current.b15 = b15; scene.current?.data(b, sec, false); setPx(b[b.length - 1].close); compute(key, tf); setState("ok"); } catch { /* the next round tries again */ }
    }, 20000);
    return () => { off = true; un(); clearInterval(iv); };
  }, [key, tf, ready, inst, id, compute]);

  // entries of the tested rules
  useEffect(() => {
    let off = false; setRules([]); setRulesFor(""); const get = () => supabase.from("scalp_trades").select("id,strategy,timeframe,side,entry,stop,init_stop,target,status,opened_at,closed_at,exit_reason,r").eq("account", "lab").eq("symbol", key).order("opened_at", { ascending: false }).limit(80).then(({ data }) => { if (off) return; if (data) setRules(data as Rule[]); setRulesFor(key); });
    get(); const iv = setInterval(() => { if (!document.hidden) get(); }, 30000); return () => { off = true; clearInterval(iv); };
  }, [key]);

  const events = useMemo(() => {
    if (!sc) return []; const r = ruleEvents(rules, key).filter((e) => all || e.good), from = Date.now() / 1000 - 3 * 86400, m = new Map([...sc.events, ...r, ...newsEvents(key, now || Date.now()), ...liveEv].map((e) => [e.id, e]));
    return [...m.values()].filter((e) => e.t > from).sort((a, b) => a.t - b.t).slice(-70);
  }, [sc, rules, all, key, now, liveEv]);

  // what appears after the first reading is news: a card drops in
  useEffect(() => {
    if (!sc || loadedFor !== id || rulesFor !== key) return; const ids = events.map((e) => e.id); if (!known.current || allWas.current !== all) { allWas.current = all; known.current = new Set(ids); return; }
    const fresh = events.filter((e) => !known.current!.has(e.id)); fresh.forEach((e) => known.current!.add(e.id)); const recent = fresh.filter((e) => Date.now() / 1000 - e.t < 20 * 60);
    if (!recent.length) return; setToasts((t) => [...t, ...recent].slice(-2)); if (!openRef.current) setUnread((u) => u + recent.length); recent.forEach((e) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.id)), 9000));
  }, [events, sc, loadedFor, id, rulesFor, key, all]);

  const active = useMemo(() => { const e = sel ? events.find((x) => x.id === sel) : [...events].reverse().find((x) => x.entry && x.good && rules.some((r) => `in-${r.id}` === x.id && !r.closed_at && Date.now() - Date.parse(r.opened_at) < 40 * TF_SEC[tf] * 1000)); return e?.entry ? e : null; }, [events, sel, rules, tf]);
  useEffect(() => { if (!sc) return; scene.current?.draw([...sc.draws, ...(active?.entry ? [{ id: `z-${active.id}`, kind: "zone" as const, ...active.entry }] : [])]); }, [sc, active]);
  useEffect(() => { const l = list.current; if (!l || !open || !stick.current) return; const f = requestAnimationFrame(() => { l.scrollTop = l.scrollHeight; }); return () => cancelAnimationFrame(f); }, [events, open]);
  const pick = (e: Ev) => { setSel(e.id === sel ? null : e.id); if (e.id !== sel) scene.current?.focus(e.t); if (window.innerWidth < 760) setOpen(false); };
  const show = (o: boolean) => { stick.current = true; setOpen(o); if (o) setUnread(0); };

  const news = now ? newsFor(key, now) : [], chg = px != null && ref0 ? (px / ref0 - 1) * 100 : null, st = sc ? STATE[sc.regime] : null, last = events[events.length - 1], shut = !!now && !marketOpen(key, now / 1000);
  let day = "";
  return (
    <div className="elo" ref={root} data-open={open}>
      <canvas ref={cv} role="img" aria-label={`Élő ${tf} gyertyagrafikon: ${inst.label}. A gép megfigyeléseit az értesítések listája írja le.`} />
      <div className="el-over" ref={over} aria-hidden="true" />

      <header ref={head} className="el-head">
        <div className="el-row">
          <div className="glass elseg" role="group" aria-label="Piac">{MARKETS.map(([k, n]) => <button key={k} aria-pressed={k === key} onClick={() => setKey(k)}>{n}</button>)}</div>
          <div className="glass elseg sm" role="group" aria-label="Gyertya hossza">{TFS.map(([k, n]) => <button key={k} aria-pressed={k === tf} onClick={() => setTf(k)}>{n}</button>)}</div>
        </div>
        <div className="el-row el-now">
          <div className="el-px"><h1><span className="vh">{inst.label} </span>{px != null ? fpx(key, px) : "…"}</h1>{chg != null && <span className={chg >= 0 ? "up" : "dn"}>{chg >= 0 ? "+" : "−"}{Math.abs(chg).toFixed(2).replace(".", ",")}% ma</span>}</div>
          <button className="glass el-3d" aria-pressed={three} onClick={() => setThree(!three)}>{three ? "Szemből" : "3D"}</button>
        </div>
        <div className="el-facts">
          <p className="el-state" data-r={sc?.regime}><i aria-hidden="true" />{shut ? "Zárva a piac" : st ? st.title : state === "err" ? "Az árak most nem érhetők el" : "Olvasom a piacot…"}{st && !shut && <span>{st.text}</span>}</p>
          {news[0] && <button className="el-news" data-high={news[0].high && news[0].at - now < 24 * 3600e3} aria-expanded={newsOpen} onClick={() => setNewsOpen(!newsOpen)}><b>{news[0].name}</b> {until(news[0].at - now)}</button>}
          {newsOpen && <ul className="el-nl">{news.map((n) => <li key={n.key}><b>{n.name}</b><span>{n.when}</span></li>)}</ul>}
        </div>
      </header>

      {away && <button className="glass el-live" onClick={() => scene.current?.live()}>Vissza az élőhöz</button>}
      <div className="el-toasts" role="status">{!open && toasts.map((e) => <button key={e.id} className="glass el-toast" data-k={e.kind} data-s={e.side} onClick={() => { setToasts([]); pick(e); }}><b>{e.title}</b><span>{e.text}</span></button>)}</div>

      <aside ref={panel} className="glass el-panel" aria-label="Értesítések">
        {open ? <>
          <div className="el-ph"><h2>Értesítések</h2><label><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />minden szabály</label><button onClick={() => show(false)} aria-label="Értesítések becsukása"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button></div>
          <ol ref={list} tabIndex={0} onScroll={(e) => { const l = e.currentTarget; stick.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
            {events.map((e) => { const d = dayOf(e.t), sep = d !== day; day = d; return (
              <li key={e.id}>{sep && <p className="el-day">{d}</p>}
                <button className="el-ev" data-k={e.kind} data-s={e.side} aria-pressed={e.id === active?.id} onClick={() => pick(e)}>
                  <time>{hm(e.t)}</time><b>{e.title}</b><span>{e.text}</span>
                  {e.entry && <span className="el-lv"><em>belépő <strong>{fpx(key, e.entry.entry)}</strong></em><em>stop <strong>{fpx(key, e.entry.stop)}</strong></em>{e.entry.target != null && <em>cél <strong>{fpx(key, e.entry.target)}</strong></em>}</span>}
                  {e.note && <small>{e.note}</small>}
                </button></li>); })}
            {!events.length && <li className="el-empty">{state === "err" ? "Az árak most nem érhetők el, húsz másodperc múlva újra megpróbálom." : "Még nincs mit mutatni ezen a piacon."}</li>}
          </ol>
          <p className="el-foot">Gépi megfigyelések és tesztelt szabályok jelei. Nem befektetési tanács.</p>
        </> : <button className="el-pill" onClick={() => show(true)} aria-label={`Értesítések megnyitása${unread ? `, ${unread} új` : ""}`}>
          {unread > 0 && <em>{unread}</em>}<span>{last ? <><time>{hm(last.t)}</time> {last.title}</> : "Értesítések"}</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 12l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>}
      </aside>
      {no3d && <p className="el-no">Ez a böngésző nem tud 3D-t megjeleníteni, de az értesítések így is működnek.</p>}
    </div>
  );
}
