import { test } from "node:test";
import assert from "node:assert/strict";
import { offHours } from "../lib/macro";
const T = (s: string) => new Date(s);
test("night ban: every market but BTC", () => {
  for (const k of ["GOLD", "ETH", "EURUSD", undefined]) { assert.equal(offHours(k, T("2026-12-23T05:15Z")), true); assert.equal(offHours(k, T("2026-12-23T07:00Z")), false); assert.equal(offHours(k, T("2026-12-23T21:00Z")), true); }
  for (const h of ["05:15", "07:00", "21:00", "23:30"]) assert.equal(offHours("BTC", T(`2026-12-23T${h}Z`)), false);
});
