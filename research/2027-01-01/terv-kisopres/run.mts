// Runs the live plan (lib/terv.ts) over history, hour by hour, and writes every trade of every cell. Usage: npx tsx run.mts KEY  (reads /tmp/bt/KEY.json, writes /tmp/bt/out/KEY.json)
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import type { Bar } from "../../../lib/market";
import { barOpen } from "../../../lib/hours";
import { fourTrends } from "../../../lib/earlyrange";
import { tervOf } from "../../../lib/terv";
const file = process.argv[2], key = file.replace("_", ":"), pip = /JPY/.test(key) ? 0.01 : 0.0001;
const COST: Record<string, number | ((p: number) => number)> = { GOLD: 0.3, BTC: (p) => 0.0007 * p, ETH: (p) => 0.0007 * p, EURUSD: pip, USDJPY: pip, AUDUSD: pip, "i:US30": 3, "i:US100": 2, "i:US500": 0.6, "i:DAX": 2, "i:CL": 0.04, "i:BZ": 0.04, "i:NG": 0.008, SILVER: 0.03, "i:XPT": 2, "i:XCU": 0.004 };
const cost = (p: number) => { const c = COST[key] ?? 1.5 * pip; return typeof c === "number" ? c : c(p); };
const sum = (b: Bar[], sec: number) => { const o: Bar[] = []; for (const x of b) { const t = Math.floor(x.time / sec) * sec, l = o[o.length - 1]; if (!l || l.time !== t) o.push({ ...x, time: t }); else { l.high = Math.max(l.high, x.high); l.low = Math.min(l.low, x.low); l.close = x.close; } } return o; };
const h1 = (JSON.parse(readFileSync(`/tmp/bt/${file}.json`, "utf8")) as number[][]).map(([time, open, high, low, close]) => ({ time, open, high, low, close, volume: 0 })).filter((x) => barOpen(key, x.time, 3600)), h4 = sum(h1, 14400), d1 = sum(h1, 86400);
type Tr = { t: number; cls: string; cell: string; r: number; s: number };
const out: Tr[] = [], busy = new Map<string, number>(); let a4 = 0, ad = 0, seen = 0;
for (let i = 2600; i < h1.length - 1; i++) {
  const c = h1[i], t = c.time; while (a4 < h4.length && h4[a4].time + 14400 <= t) a4++; while (ad < d1.length && d1[ad].time + 86400 <= t) ad++;
  const H = h1.slice(i - 500, i), H4 = h4.slice(Math.max(0, a4 - 300), a4), D = d1.slice(Math.max(0, ad - 300), ad), px = H[H.length - 1].close, tr = fourTrends(H, H4, D, t, key), p = tervOf(H, H4, D, px, tr, t); if (!p) continue;
  const lo = !!p.dn && c.low < p.dn.lo && c.close > p.dn.lo, hi = !!p.up && c.high > p.up.hi && c.close < p.up.hi, s = lo === hi ? 0 : lo ? 1 : -1; if (!s) continue; seen++;
  const goal = s > 0 ? p.up?.lo : p.dn?.hi, e = c.close, cls = p.bias === s ? "with" : p.bias === -s ? "against" : "none";
  for (const st of ["W", "A"]) { const stop = st === "W" ? (s > 0 ? c.low - 0.1 * p.adr : c.high + 0.1 * p.adr) : e - s * 0.5 * p.adr, R = s * (e - stop); if (!(R > 0)) continue;
    for (const ex of ["G", "2R", "24"]) { const id = `${cls}|${st}${ex}`; if ((busy.get(id) ?? -1) >= i) continue;
      const tg = ex === "G" ? goal : ex === "2R" ? e + s * 2 * R : null; if (ex === "G" && (goal == null || s * (goal - e) < 0.5 * R)) continue;
      const last = Math.min(h1.length - 1, i + (ex === "24" ? 24 : 72)); let r = NaN, j = i + 1;
      for (; j <= last; j++) { const b = h1[j]; if (s > 0 ? b.low <= stop : b.high >= stop) { r = s * ((s > 0 ? Math.min(b.open, stop) : Math.max(b.open, stop)) - e) / R; break; } if (tg != null && (s > 0 ? b.high >= tg : b.low <= tg)) { r = s * (tg - e) / R; break; } if (j === last) { r = s * (b.close - e) / R; break; } }
      if (!Number.isFinite(r)) continue; busy.set(id, j); out.push({ t, cls, cell: st + ex, r: r - cost(e) / R, s });
    } }
}
mkdirSync("/tmp/bt/out2", { recursive: true }); writeFileSync(`/tmp/bt/out2/${file}.json`, JSON.stringify({ key, from: h1[2600]?.time, to: h1[h1.length - 1].time, hours: h1.length, breaks: seen, trades: out }));
console.log(key, h1.length, "ora", seen, "kisopres", out.length, "kotes");
