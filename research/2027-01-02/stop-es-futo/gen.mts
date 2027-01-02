// Stage 1: the live rules on one market and timeframe -> the trades (entry, stop, target, early exit) and the raw signal stream.
import { readFileSync, writeFileSync } from "fs";
import { SCALPS, prepare, signal, earlyExit } from "/home/claude/quantdesk/lib/scalp";
import { agg, inHours, walk, type Bar } from "/home/claude/ideas/bt";
const [sym, tf, toArg] = process.argv.slice(2), sec = ({ "15m": 900, "1h": 3600, "4h": 14400 } as Record<string, number>)[tf], to = toArg ? +toArg : Infinity;
const buf = readFileSync(`/tmp/sf/${sym}.f64`), a = new Float64Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), fine: Bar[] = [];
for (let i = 0; i < a.length; i += 7) { if (a[i] >= to) break; const x: Bar = { time: a[i], open: a[i + 1], high: a[i + 2], low: a[i + 3], close: a[i + 4], volume: a[i + 5] }; if (!Number.isNaN(a[i + 6])) x.buy = a[i + 6]; fine.push(x); }
const b = agg(fine, sec), C = 4000, W = 300, busy: Record<string, number> = {}, trades: unknown[] = [], stream: [number, number][] = [];
const skip = (k: string) => k === "weekly_zone" || k === "vwap_revert" || k === "asian_sweep" || ((k === "donchian" || k === "turtle55") && tf === "15m");
for (let s = 0; s < b.length; s += C) { const s0 = Math.max(0, s - W), part = b.slice(s0, Math.min(b.length, s + C + 200)), p = prepare(part as never);
  for (let i = Math.max(220, s - s0); i < part.length - 1 && i + s0 < s + C; i++) { const t0 = part[i].time + sec, open = sym !== "GOLD" || inHours(t0);
    for (const st of SCALPS) { if (skip(st.key)) continue; const g = signal(st.key, p, i); if (!g) continue; stream.push([t0, g.side]);
      if (!open || i + s0 <= (busy[st.key] ?? -1)) continue; const e = part[i].close, risk = Math.abs(e - g.stop); if (!(risk > 0.0003 * e)) continue;
      const { j } = walk(part, i, g.side, g.stop, g.target, i + g.maxBars, (q) => earlyExit(st.key, p, q, g.side)); busy[st.key] = j + s0;
      let ee = 0; for (let q = i + 1; q <= Math.min(i + g.maxBars, part.length - 1); q++) if (earlyExit(st.key, p, q, g.side)) { ee = part[q].time + sec; break; }
      trades.push([st.key, t0, g.side, e, g.stop, g.target, g.maxBars, ee]); } } }
writeFileSync(`/tmp/sf/out/${sym}-${tf}.json`, JSON.stringify({ trades, stream })); console.log(sym, tf, "bars", b.length, "trades", trades.length, "raw", stream.length);
