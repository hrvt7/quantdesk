import { readFileSync, writeFileSync, existsSync } from "fs";
import { SCALPS, prepare, signal, earlyExit } from "/home/claude/quantdesk/lib/scalp";
import { tradeCost, SPEC } from "/home/claude/quantdesk/lib/costs";
export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number; buy?: number };
export const csv = (f: string): Bar[] => readFileSync(f, "utf8").trim().split("\n").slice(1).map((l) => { const r = l.split(","); return { time: Date.parse(r[0].replace(" ", "T")) / 1000, open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5] || 1 }; });
export function agg(b: Bar[], sec: number): Bar[] { const out: Bar[] = []; let cur: Bar | null = null;
  for (const x of b) { const t = Math.floor(x.time / sec) * sec; if (!cur || cur.time !== t) { if (cur) out.push(cur); cur = { ...x, time: t }; } else { cur.high = Math.max(cur.high, x.high); cur.low = Math.min(cur.low, x.low); cur.close = x.close; cur.volume += x.volume; if (x.buy != null) cur.buy = (cur.buy ?? 0) + x.buy; } }
  if (cur) out.push(cur); return out; }
const F: Record<string, Intl.DateTimeFormat> = {};
const cache = new Map<string, number>();
export function hm(t: number, tz: string) { const k = Math.floor(t / 3600) + tz; let off = cache.get(k); if (off === undefined) { F[tz] ??= new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }); const p = F[tz].formatToParts(new Date(Math.floor(t / 3600) * 3600e3)); off = +p.find((x) => x.type === "hour")!.value * 60 + +p.find((x) => x.type === "minute")!.value; cache.set(k, off); } return off + Math.floor((t % 3600) / 60); }
export const inHours = (t: number) => { const m = hm(t, "Europe/Vienna"); return m >= 480 && m < 1320; };
export type T = { s: string; sym: string; tf: string; t: number; side: number; r: number };
export function walk(b: Bar[], i: number, side: number, stop: number, target: number, end: number, ee?: (j: number) => boolean) {
  let ex = b[Math.min(end, b.length - 1)].close, j = i + 1; end = Math.min(end, b.length - 1);
  for (; j <= end; j++) { const x = b[j]; if (side > 0 ? x.low <= stop : x.high >= stop) { ex = side > 0 ? Math.min(stop, x.open) : Math.max(stop, x.open); break; } if (side > 0 ? x.high >= target : x.low <= target) { ex = target; break; } if (ee?.(j)) { ex = x.close; break; } }
  return { ex, j: Math.min(j, end) }; }
export const stat = (r: number[]) => { const n = r.length, m = r.reduce((a, x) => a + x, 0) / (n || 1), sd = Math.sqrt(r.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, n - 1)); return { n, m, sd, t: n > 1 ? m / (sd / Math.sqrt(n)) : 0, w: r.filter((x) => x > 0).length / (n || 1) }; };
export const line = (name: string, x: { t: number; r: number }[]) => { const a = stat(x.map((q) => q.r)), mid = x.length ? (x[0].t + x[x.length - 1].t) / 2 : 0, h1 = stat(x.filter((q) => q.t < mid).map((q) => q.r)), h2 = stat(x.filter((q) => q.t >= mid).map((q) => q.r)); console.log(name.padEnd(44), `n=${String(a.n).padStart(4)}  ${a.m >= 0 ? "+" : ""}${a.m.toFixed(3)}R  nyerő ${(a.w * 100).toFixed(0)}%  t=${a.t.toFixed(2)}  félidők ${h1.m.toFixed(3)} / ${h2.m.toFixed(3)}`); };
/** whole strategy set on one series, in chunks (prepare() is quadratic in pivots); 300 warm-up bars like the live lab */
export function lab(b: Bar[], sym: string, tf: string, keys?: string[], retired = true, sigf = signal): T[] {
  const out: T[] = [], sec = { "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 }[tf]!, C = 4000, W = 300; const busy: Record<string, number> = {};
  for (let a = 0; a < b.length; a += C) { const s0 = Math.max(0, a - W), part = b.slice(s0, Math.min(b.length, a + C + 200)), p = prepare(part as never);
    for (let i = Math.max(220, a - s0); i < part.length - 1 && i + s0 < a + C; i++) { if (!inHours(part[i].time + sec)) continue;
      for (const st of SCALPS) { if (keys && !keys.includes(st.key)) continue; if (st.key === "weekly_zone") continue; if (retired && (st.key === "vwap_revert" || st.key === "asian_sweep" || ((st.key === "donchian" || st.key === "turtle55") && tf === "15m"))) continue;
        if (i + s0 <= (busy[st.key] ?? -1)) continue; const s = sigf(st.key, p, i); if (!s) continue; const e = part[i].close, risk = Math.abs(e - s.stop); if (!(risk > 0.0003 * e)) continue;
        const { ex, j } = walk(part, i, s.side, s.stop, s.target, i + s.maxBars, (q) => earlyExit(st.key, p, q, s.side)); busy[st.key] = j + s0;
        const c = tradeCost(sym, e, 1, part[i].time + sec, part[j].time + sec, s.side).total; out.push({ s: st.key, sym, tf, t: part[i].time, side: s.side, r: (s.side * (ex - e) - c) / risk }); } } }
  return out; }
export const uniq = (b: Bar[]) => { const m = new Map(b.map((x) => [x.time, x])); return [...m.values()].sort((a, c) => a.time - c.time); };
