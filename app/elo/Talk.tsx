"use client";
// The AI trader talking on the stream: one line after another, typed out in step with the voice. Without the voice it goes on as text.
import { useEffect, useRef, useState } from "react";
import { pick, sayings, spoken, teaches, type Say, type Seen } from "@/lib/elo/talk";
import { Voice, type VoiceState } from "@/lib/elo/voice";

const zz = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export function Talk({ seen, auto, at }: { seen: Seen; auto: boolean; at: (w: Say["where"] | null, id?: string, ms?: number, ind?: Say["ind"]) => void }) {
  const cur = useRef(seen), v = useRef<Voice | null>(null), [vs, setVs] = useState<VoiceState>({ on: false, ready: false, pct: 0, own: false }), [line, setLine] = useState<Say | null>(null), [n, setN] = useState(0), box = useRef<HTMLDivElement>(null), wake = useRef<(() => void) | null>(null); cur.current = seen;
  useEffect(() => {
    let off = false; const voice = (v.current = new Voice((s) => !off && setVs(s))); if (auto) voice.start().catch(() => null);
    (async () => {
      const said = new Map<string, number>(); let run = 0; await zz(2500);
      while (!off) {
        const s = cur.current, x = s.d && s.px != null ? pick(sayings(s), said, Date.now(), run) : null; if (!x) { at(null); await Promise.race([zz(2000), new Promise<void>((r) => { wake.current = r; })]); continue; }
        const snd = await voice.say(spoken(x.text)).catch(() => null); if (off) return; if (cur.current.pop?.id !== s.pop?.id) continue;   // something happened meanwhile: that comes first
        said.set(x.id, Date.now()); run = teaches(x.id) ? 0 : run + 1; setLine(x); setN(0);
        const ms = snd ? snd.sec * 940 : x.text.length * 42, t0 = performance.now(); at(x.where, x.id, snd ? snd.sec * 1000 : ms + 4000, x.ind); const type = setInterval(() => setN(Math.min(x.text.length, Math.ceil(((performance.now() - t0) / ms) * x.text.length))), 50); let skip = false;
        await Promise.race([snd ? snd.play() : zz(ms + 5500), new Promise<void>((r) => { wake.current = () => { skip = true; r(); }; })]); clearInterval(type); if (skip) voice.stop(); setN(x.text.length); if (!skip) await zz(snd ? (teaches(x.id) ? 2200 : 1200) : 500);
      }
    })();
    return () => { off = true; wake.current?.(); voice.dispose(); };
  }, [auto, at]);
  const pop = seen.pop?.id; useEffect(() => { if (pop) wake.current?.(); }, [pop]);   // an alert interrupts whatever is being said
  // the whole line stands there dimmed and lights up word by word; a long one moves up with the voice
  const next = useRef<HTMLElement>(null), on = !!line && n < line.text.length, sp = line ? line.text.indexOf(" ", Math.max(0, n - 1)) : -1, cut = !line || !n ? 0 : sp < 0 || n >= line.text.length ? line.text.length : sp;
  useEffect(() => { const b = box.current, r = next.current?.getClientRects()[0]; if (!b) return; if (!cut) { b.scrollTop = 0; return; } if (r) { const q = b.getBoundingClientRect(), z = q.height / (b.clientHeight || 1), low = (r.top - q.top) / z; if (low > b.clientHeight * 0.6) b.scrollBy({ top: low - b.clientHeight * 0.35, behavior: "smooth" }); } }, [cut, line?.id]);
  return <section className="pn c-ai"><h2>AI trader{line && <b>{line.title}</b>}{!vs.ready && <button className="vo" disabled={vs.on} onClick={() => v.current?.start()}>{vs.on ? `Loading voice ${vs.pct}%` : "Start voice"}</button>}<span className="eq" style={vs.ready ? undefined : { display: "none" }} data-on={on} aria-hidden="true">{Array.from({ length: 9 }, (_, j) => <i key={j} style={{ animationDelay: `${-j * 0.37}s` }} />)}</span></h2>
    {line ? <><div className="th-now" data-on={on} ref={box}><span>{line.text.slice(0, cut)}<i ref={next}>{line.text.slice(cut)}</i></span></div>{line.src && <p className="sr">Source: {line.src}</p>}</> : <p className="mute">Reading the market.</p>}</section>;
}
