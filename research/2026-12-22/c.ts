import { readFileSync, existsSync } from "fs";
import { prepare, signal } from "/home/claude/quantdesk/lib/scalp";
import { hm, walk, line, inHours, stat, type Bar } from "./bt";
const U = "/mnt/user-data/uploads/projects/mt5-quant-engine/research/ideas_dec22/";
const J = JSON.parse(readFileSync(U + "bars.json", "utf8"));
const COST: Record<string, number> = { "AUDCAD=X": 0.00015, "NZDCAD=X": 0.0002 };
const bars = (k: string): Bar[] => (J[k] as number[][]).map(([t, o, h, l, c]) => ({ time: t, open: o, high: h, low: l, close: c, volume: 1 })).filter((b) => b.high > b.low);
function atr(b: Bar[], i: number, n = 14) { let s = 0; for (let k = i - n + 1; k <= i; k++) s += Math.max(b[k].high - b[k].low, Math.abs(b[k].high - b[k - 1].close), Math.abs(b[k].low - b[k - 1].close)); return s / n; }
function zrev(b: Bar[], cost: number, N = 100, Z = 2.5, stopA = 2, maxB = 96, hours = true, closeOnly = false) { const out: { t: number; r: number }[] = []; let busy = -1;
  let sum = 0, sq = 0; const c = b.map((x) => x.close);
  for (let i = 0; i < b.length - 1; i++) { sum += c[i]; sq += c[i] * c[i]; if (i >= N) { sum -= c[i - N]; sq -= c[i - N] ** 2; } if (i < N + 15 || i <= busy) continue;
    const m = sum / N, sd = Math.sqrt(Math.max(1e-18, sq / N - m * m)), z = (c[i] - m) / sd, pm = m + (c[i - N] - c[i]) / N, zp = (c[i - 1] - pm) / sd;
    const side = zp < -Z && z > -Z && c[i] < m ? 1 : zp > Z && z < Z && c[i] > m ? -1 : 0; if (!side) continue; if (hours && !inHours(b[i].time + 3600)) continue;
    const A = atr(b, i), px = c[i], stop = px - side * stopA * A, risk = Math.abs(px - stop), tgt = m; if (Math.abs(tgt - px) < 0.5 * A || !(risk > 0.0003 * px)) continue;
    let ex: number, j: number;
    if (closeOnly) { ex = c[Math.min(i + maxB, b.length - 1)]; for (j = i + 1; j <= Math.min(i + maxB, b.length - 1); j++) { if (side * (c[j] - stop) <= 0 || side * (c[j] - tgt) >= 0) { ex = c[j]; break; } } j = Math.min(j, b.length - 1); }
    else ({ ex, j } = walk(b, i, side, stop, tgt, i + maxB));
    busy = j; out.push({ t: b[i].time, r: (side * (ex - px) - cost) / risk }); }
  return out; }
function labRule(b: Bar[], cost: number, key: "bb_fade" | "rsi2") { const out: { t: number; r: number }[] = [], C = 5000; let busy = -1;
  for (let a = 0; a < b.length; a += C) { const s0 = Math.max(0, a - 300), part = b.slice(s0, a + C + 100), p = prepare(part as never);
    for (let i = Math.max(220, a - s0); i < part.length - 1 && i + s0 < a + C; i++) { if (i + s0 <= busy || !inHours(part[i].time + 3600)) continue; const s = signal(key, p, i); if (!s) continue;
      const px = part[i].close, risk = Math.abs(px - s.stop); if (!(risk > 0.0003 * px)) continue; const { ex, j } = walk(part, i, s.side, s.stop, s.target, i + s.maxBars); busy = j + s0; out.push({ t: part[i].time, r: (s.side * (ex - px) - cost) / risk }); } }
  return out; }
for (const k of ["AUDCAD=X", "NZDCAD=X"]) { const b = bars(k + "|1h"), d = bars(k + "|1d"); const c = COST[k];
  console.log(`\nC) ${k.slice(0, 6)} H1 (Yahoo, ${b.length} gyertya, ${new Date(b[0].time * 1e3).toISOString().slice(0, 10)} →), költség ${(c * 1e4).toFixed(1)} pip`);
  line("  (1) a labor Bollinger-visszahúzása", labRule(b, c, "bb_fade"));
  const z = zrev(b, c); line("  (2) z-pont 2,5 → átlag, 2 ATR stop", z);
  line("      változat: z 2,0", zrev(b, c, 100, 2)); line("      változat: z 3,0", zrev(b, c, 100, 3)); line("      változat: 50 gyertyás átlag", zrev(b, c, 50)); line("      változat: 3 ATR stop", zrev(b, c, 100, 2.5, 3));
  line("      dupla költséggel", zrev(b, 2 * c));
  line(`  napi gyertyán (${new Date(d[0].time * 1e3).getUTCFullYear()} →): z 2,0, 20 nap`, zrev(d, c * 3, 20, 2, 2, 20, false));
  line("  napi gyertyán: z 2,5, 50 nap", zrev(d, c * 3, 50, 2.5, 2, 30, false)); }
// synthetic crosses from the broker's majors (close-only exits), if the pull has finished
const D = "/home/claude/ideas/mt5/";
if (existsSync(D + "AUDUSD_H1.csv") && existsSync(D + "USDCAD_H1.csv") && existsSync(D + "NZDUSD_H1.csv")) {
  const rd = (f: string) => new Map(readFileSync(D + f, "utf8").trim().split("\n").slice(1).map((l) => { const r = l.split(","); return [Date.parse(r[0].replace(" ", "T")) / 1000, +r[4]] as [number, number]; }));
  const cad = rd("USDCAD_H1.csv");
  for (const [n, f, c] of [["AUDCAD", "AUDUSD_H1.csv", 0.00015], ["NZDCAD", "NZDUSD_H1.csv", 0.0002]] as [string, string, number][]) { const a = rd(f), b: Bar[] = [];
    for (const [t, v] of a) { const u = cad.get(t); if (u) { const x = v * u; b.push({ time: t, open: x, high: x * 1.0004, low: x * 0.9996, close: x, volume: 1 }); } }
    console.log(`\nC) ${n} H1, a bróker árfolyamaiból számolva (${b.length} gyertya, ${new Date(b[0].time * 1e3).toISOString().slice(0, 10)} →), kilépés csak záróáron`);
    const z = zrev(b, c, 100, 2.5, 2, 96, true, true); line("  z-pont 2,5 → átlag", z); for (let y = 2015; y <= 2026; y += 2) line(`    ${y}–${y + 1}`, z.filter((x) => { const q = new Date(x.t * 1e3).getUTCFullYear(); return q === y || q === y + 1; }));
    line("  z 2,0", zrev(b, c, 100, 2, 2, 96, true, true)); line("  z 3,0", zrev(b, c, 100, 3, 2, 96, true, true)); } }
