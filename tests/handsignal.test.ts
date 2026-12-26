import assert from "node:assert/strict"; import { test } from "node:test";
import { handSignals, nowText, offText, readyText } from "../lib/handsignal"; import type { Bar } from "../lib/market";
// 90 trading days of slowly rising gold, then a strong hour up; the last candle closes at 14:00 Vienna on Tuesday, Dec 15, 2026
const end = Date.UTC(2026, 11, 15, 12) / 1000, b: Bar[] = [];
for (let t = end - 90 * 86400; t <= end; t += 3600) { const d = new Date(t * 1000), w = d.getUTCDay(), h = d.getUTCHours(); if (w === 6 || (w === 5 && h >= 21) || (w === 0 && h < 23) || h === 22) continue; const p = 3500 + b.length * 0.05 + 2 * Math.sin(b.length); b.push({ time: t, open: p, high: p + 3, low: p - 3, close: p, volume: 1 } as Bar); }
test("a strong move gives the hourly push on the candle as it stands, a quiet one gives nothing", () => {
  assert.equal(handSignals(b).length, 0);
  const l = b[b.length - 1], up = [...b.slice(0, -1), { ...l, high: l.open + 60, close: l.open + 58 }], x = handSignals(up);
  assert.deepEqual(x.map((q) => [q.rule, q.side]), [["push16", 1]]); assert.ok(x[0].stop < x[0].entry && x[0].targets[0] > x[0].entry);
  assert.equal(handSignals(up.map((q) => ({ ...q, time: q.time + 8 * 3600 }))).length, 0);   // 22:00: outside the hours
});
test("messages: dollars, no R, no link, the warning says to wait", () => {
  const x = { rule: "m_morning" as const, side: -1 as const, entry: 3600, stop: 3612, targets: [3564, 3540] }, t = [readyText(x, end), nowText(x, end), offText(x, end)];
  assert.match(t[0], /13:00-kor|13:00/); assert.match(t[0], /Ne lépj be/); assert.match(t[1], /MOST: arany ELADÁS/); assert.match(t[1], /12,0 \$-ral feljebb/); assert.match(t[1], /60,0 \$-ral lejjebb/); assert.match(t[1], /0,10 loton a stop kb. 120 \$/); assert.match(t[1], /nem befektetési tanács/i);
  for (const q of t) { assert.doesNotMatch(q, /http|vercel|\dR\b/); }
});
