import assert from "node:assert/strict";
import test from "node:test";
import { dayStart, isOpen, sessions, tenYear } from "../lib/elo/day";
const T = (s: string) => Date.parse(s) / 1000, bar = (time: number, p: number) => ({ time, open: p, high: p + 2, low: p - 1, close: p + 1, volume: 1 });
test("the trading day starts at five in the afternoon in New York", () => { assert.equal(dayStart(T("2026-12-23T19:00:00Z")), T("2026-12-22T22:00:00Z")); assert.equal(dayStart(T("2026-12-23T22:00:00Z")), T("2026-12-23T22:00:00Z")); assert.equal(dayStart(T("2027-07-01T12:00:00Z")), T("2027-06-30T21:00:00Z")); });
test("three sessions with their own clocks; later ones are empty", () => {
  const b = []; for (let t = T("2026-12-22T23:00:00Z"); t < T("2026-12-23T12:00:00Z"); t += 900) b.push(bar(t, 100 + (t - T("2026-12-22T23:00:00Z")) / 900)); const now = T("2026-12-23T12:00:00Z"), s = sessions(b, now);
  assert.deepEqual(s.map((x) => new Date(x.from * 1000).toISOString().slice(11, 16)), ["00:00", "08:00", "13:00"]); assert.equal(s[0].range, 38); assert.equal(s[2].range, null); assert.ok(isOpen(s[1], now) && !isOpen(s[0], now));
  const we = sessions(b, now + 86400 * 2); assert.equal(we[0].from, s[0].from);   // market closed: the last day stands
});
test("ten-year yield from the Treasury's feed", () => { const x = (d: string, y: number) => `<m:properties><d:NEW_DATE m:type="Edm.DateTime">${d}T00:00:00</d:NEW_DATE><d:BC_10YEAR m:type="Edm.Double">${y}</d:BC_10YEAR></m:properties>`; assert.deepEqual(tenYear(x("2026-12-21", 4.3) + x("2026-12-22", 4.27)), { y: 4.27, ch: -0.03, day: "2026-12-22" }); assert.equal(tenYear(""), null); });
