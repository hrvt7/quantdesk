"use client";
import Brand from "./Brand";
import { createPortal } from "react-dom";
import * as A from "@/lib/asszisztens";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { MACRO, fmtHu } from "@/lib/macro";
import { loadBars, type Bar, type TF } from "@/lib/market";
import * as P from "@/lib/piacok";
import Picker from "./Picker";
import { marketOpen } from "@/lib/hours";
import { supabase } from "@/lib/supabase";
import * as J from "@/lib/naplo";
import Live from "./Live";
import Exits from "./Exits";
import Kozossegi from "./Kozossegi";
import Reszlet from "./Piackartya";
import { useGap } from "./gap";
import { Fordul, useElemzes } from "./Elemzes";
import { Belepok, Miert, WhyPick } from "./Belepo";
import Riport from "./Riport";
import Strategiak from "./Strategiak";
import Coach, { CoachMini, pics, picture, useCoach, type Line } from "./Coach";
import { Kepek } from "./Terv";
import Piacfigyelo from "./Piacfigyelo";
import Kartyak from "./Kartyak";
import Idovonal from "./Idovonal";
import * as X from "@/lib/esely";
import { Bell, type Msg } from "./Uzenetek";
import { bookedToday, guard, type Guard } from "@/lib/prop";
import Load, { type Loaded } from "./Load";
import { Gauge, Bars, Curve, Flow, Heat, Radar, Ring, Spark } from "./charts";

type View = "iranyito" | "coach" | "chart" | "strategiak" | "piacok" | "naplo" | "szokasok" | "szamla" | "naptar" | "riport" | "kozossegi";
const NAV: [View, string, string][] = [
  ["iranyito", "Irányítópult", "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5"],
  ["coach", "Coach", "M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5"],
  ["chart", "Chart", "M7 4v3M7 15v4M5 7h4v8H5zM16 3v4M16 13v6M14 7h4v6h-4z"],
  ["strategiak", "Stratégiák", "M4 19h16M4 15l5-6 4 3 7-8M15 4h5v5"],
  ["piacok", "Piacok", "M3 17l6-6 4 4 8-9M15 6h6v6"],
  ["naplo", "Napló", "M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"],
  ["szokasok", "Szokások", "M12 21a9 9 0 110-18 9 9 0 010 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01"],
  ["szamla", "Számlák", "M4 7h15v12H4zM4 7l11-3v3M15 13h4M15 13h.01"],
  ["naptar", "Naptár", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"],
  ["riport", "Riport", "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"],
  ["kozossegi", "Közösségi", "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01"],
];
const eur = (x: number, d = 0) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(x).toLocaleString("hu-HU", { maximumFractionDigits: d, minimumFractionDigits: d })} ${J.unit.s}`;
const abs = (x: number) => `${Math.abs(x).toLocaleString("hu-HU", { maximumFractionDigits: 0 })} ${J.unit.s}`;
const num = (x: number, d: number) => x.toLocaleString("hu-HU", { maximumFractionDigits: d, minimumFractionDigits: d });
const pct = (x: number) => `${x < 0 ? "−" : "+"}${num(Math.abs(x), 2)}%`;
const tone = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : "");
const at = (iso: string) => new Date(iso).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const span = (s: number) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), z = (x: number) => String(x).padStart(2, "0"); return d ? `${d} nap ${h} óra` : h ? `${h} ó ${z(m)} p` : `${m}:${z(Math.floor(s % 60))}`; };
const clock = (t: number) => new Date(Math.round(t / 60000) * 60000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "numeric", minute: "2-digit" });
const dayName = (now: number, t: number) => { const d = (x: number) => J.dayOf(new Date(x).toISOString()); return d(t) === d(now) ? "ma" : d(t) === d(now + 864e5) ? "holnap" : new Date(t).toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest", weekday: "long" }); };
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } } };

const NONE: P.Pick[] = [];
type Mk = { key: string; label: string; digits: number; px: number; ch: number; spark: number[]; tr: number[]; rec: { n: number; ok: number }; move: ReturnType<typeof J.movement>; typ: number; shut: boolean; lv: ReturnType<typeof A.levels> };
const seen = new Map<string, Bar[]>();   // candles already here: only the newest ones are asked for again
async function bars(i: { key: string; binance: string }, tf: TF, n: number): Promise<Bar[]> {
  const id = `${i.key}|${tf}`, old = seen.get(id), ask = async (k: number) => { try { return await loadBars(i.binance, tf, k); } catch { await new Promise((r) => setTimeout(r, 1500)); return loadBars(i.binance, tf, k); } };
  if (old) { const x = (await ask(6)).slice(1); if (x.length && old[old.length - 1].time >= x[0].time) { const v = [...old.filter((b) => b.time < x[0].time), ...x].slice(-n); seen.set(id, v); return v; } }
  const v = await ask(n); if (!v.length) throw new Error("nincs ár"); seen.set(id, v); return v;
}
/** Live state of the followed markets, in the trader's order. OKX is asked for one thing at a time, it refuses a crowd. */
function useMarkets(list: P.Pick[]) {
  const [m, setM] = useState<Record<string, Mk>>({}), [no, setNo] = useState<string[]>([]), ids = list.map(([k]) => k).join();
  useEffect(() => {
    let stop = false, busy = false; const keys = ids.split(",").filter(Boolean);
    const one = async (key: string) => {
      const i = P.inst(key); if (!i) return;
      try {
        const okx = i.binance.startsWith("OKX:"), get = [() => bars(i, "1h", 1000), () => bars(i, "4h", 600), () => bars(i, "1d", 230)], r: Bar[][] = []; if (okx) for (const g of get) { if (stop) return; r.push(await g()); } else r.push(...(await Promise.all(get.map((g) => g()))));
        const [h1, h4, d1] = r, now = Date.now() / 1000, done = (b: Bar[], s: number) => b.filter((x) => x.time + s <= now), a = done(h1, 3600), b = done(h4, 14400), px = h1[h1.length - 1].close, ref = h1.filter((x) => x.time <= now - 86400).pop()?.close ?? h1[0].close;
        const v: Mk = { key, label: i.label, digits: i.digits, px, ch: (px / ref - 1) * 100, spark: h1.slice(-48).map((x) => x.close), tr: [J.trend(a), J.trend(b), J.trend(done(d1, 86400))], rec: J.trendRecord(b), move: J.movement(a, (t) => marketOpen(key, t)), typ: J.typicalDay(a.filter((x) => marketOpen(key, x.time) && marketOpen(key, x.time - 86400))), shut: !marketOpen(key, now), lv: A.levels(d1, key, px, now) };
        if (!stop) { setM((x) => ({ ...x, [key]: v })); setNo((x) => (x.includes(key) ? x.filter((k) => k !== key) : x)); }
      } catch { if (!stop) setNo((x) => (x.includes(key) ? x : [...x, key])); }
    };
    const all = async () => { if (busy) return; busy = true; const okx = keys.filter((k) => P.inst(k)?.binance.startsWith("OKX:")); await Promise.all([...keys.filter((k) => !okx.includes(k)).map(one), (async () => { for (const k of okx) { if (stop) return; await one(k); } })()]); busy = false; };
    setNo([]); all(); const t = setInterval(all, 60000); return () => { stop = true; clearInterval(t); };
  }, [ids]);
  const keys = ids.split(","), v = keys.map((k) => m[k]).filter((x): x is Mk => !!x), out = no.filter((k) => keys.includes(k) && !m[k]);
  return { m: v, out, err: !v.length && out.length === keys.length };
}

type Data = { trades: J.Trade[]; notes: Record<string, J.Note>; sync: { at: string; balance: number; equity: number; px?: Record<string, number> } | null };
export default function Naplo() {
  const [tok, setTok] = useState<string | null | undefined>(undefined), [data, setData] = useState<Data | null>(null), [bad, setBad] = useState("");
  useEffect(() => { setTok(store.get("naplo.tok")); }, []);
  const load = useCallback(async () => {
    if (!tok) return; const { data: d, error } = await supabase.rpc("naplo_data", { token: tok });
    if (error) { setBad("Most nem érem el az adatokat, újra próbálom."); return; }
    if (d?.error) { store.set("naplo.tok", null); setTok(null); return; } setBad(""); setData(d as Data);
  }, [tok]);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  // the account, the trades and the messages as they happen: a small question every 1.5 seconds; the whole journal is read again only when a trade changed
  const [sync, setSync] = useState<Data["sync"]>(null), [msgs, setMsgs] = useState<Msg[] | null>(null);
  useEffect(() => {
    if (!tok) return; let stop = false, busy = false, rev = "", last = 0; setSync(null); setMsgs(null);
    const ask = async () => {
      if (busy || document.visibilityState === "hidden") return; busy = true;
      try {
        const { data: d, error } = await supabase.rpc("naplo_live", { token: tok, since: last }); if (stop || error || !d) return; if (d.error) { load(); return; }
        setSync(d.sync); if (rev && d.rev !== rev) await load(); rev = d.rev;
        const m = d.msgs as Msg[]; if (m.length) last = m[m.length - 1].id; setMsgs((x) => (x && !m.length ? x : [...(x ?? []), ...m].slice(-200)));
      } catch { /* asked again */ } finally { busy = false; }
    };
    ask(); const t = setInterval(ask, 1500); document.addEventListener("visibilitychange", ask); return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", ask); };
  }, [tok, load]);
  const coach = useCoach(tok);
  if (tok === undefined) return <div className="nj" />;
  if (!tok) return <Gate onIn={(t) => { store.set("naplo.tok", t); setTok(t); }} />;
  const save = async (id: string, note: object) => { const { data: r, error } = await supabase.rpc("naplo_note", { token: tok, tid: id, note }); if (!error && r === "ok") { await load(); return true; } return false; };
  return <App key="own" coach={coach} msgs={msgs} data={data && sync && Date.parse(sync.at) >= Date.parse(data.sync?.at ?? "1970-01-01") ? { ...data, sync } : data} bad={bad} save={save} leave={() => { store.set("naplo.tok", null); setData(null); setTok(null); }} />;
}

/** The same journal on an exported history, kept only in this browser tab. */
export function Proba() {
  const [d, setD] = useState<Loaded | null>(null), [notes, setNotes] = useState<Record<string, J.Note>>({});
  if (!d) return <Load onReady={(x) => { J.unit.s = x.unit; setNotes({ "0": x.settings as unknown as J.Note }); window.location.hash = "szokasok"; setD(x); }} />;
  return <App key="proba" guest data={{ trades: d.trades, notes, sync: null }} bad="" save={async (id, n) => { setNotes((x) => ({ ...x, [id]: { ...x[id], ...n } as J.Note })); return true; }} leave={() => { J.unit.s = "€"; setD(null); }} />;
}

function Gate({ onIn }: { onIn: (t: string) => void }) {
  const [has, setHas] = useState<boolean | null>(null), [a, setA] = useState(""), [b, setB] = useState(""), [e, setE] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { supabase.rpc("naplo_state").then(({ data, error }) => setHas(error ? true : !!data)); }, []);
  const go = async (ev: React.FormEvent) => {
    ev.preventDefault(); if (a.length < 8) return setE("Legalább 8 karakter legyen."); if (has === false && a !== b) return setE("A két jelszó nem egyezik.");
    setBusy(true); const { data, error } = await supabase.rpc("naplo_open", { code: a }); setBusy(false);
    if (data?.token) return onIn(data.token as string);
    setE(error ? "Nincs kapcsolat, próbáld újra." : data?.error === "wait" ? "Túl sok próbálkozás. Várj negyedórát." : data?.error === "wrong" ? "Nem ez a jelszó." : "Legalább 8 karakter legyen.");
  };
  return (
    <div className="nj gate"><form onSubmit={go}>
      <Brand /><h1>{has === false ? "Adj meg egy jelszót" : "Belépés"}</h1>
      <p>{has === false ? "Ezzel nyílik majd a naplód. Más nem látja a kötéseidet." : "Ez a te saját naplód."}</p>
      <input type="text" name="username" autoComplete="username" value="naplo" readOnly hidden />
      <label>Jelszó<input type="password" autoComplete={has === false ? "new-password" : "current-password"} value={a} onChange={(x) => { setA(x.target.value); setE(""); }} /></label>
      {has === false && <label>Még egyszer<input type="password" autoComplete="new-password" value={b} onChange={(x) => { setB(x.target.value); setE(""); }} /></label>}
      {e && <p className="er" role="alert">{e}</p>}
      <button className="go" disabled={busy || has === null}>{has === false ? "Jelszó mentése" : "Belépek"}</button>
      <a className="ln" href="/naplo/proba">Kipróbálom a saját kötéseimmel, jelszó nélkül</a>
    </form></div>
  );
}
const Ico = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const Card = ({ t, sub, cls = "", children }: { t?: React.ReactNode; sub?: React.ReactNode; cls?: string; children: React.ReactNode }) => <section className={`cd ${cls}`}>{t && <header><h2>{t}</h2>{sub && <small>{sub}</small>}</header>}{children}</section>;
const Few = ({ n }: { n: number }) => (n >= J.NEED.enough ? null : <p className="few">{n < J.NEED.some ? `Eddig ${n} lezárt kötés. Legalább ${J.NEED.some} kell, hogy bármit mondjon, és ${J.NEED.enough}, hogy komolyan vedd.` : `Eddig ${n} lezárt kötés: ez még csak előzetes. ${J.NEED.enough} fölött megbízhatóbb.`}</p>);

function App({ data, bad, save, leave, guest, msgs, coach }: { coach?: Line[] | null; msgs?: Msg[] | null; guest?: boolean; data: Data | null; bad: string; save: (id: string, n: object) => Promise<boolean>; leave: () => void }) {
  const [view, setV] = useState<View>("iranyito"), [now, setNow] = useState(() => Date.now()), [days, setDays] = useState(0), [open, setOpen] = useState<string | null>(null), [who, setWho] = useState("mind"), [pick, setPick] = useState<string>();
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000), rd = () => { const h = window.location.hash.slice(1) as View; if (NAV.some(([k]) => k === h)) setV(h); }; rd(); window.addEventListener("hashchange", rd); return () => { clearInterval(t); window.removeEventListener("hashchange", rd); }; }, []);
  const go = (v: View) => { setV(v); history.replaceState(null, "", `#${v}`); window.scrollTo({ top: 0 }); };
  const notes = useMemo(() => data?.notes ?? {}, [data]);
  // the followed markets: what was chosen here or on another device, the newer wins; without a choice the trader's own markets
  const [mine, setMine] = useState<{ at: number; v: unknown } | null>(null), [pickers, setPickers] = useState(false), n16 = notes["16"] as unknown as { at?: number; v?: unknown } | undefined;
  const f16 = JSON.stringify((mine && mine.at > (n16?.at ?? 0) ? mine.v : n16?.v) ?? null), syms = useMemo(() => (data?.trades ?? []).slice(-300).map((t) => t.sym).join(), [data]);
  const fo = useMemo(() => P.follow(JSON.parse(f16)) ?? (data ? P.withSlots(P.suggest(syms.split(",")), {}) : null), [f16, syms, !data]); // eslint-disable-line react-hooks/exhaustive-deps
  const putFo = (l: P.Pick[]) => { const x = { at: Date.now(), v: P.withSlots(l, fo?.slots ?? {}) }; setMine(x); save("16", x).catch(() => {}); };
  const loose = !!fo && !P.follow(JSON.parse(f16)) && fo.list.some(([k]) => !P.START.includes(k)); useEffect(() => { if (loose) putFo(fo!.list); }, [loose]); // eslint-disable-line react-hooks/exhaustive-deps -- the suggested list is kept, so drawings stay with their market
  const mk = useMarkets(fo?.list ?? NONE), choose = () => setPickers(true);
  const set: J.Settings = useMemo(() => ({ ...J.DEFAULTS, ...((notes["0"] ?? {}) as Partial<J.Settings>) }), [notes]);
  const all = useMemo(() => (guest ? data?.trades ?? [] : J.fromStart(data?.trades ?? [])), [data, guest]), own = useMemo(() => (view !== "naplo" || who === "mind" ? all : who === "kezi" ? J.hand(all) : all.filter((t) => t.magic)), [all, who, view]);
  const minute = Math.floor(now / 60000), gold = data?.sync && now - Date.parse(data.sync.at) < 60000 ? data.sync.px?.XAUUSD ?? null : null;
  const list = useMemo(() => (days ? own.filter((t) => Date.parse(t.close ?? t.open) >= minute * 60000 - days * 864e5) : own), [own, days, minute]);
  const chart = (k: string) => { setPick(k); go("chart"); };
  const p = { guest, choose, sync: data?.sync ?? null, chart, list, own, notes, set, now, mk: mk.m, go, setOpen };
  const sel = own.find((t) => t.id === open);
  const kepek = useMemo(() => pics(coach), [coach]);
  return (<Kepek.Provider value={kepek}>
    <div className="nj">
      <aside><Brand /><nav aria-label="Menü">{NAV.map(([k, n, d]) => <button key={k} className={view === k ? "on" : ""} aria-current={view === k ? "page" : undefined} onClick={() => go(k)}><Ico d={d} /><span>{n}</span></button>)}</nav></aside>
      <main>
        {bad && <div className="mn er">{bad}</div>}
        <div className="top">{view === "coach" && !guest && <div><Sync s={data?.sync ?? null} now={now} quiet /></div>}<h1 className={view === "coach" ? "hid" : undefined}>{view === "iranyito" ? hello(now, guest) : view === "kozossegi" ? "Közösségi média" : NAV.find(([k]) => k === view)![1]}</h1>
          <div className="ctl">
            {view === "naplo" && all.some((t) => t.magic) && <select aria-label="Ki kötötte" value={who} onChange={(e) => setWho(e.target.value)}><option value="mind">Kézi és robot</option><option value="kezi">Csak kézi</option><option value="robot">Csak robot</option></select>}
            {["naplo", "szokasok", "riport", "kozossegi"].includes(view) && <select aria-label="Időszak" value={days} onChange={(e) => setDays(+e.target.value)}><option value={0}>Minden kötés</option><option value={7}>Utolsó 7 nap</option><option value={30}>Utolsó 30 nap</option><option value={90}>Utolsó 90 nap</option></select>}
            {!guest && <Bell msgs={msgs ?? null} />}
            <div className="clk"><time>{new Date(now).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest" })}</time></div>
          </div></div>
        {guest ? <p className="few">Próbanézet: a kötéseid csak ebben a böngészőlapban vannak, ha bezárod, eltűnnek.</p> : view !== "coach" && <Sync s={data?.sync ?? null} now={now} quiet />}
        {!data ? <p className="few">Betöltés…</p> : view === "iranyito" ? <><CoachMini lines={coach ?? null} go={() => go("coach")} /><Home {...p} err={mk.err} /></> : view === "coach" ? (guest ? <p className="few">A Coach csak a saját naplódban ír, próbanézetben nem.</p> : <Coach lines={coach ?? null} quotes={data?.sync && now - Date.parse(data.sync.at) < 60000 ? data.sync.px : null} side={<Markets only chart={chart} choose={choose} mk={mk.m} out={mk.out} err={mk.err} now={now} trades={all} sync={data?.sync ?? null} />} />) : view === "strategiak" ? <Strategiak keys={fo!.list.map(([k]) => k)} trades={all} now={now} sync={data?.sync ?? null} chart={chart} /> : view === "chart" ? <><Miert fresh trades={J.hand(all)} notes={notes} set={set} save={save} now={now} /><Live fo={fo!} choose={choose} trades={all} now={now} first={pick} notes={notes as Record<string, unknown>} save={save} risk={set.limit} sync={data?.sync ?? null} />{!guest && picture(coach) && <Kartyak strip now={picture(coach)!} price={gold} />}</> : view === "piacok" ? <Markets chart={chart} choose={choose} mk={mk.m} out={mk.out} err={mk.err} now={now} trades={all} sync={data?.sync ?? null} /> : view === "naplo" ? <Journal {...p} save={save} /> : view === "szokasok" ? <Mind {...p} own={J.hand(own)} list={J.hand(list)} save={save} /> : view === "szamla" ? <Accounts sync={data.sync} all={all} set={set} save={save} now={now} /> : view === "naptar" ? <Idovonal trades={all} events={MACRO} now={minute * 60000} balance={data.sync?.balance ?? null} setOpen={(id) => { setWho("mind"); setOpen(id); }} /> : view === "kozossegi" ? <Kozossegi list={list} guest={!!guest} /> : <Report {...p} />}
        {data && !own.length && ["naplo", "szokasok", "riport", "kozossegi"].includes(view) && <Card cls="em"><h2>Tiszta lap</h2><p>A napló a mostani számlád kötéseit gyűjti, a kézieket és a robotét is. A korábbiakból nem von le semmit.</p><p>A kötések az MT5-ből jönnek, ha a HRVT Follow fent van egy charton. A szokásokat és a fegyelmet csak a kézi kötésekből számolom.</p></Card>}
        {pickers && fo && <Picker list={fo.list} put={putFo} close={() => setPickers(false)} />}
        <footer>{!guest && <Sync s={data?.sync ?? null} now={now} />}Tanulási célú napló. Nem befektetési tanács.<button onClick={leave}>{guest ? "Másik fájl" : "Kilépés"}</button></footer>
      </main>
      {sel && <Detail key={sel.id} t={sel} {...p} save={save} close={() => setOpen(null)} />}
    </div>
  </Kepek.Provider>);
}
type Pr = { guest?: boolean; choose: () => void; sync: Data["sync"]; chart: (k: string) => void; list: J.Trade[]; own: J.Trade[]; notes: Record<string, J.Note>; set: J.Settings; now: number; mk: Mk[]; go: (v: View) => void; setOpen: (id: string | null) => void };
const hello = (t: number, guest?: boolean) => { const h = J.hourOf(new Date(t).toISOString()); return `${h < 5 ? "Jó éjt" : h < 10 ? "Jó reggelt" : h < 18 ? "Szia" : "Jó estét"}${guest ? "" : ", Ádám"}!`; };
/** quiet: says something only when the connection is not fine */
function Sync({ s, now, quiet }: { s: Data["sync"]; now: number; quiet?: boolean }) {
  const old = s ? (now - Date.parse(s.at)) / 60000 : null, ok = old != null && old < 12; if (quiet && ok) return null;
  return <span className={`sy ${ok ? "ok" : ""}`}><i />{old == null ? "Az MT5 még nem küldött kötést" : ok ? "MT5 kapcsolódva" : `MT5 utoljára: ${at(s!.at)}`}</span>;
}

/** Prop account: what may still be lost today and altogether, and what would be left if every open stop were hit. */
function Watch({ g, at: when, now, more }: { g: Guard; at: string; now: number; more?: () => void }) {
  const s = g.stops, old = now - Date.parse(when) > 600000, bar = (name: string, b: Guard["daily"], left: number | null) => { const w = (x: number) => `${Math.max(0, Math.min(100, (x / b.limit) * 100))}%`, k = b.room <= 0 || b.used >= 0.9 ? "dn" : b.used >= 0.7 ? "mid" : "up";
    return <div className={k}><p><span>{name}</span><b>{b.room > 0 ? abs(b.room) : "0"}</b></p><div className="pb" role="img" aria-label={`${name}: ${abs(Math.max(0, b.room))}, a határ ${abs(b.limit)}`}><i style={{ width: w(b.room) }} />{left != null && <u style={{ left: w(left) }} />}</div></div>; };
  const sure = s && !s.none && !s.unknown, low = sure ? Math.min(s.daily, s.total) : 0;
  return <section className={`cd ${more ? "ps" : "pw"}`}><header><h2>Mozgástér</h2><small>{more && !old ? <button className="ln" onClick={more}>Számlák</button> : old ? `régi adat, ${at(when)}` : "élő adat"}</small></header>
    <div className="pws">{bar("Ma még elveszíthetsz", g.daily, sure ? s.daily : null)}{bar("Összesen még", g.total, sure ? s.total : null)}</div>
    {g.level === 3 ? <p className="er">Az adatok szerint elérted a határt. Nézd meg a cég felületén is.</p> : !s ? <p className="few">Nincs nyitott kötésed.</p> : s.none ? <p className="few"><b>{s.none === 1 ? "Egy nyitott kötéseden nincs stop" : `${s.none} nyitott kötéseden nincs stop`}</b>, ezért nem lehet megmondani, mennyi maradna.</p> : s.unknown ? <p className="few">Ennek a piacnak még nincs lezárt kötése, abból számolnám ki, mennyit ér a stopod.</p> : low <= 0 ? <p className="er">Ha a nyitott stopjaid mind kiütnek, átlépsz egy határt.</p> : <p className="few">Ha {s.n === 1 ? "a nyitott kötésed stopja" : `mind a ${s.n} nyitott kötésed stopja`} kiüt, ma {abs(s.daily)}, összesen {abs(s.total)} marad{more ? "." : ". Ezt jelöli a fehér vonal."}</p>}</section>;
}
/** The four sessions on a slow belt: one thin line, two of them in view on a phone. The second round is only for the eye. */
function Belt({ sess, now }: { sess: ReturnType<typeof J.sessions>; now: number }) {
  const round = (copy: boolean) => <ul aria-hidden={copy || undefined}>{sess.map((x) => { const t = now + x.left * 1000; return <li key={x.name} className={x.on ? "on" : ""}><i /><b>{x.name}</b><span>{x.on ? `nyitva ${clock(t)}-ig` : `${dayName(now, t)} ${clock(t)}`}</span></li>; })}</ul>;
  return <div className="belt" aria-label="Mikor nyitnak a piacok, magyar idő szerint"><div>{round(false)}{round(true)}</div></div>;
}
function Home({ choose, sync, chart, own, notes, set, now, mk, go, setOpen, err }: Pr & { err: boolean }) {
  const st = J.stats(own), h = J.habits(own, notes, set), d = J.discipline(own, notes, set), today = J.byDay(own).get(J.dayOf(new Date(now).toISOString())), op = own.filter((t) => !t.close), ev = MACRO.filter((e) => Date.parse(e.at) > now).slice(0, 3), wait = J.closed(own).filter((t) => !notes[t.id]?.plan).length, sess = J.sessions(now), top = h.list.find((x) => x.cost > 0 && x.n >= 3);
  const lost = J.lossesOn(own, now), over = !!set.stop && lost.length >= set.stop;
  const gd = sync && set.prop ? guard(set.prop, sync, own, now) : null;
  return (<>
    <Belt sess={sess} now={now} />
    <div className="g home">
      <Card t="Figyelt piacok" sub={<span className="two"><button className="ln" onClick={choose}>Beállítom</button><button className="ln" onClick={() => go("piacok")}>Mind</button></span>} cls="w2 r2">{mk.length ? <div className="mks">{mk.slice(0, 4).map((m) => <Mini key={m.key} m={m} chart={chart} trades={own} sync={sync} now={now} />)}</div> : <p className="few">{err ? "Az árak most nem érhetők el." : "Árak betöltése…"}</p>}</Card>
      <Card t="Pénzmozgás" sub="24 óra alatt"><Flow rows={[...mk].slice(0, 6).sort((a, b) => b.ch - a.ch).map((m) => ({ k: m.label, v: m.shut ? null : m.ch }))} /></Card>
      <Card t="Mai állapotod" sub={<button className="ln" onClick={() => go("naplo")}>Napló</button>}>
        <dl className="kv"><div><dt>Ma</dt><dd className={tone(today?.net ?? 0)}>{today ? eur(today.net) : "nincs lezárt kötés"}</dd></div><div><dt>Összesen</dt><dd className={tone(st.net)}>{st.n ? eur(st.net) : "–"}</dd></div><div><dt>Nyitva</dt><dd>{op.length ? op.map((t) => <button key={t.id} className="ln" onClick={() => setOpen(t.id)}>{t.sym} {t.side === "buy" ? "vétel" : "eladás"} {num(t.lots, 2)}</button>) : "nincs"}</dd></div></dl>
      </Card>
      <Card t="Mire figyelj ma" cls={gd ? "" : "w2"}>
        {over ? <p className="big">Mára vége, ne nyiss újat.<small>Ma {lost.length} bukód volt, összesen {abs(lost.reduce((a, t) => a + J.net(t), 0))}. A szabályod: {set.stop} bukó után leállsz.</small></p> : st.n >= J.NEED.some && top ? <p className="big">{J.HABITS[top.k].fix}<small>{J.HABITS[top.k].name}: {top.n} kötés, ennyit vitt el: {abs(top.cost)}.</small></p> : <p className="big">Stop nyitáskor, a határodhoz számolt lottal.<small>Ez általános tanács: a kötéseidben még nincs olyan szokás, ami legalább háromszor megjelent és pénzt vitt. Határ kötésenként: {abs(set.limit)}.</small></p>}
        {d && st.n >= J.NEED.some && <p className="few">Állapotod: <b>{d.state}</b>, fegyelem {Math.round(d.score)}%.</p>}{wait > 0 && <button className="gh" onClick={() => go("naplo")}>{wait} kötés vár értékelésre</button>}
      </Card>
      {gd && <Watch g={gd} at={sync!.at} now={now} more={() => go("szamla")} />}
      <Card t="Következő fontos adatok" sub={<button className="ln" onClick={() => go("naptar")}>Naptár</button>}><ul className="ev">{ev.map((e) => <li key={e.key}><b>{e.name}</b><span>{fmtHu(e.at)}</span><em>{span((Date.parse(e.at) - now) / 1000)}</em></li>)}</ul></Card>
    </div>
  </>);
}
const way = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : ""), word = (x: number) => (x > 0 ? "fölfelé" : x < 0 ? "lefelé" : "kevés adat");
/** The 4h direction as a curved arrow; the 1h and the daily one as dots beside it. */
/** A small window with a short explanation; opens where it was asked for, closes on a tap anywhere else. */
function Tip({ label, text, children }: { label: string; text: string; children: React.ReactNode }) {
  const [on, setOn] = useState(false), r = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (!on) return; const out = (e: Event) => { if (!r.current?.contains(e.target as Node)) setOn(false); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOn(false); }; document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc); return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); }; }, [on]);
  return <span className="tp" ref={r}><button type="button" aria-expanded={on} aria-label={label} onClick={() => setOn(!on)}>{children}</button>{on && <span className="tpw" role="status">{text}</span>}</span>;
}
const Dir = ({ tr }: { tr: number[] }) => <span className="dir" role="img" aria-label={`Irány négy órán ${word(tr[1])}, egy órán ${word(tr[0])}, napin ${word(tr[2])}`}>
  <span className={`h4 ${way(tr[1])}`}>{tr[1] ? <svg viewBox="0 0 34 20" width="34" height="20" aria-hidden="true"><path d={tr[1] > 0 ? "M2 17C14 17 23 13 30 4M23 4.5L30.5 3.5L31 11" : "M2 3C14 3 23 7 30 16M23 15.5L30.5 16.5L31 9"} /></svg> : "–"}<small>4 óra</small></span>
</span>;
const Dots = ({ tr }: { tr: number[] }) => <span className="dots" aria-hidden="true"><span className={way(tr[0])}><i />1 óra</span><span className={way(tr[2])}><i />1 nap</span></span>;
/** One line with the gist, and a button that opens the assistant's window. */
function Ask({ m }: { m: Mk }) {
  const [on, setOn] = useState(false), now = Date.now(), e = A.nextEvent(m.key, now), soon = e && Date.parse(e.at) - now < 7 * 864e5 ? e : null;
  return <div className="ask"><span>{J.lean(m.tr)}{soon && <small>{A.dayWord(Date.parse(soon.at), now)} {A.shortName(soon)}</small>}</span><button className="aib" onClick={() => setOn(true)} aria-haspopup="dialog"><svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 2l1.7 4.8L14.5 8.5 9.7 10.2 8 15 6.3 10.2 1.5 8.5 6.3 6.8zM15.5 11.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" /></svg>AI asszisztens</button>{on && <Asst m={m} close={() => setOn(false)} />}</div>;
}
function Asst({ m, close }: { m: Mk; close: () => void }) {
  const box = useRef<HTMLButtonElement>(null), now = Date.now(), e = A.nextEvent(m.key, now), p = (x: number) => num(x, m.digits > 3 ? 4 : m.digits), { up, dn } = m.lv;
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (x: KeyboardEvent) => { if (x.key === "Escape") close(); }; document.addEventListener("keydown", esc); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = o; was?.focus?.(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return createPortal(<div className="nj ovp"><div className="ov mid" onClick={(x) => x.target === x.currentTarget && close()}><div className="asw" role="dialog" aria-modal="true" aria-label={`AI asszisztens, ${m.label}`}>
    <header><div><small>AI asszisztens</small><h2>{m.label}</h2></div><button ref={box} className="gh" onClick={close}>Bezár</button></header>
    <p className="asl"><strong className={tone(m.tr.reduce((a, b) => a + b, 0))}>{J.lean(m.tr)}</strong><span>{p(m.px)}</span>{m.shut ? <span className="few">zárva</span> : <span className={tone(m.ch)}>{pct(m.ch)}</span>}</p>
    <p>{A.directions(m.tr)}{m.rec.n >= 20 && ` A négyórás irány ezen a piacon eddig az esetek ${Math.round((m.rec.ok / m.rec.n) * 100)}%-ában volt jó egy nappal később.`}</p>
    <p>{up || dn ? <>{up && <>Fölötte {p(up.px)}, {up.name}.</>}{up && dn && " "}{dn && <>Alatta {p(dn.px)}, {dn.name}.</>}{!up && " Fölötte nincs csúcs az utolsó 20 napból."}{!dn && " Alatta nincs mélypont az utolsó 20 napból."}</> : "A szintekhez még nincs elég napi gyertya."}</p>
    {!m.shut && m.move && <p>{m.move.share < 1 / 3 ? "Most nyugodtabban mozog" : m.move.share > 2 / 3 ? "Most élénkebben mozog" : "Most nagyjából úgy mozog"}, mint máskor ezekben az órákban{m.move.share < 1 / 3 || m.move.share > 2 / 3 ? `: a szokásos ${Math.round(m.move.ratio * 100)}%-a` : ""}.</p>}
    {e && <section><h3>Következő fontos adat</h3><p>{e.name}, {fmtHu(e.at)}</p></section>}
    <p className="few">Minden szám a gyertyákból és a naptárból számolva. AI által írt hírek még nincsenek benne. Háttér, nem belépőjel.</p>
  </div></div></div>, document.body);
}
/** The price of his own trading program when it sends one, otherwise the exchange's price moved by the usual difference; levels move along, so every number on the card belongs together. */
function Mini({ m: raw, chart, trades, sync, now }: { m: Mk; chart: (k: string) => void; trades: J.Trade[]; sync: Data["sync"]; now: number }) {
  const { gap } = useGap(raw.key, trades, sync), own = sync && Math.abs(now - Date.parse(sync.at)) < 60000 ? Object.entries(sync.px ?? {}).find(([s]) => J.marketOf(s) === raw.key)?.[1] : undefined, mv = (l: Mk["lv"]["up"]) => l && { ...l, px: l.px + gap }, m: Mk = { ...raw, px: own ?? raw.px + gap, lv: { up: mv(raw.lv.up), dn: mv(raw.lv.dn) } };
  return <div className="mk"><header><button className="mkb" onClick={() => chart(m.key)} title="Megnyitás a charton">{m.label}</button><Tip label="Mit jelent a nyíl?" text="A nyíl a négyórás irány, a két pötty az egyórás és a napi. Zöld: fölfelé, piros: lefelé. A 20-as és a 200-as átlag állásából jön. Háttér, nem belépőjel."><Dir tr={m.tr} /></Tip></header><p><strong>{num(m.px, m.digits > 3 ? 4 : m.digits)}</strong>{m.shut ? <span className="few">zárva</span> : <span className={tone(m.ch)}>{pct(m.ch)}</span>}<Dots tr={m.tr} /></p><Spark v={m.spark} up={m.ch >= 0} label={`${m.label}, utolsó két nap`} /><Ask m={m} /></div>;
}

function Markets({ mk, out, err, chart, choose, now, trades, sync, only }: { only?: boolean; mk: Mk[]; out: string[]; err: boolean; chart: (k: string) => void; choose: () => void; now: number; trades: J.Trade[]; sync: Data["sync"] }) {
  const anti = mk.filter((m) => !m.shut && m.tr[1] * m.ch < 0 && Math.abs(m.ch) >= m.typ / 2), el = useElemzes(), [ek, setEk] = useState<string | null>(null);
  if (!mk.length) return <p className="few">{err ? "Az árak most nem érhetők el, percenként újra próbálom." : "Árak betöltése…"}</p>;
  return (<>
    {!only && <><div className="mkh"><p className="few">{out.length ? `Most nem jön ár: ${out.map((k) => P.inst(k)?.label).join(", ")}. Percenként újra próbálom.` : ""}</p><button className="gh" onClick={choose}>Piacok beállítása</button></div>
    <section className="cd strip"><h2>24 óra alatt</h2><Flow rows={[...mk].sort((a, b) => Number(a.shut) - Number(b.shut) || Math.abs(b.ch) - Math.abs(a.ch)).map((m) => ({ k: m.label, v: m.shut ? null : m.ch }))} /></section>
    <section className={`cd strip ${anti.length ? "warn" : ""}`}><h2><Tip label="Mit jelent ez?" text="A négyórás irány még az egyik felé mutat, de az ár 24 óra alatt a másik felé ment, érezhetően. Lehet visszahúzódás, lehet a fordulat eleje. Csak szól, hogy nézd meg a chartot."><u>Az irányával szemben</u></Tip></h2>{anti.length ? <ul className="at">{anti.map((m) => <li key={m.key}><button className="ln" onClick={() => chart(m.key)}>{m.label}</button><span>négy órán {m.tr[1] > 0 ? "fölfelé" : "lefelé"}, mégis</span><em className={tone(m.ch)}>{pct(m.ch)}</em></li>)}</ul> : <p className="few">Most egyik piac sem.</p>}</section>
    <Piacfigyelo />
    <Fordul feed={el} keys={mk.map((m) => m.key)} open={setEk} />
    <p className="few">A pontszám azt mutatja, hol áll most a piac: fele az irány négy idősíkon, fele az, mekkorát ment 24 óra alatt a szokásoshoz képest. Nem jóslat; hogy a négyórás irány eddig hányszor vált be, a kártya alján látod.</p></>}
    <div className="g mkg">{mk.map((m, i) => <Card key={m.key} cls="mkc">
      <Mini m={m} chart={chart} trades={trades} sync={sync} now={now} />
      <Reszlet k={m.key} n={i} now={now} trades={trades} sync={sync} st={{ tr: m.tr, ch: m.ch, typ: m.typ, ratio: m.move?.ratio ?? null, shut: m.shut }} el={el} elOn={ek === m.key} setEl={(on) => setEk(on ? m.key : null)} />
      <dl className="kv"><div><dt><Tip label="Mit jelent a mozgás?" text="Mekkorát mozog óránként az utolsó négy órában. Ugyanennek a piacnak az elmúlt hetekben, ugyanezekben az órákban mért mozgásához hasonlítom."><u>Mozgás</u></Tip></dt><dd>{m.shut ? "zárva" : m.move ? <>{J.moveWord(m.move)}<small> a szokásos {Math.round(m.move.ratio * 100)}%-a</small></> : "nyitás után pár órával"}</dd></div><div><dt>Hányszor volt igaza</dt><dd>{m.rec.n ? `${Math.round((m.rec.ok / m.rec.n) * 100)}% (${m.rec.n} mérés)` : "kevés adat"}</dd></div></dl>
      <p className="few">{m.rec.n ? `A négyórás irány 24 órával később ennyiszer volt jó. Fej vagy írás az 50%.` : "Még nincs elég gyertya a méréshez."}</p>
    </Card>)}</div>
  </>);
}

function Journal({ list, own, notes, set, now, setOpen, save }: Pr & { save: (id: string, n: object) => Promise<boolean> }) {
  const st = J.stats(list), d = J.discipline(list, notes, set), rows = [...list].sort((a, b) => b.open.localeCompare(a.open)), [all, setAll] = useState(false);
  if (!own.length) return null;
  const c = J.closed(list), nt = c.map((t) => notes[t.id]).filter(Boolean), av = (f: (n: J.Note) => number | undefined) => { const v = nt.map(f).filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length / 5 : null; };
  const f = J.flags(list, notes, set), hc = J.hand(c), share = (k: J.Flag[]) => (hc.length ? 1 - hc.filter((t) => k.some((x) => f.get(t.id)?.has(x))).length / hc.length : null), pl = nt.filter((n) => n.plan);
  const qual: [string, number | null][] = [["Helyzet", av((n) => n.setup)], ["Végrehajtás", av((n) => n.exec)], ["Terv", pl.length ? pl.reduce((a, n) => a + (n.plan === "igen" ? 1 : n.plan === "részben" ? 0.5 : 0), 0) / pl.length : null], ["Türelem", share(["bosszu"])], ["Kockázat", share(["tul_nagy", "nincs_stop", "lot_no"])]];
  const have = qual.map((x) => x[1]).filter((x): x is number => x != null), q10 = st.n >= J.NEED.some && have.length ? (have.reduce((a, b) => a + b, 0) / have.length) * 10 : null;
  return (<>
    <Few n={st.n} />
    <Miert trades={J.hand(own)} notes={notes} set={set} save={save} now={now} />
    <div className="g four">
      <Card t="Nettó eredmény"><p className={`kp ${tone(st.net)}`}>{eur(st.net)}</p><small>ebből díj {eur(st.fees)}, egy kötés átlaga {st.exp != null ? eur(st.exp, 1) : "–"}</small></Card>
      <Card t="Nyereség és veszteség hányadosa"><div className="rg"><Ring v={st.pf != null ? st.pf / (1 + st.pf) : 0} label="a nyerők része a teljes forgásból" gold /><p className="kp">{st.pf != null ? num(st.pf, 2) : "–"}<small>{st.pf == null ? "még nincs bukó" : st.pf > 1 ? "a nyerők többet hoztak, mint amennyit a bukók vittek" : "a bukók többet vittek, mint amennyit a nyerők hoztak"}</small></p></div></Card>
      <Card t="Nyerő kötések aránya"><div className="rg"><Ring v={st.n ? st.wins / st.n : 0} label={`${st.wins} nyerő`} /><p className="kp">{st.n ? `${Math.round((st.wins / st.n) * 100)}%` : "–"}<small>{st.wins} nyerő, {st.losses} bukó, {st.n - st.wins - st.losses} nullás</small></p></div></Card>
      <Card t="Átlagos nyerő és bukó"><p className="kp">{st.avgWin != null && st.avgLoss ? `${num(st.avgWin / -st.avgLoss, 1)}×` : "–"}</p><div className="wl"><i style={{ flex: st.avgWin ?? 0 }} /><b style={{ flex: -(st.avgLoss ?? 0) }} /></div><small>{st.avgWin != null ? eur(st.avgWin) : "–"} és {st.avgLoss != null ? eur(st.avgLoss) : "–"}, legnagyobb visszaesés {abs(st.dd)}</small></Card>
      <Card t="Eredmény alakulása" sub="díjakkal együtt" cls="w2"><Curve v={st.curve} /></Card>
      <Card t="Napok" sub="utolsó 13 hét" cls="w2"><Heat m={J.byDay(own)} now={now} /></Card>
      <Card t="Hét napjai szerint" cls="w2"><Bars v={J.byWeekday(list)} /></Card>
      <Card t="Nyitás órája szerint" sub="magyar idő" cls="w2"><Bars v={J.byHour(list)} /></Card>
      <Card t="Kötéseid minősége" sub={q10 != null ? `${num(q10, 1)} / 10` : undefined} cls="w2"><Radar v={qual} /><small>A helyzetet, a végrehajtást és a tervet te értékeled, a másik kettő a kötésekből jön.</small></Card>
      <Card t="Áttekintés" cls="w2 brief"><Brief st={st} score={d?.score} list={list} q10={q10} plan={pl.length ? pl.filter((n) => n.plan === "igen").length / pl.length : null} /></Card>
    </div>
    <Card t="Kötések" sub={`${rows.length} darab`}><div className="tw"><table><thead><tr><th>Nyitás</th><th>Piac</th><th>Irány</th><th>Lot</th><th>Eredmény</th><th>Ki</th><th>Jegy</th><th>Értékelés</th></tr></thead><tbody>{rows.slice(0, all ? undefined : 25).map((t) => { const g = J.gradeOf(J.tradeScore(f.get(t.id))); return <tr key={t.id}><td><button className="ln" onClick={() => setOpen(t.id)}>{at(t.open)}</button></td><td>{t.sym}</td><td>{t.side === "buy" ? "vétel" : "eladás"}</td><td>{num(t.lots, 2)}</td><td className={t.close ? tone(J.net(t)) : ""}>{t.close ? eur(J.net(t)) : "nyitva"}</td><td>{t.magic ? "robot" : "kézi"}</td><td>{t.magic ? "–" : <b className={`gr ${g}`}>{g}</b>}</td><td>{notes[t.id]?.plan ? notes[t.id].feel ?? "kész" : <button className="ln" onClick={() => setOpen(t.id)}>Kitöltöm</button>}</td></tr>; })}</tbody></table></div>{rows.length > 25 && !all && <button className="gh" onClick={() => setAll(true)}>Mind a {rows.length} kötés</button>}</Card>
  </>);
}
function Brief({ st, score, list, q10, plan }: { st: ReturnType<typeof J.stats>; score?: number; list: J.Trade[]; q10: number | null; plan: number | null }) {
  if (st.n < J.NEED.some) return <p>Még kevés a kötés egy valódi áttekintéshez.</p>;
  const s = J.streak(list), out = [`${st.n} lezárt kötésből ${st.wins} nyert, az eredmény ${eur(st.net)}.`];
  if (st.avgWin != null && st.avgLoss != null) out.push(st.avgWin >= -st.avgLoss ? "Az átlagos nyerőd nagyobb, mint az átlagos bukód, ez jó alap." : "Az átlagos bukód nagyobb, mint az átlagos nyerőd. Ezért kell magasabb találati arány.");
  if (st.net - st.fees > 0 && st.net < 0) out.push("Díjak nélkül pluszban lennél: a kötések száma viszi el az eredményt.");
  if (Math.abs(s) >= 3) out.push(s > 0 ? `${s} nyerő jött egymás után. A lot maradjon ugyanakkora.` : `${-s} bukó jött egymás után. Itt szokott elúszni a fegyelem.`);
  return <>{out.map((x) => <p key={x}>{x}</p>)}<div className="rg two">{q10 != null && <><Ring v={q10 / 10} label="kereskedési pont" gold /><p className="kp">{num(q10, 1)}<small>kereskedési pont a tízből: a minőség öt tengelyének átlaga</small></p></>}{score != null && <p className="kp">{Math.round(score)}%<small>fegyelem{plan != null ? `, a tervedet ${Math.round(plan * 100)}%-ban követted` : ""}</small></p>}</div></>;
}

function Mind({ guest, list, own, notes, set, now, setOpen, save }: Pr & { save: (id: string, n: object) => Promise<boolean> }) {
  const min = Math.floor(now / 60000), { h, d, st, b } = useMemo(() => ({ h: J.habits(list, notes, set), d: J.discipline(list, notes, set), st: J.stats(list), b: J.briefing(list, min * 60000) }), [list, notes, set, min]);
  const s = J.streak(list), last = J.closed(list).slice(-12), hours = J.byHour(list).filter((x) => x.n >= 5), best = [...hours].sort((a, b) => b.net / b.n - a.net / a.n)[0];
  const feel = J.FEELINGS.map((k) => { const x = J.closed(list).filter((t) => notes[t.id]?.feel === k); return { k, n: x.length, net: x.reduce((a, t) => a + J.net(t), 0) }; }).filter((x) => x.n);
  if (!own.length) return <Rules guest={guest} set={set} save={save} />;
  const enough = st.n >= J.NEED.some, risk = d ? 1 - d.calm / 100 : 0, lvl = !d || d.calm >= 75 ? "lo" : d.calm >= 55 ? "mid" : "hi";
  const [tab, setTab] = useState("ar");
  const warn: [string, string][] = [], good: [string, string][] = [];
  if (enough && b.after && b.after.n >= 3 && b.after.x >= 1.3) warn.push(["Bukó után nő a lot", `Bukó után ugyanazon a piacon a lot átlagosan ${num(b.after.x, 1)}-szerese volt az előzőnek (${b.after.n} eset). Maradjon akkora, amekkorát előre elterveztél.`]);
  if (enough && b.turned > 0) warn.push(["Pluszos napból mínuszos", `${b.turned} napon voltál pluszban, és mégis mínuszban zártad. A nap csúcsáról ezeken együtt ${abs(b.back)} ment vissza. Jelölj ki egy összeget, ami alá aznap már nem mész vissza.`]);
  if (enough && s <= -3) warn.push([`${-s} bukó egymás után`, "Itt szokott elúszni a fegyelem. A következő kötés előtt teljen le a türelmi időd."]);
  if (enough && best && best.net > 0) good.push([`${best.k} óra között vagy a legjobb`, `${best.n} kötés, átlagosan ${eur(best.net / best.n, 1)}. A legjobb helyzeteidet erre az időre tartogasd.`]);
  if (enough && d && d.score >= 90) good.push(["A szabályaidat tartod", `A fegyelempontod ${Math.round(d.score)}%. Ez nem azt nézi, hogy nyertél-e, hanem azt, hogy rendben volt-e a döntés.`]);
  return (<>
    <Few n={st.n} />
    <div className="sg tabs" role="tablist" aria-label="Szokások">{[["ar", "Szokásaid ára"], ["ki", "Kiszállás"], ["be", "Belépők"], ["hol", "Mi hoz, mi visz"], ["all", "Állapotod"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === "ar" && <Cost h={h} own={own} setOpen={setOpen} />}
    {tab === "ki" && <Exits list={list} minute={Math.floor(now / 60000)} setOpen={setOpen} />}
    {tab === "be" && <Belepok list={list} own={own} notes={notes} set={set} save={save} now={now} />}
    {tab === "hol" && <Where list={list} />}
    {tab === "all" && <div className="g four">
      <Card t="Fegyelempont"><div className="rg"><Ring v={(d?.score ?? 0) / 100} label="" gold /><p className="kp">{d ? `${Math.round(d.score)}%` : "–"}<small>nem nézi, hogy nyert-e</small></p></div></Card>
      <Card t="Egy kötés átlaga"><p className={`kp ${tone(st.exp ?? 0)}`}>{st.exp != null ? eur(st.exp) : "–"}</p><small>díjak után, {st.n} lezárt kötésből</small></Card>
      <Card t="Sorozat"><p className="kp">{s === 0 ? "–" : s > 0 ? `${s} nyerő` : `${-s} bukó`}</p><div className="stk">{last.map((t) => <i key={t.id} className={tone(J.net(t))} title={eur(J.net(t))} />)}</div></Card>
      <Card t="Mai kötésszám"><p className="kp">{b.today}</p><small>{b.usual != null ? `azokon a napokon, amikor kötsz, átlagosan ${num(b.usual, 1)}` : "még nincs mihez mérni"}</small></Card>
      <Card t="Eligazítás" sub="a kötéseidből számolva" cls="w4 bf">
        <div className="bfm"><div className="bfl">
          {!enough && <p className="few">Még kevés a lezárt kötés ahhoz, hogy mintát mondjak. Öt után jelenik meg itt az első.</p>}
          {warn.map(([t, x]) => <div key={t} className="nt wa"><b>{t}</b><p>{x}</p></div>)}{good.map(([t, x]) => <div key={t} className="nt ok"><b>{t}</b><p>{x}</p></div>)}
          {enough && !warn.length && !good.length && <p className="few">Most nincs olyan minta, ami legalább háromszor megjelent.</p>}
        </div>
        <div className="bfg"><Gauge v={enough ? risk : 0} tone={lvl} label="kockázati szint" /><b className={lvl}>{!enough ? "még nem látszik" : lvl === "lo" ? "Alacsony kockázat" : lvl === "mid" ? "Közepes kockázat" : "Magas kockázat"}</b><small>{enough && d ? `Állapotod: ${d.state}. Az utolsó 20 kötés szokásaiból, a frissebb többet számít.` : "Az utolsó 20 kötés szokásaiból számolom."}</small></div></div>
        <div className="tl">
          <div><small>Utolsó lezárt kötés</small>{b.last ? <button className="ln" onClick={() => setOpen(b.last!.id)}><b className={tone(J.net(b.last))}>{b.last.sym} {eur(J.net(b.last))}</b></button> : <b>–</b>}<small>{b.last ? at(b.last.close!) : "még nincs"}</small></div>
          <div><small>Legerősebb napszakod</small><b>{b.part ? `${Math.round((b.part.wins / b.part.n) * 100)}% nyerő` : "–"}</b><small>{b.part ? `${b.part.k}, ${b.part.n} kötés` : "napszakonként öt kötés kell hozzá"}</small></div>
          <div><small>Sebezhető időszakod</small><b className={b.worst && b.worst.net < 0 ? "dn" : ""}>{b.worst && b.worst.net < 0 ? `${eur(b.worst.net / b.worst.n, 1)} kötésenként` : "–"}</b><small>{b.worst && b.worst.net < 0 ? `${b.worst.k} óra között nyitva, ${b.worst.n} kötés` : "eddig nincs mínuszos idősáv"}</small></div>
        </div>
      </Card>
      <Card t="Hangulat és eredmény" cls="w2">{feel.length ? <Bars v={feel} /> : <p className="few">Ha kitöltöd, hogyan érezted magad, itt látod, melyik hangulatban megy jól.</p>}</Card>
      <Rules guest={guest} set={set} save={save} cls="w2" />
    </div>}
  </>);
}
/** The headline of the page: what each habit cost, and against what it was measured. */
function Cost({ h, own, setOpen }: { h: ReturnType<typeof J.habits>; own: J.Trade[]; setOpen: (id: string | null) => void }) {
  const [e, setE] = useState<string | null>(null), top = h.list[0]?.cost ?? 0;
  return <Card cls="cost"><div className="chd"><h2>Tudod, mit rontasz el. Itt látod, mennyibe kerül.</h2><p className={`sum ${h.total > 0 ? "dn" : "up"}`}>{h.total > 0 ? `−${abs(h.total)}` : `0 ${J.unit.s}`}<small>{h.total > 0 ? "ennyit vittek el együtt a szokásaid" : "egyik szokásod sem vitt el pénzt"}</small></p></div>
    <ul className="hb">{h.list.map((x) => <li key={x.k}><button onClick={() => setE(e === x.k ? null : x.k)} aria-expanded={e === x.k}><b>{J.HABITS[x.k].name}</b><span>{x.n}×</span><em className={x.cost > 0 ? "dn" : ""}>{x.cost > 0 ? `−${abs(x.cost)}` : "nem vitt el pénzt"}</em></button>{x.cost > 0 && <i style={{ width: `${(x.cost / top) * 100}%` }} />}
      <p>{x.k === "tul_nagy" ? "A határod fölötti rész." : x.other == null ? "Ennyit buktak együtt. Még nincs öt másik kötés, amihez mérni lehetne." : `Ezek átlaga ${eur(x.avg)}, a többi kötésedé ${eur(x.other)}.`} {x.cost > 0 && J.HABITS[x.k].fix}</p>
      {e === x.k && <div><p>{J.HABITS[x.k].how}</p><p>{x.ids.slice(-6).map((id) => { const t = own.find((y) => y.id === id)!; return <button key={id} className="gh" onClick={() => setOpen(id)}>{at(t.open)} {eur(J.net(t))}</button>; })}</p></div>}</li>)}</ul>
    {!h.list.length && <p className="few">Eddig egyik szokás sem jelent meg a kötéseidben.</p>}
    <p className="few">Csak az számít költségnek, ami tényleg pénzt vitt, és csak annyi, amennyivel rosszabb volt a többi kötésednél. Ha a bukó utáni kötéseid pluszt hoztak, az áruk nulla. Egy kötés több szokásnál is szerepelhet, a végösszegben csak egyszer van benne.</p></Card>;
}
/** Which kind of trade brings money and which takes it. */
function Where({ list }: { list: J.Trade[] }) {
  const { d, k, n } = useMemo(() => ({ d: J.slices(list), k: J.leak(list), n: J.closed(list).length }), [list]), max = Math.max(1, ...d.flatMap((x) => x.rows.map((r) => Math.abs(r.net)))); if (!n) return null;
  return <Card t="Mi hozza a pénzt, és mi viszi el" sub="díjak után">
    {k ? <p className="big">{k.t}: {k.k}. Ez vitte el a legtöbbet a többihez képest: {k.n} kötés, {eur(k.net)}.<small>Az eredményed most {eur(k.all)}. Ezek nélkül {eur(k.without)} lenne. Ez utólagos számolás: azt mutatja, mit érdemes figyelni, nem azt, hogy jövőre is így lesz.</small></p>
      : <p className="few">{n < J.NEED.enough ? `Hogy melyik fajtát érdemes elhagyni, azt ${J.NEED.enough} lezárt kötéstől mondja meg. Most ${n} van.` : "Nincs olyan fajta kötés, ami következetesen vitte volna a pénzt."}</p>}
    <div className="njw">{d.map((x) => <div key={x.t}><h3>{x.t}</h3><ul>{x.rows.map((r) => <li key={r.k} className={r.n < J.NEED.some ? "thin" : ""}><b>{r.k}</b><span>{r.n} kötés</span><em className={tone(r.net)}>{eur(r.net)}</em><i className={tone(r.net)} style={{ width: `${(Math.abs(r.net) / max) * 100}%` }} /></li>)}</ul></div>)}</div>
    <p className="few">A halvány sorokban ötnél kevesebb kötés van, azokból még ne vonj le semmit.</p></Card>;
}

/** Would these trades pass an exam? The answer, how sure it is, and the same with smaller and larger risk. */
function Exam({ all, set, from }: { all: J.Trade[]; set: J.Settings; from: number | null }) {
  const [goal, setGoal] = useState("10"), [day, setDay] = useState(String(set.prop?.day ?? 5)), [max, setMax] = useState(String(set.prop?.max ?? 10)), [who, setWho] = useState("mind"), [here, setHere] = useState(false), [pick, setPick] = useState<number | null>(null), n = (x: string) => +x.replace(",", ".");
  const e = { goal: n(goal), day: n(day), max: n(max) }, okay = [e.goal, e.day, e.max].every((v) => v > 0 && v <= 100), mix = all.some((t) => t.magic) && all.some((t) => !t.magic), start = here && from != null ? from : 0, moot = here && from != null && (from >= e.goal || from <= -e.max);
  const h = useMemo(() => X.history(who === "kezi" ? J.hand(all) : who === "robot" ? all.filter((t) => t.magic) : all), [all, who]), ready = h.n >= X.LEAST.trades && h.days.length >= X.LEAST.days && h.unit > 0;
  const [res, setRes] = useState<{ rows: { risk: number; c: X.Chance }[]; top: number } | null>(null), [band, setBand] = useState<[number, number] | null>(null), lose = h.mean <= 0, risk = pick ?? (lose ? 0.5 : res?.top) ?? 0.5;
  useEffect(() => { setRes(null); if (!ready || !okay || moot) return; const t = setTimeout(() => { const rows = X.RISKS.map((k) => ({ risk: k, c: X.chance(h.days, e, k, start) })); setRes({ rows, top: X.best(rows).risk }); }, 250); return () => clearTimeout(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [h, goal, day, max, start, ready, moot]);
  useEffect(() => { setBand(null); if (!res) return; const t = setTimeout(() => setBand(X.spread(h.days, e, risk, start)), 60); return () => clearTimeout(t); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [res, risk]);
  const cur = res?.rows.find((x) => x.risk === risk)?.c, pc = (x: number) => `${Math.round(x * 100)}%`, k = (x: number) => `${x.toLocaleString("hu-HU")}%`;
  return <Card t="Átmennél a vizsgán?" sub={ready ? `${h.n} lezárt kötésedből, ${h.days.length} kereskedési napból` : "a saját kötéseidből számolva"} cls="exm">
    {!ready ? <p className="few">Legalább {X.LEAST.trades} lezárt kötés kell hozzá, {X.LEAST.days} külön napról. Most {h.n} van, {h.days.length} napról. Minél több, annál pontosabb. {h.n < X.LEAST.trades && <>Addig egy MT5-ből kimentett régi előzménnyel <a className="ln" href="/naplo/proba">a próbaoldalon</a> is kiszámolhatod.</>}</p> : <>
      <form className="ru" onSubmit={(ev) => ev.preventDefault()}><label>Cél, %<input inputMode="decimal" value={goal} onChange={(ev) => setGoal(ev.target.value)} /></label><label>Napi veszteséghatár, %<input inputMode="decimal" value={day} onChange={(ev) => setDay(ev.target.value)} /></label><label>Teljes veszteséghatár, %<input inputMode="decimal" value={max} onChange={(ev) => setMax(ev.target.value)} /></label>{mix && <label>Melyik kötésekből<select value={who} onChange={(ev) => setWho(ev.target.value)}><option value="mind">Mindből</option><option value="kezi">Csak kézi</option><option value="robot">Csak robot</option></select></label>}</form>
      {from != null && <div className="sg kind" role="group" aria-label="Honnan indul"><button type="button" aria-pressed={!here} onClick={() => setHere(false)}>Új vizsga elejéről</button><button type="button" aria-pressed={here} onClick={() => setHere(true)}>A mostani állásból ({from >= 0 ? "+" : "−"}{num(Math.abs(from), 1)}%)</button></div>}
      {!okay ? <p className="few">Mindhárom szám 0 és 100 közé essen.</p> : moot ? <p className="few">{from! >= e.goal ? "Ezt a célt már elérted." : "A mostani állás már a teljes határ alatt van."}</p> : !res || !cur ? <p className="few">Számolom…</p> : <>
        <div className="exr"><div className="exn"><strong>{cur.pass > 0 && cur.pass < 0.005 ? "<1%" : pc(cur.pass)}</strong><span>eséllyel mennél át, ha egy átlagos bukó kötésed a számla {k(risk)}-a{cur.days ? `, jellemzően ${cur.days} kereskedési nap alatt` : ""}.</span>{band && <small>A kevés adat miatt ez {pc(band[0])} és {pc(band[1])} között bárhol lehet.</small>}</div>
          <ul className="exb" aria-label="Esély kockázat szerint">{res.rows.map((x) => <li key={x.risk}><button type="button" aria-pressed={x.risk === risk} aria-label={`${k(x.risk)} kockázat: ${pc(x.c.pass)} esély`} onClick={() => setPick(x.risk)}><b>{pc(x.c.pass)}</b><i><u style={{ height: `${Math.max(2, x.c.pass * 100)}%` }} /></i><span>{k(x.risk)}</span></button></li>)}</ul></div>
        <p className="big">{lose ? "Ezek a kötések átlagban veszítettek, ezen a kockázat állítása nem segít." : `A legjobb esélyt ${k(res.top)} kockázat adja kötésenként.`}<small>{lose ? "Előbb a „Mi hoz, mi visz” fülön nézd meg, melyik fajta viszi a pénzt. Nagyobb kockázatnál csak a szerencse dönt hamarabb. " : ""}{cur.open >= 0.05 ? `Ezzel a kockázattal ${pc(cur.open)} eséllyel egy év alatt sem dől el. ` : ""}Több ezerszer végigjátssza a vizsgát a saját napjaiddal, véletlen sorrendben. Azt feltételezi, hogy ezután is úgy kötsz, mint eddig. A nyitott kötés közbeni mínuszt nem látja, ezért a valódi esély kicsit rosszabb lehet.</small></p></>}</>}
  </Card>;
}
/** The connected account: what it holds now, and for a prop account its limits. */
function Accounts({ sync, all, set, save, now }: { sync: Data["sync"]; all: J.Trade[]; set: J.Settings; save: (id: string, n: object) => Promise<boolean>; now: number }) {
  if (!sync) return <><Card t="Még nincs csatlakoztatott számla"><p className="few">Ha összekötöd az MT5-öt, itt látod majd az egyenlegedet, a nyitott kötéseid értékét és a mai eredményt.</p></Card><Exam all={all} set={set} from={null} /></>;
  const st = J.stats(all), op = all.filter((t) => !t.close), paid = op.reduce((x, t) => x + (t.fee ?? 0), 0), gain = sync.equity - sync.balance, day = sync.equity - (sync.balance - bookedToday(all, now)), cash = (x: number) => `${num(x, 2)} ${J.unit.s}`;
  return (<>
    <div className="g four">
      <Card t="Ennyit ér most" sub={now - Date.parse(sync.at) > 600000 ? `régi adat, ${at(sync.at)}` : "élő adat"}><p className="kp">{cash(sync.equity)}</p><small>a nyitott kötésekkel együtt</small></Card>
      <Card t="Egyenleg"><p className="kp">{cash(sync.balance)}</p><small>{paid ? `a lezárt kötésekkel, és a nyitottak már levont jutalékával (${cash(paid)})` : "csak a lezárt kötésekkel"}</small></Card>
      <Card t="Nyitott kötéseken"><p className={`kp ${op.length ? tone(gain) : ""}`}>{op.length ? eur(gain) : "–"}</p><small>{op.length ? `${op.length} nyitott kötés: ${[...new Set(op.map((t) => t.sym))].join(", ")}` : "most nincs nyitva semmi"}</small></Card>
      <Card t="Ma"><p className={`kp ${tone(day)}`}>{eur(day)}</p><small>éjfél óta, díjakkal és a nyitott kötésekkel. A napló kezdete óta {st.n} lezárt kötés, {eur(st.net)}</small></Card>
    </div>
    {set.prop && <Watch g={guard(set.prop, sync, all, now)} at={sync.at} now={now} />}
    <PropRules key={set.prop ? "p" : "o"} set={set} save={save} />
    <Exam all={all} set={set} from={set.prop ? (sync.equity / set.prop.start - 1) * 100 : null} />
  </>);
}
/** The limits of the prop account. Percentages of the starting balance, as the firm writes them. */
function PropRules({ set, save, cls = "" }: { set: J.Settings; save: (id: string, n: object) => Promise<boolean>; cls?: string }) {
  const p = set.prop, [kind, setKind] = useState(!!p), [a, setA] = useState(String(p?.start ?? "")), [d, setD] = useState(String(p?.day ?? 5)), [x, setX] = useState(String(p?.max ?? 10)), [tell, setTell] = useState(p?.tell ?? true), [m, setM] = useState(""), n = (s: string) => +s.replace(/\s/g, "").replace(",", ".");
  const ok = async (ev: React.FormEvent) => { ev.preventDefault(); const v = [n(a), n(d), n(x)]; if (!(v[0] >= 100 && v[0] <= 1e9) || !(v[1] > 0 && v[1] <= 100) || !(v[2] > 0 && v[2] <= 100)) return setM("Ezek közül valamelyik szám nem jó."); setM((await save("0", { ...set, prop: { start: v[0], day: v[1], max: v[2], tell } })) ? "Elmentve." : "Nem sikerült, próbáld újra."); };
  const own = async () => { setKind(false); setM(""); if (p) setM((await save("0", { ...set, prop: undefined })) ? "Elmentve." : "Nem sikerült, próbáld újra."); };
  return <Card t="Milyen számlán kereskedsz?" cls={cls}><div className="sg kind" role="group" aria-label="Számla fajtája"><button type="button" aria-pressed={!kind} onClick={own}>Saját számla</button><button type="button" aria-pressed={kind} onClick={() => { setKind(true); setM(""); }}>Prop számla</button></div>
    {!kind ? <p className="few">Ha egy prop cég számláján vagy vizsgáján kereskedsz, válaszd a másikat, és figyelem helyetted a veszteséghatárokat.</p> : <><form className="ru" onSubmit={ok}><label>Kezdő egyenleg, {J.unit.s}<input inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} /></label><label>Napi veszteséghatár, %<input inputMode="decimal" value={d} onChange={(e) => setD(e.target.value)} /></label><label>Teljes veszteséghatár, %<input inputMode="decimal" value={x} onChange={(e) => setX(e.target.value)} /></label><button className="go">Mentés</button></form>
    <label className="ck"><input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} />Szóljon Telegramon, mielőtt elérem</label><p className="few">A napi határt az éjféli egyenlegtől méri, a teljeset a kezdőtől. Olyan cégnél, ahol a teljes határ a csúccsal együtt mozog, ez nem pontos.</p></>}{m && <p className="few" role="status">{m}</p>}</Card>;
}
function Rules({ guest, set, save, cls = "" }: { guest?: boolean; set: J.Settings; save: (id: string, n: object) => Promise<boolean>; cls?: string }) {
  const [l, setL] = useState(String(set.limit)), [c, setC] = useState(String(set.cool)), [z, setZ] = useState(String(set.stop ?? 0)), [w, setW] = useState(!!set.watch), [m, setM] = useState("");
  const ok = async (ev: React.FormEvent) => { ev.preventDefault(); const a = +l.replace(",", "."), b = +c.replace(",", "."), q = +z; if (!(a >= 1 && a <= 1e8) || !(b >= 0 && b <= 1440) || !(Number.isInteger(q) && q >= 0 && q <= 50)) return setM("Ezt a számot nem értem."); setM((await save("0", { ...set, limit: a, cool: b, stop: q, watch: w })) ? "Elmentve." : "Nem sikerült menteni."); };
  return <Card t="A saját határaid" cls={cls}><form className="ru" onSubmit={ok}><label>Legnagyobb bukó egy kötésen, {J.unit.s}<input inputMode="decimal" value={l} onChange={(e) => setL(e.target.value)} /></label><label>Türelmi idő bukó után, perc<input inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} /></label><label>Ennyi bukó után vége a napnak (0 = nincs)<input inputMode="numeric" value={z} onChange={(e) => setZ(e.target.value)} /></label><button className="go">Mentés</button>{m && <small role="status">{m}</small>}</form>{!guest && <><label className="ck"><input type="checkbox" checked={w} onChange={async (e) => { const v = e.target.checked; setW(v); if (!(await save("0", { ...set, watch: v }))) { setW(!v); setM("Nem sikerült menteni."); } }} />Szóljon Telegramon, ha egy új kézi kötésem ezekből kilóg</label><p className="few">Bosszúkötésnél, bukó utáni nagyobb lotnál, mínuszos kötésre töltésnél, hiányzó stopnál és túl nagy kockázatnál szól, kötésenként egyszer, a nyitás után egy-két perccel. A napi bukószám elérésekor is szól, és minden utána nyitott kötésnél.</p></>}</Card>;
}

function Report({ own, list, notes, set, sync, setOpen }: Pr) {
  const [tab, setTab] = useState("resz"), w = J.weeks(own, notes, set), done = own.reduce((a, t) => a + (t.close ? J.net(t) : t.fee ?? 0), 0); if (!own.length) return null;
  return <><div className="sg tabs" role="tablist" aria-label="Riport">{[["resz", "Részletesen"], ["het", "Hetek"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === "resz" ? <Riport list={list} balance={sync ? sync.balance - done : null} setOpen={setOpen} /> : <>{w.map((x) => <Card key={x.week} t={`${new Date(`${x.week}T12:00:00Z`).toLocaleDateString("hu-HU", { month: "long", day: "numeric" })} hete`} sub={`${x.st.n} lezárt kötés`} cls="wk"><p className={`kp ${tone(x.st.net)}`}>{eur(x.st.net)}</p><p>{x.st.wins} nyerő, {x.st.losses} bukó, díj {eur(x.st.fees)}. Fegyelem: {x.disc != null ? `${Math.round(x.disc)}%` : "–"}.</p><p>{x.top ? <>A legtöbbet ez vitte el: <b>{J.HABITS[x.top.k].name.toLowerCase()}</b>, {x.top.n} kötés, {abs(x.top.cost)}. {J.HABITS[x.top.k].fix}</> : "Ezen a héten egyik szokás sem vitt el pénzt."}</p></Card>)}{!w.length && <p className="few">Az első lezárt kötés után jelenik meg itt a heti összefoglaló.</p>}</>}</>;
}

function Detail({ t, own, notes, set, save, close }: Pr & { t: J.Trade; save: (id: string, n: object) => Promise<boolean>; close: () => void }) {
  const [n, setN] = useState<J.Note>(notes[t.id] ?? {}), [m, setM] = useState(""), c = J.coach(t, own, notes, set), dg = t.in > 500 ? 2 : t.in > 20 ? 3 : 5;
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && close(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [close]);
  const st = (k: "setup" | "exec", l: string) => <fieldset><legend>{l}</legend><div className="pk">{[1, 2, 3, 4, 5].map((v) => <button type="button" key={v} aria-pressed={n[k] === v} onClick={() => setN({ ...n, [k]: v })}>{v}</button>)}</div></fieldset>;
  const ask: Record<J.Feeling, string> = { nyugodt: "Mi volt a terved?", feszült: "Mitől voltál feszült?", ideges: "Mi idegesített fel?", unott: "Volt valódi jel, vagy csak unatkoztál?", eufórikus: "Nagyobb lottal mentél, mint szoktál?" };
  return <div className="ov" onClick={(e) => e.target === e.currentTarget && close()}><div className="dt" role="dialog" aria-modal="true" aria-label="Kötés részletei">
    <header><div><h2>{t.sym} {t.side === "buy" ? "vétel" : "eladás"}{t.magic ? ", robot" : ""}</h2><small>{at(t.open)}{t.close ? ` – ${at(t.close)}` : ", még nyitva"}</small></div><button className="gh" onClick={close} autoFocus>Bezár</button></header>
    <p className={`kp ${t.close ? tone(J.net(t)) : ""}`}>{t.close ? eur(J.net(t), 2) : "Nyitva"}</p>
    <dl className="kv"><div><dt>Belépő</dt><dd>{num(t.in, dg)}</dd></div><div><dt>Kilépő</dt><dd>{t.out ? num(t.out, dg) : "–"}</dd></div><div><dt>Stop</dt><dd>{t.sl ? num(t.sl, dg) : "nem volt"}</dd></div><div><dt>Cél</dt><dd>{t.tp ? num(t.tp, dg) : "nem volt"}</dd></div><div><dt>Lot</dt><dd>{num(t.lots, 2)}</dd></div><div><dt>Díj</dt><dd>{eur((t.fee ?? 0) + (t.swap ?? 0), 2)}</dd></div></dl>
    <div className="co"><b className={`gr ${c.grade}`}>{c.grade}</b><div><strong>{c.head}</strong>{c.good.map((x) => <p key={x} className="ok">{x}</p>)}{c.bad.map((x) => <p key={x} className="no">{x}</p>)}</div></div>
    {!t.magic && <fieldset><legend>Miért léptél be?</legend><WhyPick set={set} value={n.why} pick={(v) => setN({ ...n, why: v, whyAt: v ? new Date().toISOString() : undefined })} /></fieldset>}
    {st("setup", "Milyen jó volt a helyzet?")}{st("exec", "Milyen jól csináltad végig?")}
    <fieldset><legend>A tervedet követted?</legend><div className="pk">{(["igen", "részben", "nem"] as const).map((v) => <button type="button" key={v} aria-pressed={n.plan === v} onClick={() => setN({ ...n, plan: v })}>{v}</button>)}</div></fieldset>
    <fieldset><legend>Hogyan érezted magad?</legend><div className="pk">{J.FEELINGS.map((v) => <button type="button" key={v} aria-pressed={n.feel === v} onClick={() => setN({ ...n, feel: v })}>{v}</button>)}</div></fieldset>
    <label className="tx">{n.feel ? ask[n.feel] : "Jegyzet"}<textarea maxLength={2000} rows={3} value={n.text ?? ""} onChange={(e) => setN({ ...n, text: e.target.value })} /></label>
    <button className="go" onClick={async () => setM((await save(t.id, n)) ? "Elmentve." : "Nem sikerült menteni, próbáld újra.")}>Mentés</button> <small role="status">{m}</small>
  </div></div>;
}
