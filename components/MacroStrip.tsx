"use client";
import { useEffect, useState } from "react";
import { blackout, fmtHu, upcoming } from "@/lib/macro";

const until = (ms: number) => { const h = Math.floor(ms / 3600e3); return h >= 48 ? `${Math.floor(h / 24)} nap` : h >= 1 ? `${h} óra` : `${Math.max(0, Math.floor(ms / 60e3))} perc`; };

/** Next macro events (Fed, ECB, BoJ, US data) with countdown; marks the no-new-trades window. */
export default function MacroStrip() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const ev = upcoming(now, 4), bo = blackout("BTC", now);
  return (
    <div className="macro" role="region" aria-label="Makró-naptár">
      <span className="mh">Makró-naptár</span>
      {bo && <span className="mb">Szünet: {bo.name} miatt nincs új kötés</span>}
      {ev.map((e) => (
        <span key={e.key} className={`me ${e.impact === "magas" ? "hi" : ""}`}><b>{e.name}</b> {fmtHu(e.at)} <i>{Date.parse(e.at) > now ? `· ${until(Date.parse(e.at) - now)}` : "· most"}</i></span>
      ))}
    </div>
  );
}
