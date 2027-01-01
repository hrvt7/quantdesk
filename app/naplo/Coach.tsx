"use client";
import { marketOpen } from "@/lib/hours";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { MARK, type Now } from "@/lib/coach";
import { marketOf } from "@/lib/naplo";
import { n1, priced } from "@/lib/szam";
import Attekinto from "./Attekinto";
import Kep from "./Kep";
import Poz from "./Poz";
import { parts } from "./Uzenetek";
import { WORD } from "./Terv";
import { useNotes } from "./figyelo";
const Gomb = dynamic(() => import("./Gomb"), { ssr: false, loading: () => <div className="gomb" /> });

/** What the Coach has written (app/api/coach): a one-way chat, newest at the bottom. Nothing is answered here and nothing trades. */
export type Line = { id: string; at: string; kind: "near" | "left" | "signal" | "step" | "most" | "end" | "hour" | "big" | "bar" | "own" | "pic"; text: string; side?: number | null; now?: Now | null };
const TAG: Record<Line["kind"], string> = { near: "Készül", left: "Elmúlt", signal: "Jelzés", step: "Cél megvan", most: "Cél közel", end: "Lezárult", hour: "Helyzet", bar: "Zárás", big: "Nagy kép", own: "Pozíciód", pic: "" };
const day = (iso: string) => new Date(iso).toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest", month: "long", day: "numeric", weekday: "long" }), hm = (iso: string) => new Date(iso).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
export function useCoach(tok: string | null | undefined): Line[] | null {
  const [l, setL] = useState<Line[] | null>(null);
  useEffect(() => {
    if (!tok) return; let stop = false; const go = async () => { if (document.visibilityState === "hidden") return; const { data, error } = await supabase.rpc("naplo_coach", { token: tok }); if (!stop && !error && Array.isArray(data)) setL((data as Line[]).map((x) => { const [text, j] = x.text.split(MARK); if (!j) return x; try { return { ...x, text, now: JSON.parse(j) as Now }; } catch { return { ...x, text }; } })); };
    go(); const t = setInterval(go, 20000); document.addEventListener("visibilitychange", go); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", go); };
  }, [tok]);
  return l;
}
const Text = ({ s }: { s: string }) => <p>{parts(s).map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <span key={i}>{x.t}</span>))}</p>;
const cls = (x: Line) => `cm k-${x.kind} ${x.side && x.kind !== "end" ? (x.side > 0 ? "up" : "dn") : ""}`;
/** Where the price stands in the band: -1 at its bottom, 1 at its top, 0 without a band. */
const leanOf = (n?: Now | null) => { const lo = n?.rows.find((r) => r.what === "Sáv alja, kanóc")?.p, hi = n?.rows.find((r) => r.what === "Sáv teteje, kanóc")?.p; return n && lo != null && hi != null && hi > lo ? Math.max(-1, Math.min(1, ((n.px - lo) / (hi - lo)) * 2 - 1)) : 0; };
const MK: [string, string][] = [["GOLD", "Arany"], ["BTC", "Bitcoin"], ["ETH", "Ethereum"], ["SILVER", "Ezüst"], ["EURUSD", "EUR/USD"]];
/** The market a message is about: the server writes it into the id, gold has no mark. */
const marketIn = (x: Line) => /([A-Z]+)~/.exec(x.id)?.[1] ?? "GOLD", seenIn = (l: Line[] | null | undefined, m: string) => (l ?? []).filter((x) => marketIn(x) === m);
/** The newest picture of every market. */
export const pics = (l: Line[] | null | undefined) => { const o: Record<string, Now> = {}; for (const x of l ?? []) if (x.now) o[marketIn(x)] = x.now; return o; };
/** The Coach's picture of the minute, or null when it is older than ten minutes. */
export const picture = (l: Line[] | null | undefined) => { const n = seenIn(l, "GOLD").filter((x) => x.kind === "bar").at(-1)?.now; return n && Date.now() / 1000 - n.at < 600 ? n : null; };
export default function Coach({ lines: all, quotes, side }: { lines: Line[] | null; quotes?: Record<string, number> | null; side?: ReactNode }) {
  const [m, setM] = useState("GOLD"), lines = all && seenIn(all, m), mine = (k: string) => Object.entries(quotes ?? {}).find(([s]) => marketOf(s) === k)?.[1] ?? null, [tick, setTick] = useState<Record<string, number>>({}), live = (k: string) => mine(k) ?? tick[k] ?? null, price = live(m), { notes } = useNotes(), pic = (k: string): Now | null => { const n = seenIn(all, k).filter((x) => x.now).at(-1)?.now ?? null; return n && !n.plan ? { ...n, plan: notes?.find((x) => x.k === k)?.plan ?? null } : n; };   // a market whose own picture has no plan (a closed currency pair) borrows the market watch's, so the page uses one set of words
  const [only, setOnly] = useState(false), box = useRef<HTMLDivElement>(null), stick = useRef(true), big = (lines ?? []).filter((x) => x.kind === "big").at(-1), list = (lines ?? []).filter((x) => x.kind !== "big" && x.kind !== "pic" && (!only || x.kind === "signal" || ["end", "most", "step", "own"].includes(x.kind))), n = list.length;
  useEffect(() => { const b = box.current; if (b && stick.current) b.scrollTop = b.scrollHeight; }, [n, only]);
  // every market's spot price every three seconds (Dec 31, Ádám: "az oldalunk nem valós időben látja az árakat", "ne csak aranyon jöjjön azonnali ár, minden másra is"): the dollar index the Coach's levels are drawn from;
  // EUR/USD has no such index, there the exchange price minus the distance from a bank's quote that the server measured this minute. A closed market sends an old price, which is left out.
  const off = pic("EURUSD")?.off ?? null, offR = useRef(off); offR.current = off;
  useEffect(() => { let stop = false; const IX: [string, string][] = [["GOLD", "XAU-USD"], ["SILVER", "XAG-USD"], ["BTC", "BTC-USD"], ["ETH", "ETH-USD"]];
    const go = async () => { if (document.visibilityState === "hidden") return; const out: Record<string, number> = {};
      await Promise.all([...IX.map(async ([k, i]) => { try { const j = (await (await fetch(`https://www.okx.com/api/v5/market/index-tickers?instId=${i}`, { cache: "no-store" })).json()) as { data?: { idxPx: string; ts: string }[] }, d = j.data?.[0]; if (d && marketOpen(k, Date.now() / 1000) && Date.now() - Number(d.ts) < 30000 && Number(d.idxPx) > 0) out[k] = Number(d.idxPx);   /* a closed market keeps its last real price: the index goes on moving on holidays */ } catch { /* the picture of the minute stays */ } }),
        (async () => { try { if (offR.current == null || !marketOpen("EURUSD", Date.now() / 1000)) return; const j = (await (await fetch("https://api.binance.com/api/v3/ticker/price?symbol=EURUSDT", { cache: "no-store" })).json()) as { price?: string }; if (Number(j.price) > 0) out.EURUSD = Number(j.price) - offR.current; } catch { /* same */ } })()]);
      if (!stop) setTick(out); };
    go(); const t = setInterval(go, 3000); return () => { stop = true; clearInterval(t); }; }, []);
  // the sphere on the whole screen (Dec 31, Ádám: "teljes kijelzőre … a háttér maradjon"): the page keeps its background, everything else steps aside; where the browser can, its own frame goes too
  const [full, setFull] = useState(false), [mkts, setMkts] = useState(false);   // mkts: the market cards in a narrow column on the left of the full screen (Ádám: "bal oldalon lehessen lenyitni a piacokat, egymás alatt, mint mobilon")
  useEffect(() => { if (!full) return; const key = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); }, fs = () => { if (!document.fullscreenElement) setFull(false); }; window.addEventListener("keydown", key); document.addEventListener("fullscreenchange", fs); document.documentElement.requestFullscreen?.().catch(() => {});
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("fullscreenchange", fs); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); }; }, [full]);
  const bar = (lines ?? []).filter((x) => x.kind === "bar").at(-1), now = pic(m);
  return <div className="coach">
    <nav className="cmk" aria-label="Melyik piacot nézze">{MK.map(([k, name]) => { const n = pic(k), t = n?.plan ? n.plan.bias : (n?.trends ?? []).reduce((a, b) => a + b, 0), hot = seenIn(all, k).some((x) => x.kind === "signal" && Date.now() - Date.parse(x.at) < 4 * 3600e3); return <button key={k} aria-pressed={k === m} onClick={() => { setM(k); stick.current = true; }}><span>{name}{hot && <i title="Friss jelzés" aria-label="friss jelzés" />}</span><b>{n ? priced(k, () => n1(((p) => (p && Math.abs(p / n.px - 1) < 0.015 ? p : n.px))(live(k)))) : "–"}</b><small className={t > 0 ? "up" : t < 0 ? "dn" : ""}>{!n ? "zárva" : n.plan ? WORD(t) : t > 0 ? "Bika" : t < 0 ? "Medve" : "Vegyes"}</small></button>; })}</nav>
    <section className={`cag ${full ? "full" : ""}`} aria-label="A Coach most"><Gomb fine={full} lean={leanOf(now)} pulse={lines?.at(-1)?.id ?? ""} />
      <button className="cfs" onClick={() => setFull(!full)} aria-pressed={full} aria-label={full ? "Kilépés a teljes képernyőből" : "Teljes képernyő"} title={full ? "Kilépés (Esc)" : "Teljes képernyő"}><svg viewBox="0 0 24 24" aria-hidden="true">{full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg></button>
      {full && <Pop all={all} />}
      {full && side && <><button className={`cdt ${mkts ? "on" : ""}`} onClick={() => setMkts(!mkts)} aria-expanded={mkts} aria-controls="cdr">{mkts ? "Bezárom" : "Piacok"}</button><div id="cdr" className={`cdr ${mkts ? "on" : ""}`} role="region" aria-label="Piacok" tabIndex={mkts ? 0 : -1} inert={!mkts}>{mkts && side}</div></>}<p role="status"><b>{now?.head ?? (lines ? `Figyelem: ${MK.find(([k]) => k === m)![1]}` : "Betöltés…")}</b>{bar?.text.match(/<b>(.*)<\/b>/)?.[1]}</p></section>
    <section className="cd chat"><header><h2>Üzenetek</h2><div className="sg" role="group" aria-label="Mit mutasson"><button aria-pressed={!only} onClick={() => setOnly(false)}>Minden</button><button aria-pressed={only} onClick={() => setOnly(true)}>Csak jelzések</button></div></header>
      <div className="cms" ref={box} role="log" aria-label="A Coach üzenetei" tabIndex={0} onScroll={(e) => { const b = e.currentTarget; stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60; }}>
        {!lines ? <p className="few">Betöltés…</p> : !n ? <p className="few">{only ? "Még nem volt jelzés, amióta figyelek." : m === "GOLD" ? "Még nem írtam semmit. Reggel 8 és este 10 között óránként jelentkezem, jelzésnél azonnal." : "Itt még nem történt olyan, ami számít. Kitörésnél és jelzésnél írok."}</p>
          : list.map((x, i) => <div key={x.id} className="cmw">{(!i || day(list[i - 1].at) !== day(x.at)) && <h3>{day(x.at)}</h3>}<article className={cls(x)}><header><em>{TAG[x.kind]}</em><time dateTime={x.at}>{hm(x.at)}</time></header><Text s={x.text.replace(/\n+Vélemény, te döntesz\. Nem befektetési tanács\.$/, "")} /></article></div>)}
      </div></section>
    <div className="cside"><Attekinto />{!!now?.own?.length && <Poz now={now} price={price} />}{now ? <Kep key={m} now={now} price={price} big={big?.text} /> : <p className="few">{lines ? m === "GOLD" ? "Reggel 8 és este 10 között figyelem az aranyat." : "Ez a piac most zárva van, vagy egy percen belül itt lesz a kép." : "Betöltés…"}</p>}
      <p className="few">A szintek a múltból jönnek, nem jóslat. A Coach csak véleményt ír, nem nyit és nem zár semmit.</p></div>
  </div>;
}
/** On the full screen: a new message jumps up in the bottom right corner, stays for 18 seconds, then goes back into a small button that opens and closes the last ones. Routine quarter-hour lines stay out; a break of the band comes. */
const POP = 18000, worth = (x: Line) => x.kind !== "pic" && x.kind !== "big" && (x.kind !== "bar" || /kitört|első jel|visszazárt/.test(x.text.split("\n")[0]));
function Pop({ all }: { all: Line[] | null }) {
  const known = useRef<Set<string> | null>(null), [fresh, setFresh] = useState<string[]>([]), [open, setOpen] = useState(false), [hold, setHold] = useState(false), list = (all ?? []).filter(worth), nm = (x: Line) => MK.find(([k]) => k === marketIn(x))![1];
  useEffect(() => { if (!all) return; const ids = all.filter(worth).map((x) => x.id); if (!known.current) { known.current = new Set(ids); return; } const add = ids.filter((i) => !known.current!.has(i)); if (!add.length) return; add.forEach((i) => known.current!.add(i)); setFresh((f) => [...f, ...add].slice(-3)); setOpen(true); }, [all]);
  useEffect(() => { if (!open || hold || !fresh.length) return; const t = setTimeout(() => { setOpen(false); setFresh([]); }, POP); return () => clearTimeout(t); }, [open, hold, fresh]);
  const show = fresh.length ? list.filter((x) => fresh.includes(x.id)) : list.slice(-3);
  return <div className="cpop" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <div className="cpl" role="log" aria-live="polite" aria-label="A Coach új üzenetei">{open && show.map((x) => <article key={x.id} className={cls(x)}><header><em>{nm(x)} · {TAG[x.kind]}</em><time dateTime={x.at}>{hm(x.at)}</time></header><Text s={x.text.replace(/\n+(Vélemény|Terv), te döntesz\. Nem befektetési tanács\.$/, "")} /></article>)}{open && !show.length && <p className="few">Még nem jött üzenet.</p>}</div>
    <button className={`cpb ${fresh.length && !open ? "new" : ""}`} onClick={() => { setOpen(!open); if (open) setFresh([]); }} aria-expanded={open} aria-label={open ? "Üzenetek bezárása" : "Utolsó üzenetek megnyitása"}><svg viewBox="0 0 24 24" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5" />}</svg></button>
  </div>;
}
/** The small window on the overview: the last thing it said. */
export function CoachMini({ lines, go, lead }: { lines: Line[] | null; go: () => void; lead?: React.ReactNode }) {
  const last = (lines ?? []).filter((x) => !["big", "left", "bar", "pic"].includes(x.kind)).slice(-1);   // pic: the picture of the minute, its text is only the market's name if (!last.length) return null;
  return <section className="cd cmini"><header><h2>Coach</h2><button className="ln" onClick={go}>Megnyitom</button></header>{lead}{last.map((x) => <article key={x.id} className={cls(x)}><header><em>{TAG[x.kind]}</em><time dateTime={x.at}>{hm(x.at)}</time></header><Text s={x.text.replace(/\n+Vélemény, te döntesz\. Nem befektetési tanács\.$/, "")} /></article>)}</section>;
}
