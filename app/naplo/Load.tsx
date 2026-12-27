"use client";
import { useState } from "react";
import { decode, MAX, readTrades, type Clock, type Read } from "@/lib/behuzas";
import * as J from "@/lib/naplo";

export type Loaded = { trades: J.Trade[]; unit: string; settings: J.Settings };
const SIGN: Record<string, string> = { EUR: "€", USD: "$", GBP: "£", HUF: "Ft" }, day = (s: string) => new Date(s).toLocaleDateString("hu-HU", { timeZone: "Europe/Budapest", year: "numeric", month: "short", day: "numeric" });
const time = (s: string) => new Date(s).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
/** Without a limit of their own: twice the usual loser. */
const usual = (t: J.Trade[]) => { const l = t.map(J.net).filter((x) => x < 0).map((x) => -x).sort((a, b) => a - b); return l.length ? Math.max(1, Math.round(l[Math.floor(l.length / 2)] * 2)) : J.DEFAULTS.limit; };

export default function Load({ onReady }: { onReady: (d: Loaded) => void }) {
  const [src, setSrc] = useState<{ name: string; text: string } | null>(null), [clock, setClock] = useState<Clock>("szerver"), [unit, setUnit] = useState("EUR"), [over, setOver] = useState(false), [err, setErr] = useState("");
  const r: Read | null = src && readTrades(src.text, clock), ok = !!r && !r.error, t = r?.trades ?? [];
  const take = async (f: File | undefined) => {
    setErr(""); if (!f) return; if (f.size > 40e6) return setErr("Ez a fájl túl nagy, 40 MB a határ."); if (/\.(xlsx?|pdf|zip)$/i.test(f.name)) return setErr("Excelt és PDF-et még nem tud olvasni. Az MT5-ben a HTML mentést válaszd, máshonnan CSV-t.");
    const text = decode(await f.arrayBuffer()), x = readTrades(text, clock); if (x.cur) setUnit(x.cur); setSrc({ name: f.name, text });
  };
  const go = () => onReady({ trades: t, unit: SIGN[unit] ?? unit, settings: { limit: usual(t), cool: J.DEFAULTS.cool, noStops: !t.some((x) => x.sl) } });
  return <div className="nj gate load"><div className="lo">
    <div className="br"><b>HRVT</b><b className="tr">TRADING</b></div>
    <h1>Tudod, mit rontasz el. Itt látod, mennyibe kerül.</h1>
    <p>Húzd be a régi kötéseidet, és azonnal kiszámolja. A fájl nem hagyja el a gépedet.</p>
    <label className={`drop ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}><input type="file" accept=".html,.htm,.csv,.txt" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} /><b>{src ? src.name : "Válaszd ki a fájlt, vagy húzd ide"}</b><span>MT5 vagy MT4 kimutatás HTML-ben, vagy CSV</span></label>
    {(err || r?.error) && <p className="er" role="alert">{err || r?.error}</p>}
    {ok && <div className="cd"><p className="big">{t.length.toLocaleString("hu-HU")} lezárt kötés<small>{day(t[0].open)} és {day(t[t.length - 1].open)} között.{r!.skipped > 0 && ` ${r!.skipped} sort kihagyott, mert nem lezárt kötés volt.`}{t.length === MAX && ` Az utolsó ${MAX.toLocaleString("hu-HU")} kötést nézi.`}{!t.some((x) => x.sl) && " Stopadat nincs a fájlban, ezért a stop nélküli kötéseket nem számolja."}</small></p>
      <div className="ru"><label>A fájlban lévő idő<select value={clock} onChange={(e) => setClock(e.target.value as Clock)}><option value="szerver">MT5 szerveridő</option><option value="magyar">magyar idő</option><option value="utc">UTC</option></select></label><label>A számla pénzneme<select value={unit} onChange={(e) => setUnit(e.target.value)}>{[...new Set(["EUR", "USD", "GBP", "HUF", unit])].map((x) => <option key={x}>{x}</option>)}</select></label></div>
      <p className="few">Ellenőrzésnek: az utolsó kötésed {t[t.length - 1].sym}, nyitva {time(t[t.length - 1].open)}. Ha ez magyar idő szerint nem stimmel, váltsd át fent.</p>
      <button className="go" onClick={go}>Mutasd, mennyibe kerül</button></div>}
    {!ok && <details><summary>Hol találom a fájlt az MT5-ben?</summary><ol><li>Nyisd meg gépen az MT5-öt, és alul válaszd a History (Előzmények) fület.</li><li>Jobb gomb a listán, és állítsd be a teljes időszakot.</li><li>Jobb gomb újra, Report (Kimutatás), majd HTML.</li><li>A mentett fájlt húzd ide.</li></ol></details>}
    <a className="ln" href="/naplo">Vissza a belépéshez</a></div></div>;
}
