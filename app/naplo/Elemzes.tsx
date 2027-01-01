"use client";
import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import * as E from "@/lib/elemzes";
import * as J from "@/lib/naplo";
import * as P from "@/lib/piacok";
import Terv, { Kepek } from "./Terv";

export type Fresh = { k: string; key: string; side: number; at: number };
export type Stat = { k: string; key: string; side: number; n: number; ok: number };
export type Feed = { notes: Map<string, E.Note>; fresh: Fresh[]; stats: Stat[] } | null;
const BP = { timeZone: "Europe/Budapest" } as const, hhmm = (t: number) => new Date(t).toLocaleTimeString("hu-HU", { ...BP, hour: "2-digit", minute: "2-digit" });
const OLD = 300000, cls = (d: number) => (d > 0 ? "up" : d < 0 ? "dn" : "");
/** What the lab has already measured about a signal on this market: said next to it, so a picture is not taken for a proven rule. */
const MEASURED: Record<string, string> = {
  "GOLD|absorb|-1": "Mérve 11,5 hónapon, 149 eset: eladásra az esetek 51%-a nyert, a bizonyításhoz ez kevés volt.",
  "GOLD|absorb|1": "Mérve 11,5 hónapon: vételre nem volt nyereséges.",
  "GOLD|fake|1": "Hasonló szabályt mértünk 20 hónapon, egyperces belépővel: önmagában nem adott előnyt.", "GOLD|fake|-1": "Hasonló szabályt mértünk 20 hónapon, egyperces belépővel: önmagában nem adott előnyt.",
};

/** The stored readings of every market, asked again every half minute while the page is seen. */
export function useElemzes(): Feed {
  const [d, set] = useState<Feed>(null);
  useEffect(() => {
    let stop = false; const load = () => { if (document.visibilityState !== "visible") return; fetch("/api/elemzes").then((r) => (r.ok ? r.json() : Promise.reject())).then((x: { notes: E.Note[]; fresh: Fresh[]; stats: Stat[] }) => { if (!stop) set({ notes: new Map(x.notes.map((n) => [n.k, n])), fresh: x.fresh, stats: x.stats }); }).catch(() => {}); };
    load(); const t = setInterval(load, 30000); document.addEventListener("visibilitychange", load); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, []);
  return d;
}

/** What started in the last half hour on the followed markets; nothing when nothing did. */
export function Fordul({ feed, keys, open }: { feed: Feed; keys: string[]; open: (k: string) => void }) {
  const [now, setNow] = useState(() => Date.now()); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const seen = new Set<string>(), list = (feed?.fresh ?? []).filter((e) => now - e.at < 1800000 && keys.includes(e.k) && E.NAMES[e.key]?.[e.side > 0 ? 0 : 1] && !seen.has(`${e.k}|${e.key}`) && !!seen.add(`${e.k}|${e.key}`)).slice(0, 6);
  if (!list.length) return null;
  return <section className="cd strip"><h2>Most fordul</h2><ul className="at">{list.map((e) => <li key={`${e.k}|${e.key}`}><button className="ln" onClick={() => open(e.k)}>{P.inst(e.k)?.label}</button><span>{E.NAMES[e.key][e.side > 0 ? 0 : 1]}</span><em className={cls(e.side)}>{hhmm(e.at)}</em></li>)}</ul></section>;
}

/** The reading on a market card: one line, and a window with everything behind it. gap: the broker's price minus ours. */
export default function Elemzes({ k, feed, gap, on, setOn, trades }: { k: string; feed: Feed; gap: number; on: boolean; setOn: (on: boolean) => void; trades: J.Trade[] }) {
  const n = feed?.notes.get(k), inst = P.inst(k)!, [now, setNow] = useState(() => Date.now()); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const kep = useContext(Kepek)[k], plan = kep?.plan ?? null;
  if (!n) return null;
  const fb = (x: number) => x.toLocaleString("hu-HU", { minimumFractionDigits: inst.digits, maximumFractionDigits: inst.digits }), f = (x: number) => fb(x + gap), old = now - n.at > OLD, c = E.confirm(n);
  const pl = plan && now / 1000 - kep!.at < (kep!.shut ? 4 * 86400 : 900) ? plan : null, terv = pl && <Terv t={pl} px={kep!.px} m={k} />;   // the Coach's plan (lib/terv.ts), in its own spot prices
  if (n.shut) return <div className="elz"><p className="few">Élő elemzés: a piac zárva, nyitás után újra számolom.</p>{pl && <><button className="aib" onClick={() => setOn(true)} aria-haspopup="dialog">Terv a nyitásra</button>{on && <Zarva label={inst.label} close={() => setOn(false)}>{terv}</Zarva>}</>}</div>;
  if (old) return <div className="elz"><p className="few">Az élő elemzés most nem frissül, az utolsó {hhmm(n.at)}-kor készült.</p></div>;
  return <div className="elz">
    <p className="elw"><b className={cls(n.lean)}>{E.LEAN[String(n.lean)]}</b><small>{n.up.length} jel föl, {n.dn.length} le{n.thin ? " · vékony piac" : ""} · {hhmm(n.at)}</small></p>
    <button className="aib" onClick={() => setOn(true)} aria-haspopup="dialog">Élő elemzés</button>
    {c.t && <p className="elc">{E.fill(c.t, c.p, f)}</p>}
    {on && <Window terv={terv} n={n} feed={feed!} label={inst.label} f={f} fb={fb} gap={gap} trades={trades} close={() => setOn(false)} />}
  </div>;
}

function Window({ terv, n, feed, label, f, fb, gap, trades, close }: { terv?: ReactNode; n: E.Note; feed: NonNullable<Feed>; label: string; f: (x: number) => string; fb: (x: number) => string; gap: number; trades: J.Trade[]; close: () => void }) {
  const box = useRef<HTMLButtonElement>(null), c = E.confirm(n), mine = trades.filter((t) => !t.close && J.marketOf(t.sym) === n.k), pos = E.position(n, mine, gap, fb);
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (x: KeyboardEvent) => { if (x.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; was?.focus?.(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const extra = (r: E.Row) => {
    const since = feed.fresh.find((e) => e.k === n.k && e.key === r.id && e.side === r.side), s = feed.stats.find((e) => e.k === n.k && e.key === r.id && e.side === r.side), m = MEASURED[`${n.k}|${r.id}|${r.side}`];
    const own = s && s.n >= 20 ? `Itt eddig ${s.n} esetből ${s.ok} után állt egy órával később erre az ár (${Math.round((s.ok / s.n) * 100)}%).` : s ? `Itt még gyűjtöm: ${s.n} lezárt eset.` : "";
    return [since ? `${hhmm(since.at)} óta.` : "", m ?? "", own].filter(Boolean).join(" ");
  };
  const rows = (l: E.Row[], k: string) => (l.length ? <ul className={`ell ${k}`.trim()}>{l.map((r) => { const x = extra(r); return <li key={r.id}>{E.fill(r.t, r.p, f)}{x && <small>{x}</small>}</li>; })}</ul> : <p className="few">Most semmi.</p>);
  const lv = [...n.levels.map((l) => ({ p: l.p, what: l.what, side: l.side as number })), { p: n.px, what: "az ár most", side: 0 }].sort((a, z) => z.p - a.p);
  return createPortal(<div className="nj ovp"><div className="ov mid" onClick={(x) => x.target === x.currentTarget && close()}><div className="asw" role="dialog" aria-modal="true" aria-label={`Élő elemzés, ${label}`}>
    <header><div><small>Élő elemzés · {hhmm(n.at)}</small><h2>{label}</h2></div><button ref={box} className="gh" onClick={close}>Bezár</button></header>
    <p className="asl"><strong className={cls(n.lean)}>{E.LEAN[String(n.lean)]}</strong><span>{f(n.px)}</span><span className="few">{n.up.length} jel föl, {n.dn.length} le</span></p>
    {c.t && <p>{E.fill(c.t, c.p, f)}</p>}
    {n.thin && <p className="few">Most vékony a piac: a szokásosnál jóval kevesebb kötés megy, a jelek gyengébbek.</p>}
    {pos.length > 0 && <section><h3>A nyitott kötésed</h3>{pos.map((t) => <p key={t}>{t}</p>)}</section>}
    <section><h3>Felfelé mutat</h3>{rows(n.up, "eu")}</section>
    <section><h3>Lefelé mutat</h3>{rows(n.dn, "ed")}</section>
    {n.obs.length > 0 && <section><h3>Jó tudni</h3>{rows(n.obs, "")}</section>}
    {terv}
    {n.levels.length > 0 && <section><h3>Szintek</h3><dl className="kv elv">{lv.map((l) => <div key={`${l.side}${l.p}`} className={l.side ? "" : "now"}><dt>{l.what}</dt><dd>{f(l.p)}</dd></div>)}</dl></section>}
    <p className="few">{n.flow ? "Számolt adat, AI nélkül. A vétel és eladás, a nyitott kötések és az ajánlatok az OKX határidős piacáról jönnek, ötperces bontásban, percenként újraszámolva." : "Számolt adat, AI nélkül. Devizánál nincs nyilvános vétel–eladás adat, itt csak az ár alakja és a szintek számítanak."}{gap ? " Az árakat a brókered árára számolom át." : ""} Hogy egy jel után merre ment az ár, azt innentől magam mérem, és ide írom. Háttér, nem belépőjel.</p>
  </div></div></div>, document.body);
}

/** The window of a closed market: only the plan for the reopening. */
function Zarva({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLButtonElement>(null);
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (x: KeyboardEvent) => { if (x.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; was?.focus?.(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return createPortal(<div className="nj ovp"><div className="ov mid" onClick={(x) => x.target === x.currentTarget && close()}><div className="asw" role="dialog" aria-modal="true" aria-label={`Terv a nyitásra, ${label}`}>
    <header><div><small>Terv a nyitásra</small><h2>{label}</h2></div><button ref={box} className="gh" onClick={close}>Bezár</button></header>{children}<p className="few">Az utolsó nyitott óra gyertyáiból, óránként újraszámolva. Háttér, nem belépőjel.</p></div></div></div>, document.body);
}
