import { readFileSync, writeFileSync } from "node:fs";
import { prepare, signal, SCALPS } from "../../../lib/scalp";
const [, , tf, part, parts] = process.argv, sec = +tf, P = +part, N = +parts; type B = any;
const b: B[] = readFileSync(`/tmp/ej_${sec}.csv`, "utf8").trim().split("\n").map((l) => { const q = l.split(",").map(Number); return { time: q[0], open: q[1], high: q[2], low: q[3], close: q[4], volume: 1, night: q[5] }; });
const keys = (SCALPS as any[]).map((s) => s.key), out: any[] = [], lo = Math.max(500, Math.floor((b.length * P) / N)), hi = Math.floor((b.length * (P + 1)) / N);
for (let i = lo; i < Math.min(hi, b.length - 1); i++) { if (b[i + 1].time !== b[i].time + sec) continue; const p = prepare(b.slice(i - 499, i + 1));
  for (const k of keys) { let s: any = null; try { s = signal(k, p, 499); } catch { continue; } if (!s) continue; const en = b[i + 1].open, R = (en - s.stop) * s.side; if (!(R > 0.0003 * en) || !((s.target - en) * s.side > 0)) continue;
    const end = Math.min(i + s.maxBars, b.length - 1); let j = i + 1, x = b[end].close;
    for (; j <= end; j++) { const q = b[j], g = j > i + 1; if (s.side > 0 ? q.low <= s.stop : q.high >= s.stop) { x = g ? (s.side > 0 ? Math.min(s.stop, q.open) : Math.max(s.stop, q.open)) : s.stop; break; } if (s.side > 0 ? q.high >= s.target : q.low <= s.target) { x = s.target; break; } }
    out.push([k, b[i + 1].time, s.side, b[i].night, +((s.side * (x - en)) / R).toFixed(4), +(en / R).toFixed(2), b[Math.min(j, end)].time]); } }
writeFileSync(`/tmp/ej_${sec}_${P}.json`, JSON.stringify(out));
