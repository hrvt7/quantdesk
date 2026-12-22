import { prepare } from "/home/claude/quantdesk/lib/scalp";
import { tradeCost } from "/home/claude/quantdesk/lib/costs";
import { csv, uniq, hm, walk, line, inHours, agg, type Bar } from "./bt";
const U = "/mnt/user-data/uploads/projects/mt5-quant-engine/research/";
const m15 = uniq([...csv(U + "gold_entries/data/XAUUSD_M15.csv"), ...csv(U + "ideas_dec22/XAUUSD_M15.csv")]);
console.log("arany M15:", m15.length, new Date(m15[0].time * 1e3).toISOString().slice(0, 10), "→", new Date(m15.at(-1)!.time * 1e3).toISOString().slice(0, 10));
let SL = 0, SIDE = 0;
const cost = (e: number, t0: number, t1: number, side: number) => tradeCost("GOLD", e, 1, t0, t1, side).total + SL;
const slope = (e: (number | null)[], i: number) => { const a = e[i], b = e[i - 10]; return a == null || b == null ? 0 : a > b ? 1 : a < b ? -1 : 0; };
// A) the lab's "orb" rule with the opening time as a parameter (minutes after midnight in tz)
function orb(b: Bar[], tz: string, openMin: number, lenMin: number, lastMin: number, trendOnly: boolean, rr = 2, maxBars = 24, flatMin = 0) {
  const out: { t: number; r: number }[] = [], C = 6000;
  for (let a = 0; a < b.length; a += C) { const s0 = Math.max(0, a - 400), part = b.slice(s0, a + C + 100), p = prepare(part as never); let busy = -1, doneDay = "";
    for (let i = Math.max(220, a - s0); i < part.length - 1 && i + s0 < a + C; i++) {
      const x = part[i], m = hm(x.time, tz), day = new Date((x.time - m * 60) * 1e3 + 43200e3).toISOString().slice(0, 10);
      if (i <= busy || day === doneDay) continue;
      if (m < openMin + lenMin || m + 15 > lastMin) continue;
      let hi = -Infinity, lo = Infinity, n = 0, broke = false;
      for (let j = i - 1; j >= 0 && part[j].time > x.time - 86400; j--) { const mj = hm(part[j].time, tz); if (part[j].time < x.time - (m - openMin) * 60) break;
        if (mj >= openMin && mj < openMin + lenMin) { hi = Math.max(hi, part[j].high); lo = Math.min(lo, part[j].low); n++; } }
      if (n !== lenMin / 15) continue;
      for (let j = i - 1; j >= 0 && hm(part[j].time, tz) >= openMin + lenMin && part[j].time > x.time - 43200; j--) if (part[j].close > hi || part[j].close < lo) { broke = true; break; }
      if (broke) { doneDay = day; continue; }
      const tr = slope(p.e200, i), px = x.close, side = px > hi ? 1 : px < lo ? -1 : 0; if (!side) continue;
      doneDay = day; if (trendOnly && tr !== side) continue; if (SIDE && side !== SIDE) continue; if (!inHours(x.time + 900)) continue;
      const stop = side > 0 ? lo : hi, risk = Math.abs(px - stop); if (!(risk > 0.0003 * px)) continue;
      let end = i + maxBars; if (flatMin) { end = i; while (end < part.length - 1 && part[end + 1].time - x.time < 86400 && hm(part[end + 1].time, tz) > m && hm(part[end + 1].time, tz) < flatMin) end++; }
      const { ex, j } = walk(part, i, side, stop, px + side * rr * risk, end); busy = j;
      out.push({ t: x.time, r: (side * (ex - px) - cost(px, x.time + 900, part[j].time + 900, side)) / risk }); } }
  return out; }
console.log("\nA) Arany, New York-i nyitási sáv (30 perc), trend irányába, 2R, max 24 gyertya");
const fixed = orb(m15, "UTC", 810, 30, 1020, true), ny = orb(m15, "America/New_York", 570, 30, 780, true);
line("  jelenlegi: fix 13:30 UTC", fixed); line("  javított: 9:30 New York-i idő", ny);
const win = (t: number) => { const mo = new Date(t * 1e3).getUTCMonth(); return hm(t, "America/New_York") - hm(t, "UTC") === -300 || hm(t, "America/New_York") - hm(t, "UTC") === 1140; };
line("    fix UTC, téli időszámítás (rossz óra)", fixed.filter((x) => win(x.t))); line("    fix UTC, nyári (jó óra)", fixed.filter((x) => !win(x.t)));
line("    NY idő, téli", ny.filter((x) => win(x.t))); line("    NY idő, nyári", ny.filter((x) => !win(x.t)));
line("  NY idő, trendszűrő nélkül", orb(m15, "America/New_York", 570, 30, 780, false));
console.log("\nB) Arany, napi egy kitörés: sáv 0–8 Berlin, belépés 8–16, stop a sáv túloldalán, 2R, zárás 21:00");
const B1 = orb(m15, "Europe/Berlin", 0, 480, 960, false, 2, 0, 1260), B2 = orb(m15, "Europe/Berlin", 0, 480, 960, true, 2, 0, 1260);
line("  szűrő nélkül", B1); line("  csak a trend irányába", B2);
for (const y of [2022, 2023, 2024, 2025, 2026]) line(`    ${y} (szűrő nélkül)`, B1.filter((x) => new Date(x.t * 1e3).getUTCFullYear() === y));
line("  változat: 1R cél, szűrő nélkül", orb(m15, "Europe/Berlin", 0, 480, 960, false, 1, 0, 1260));
line("  változat: sáv 6–8 Berlin, szűrő nélkül", orb(m15, "Europe/Berlin", 360, 120, 960, false, 2, 0, 1260));
const yr = (x: { t: number }) => new Date(x.t * 1e3).getUTCFullYear();
console.log("  -- a trendszűrős változat ellenőrzései");
for (const y of [2022, 2023, 2024, 2025, 2026]) line(`    ${y}`, B2.filter((x) => yr(x) === y));
const B2s = orb(m15, "Europe/Berlin", 0, 480, 960, true, 2, 0, 1260) as ({ t: number; r: number; side?: number })[];
line("    1R céllal", orb(m15, "Europe/Berlin", 0, 480, 960, true, 1, 0, 1260)); line("    3R céllal", orb(m15, "Europe/Berlin", 0, 480, 960, true, 3, 0, 1260));
line("    sáv 0–7, belépés 7–16", orb(m15, "Europe/Berlin", 0, 420, 960, true, 2, 0, 1260)); line("    sáv 0–9, belépés 9–16", orb(m15, "Europe/Berlin", 0, 540, 960, true, 2, 0, 1260));
SL = 0.3; line("    +0,30 $ csúszás kötésenként", orb(m15, "Europe/Berlin", 0, 480, 960, true, 2, 0, 1260)); SL = 0;
SIDE = 1; line("    csak long", orb(m15, "Europe/Berlin", 0, 480, 960, true, 2, 0, 1260)); SIDE = -1; line("    csak short", orb(m15, "Europe/Berlin", 0, 480, 960, true, 2, 0, 1260)); SIDE = 0;
console.log("  -- utólagos ötlet (nem előre rögzített): 8:30 New York-i idő egész évben");
line("    8:30 NY, trend irányába", orb(m15, "America/New_York", 510, 30, 720, true));
// DAX H1 (Yahoo cash index, 9:00–17:30 Berlin): range = first hour, entry on closes until 15:00, flat at 17:00
import { readFileSync } from "fs";
const J = JSON.parse(readFileSync(U + "ideas_dec22/bars.json", "utf8"));
const dax: Bar[] = (J["^GDAXI|1h"] as number[][]).map(([t, o, h, l, c]) => ({ time: t, open: o, high: h, low: l, close: c, volume: 1 }));
function daxOrb(trendOnly: boolean, rr: number) { const out: { t: number; r: number }[] = [], p = prepare(dax as never); const days = new Map<string, number[]>();
  dax.forEach((x, i) => { const d = new Date(x.time * 1e3 + 7200e3).toISOString().slice(0, 10); (days.get(d) ?? days.set(d, []).get(d)!).push(i); });
  for (const idx of days.values()) { const f = idx.find((i) => hm(dax[i].time, "Europe/Berlin") === 540); if (f === undefined || f < 220) continue; const hi = dax[f].high, lo = dax[f].low;
    for (const i of idx) { const m = hm(dax[i].time, "Europe/Berlin"); if (m <= 540 || m > 840) continue; const px = dax[i].close, side = px > hi ? 1 : px < lo ? -1 : 0; if (!side) continue;
      if (trendOnly && slope(p.e200, i) !== side) break; const stop = side > 0 ? lo : hi, risk = Math.abs(px - stop); if (!(risk > 0.0003 * px)) break;
      const last = idx.filter((k) => hm(dax[k].time, "Europe/Berlin") < 1020).at(-1)!; const { ex } = walk(dax, i, side, stop, px + side * rr * risk, last);
      out.push({ t: dax[i].time, r: (side * (ex - px) - 1.5) / risk }); break; } }
  return out; }
console.log(`\nB) DAX H1 (${dax.length} gyertya, ${new Date(dax[0].time * 1e3).toISOString().slice(0, 10)} →), sáv 9–10 Berlin, 1,5 pont költség`);
line("  szűrő nélkül, 2R", daxOrb(false, 2)); line("  trend irányába, 2R", daxOrb(true, 2)); line("  szűrő nélkül, 1R", daxOrb(false, 1));
