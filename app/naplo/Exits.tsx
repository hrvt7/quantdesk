"use client";
import { useEffect, useState } from "react";
import { loadBetween } from "@/lib/market";
import { inst as instOf, isFx } from "@/lib/piacok";
import * as J from "@/lib/naplo";

const KEY = "naplo.exit2", ck = (t: J.Trade) => `${t.id}|${t.close}|${t.out}`, eur = (x: number) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${J.unit.s}`, tone = (x: number) => (x > 0 ? "up" : x < 0 ? "dn" : "");
const at = (iso: string) => new Date(iso).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const cache = (): Record<string, J.WhatIf> => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } };
const HOW: Record<J.WhatIf["end"], string> = { stop: "a stopod ütötte volna ki", cél: "elérte volna a célodat", idő: "egy nap után itt tartott volna", fut: "még nem dőlt el, most itt tartana" };

/** Trades closed by hand, against what the trader's own stop and target would have done. */
export default function Exits({ list, minute, setOpen }: { list: J.Trade[]; minute: number; setOpen: (id: string | null) => void }) {
  const all = J.closed(list), mine = all.filter((t) => J.exitKind(t) === "kézzel").slice(-60).reverse(), none = all.filter((t) => J.exitKind(t) === "terv nélkül").length, own = all.length - none - all.filter((t) => J.exitKind(t) === "kézzel").length;
  const [r, setR] = useState<Record<string, J.WhatIf | null>>({}), ids = mine.map((t) => t.id).join();
  useEffect(() => {
    let stop = false; const c = cache();
    (async () => {
      for (const t of mine) {
        if (c[ck(t)]) { setR((x) => ({ ...x, [t.id]: c[ck(t)] })); continue; }
        const mk = J.marketOf(t.sym), inst = mk ? instOf(mk) : null, z = Date.parse(t.close!) / 1000; let w: J.WhatIf | null = null;
        try { if (inst && !isFx(inst)) w = J.whatIf(t, await loadBetween(inst.binance, z - 300, Math.min(Date.now() / 1000, z + J.WAIT)), Date.now()); } catch { /* shown as unavailable, tried again in five minutes */ }
        if (stop) return; setR((x) => ({ ...x, [t.id]: w }));
        if (w && w.end !== "fut") { c[ck(t)] = w; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ } }
      }
    })();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, Math.floor(minute / 5)]);
  const done = mine.map((t) => r[t.id]).filter((x): x is J.WhatIf => !!x && x.end !== "fut"), early = done.filter((x) => x.diff > 0), saved = done.filter((x) => x.diff <= 0), sum = (a: J.WhatIf[]) => a.reduce((x, y) => x + y.diff, 0), net = sum(done);
  return <section className="cd cost"><div className="chd"><h2>Megérte korábban kiszállni?</h2><p className={`sum ${done.length ? tone(-net) : ""}`}>{done.length ? eur(-net) : "–"}<small>{!done.length ? "még egyik kézi kiszállásod sem dőlt el" : net > 0 ? "ennyivel lettél volna előrébb, ha nem nyúlsz hozzá" : "ennyivel jártál jobban azzal, hogy kiszálltál"}</small></p></div>
    {done.length > 0 && <div className="exs"><p><b className="dn">{early.length ? eur(-sum(early)) : `0 ${J.unit.s}`}</b><span>{early.length} túl korai kiszállás ára</span></p><p><b className="up">{saved.length ? eur(-sum(saved)) : `0 ${J.unit.s}`}</b><span>{saved.length} jó kiszállás haszna</span></p></div>}
    {mine.length > 0 && <ul className="exl">{mine.map((t) => { const w = r[t.id]; return <li key={t.id}><button onClick={() => setOpen(t.id)}><b>{t.sym} {t.side === "buy" ? "vétel" : "eladás"}</b><span>{at(t.close!)}</span></button><p><small>elhoztál</small><em className={tone(J.net(t))}>{eur(J.net(t))}</em></p><p><small>{w ? HOW[w.end] : r[t.id] === null ? "ehhez most nincs árfolyam" : "számolom…"}</small><em className={w ? tone(J.net(t) + w.diff) : ""}>{w ? eur(J.net(t) + w.diff) : "–"}</em></p></li>; })}</ul>}
    {!mine.length && <p className="few">Itt azok a kötéseid jelennek meg, amiket stoppal és céllal nyitottál, de kézzel zártál, mielőtt bármelyiket elérte volna.</p>}
    <p className="few">Azt nézi, mi lett volna, ha a záráskor rajta lévő stopod és célod dönt helyetted, legfeljebb egy napig. A még el nem dőltek nincsenek a végösszegben.{own > 0 && ` ${own} kötést a stopod vagy a célod zárt, ott nincs mit mérni.`}{none > 0 && ` ${none} kötésen nem volt meg a stop és a cél is, azokat nem lehet kiszámolni.`} A devizapárokhoz az euró–dollár kivételével nincs percenkénti árunk, azok kimaradnak. Az árfolyam a Binance-ről és az OKX-ről jön, a te kiszálló áradhoz igazítva, ezért az összeg közelítő.</p></section>;
}
