// Stage 2: every trade replayed on 5-minute bars with each stop and exit variant -> one CSV row per trade.
import { readFileSync, writeFileSync, existsSync } from "fs";
import { tradeCost } from "/home/claude/quantdesk/lib/costs";
import { announced } from "/home/claude/quantdesk/lib/attekinto";
const [sym, tag = ""] = process.argv.slice(2), SEC: Record<string, number> = { "15m": 900, "1h": 3600, "4h": 14400 };
const buf = readFileSync(`/tmp/sf/${sym}.f64`), a = new Float64Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), N = a.length / 7;
const T = (k: number) => a[k * 7], O = (k: number) => a[k * 7 + 1], H = (k: number) => a[k * 7 + 2], L = (k: number) => a[k * 7 + 3], Cl = (k: number) => a[k * 7 + 4];
const lower = (t: number) => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (T(m) < t) lo = m + 1; else hi = m; } return lo; };
type Tr = [string, number, number, number, number, number, number, number];
const sets: { tf: string; trades: Tr[] }[] = [], up: number[] = [], dn: number[] = [];
for (const tf of ["15m", "1h", "4h"]) { const f = `/tmp/sf/out/${sym}-${tf}${tag}.json`; if (!existsSync(f)) continue; const j = JSON.parse(readFileSync(f, "utf8")); sets.push({ tf, trades: j.trades }); for (const [t, s] of j.stream as [number, number][]) (s > 0 ? up : dn).push(t); }
up.sort((x, y) => x - y); dn.sort((x, y) => x - y);
const ub = (arr: number[], t: number) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) lo = m + 1; else hi = m; } return lo; };
/** The Coach filter: out when the last 4 hours hold more opposite raw signals than same-way ones, or none came the same way for 8 hours. */
const coachOut = (t: number, side: number) => { const same = side > 0 ? up : dn, opp = side > 0 ? dn : up, i = ub(same, t); return ub(opp, t) - ub(opp, t - 14400) > i - ub(same, t - 14400) || i === 0 || t - same[i - 1] > 28800; };
const crypto = sym !== "GOLD";
function sim(tr: Tr, sec: number, f: number, share: number, coach: boolean) {
  const [, t0, side, e, stop, tgt, maxBars, ee] = tr, d = Math.abs(e - stop), st = e - side * f * d, cap = t0 + maxBars * sec, cap2 = t0 + 5 * maxBars * sec;
  let k = lower(t0), ex = e, kind = "ido", t1 = t0;
  for (; k < N; k++) { const tc = T(k) + 300; t1 = tc;
    if (side > 0 ? L(k) <= st : H(k) >= st) { ex = side > 0 ? Math.min(st, O(k)) : Math.max(st, O(k)); kind = "stop"; break; }
    if (side > 0 ? H(k) >= tgt : L(k) <= tgt) { ex = tgt; kind = "cel"; break; }
    if (ee && tc >= ee) { ex = Cl(k); kind = "ee"; break; }
    if (tc >= cap) { ex = Cl(k); kind = "ido"; break; } }
  if (k >= N) ex = Cl(N - 1);
  let exR = ex, t2 = t1;
  if (kind === "cel" && share > 0) { let best = tgt; exR = Cl(N - 1);
    for (k++; k < N; k++) { const tc = T(k) + 300, sr = side > 0 ? Math.max(e, best - d) : Math.min(e, best + d); t2 = tc;
      if (side > 0 ? L(k) <= sr : H(k) >= sr) { exR = side > 0 ? Math.min(sr, O(k)) : Math.max(sr, O(k)); break; }
      best = side > 0 ? Math.max(best, H(k)) : Math.min(best, L(k));
      if ((coach && coachOut(tc, side)) || tc >= cap2) { exR = Cl(k); break; } } }
  const sh = kind === "cel" ? share : 0, pnl = (1 - sh) * side * (ex - e) + sh * side * (exR - e);
  const ic = (1 - sh) * tradeCost(sym, e, 1, t0, t1, side).total + sh * tradeCost(sym, e, 1, t0, t2, side).total;
  const main = crypto ? 0.00075 * e : ic, alt = crypto ? ic : 2 * ic;
  return { r: (pnl - main) / (f * d), alt: (pnl - alt) / (f * d), kind, t1, t2 };
}
const V: [string, number, number, boolean][] = []; for (const f of [1, 0.75, 0.5, 0.33]) for (const [n, s] of [["E0", 0], ["E50", 0.5], ["E20", 0.2]] as [string, number][]) V.push([`${f}_${n}`, f, s, false]);
V.push(["1_E50C", 1, 0.5, true], ["0.5_E50C", 0.5, 0.5, true]);
const rows = [["tf", "key", "t0", "side", "ann", "dpct", ...V.map((v) => "r" + v[0]), ...V.map((v) => "a" + v[0]), "k1", "k0.75", "k0.5", "k0.33", "e", "d", "t1", "t2"].join(",")];   // t1, t2: first exit and runner exit of 1_E50 (added after the first run, for the swap estimate)
for (const { tf, trades } of sets) for (const tr of trades) { const res = V.map((v) => sim(tr, SEC[tf], v[1], v[2], v[3]));
  rows.push([tf, tr[0], tr[1], tr[2], announced(tr[0], sym, tf) ? 1 : 0, (100 * Math.abs(tr[3] - tr[4]) / tr[3]).toFixed(3), ...res.map((x) => x.r.toFixed(4)), ...res.map((x) => x.alt.toFixed(4)), res[0].kind, res[3].kind, res[6].kind, res[9].kind, tr[3], Math.abs(tr[3] - tr[4]), res[1].t1, res[1].t2].join(",")); }
writeFileSync(`/tmp/sf/out/${sym}${tag}.csv`, rows.join("\n")); console.log(sym, rows.length - 1, "trades", "stream", up.length, dn.length);
