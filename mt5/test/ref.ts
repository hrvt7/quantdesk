// The TypeScript system's own signals on the same bars, in the same format as port.cpp.
import { readFileSync } from "fs";
import { prepare, signal } from "../../lib/scalp";
import { agree, earlyRange, fourTrends } from "../../lib/earlyrange";
import type { Bar } from "../../lib/market";
const m: Bar[] = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => { const r = l.split(",").map(Number); return { time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: 0 }; });
const agg = (sec: number) => { const o: Bar[] = []; for (const x of m) { const g = Math.floor(x.time / sec) * sec, L = o[o.length - 1]; if (!L || L.time !== g) o.push({ ...x, time: g }); else { L.high = Math.max(L.high, x.high); L.low = Math.min(L.low, x.low); L.close = x.close; } } return o; };
const h1 = agg(3600), h4 = agg(14400), d1 = agg(86400), p15 = prepare(m), p1 = prepare(h1), out: string[] = [], f = (x: number) => x.toFixed(3);
let hk = 0, k4 = 0, kd = 0;
for (let i = 2000; i < m.length; i++) {
  const t = m[i].time;
  for (const k of ["orb", "day_range"] as const) { const s = signal(k, p15, i); if (s) out.push(`${k},${t},${s.side},${f(s.stop)},${f(s.target)},${s.maxBars}`); }
  while (hk + 1 < h1.length && h1[hk + 1].time + 3600 <= t + 900) hk++; while (k4 + 1 < h4.length && h4[k4 + 1].time <= t) k4++; while (kd + 1 < d1.length && d1[kd + 1].time <= t) kd++;
  const e = earlyRange(m.slice(i - 199, i + 1));
  if (e) out.push(`early,${t},${e.side},${f(e.stop)},${f(e.target)},${e.maxBars},${agree(fourTrends(h1.slice(Math.max(0, hk - 599), hk + 2), h4.slice(Math.max(0, k4 - 499), k4 + 1), d1.slice(Math.max(0, kd - 299), kd + 1), t + 900), e.side)}`);
  if ((t + 900) % 3600 === 0 && hk >= 300 && h1[hk].time + 3600 === t + 900) for (const k of ["turtle55", "flag"] as const) { const s = signal(k, p1, hk); if (s) out.push(`${k},${h1[hk].time},${s.side},${f(s.stop)},${f(s.target)},${s.maxBars}`); }
}
console.log(out.join("\n"));
