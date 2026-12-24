import assert from "node:assert/strict";
import { test } from "node:test";
import { macroView, parseFred, type Point } from "../lib/macronow";
const now = Date.parse("2026-12-24T12:00Z"), run = (n: number, end: string, f: (i: number) => number): Point[] => Array.from({ length: n }, (_, i) => ({ d: new Date(Date.parse(end) - (n - 1 - i) * 864e5).toISOString().slice(0, 10), v: f(i) }));
test("reads the official file and drops empty days", () => assert.deepEqual(parseFred("observation_date,DFII10\n2026-12-18,2.88\n2026-12-19,.\n2026-12-20,\n2026-12-22,2.86\n"), [{ d: "2026-12-18", v: 2.88 }, { d: "2026-12-22", v: 2.86 }]));
test("changes, inflation over a year, last step of the Fed", () => {
  const v = macroView({ real: run(30, "2026-12-22", (i) => 2 + i * 0.01), fed: [{ d: "2026-12-01", v: 4 }, { d: "2026-12-23", v: 4.25 }], cpi: [{ d: "2025-10-01", v: 100 }, { d: "2025-11-01", v: 100 }, { d: "2026-10-01", v: 103 }, { d: "2026-11-01", v: 104 }] }, now);
  assert.equal(v.real_10y_yield?.change_20_days, 0.2); assert.equal(v.fed_rate_upper?.last_step, 0.25); assert.deepEqual(v.us_inflation_12m, { percent: 4, month: "2026-11", month_before: 3 }); assert.equal(v.dollar_index_broad, null);
  assert.ok(v.next_big_releases_utc.every((x) => Date.parse(x.at) > now));
});
test("old or missing numbers are unknown, not current", () => { const v = macroView({ real: run(30, "2026-11-30", () => 2) }, now); assert.equal(v.real_10y_yield, null); assert.equal(v.us_inflation_12m, null); assert.equal(v.dollar_vs_euro_last_4_hours_pct, null); });
