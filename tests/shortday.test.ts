import assert from "node:assert/strict"; import { test } from "node:test";
import { stockCloseMin, tradeLimit } from "../lib/hours";
// Dec 24, 2026 (short day): the opening-range trade entered on the 10:00 New York candle must be out at 13:00 the same day, not on the next trading day
test("an intraday share trade ends with the short day", () => {
  const bar = Date.UTC(2026, 11, 24, 15) / 1000, bars = (day: string) => Math.round((stockCloseMin(day) - 600) / 15) - 1, lim = (m: number, b = bar) => tradeLimit({ symbol: "QQQ", strategy: "orb_ny", entry_bar: b, max_bars: m, opened_at: "2026-12-24T15:15:00Z" }, 900);
  assert.equal(lim(bars("2026-12-24")), Date.UTC(2026, 11, 24, 18) / 1000);
  assert.ok(lim(23) > Date.UTC(2026, 11, 27) / 1000);                       // what went wrong
  const n = Date.UTC(2026, 11, 29, 15) / 1000; assert.equal(tradeLimit({ symbol: "QQQ", strategy: "orb_ny", entry_bar: n, max_bars: bars("2026-12-29"), opened_at: "2026-12-29T15:15:00Z" }, 900), Date.UTC(2026, 11, 29, 21) / 1000);
});
