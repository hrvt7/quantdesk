"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { positions, type Pos } from "@/lib/kartya";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";

// pictures are made on the server one or two at a time and kept for the visit
const made = new Map<string, string>(), wait: (() => void)[] = []; let busy = 0;
const turn = () => new Promise<void>((ok) => { const go = () => { busy++; ok(); }; if (busy < 2) go(); else wait.push(go); }), done = () => { busy--; wait.shift()?.(); };
async function picture(id: string): Promise<string | null> {
  if (made.has(id)) return made.get(id)!; await turn();
  try {
    if (made.has(id)) return made.get(id)!; let token = ""; try { token = localStorage.getItem("naplo.tok") ?? ""; } catch { /* private mode */ }
    const r = await fetch("/api/kartya", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, id }) }); if (r.status === 422) return null; if (!r.ok) throw new Error(String(r.status));
    const u = URL.createObjectURL(await r.blob()); made.set(id, u); return u;
  } finally { done(); }
}
const when = (iso: string) => new Date(iso).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const fileName = (p: Pos) => `hrvt-${p.key.replace(/[^A-Za-z0-9]+/g, "").toLowerCase()}-${p.side === "buy" ? "long" : "short"}-${p.open.slice(0, 16).replace(/[^0-9]/g, "")}.png`;
const say = (p: Pos) => `${P.inst(p.key)?.label ?? p.key} ${p.side === "buy" ? "vétel" : "eladás"}, ${when(p.open)}`;
async function share(p: Pos, url: string) { try { const f = new File([await (await fetch(url)).blob()], fileName(p), { type: "image/png" }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); } catch { /* closed by the user */ } }
function Tile({ p, show }: { p: Pos; show: (p: Pos) => void }) {
  const box = useRef<HTMLLIElement>(null), [url, setUrl] = useState<string | null | undefined>(made.get(p.id)), [bad, setBad] = useState(false), [go, setGo] = useState(0);
  useEffect(() => {
    if (url || !box.current) return; let stop = false;
    const io = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; io.disconnect(); setBad(false); picture(p.id).then((u) => { if (!stop) setUrl(u); }).catch(() => { if (!stop) setBad(true); }); }, { rootMargin: "300px" });
    io.observe(box.current); return () => { stop = true; io.disconnect(); };
  }, [p.id, url, go]);
  if (url === null) return null;
  return <li ref={box}>
    {url ? <button className="gi" onClick={() => show(p)} aria-label={`${say(p)}: megnyitás nagyban`}><img src={url} alt={`Megosztható kártya: ${say(p)}`} width={1080} height={1920} /></button> : <div className={`gi ${bad ? "" : "ld"}`}>{bad && <button className="ln" onClick={() => setGo(go + 1)}>Nem sikerült. Újra</button>}</div>}
    <p><span>{when(p.open)}</span>{url && <a className="ln" href={url} download={fileName(p)}>Letöltés</a>}</p>
  </li>;
}
/** Gallery of share pictures, one for every closed position of the account being looked at, losers too. */
export default function Kozossegi({ list, guest }: { list: J.Trade[]; guest: boolean }) {
  const [tab, setTab] = useState<"mind" | "nyero" | "buko">("mind"), [big, setBig] = useState<Pos | null>(null), [can, setCan] = useState(false);
  const all = useMemo(() => positions(list).filter((p) => { const i = P.inst(p.key); return i && !i.stock; }), [list]), rows = all.filter((p) => tab === "mind" || (tab === "nyero") === p.net >= 0), url = big ? made.get(big.id) : undefined;
  useEffect(() => { setCan(typeof navigator !== "undefined" && !!navigator.canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] })); }, []);
  useEffect(() => { if (!big) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [big]);
  if (guest) return <p className="few">Próbanézetben nem készül kártya: a kép mindig a számláról beérkezett, valódi kötésekből készül.</p>;
  if (!all.length) return null;
  return <>
    <div className="sg tabs" role="tablist" aria-label="Kártyák szűrése">{([["mind", `Mind (${all.length})`], ["nyero", "Nyerők"], ["buko", "Bukók"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    <p className="few">Minden lezárt kötésedről készül egy megosztható kép, a bukókról is. Amit egyszerre nyitottál és együtt zártál, az egy kártya, díjakkal együtt számolva.</p>
    {rows.length ? <ul className="gal">{rows.map((p) => <Tile key={p.id} p={p} show={setBig} />)}</ul> : <p className="few">Ebben az időszakban nincs ilyen kötés.</p>}
    {big && url && <div className="gbx" role="dialog" aria-modal="true" aria-label={say(big)} onClick={() => setBig(null)}><div onClick={(e) => e.stopPropagation()}><img src={url} alt={`Megosztható kártya: ${say(big)}`} width={1080} height={1920} />
      <p><a className="gh" href={url} download={fileName(big)}>Letöltés</a>{can && <button className="gh" onClick={() => share(big, url)}>Megosztás</button>}<button className="gh" autoFocus onClick={() => setBig(null)}>Bezár</button></p></div></div>}
  </>;
}
