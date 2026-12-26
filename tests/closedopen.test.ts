import { test } from "node:test";
import assert from "node:assert/strict";
import { marketOpen } from "../lib/hours";
const t = (x: string) => Date.parse(x) / 1000;
test("a signal at a holiday or after an early close cannot open", () => {
  assert.equal(marketOpen("USDCAD", t("2026-12-25T07:04:07Z")), false);
  assert.equal(marketOpen("QQQ", t("2026-12-24T18:00:23Z")), false);
  assert.equal(marketOpen("EURUSD", t("2026-12-24T15:30:11Z")), true);
  assert.equal(marketOpen("BTC", t("2026-12-25T07:00:00Z")), true);
  assert.equal(marketOpen("GOLD", t("2026-12-28T07:00:00Z")), true);
});
