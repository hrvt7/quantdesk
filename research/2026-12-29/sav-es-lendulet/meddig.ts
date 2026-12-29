// npx tsx research/2026-12-29/sav-es-lendulet/run.ts  (reads /tmp/gold15utc.csv: utc,o,h,l,c)
import { readFileSync } from "fs"; import { prepare, signal } from "../../../lib/scalp"; import { goldBars } from "../../../lib/supertrend";
const all = goldBars(readFileSync("/tmp/gold15utc.csv", "utf8").trim().split("\n").map((l) => { const [time, open, high, low, close] = l.split(",").map(Number); return { time, open, high, low, close, volume: 1 }; }));
const hr = new Map<number, { h: number; l: number; c: number }>(); for (const b of all) { const k = Math.floor(b.time / 3600), x = hr.get(k); if (x) { x.h = Math.max(x.h, b.high); x.l = Math.min(x.l, b.low); x.c = b.close; } else hr.set(k, { h: b.high, l: b.low, c: b.close }); }
const K = [...hr.keys()], H = [...hr.values()], at = new Map(K.map((k, i) => [k, i]));
const atr = H.map((x, i) => { if (i < 15) return NaN; let a = 0; for (let k = i - 13; k <= i; k++) a += Math.max(H[k].h, H[k - 1].c) - Math.min(H[k].l, H[k - 1].c); return a / 14; });
const mom = (i: number) => (H[i].c - H[i - 16].c) / (4 * atr[i]);
type T = { t: number; side: number; r: number; m: number; hit: number; sig: { t: number; rest: number; fresh: number; left: number } | null };
const out: T[] = [], C = 0.0002, p = prepare(all), vh = (t: number) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hourCycle: "h23" }).format(new Date(t * 1000)));
const fresh = (i: number, s: number) => { const a = atr[i], c = H[i].c, q = (C * c) / (2 * a); for (let j = 1; j <= 48 && i + j < H.length; j++) { if (s * (c - (s > 0 ? H[i + j].l : H[i + j].h)) >= 2 * a) return -1 - q; if (s * ((s > 0 ? H[i + j].h : H[i + j].l) - c) >= 4 * a) return 2 - q; } const e = H[Math.min(i + 48, H.length - 1)].c; return (s * (e - c)) / (2 * a) - q; };
for (let i = 300; i < all.length - 30; i++) {
  const s0 = all[i].time % 86400; if (s0 < 14 * 3600 || s0 >= 17 * 3600) continue; const g = signal("orb", p, i); if (!g) continue;
  const e = all[i].close, k = Math.abs(e - g.stop), end = all[i].time + 900; let r: number | null = null, hit = 0, x = 0, tx = 0;
  for (let j = i + 1; j <= i + g.maxBars; j++) { const b = all[j]; tx = b.time + 900; if (g.side > 0 ? b.low <= g.stop : b.high >= g.stop) { r = -1; x = g.stop; hit = -1; break; } if (g.side > 0 ? b.high >= g.target : b.low <= g.target) { r = 2; x = g.target; hit = 1; break; } x = b.close; }
  if (r === null) r = (g.side * (x - e)) / k; r -= (C * e) / k;
  const h0 = at.get(Math.floor(end / 3600) - 1); if (h0 == null || h0 < 60) continue;   // last closed hour at the entry
  const a0 = atr[h0], m = (g.side * (e - H[h0 - 15].c)) / (4 * a0); let sig: T["sig"] = null;
  if (g.side * mom(h0) <= 1.2) for (let q = h0 + 1; q < H.length - 49 && (K[q] + 1) * 3600 < tx; q++) if (g.side * mom(q) > 1.2 && vh((K[q] + 1) * 3600) >= 8 && vh((K[q] + 1) * 3600) <= 20) { const c = H[q].c; sig = { t: (K[q] + 1) * 3600, rest: (g.side * (x - c)) / k, fresh: fresh(q, g.side), left: (g.side * (c - e)) / k }; break; }
  out.push({ t: all[i].time, side: g.side, r, m, hit, sig });
}
const U = 12.9, B = out.filter((x) => x.sig);
for (const [n, A] of [["eladas", B.filter((x) => x.side < 0)], ["vetel", B.filter((x) => x.side > 0)]] as [string, T[]][]) {
  const rows = A.map((x) => { const q = at.get(x.sig!.t / 3600 - 1)!, a = atr[q], c = H[q].c, s = x.side; let far = 0, before = 0, open = true, half = 0, back = true; for (let j = 1; j <= 48; j++) { const y = H[q + j], f = (s * ((s > 0 ? y.h : y.l) - c)) / a, w = (s * (c - (s > 0 ? y.l : y.h))) / a; if (open && w >= 2) open = false; far = Math.max(far, f); if (open) before = Math.max(before, f); if (back && w >= 1) back = false; if (back) half = Math.max(half, f); } return { far: far * U, before: before * U, end: (s * (H[q + 48].c - c)) / a * U }; });
  console.log("==", n, rows.length);
  for (const d of [10, 20, 30, 40, 50, 80]) console.log(String(d).padStart(3) + " $ tovabb 48 oran belul:", rows.filter((x) => x.far >= d).length, Math.round(100 * rows.filter((x) => x.far >= d).length / rows.length) + "%", "| 26 $ visszapattanas elott:", rows.filter((x) => x.before >= d).length, Math.round(100 * rows.filter((x) => x.before >= d).length / rows.length) + "%");
  const m = rows.map((x) => x.before).sort((a, b) => a - b); console.log("kozepso (visszapattanas elott)", m[m.length >> 1].toFixed(0), "48 ora mulva arra all", rows.filter((x) => x.end > 0).length);
}
