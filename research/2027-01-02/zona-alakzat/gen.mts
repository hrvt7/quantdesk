// Every 5-minute double top/bottom (live conditions without the rule's own trend filter) and head-and-shoulders (live rule unchanged).
import { readFileSync, writeFileSync } from "fs";
import { prepare, signal } from "/home/claude/quantdesk/lib/scalp";
const sym = process.argv[2];
const buf = readFileSync(`/tmp/sf/${sym}.f64`), a = new Float64Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), b: any[] = [];
for (let i = 0; i < a.length; i += 7) b.push({ time: a[i], open: a[i + 1], high: a[i + 2], low: a[i + 3], close: a[i + 4], volume: a[i + 5] });
const C = 4000, W = 300, out: string[] = ["key,t,side,e,stop,last"];
for (let s = 0; s < b.length; s += C) { const s0 = Math.max(0, s - W), part = b.slice(s0, Math.min(b.length, s + C + 10)), p = prepare(part as never), c = p.c;
  let hi = 0, li = 0;
  for (let i = Math.max(220, s - s0); i < part.length && i + s0 < s + C; i++) { const t = part[i].time + 300, px = c[i];
    while (hi < p.ph.length && p.ph[hi] <= i - 3) hi++; while (li < p.pl.length && p.pl[li] <= i - 3) li++;
    if (hi >= 2) { const p1 = p.ph[hi - 2], p2 = p.ph[hi - 1];
      if (p2 - p1 >= 8 && i - p2 <= 20 && Math.abs(part[p1].high - part[p2].high) / part[p2].high < 0.0035) { let neck = Infinity; for (let j = p1; j <= p2; j++) neck = Math.min(neck, part[j].low);
        if (px < neck && c[i - 1] >= neck) out.push(["dupla", t, -1, px, Math.max(part[p1].high, part[p2].high), part[p2].time].join(",")); } }
    if (li >= 2) { const p1 = p.pl[li - 2], p2 = p.pl[li - 1];
      if (p2 - p1 >= 8 && i - p2 <= 20 && Math.abs(part[p1].low - part[p2].low) / part[p2].low < 0.0035) { let neck = -Infinity; for (let j = p1; j <= p2; j++) neck = Math.max(neck, part[j].high);
        if (px > neck && c[i - 1] <= neck) out.push(["dupla", t, 1, px, Math.min(part[p1].low, part[p2].low), part[p2].time].join(",")); } }
    const g: any = signal("head_shoulders", p, i); if (g) out.push(["fejvall", t, g.side, px, g.stop, g.geo.lines[1][2]].join(","));
  } }
writeFileSync(`/tmp/sf/pat-${sym}.csv`, out.join("\n")); console.log(sym, out.length - 1);
