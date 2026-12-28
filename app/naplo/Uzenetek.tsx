"use client";
import { useEffect, useMemo, useRef, useState } from "react";

/** What our bot sent to Telegram, on the page as well: a small window for a new one, and all of them at the side. */
export type Msg = { id: number; at: string; kind: "own" | "channel"; body: string };
const KEY = "naplo.uzenet", get = () => { try { return Number(localStorage.getItem(KEY) ?? 0) || 0; } catch { return 0; } }, put = (n: number) => { try { localStorage.setItem(KEY, String(n)); } catch { /* private mode */ } };
const plain = (s: string) => s.replace(/<[^>]*>/g, "").replace(/https?:\/\/\S+/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
/** Telegram's own bold is kept, every other mark goes; nothing is put on the page as HTML. */
export const parts = (s: string) => s.trim().split(/(<b>[\s\S]*?<\/b>)/g).filter(Boolean).map((x) => ({ b: x.startsWith("<b>"), t: plain(x) }));
const Body = ({ s }: { s: string }) => <p>{parts(s).map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <span key={i}>{x.t}</span>))}</p>;
const when = (iso: string, now = Date.now()) => { const f = (o: Intl.DateTimeFormatOptions, t: number | string) => new Date(t).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", ...o }), d: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }; return `${f(d, iso) === f(d, now) ? "" : `${f(d, iso)} `}${f({ hour: "2-digit", minute: "2-digit" }, iso)}`; };
const TABS = [["own", "Neked"], ["channel", "Csatorna"]] as const;

export function Bell({ msgs }: { msgs: Msg[] | null }) {
  const [open, setOpen] = useState(false), [tab, setTab] = useState<Msg["kind"]>("own"), [read, setRead] = useState(0), [pop, setPop] = useState<Msg[]>([]), last = useRef<number | null>(null), btn = useRef<HTMLButtonElement>(null), shown = useRef(false); shown.current = open;
  const top = msgs?.[msgs.length - 1]?.id ?? 0, list = useMemo(() => (msgs ?? []).filter((m) => m.kind === tab).reverse(), [msgs, tab]), fresh = (msgs ?? []).filter((m) => m.kind === "own" && m.id > read).length;
  useEffect(() => { setRead(get()); }, []);
  // only what arrives while the page is open pops up, and only his own messages: the channel would be noise here
  useEffect(() => {
    if (!msgs) return; if (last.current == null) { last.current = top; return; }
    const add = msgs.filter((m) => m.id > last.current! && m.kind === "own"); last.current = Math.max(last.current, top); if (!add.length || shown.current) return;
    setPop((x) => [...x, ...add].slice(-3)); const ids = new Set(add.map((m) => m.id)); setTimeout(() => setPop((x) => x.filter((m) => !ids.has(m.id))), 9000);
  }, [msgs, top]);
  useEffect(() => { if (open && top) { put(top); setRead(top); } }, [open, top]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  const show = () => { setPop([]); setTab("own"); setOpen(true); };
  return (<>
    <button ref={btn} type="button" className="bell" aria-label={fresh ? `Üzenetek, ${fresh} új` : "Üzenetek"} aria-expanded={open} onClick={() => (open ? setOpen(false) : show())}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 1112 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20h4" /></svg>{fresh > 0 && <i>{fresh > 9 ? "9+" : fresh}</i>}
    </button>
    <div className="pops" role="status" aria-live="polite">{pop.map((m) => <button key={m.id} type="button" onClick={show}><small>Telegram, {when(m.at)}</small><Body s={m.body} /></button>)}</div>
    {open && <section className="msgs" aria-label="Telegram üzenetek">
      <header><h2>Üzenetek</h2><button type="button" className="x" aria-label="Bezárás" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
      <div className="sg" role="group" aria-label="Melyik üzenetek">{TABS.map(([k, n]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
      <ul>{list.map((m) => <li key={m.id}><time dateTime={m.at}>{when(m.at)}</time><Body s={m.body} /></li>)}</ul>
      {!list.length && <p className="few">{msgs ? "Még nincs itt üzenet. A mostantól küldöttek jelennek meg." : "Betöltés…"}</p>}
    </section>}
  </>);
}
