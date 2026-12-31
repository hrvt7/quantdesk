"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { MARK, type Now } from "@/lib/coach";
import Kep from "./Kep";
import Poz from "./Poz";
import { parts } from "./Uzenetek";
const Gomb = dynamic(() => import("./Gomb"), { ssr: false, loading: () => <div className="gomb" /> });

/** What the Coach has written (app/api/coach): a one-way chat, newest at the bottom. Nothing is answered here and nothing trades. */
export type Line = { id: string; at: string; kind: "near" | "left" | "signal" | "step" | "most" | "end" | "hour" | "big" | "bar" | "own"; text: string; side?: number | null; now?: Now | null };
const TAG: Record<Line["kind"], string> = { near: "Készül", left: "Elmúlt", signal: "Jelzés", step: "Cél megvan", most: "Cél közel", end: "Lezárult", hour: "Helyzet", bar: "Zárás", big: "Nagy kép", own: "Pozíciód" };
const day = (iso: string) => new Date(iso).toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest", month: "long", day: "numeric", weekday: "long" }), hm = (iso: string) => new Date(iso).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
export function useCoach(tok: string | null | undefined): Line[] | null {
  const [l, setL] = useState<Line[] | null>(null);
  useEffect(() => {
    if (!tok) return; let stop = false; const go = async () => { if (document.visibilityState === "hidden") return; const { data, error } = await supabase.rpc("naplo_coach", { token: tok }); if (!stop && !error && Array.isArray(data)) setL((data as Line[]).map((x) => { const [text, j] = x.text.split(MARK); if (!j) return x; try { return { ...x, text, now: JSON.parse(j) as Now }; } catch { return { ...x, text }; } })); };
    go(); const t = setInterval(go, 20000); document.addEventListener("visibilitychange", go); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", go); };
  }, [tok]);
  return l;
}
const n1 = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }), n0 = (x: number) => String(Math.round(x));
const Text = ({ s }: { s: string }) => <p>{parts(s).map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <span key={i}>{x.t}</span>))}</p>;
const cls = (x: Line) => `cm k-${x.kind} ${x.side && x.kind !== "end" ? (x.side > 0 ? "up" : "dn") : ""}`;
/** Where the price stands in the band: -1 at its bottom, 1 at its top, 0 without a band. */
const leanOf = (n?: Now | null) => { const lo = n?.rows.find((r) => r.what === "Sáv alja, kanóc")?.p, hi = n?.rows.find((r) => r.what === "Sáv teteje, kanóc")?.p; return n && lo != null && hi != null && hi > lo ? Math.max(-1, Math.min(1, ((n.px - lo) / (hi - lo)) * 2 - 1)) : 0; };
/** The Coach's picture of the minute, or null when it is older than ten minutes. */
export const picture = (l: Line[] | null | undefined) => { const n = (l ?? []).filter((x) => x.kind === "bar").at(-1)?.now; return n && Date.now() / 1000 - n.at < 600 ? n : null; };
export default function Coach({ lines, price }: { lines: Line[] | null; price?: number | null }) {
  const [only, setOnly] = useState(false), box = useRef<HTMLDivElement>(null), stick = useRef(true), big = (lines ?? []).filter((x) => x.kind === "big").at(-1), list = (lines ?? []).filter((x) => x.kind !== "big" && (!only || x.kind === "signal" || ["end", "most", "step", "own"].includes(x.kind))), n = list.length;
  useEffect(() => { const b = box.current; if (b && stick.current) b.scrollTop = b.scrollHeight; }, [n, only]);
  const bar = (lines ?? []).filter((x) => x.kind === "bar").at(-1), now = bar?.now;
  return <div className="coach">
    <section className="cag" aria-label="A Coach most"><Gomb lean={leanOf(now)} pulse={lines?.at(-1)?.id ?? ""} /><p role="status"><b>{now?.head ?? (lines ? "Figyelem az aranyat" : "Betöltés…")}</b>{bar?.text.match(/<b>(.*)<\/b>/)?.[1]}</p></section>
    <section className="cd chat"><header><h2>Üzenetek</h2><div className="sg" role="group" aria-label="Mit mutasson"><button aria-pressed={!only} onClick={() => setOnly(false)}>Minden</button><button aria-pressed={only} onClick={() => setOnly(true)}>Csak jelzések</button></div></header>
      <div className="cms" ref={box} role="log" aria-label="A Coach üzenetei" tabIndex={0} onScroll={(e) => { const b = e.currentTarget; stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60; }}>
        {!lines ? <p className="few">Betöltés…</p> : !n ? <p className="few">{only ? "Még nem volt jelzés, amióta figyelek." : "Még nem írtam semmit. Reggel 8 és este 10 között óránként jelentkezem, jelzésnél azonnal."}</p>
          : list.map((x, i) => <div key={x.id} className="cmw">{(!i || day(list[i - 1].at) !== day(x.at)) && <h3>{day(x.at)}</h3>}<article className={cls(x)}><header><em>{TAG[x.kind]}</em><time dateTime={x.at}>{hm(x.at)}</time></header><Text s={x.text.replace(/\n+Vélemény, te döntesz\. Nem befektetési tanács\.$/, "")} /></article></div>)}
      </div></section>
    <div className="cside">{!!now?.own?.length && <Poz now={now} price={price} />}{now ? <Kep now={now} price={price} big={big?.text} /> : <p className="few">{lines ? "Reggel 8 és este 10 között figyelem az aranyat." : "Betöltés…"}</p>}
      <p className="few">A szintek a múltból jönnek, nem jóslat. A Coach csak véleményt ír, nem nyit és nem zár semmit.</p></div>
  </div>;
}
/** The small window on the overview: the last thing it said. */
export function CoachMini({ lines, go }: { lines: Line[] | null; go: () => void }) {
  const last = (lines ?? []).filter((x) => !["big", "left", "bar"].includes(x.kind)).slice(-1); if (!last.length) return null;
  return <section className="cd cmini"><header><h2>Coach</h2><button className="ln" onClick={go}>Megnyitom</button></header>{last.map((x) => <article key={x.id} className={cls(x)}><header><em>{TAG[x.kind]}</em><time dateTime={x.at}>{hm(x.at)}</time></header><Text s={x.text.replace(/\n+Vélemény, te döntesz\. Nem befektetési tanács\.$/, "")} /></article>)}</section>;
}
