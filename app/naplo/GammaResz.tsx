"use client";
import { useEffect, useState } from "react";
import type { Gamma } from "@/lib/gamma";

const f = (x: number) => Math.round(x).toLocaleString("hu-HU");
/** Bitcoin only: where the option positions sit. Information beside the plan; not measured yet (research/2027-01-01/btc-gamma). */
export default function GammaResz({ px }: { px: number }) {
  const [g, set] = useState<Gamma | null | undefined>(undefined);
  useEffect(() => { let stop = false; fetch("/api/gamma").then((r) => (r.ok ? r.json() : null)).then((x: Gamma | null) => { if (!stop) set(x?.at ? x : null); }).catch(() => { if (!stop) set(null); }); return () => { stop = true; }; }, []);
  if (g === undefined) return null;
  const head = <h3>Opciós szintek (gamma)</h3>;
  if (!g || Date.now() / 1000 - g.at > 3 * 3600) return <section>{head}<p className="few">Most nincs friss opciós adat.</p></section>;
  const over = g.zero != null && px > g.zero;
  return <section>{head}
    <p>{g.zero == null ? "Zero γ most nincs az ár közelében." : <>Zero γ: <b>{f(g.zero)}</b>, az ár {f(Math.abs(px - g.zero))} $-ral {over ? "fölötte" : "alatta"} van. Az elmélet szerint {over ? "fölötte nyugodtabb" : "alatta hevesebb"} a mozgás.</>}</p>
    <dl className="kv"><div><dt>Nagy vételi (call) falak</dt><dd>{g.call.map(f).join(" · ") || "–"}</dd></div><div><dt>Nagy eladási (put) falak</dt><dd>{g.put.map(f).join(" · ") || "–"}</dd></div></dl>
    <p className="few">Deribit, {new Date(g.at * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" })}. Még nem mértük, hogy számít-e: gyűjtjük hozzá az adatot. Tájékoztat, nem jel.</p></section>;
}
