import assert from "node:assert/strict";
import test from "node:test";
import { marketOpen } from "../lib/hours";
import type { Bar } from "../lib/market";
import { push16 } from "../lib/push16";
// hourly bars of open market hours, each 4 dollars tall; compared once with the research code on all 3042 entry hours of 2026: the same
const mk = (step: (i: number) => number, weekend = false) => { const b: Bar[] = []; let t = Date.parse("2026-12-01T00:00:00Z") / 1000, c = 3600, i = 0; while (b.length < 120) { if (marketOpen("GOLD", t + 1800)) { const n = c + step(i++); b.push({ time: t, open: c, high: Math.max(c, n) + 1, low: Math.min(c, n) - 1, close: n, volume: 1 }); c = n; } else if (weekend) b.push({ time: t, open: c, high: c + 500, low: c - 500, close: c, volume: 1 }); t += 3600; } return b; };
test("the 16-hour push: with the move, stop 2 ATR, target twice the risk", () => {
  const up = push16(mk(() => 2))!, dn = push16(mk(() => -2))!;   // ATR 4, move 32 = 8 ATR = 2 x (ATR x 4)
  assert.equal(up.side, 1); assert.ok(Math.abs(up.size - 2) < 1e-9); assert.ok(Math.abs(up.entry - up.stop - 8) < 1e-9); assert.ok(Math.abs(up.target - up.entry - 16) < 1e-9);
  assert.equal(dn.side, -1); assert.ok(Math.abs(dn.stop - dn.entry - 8) < 1e-9);
  assert.equal(push16(mk((i) => (i % 2 ? 2 : -2))), null); assert.equal(push16(mk(() => 2).slice(0, 40)), null);
});
test("the 16-hour push: weekend quotes change nothing", () => { const b = mk(() => 2, true); assert.ok(b.some((x) => x.high - x.low > 900)); assert.ok(Math.abs(push16(b)!.size - 2) < 1e-9); });
