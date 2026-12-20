"use client";
import { useEffect, useRef, useState } from "react";

export type AgentAction = { name: string; input: Record<string, unknown> };
type Msg = { role: "user" | "assistant"; content: string; actions?: AgentAction[] };

const QUICK = [
  "Nézd át most az összes ablakot: hol van belépő?",
  "Rajzold be az aranyon a fontos szinteket 4 órán",
  "Teszteld le a CHoCH-t BTC-n 4 órán",
  "Mit mond most az IBS az aranyra napin?",
];

export default function Agent({ getContext, onActions, open, setOpen }: {
  getContext: () => unknown; onActions: (a: AgentAction[]) => void; open: boolean; setOpen: (v: boolean) => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: "user" as const, content: text.trim() }];
    setMsgs(next); setInput(""); setBusy(true);
    try {
      const r = await fetch("/api/agent", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })), context: getContext() }) });
      const j = (await r.json()) as { text: string; actions: AgentAction[] };
      setMsgs((m) => [...m, { role: "assistant", content: j.text || "(nincs szöveges válasz)", actions: j.actions }]);
      if (j.actions?.length) onActions(j.actions);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", content: `Hiba: ${String(e)}` }]);
    } finally { setBusy(false); }
  }

  const label: Record<string, string> = { set_chart: "Ablak váltva", set_layout: "Elrendezés", draw_line: "Vonal berajzolva", draw_level: "Szint berajzolva", clear_drawings: "Rajzok törölve", post_signal: "Jelzés kiküldve", backtest_result: "Teszt lefutott", alert_added: "Riasztás beállítva" };

  return (
    <aside className={`agent${open ? " open" : ""}`} aria-label="AI elemző">
      <header className="agent-head">
        <div><div className="eyebrow">AI elemző</div><b>Desk</b></div>
        <button className="ghost" onClick={() => setOpen(false)} aria-label="Bezárás">✕</button>
      </header>
      <div className="agent-body">
        {!msgs.length && (
          <div className="agent-empty">
            <p>Látja az összes nyitott ablakot, a gépi mintafelismerőt, a futó rendszereket és az eddigi teszteket. Rajzol, vált, tesztel, és jelzést ad, mindig megjelölve, hogy tesztelt szabályból jön-e.</p>
            <div className="quick">{QUICK.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <div className="bubble">{m.content}</div>
            {m.actions?.map((a, k) => a.name === "backtest_result" ? (
              <div key={k} className="bt">
                <div className="bt-h"><span>{String(a.input.instrument)} · {String(a.input.timeframe)} · {String(a.input.rule)}</span><span className={Number(a.input.mean_r) > 0 ? "up" : "dn"}>{Number(a.input.mean_r) > 0 ? "+" : ""}{String(a.input.mean_r)} R</span></div>
                <div className="bt-g">
                  <span>Kötés<b>{String(a.input.trades)}</b></span>
                  <span>Találat<b>{Math.round(Number(a.input.win_rate) * 100)}%</b></span>
                  <span>Véletlen<b>{String(a.input.random_entry_mean_r)} R</b></span>
                  <span>p<b>{String(a.input.p_vs_random)}</b></span>
                </div>
              </div>
            ) : <span key={k} className="act">{label[a.name] || a.name}</span>)}
          </div>
        ))}
        {busy && <div className="msg assistant"><div className="bubble typing"><i /><i /><i /></div></div>}
        <div ref={end} />
      </div>
      <form className="agent-in" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Kérdezz, vagy adj feladatot…" aria-label="Üzenet" />
        <button type="submit" disabled={busy || !input.trim()}>Küldés</button>
      </form>
    </aside>
  );
}
