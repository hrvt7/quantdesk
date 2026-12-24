import assert from "node:assert/strict";
import test from "node:test";
import { AI2K_RULES, AI2K_USD, ai2kSignals, ai2kSize, ai2kStopped } from "../lib/ai2k";
import { accountOf } from "../lib/elo/accounts";
test("size: never above two percent, the smallest lot is one ounce", () => {
  for (const d of [5, 8, 12, 20, 26, 35, 42]) for (const w of [1, 0.5]) { const z = ai2kSize(AI2K_USD, 3650, 3650 - d, w)!; assert.ok(z.qty >= 1 && Number.isInteger(z.qty), `${d}`); assert.ok(z.risk <= 0.02 + 1e-9, `${d} ${z.risk}`); }
  assert.equal(ai2kSize(AI2K_USD, 3650, 3606, 1), null); assert.equal(ai2kSize(AI2K_USD, 3650, 3624, 0.5)!.qty, 1); assert.equal(ai2kSize(AI2K_USD, 3650, 3630, 0), null);
});
test("brakes: day, week, whole account", () => {
  const now = Date.parse("2026-12-30T15:00Z"), t = (d: string, pnl: number) => ({ closed_at: d, pnl });
  assert.equal(ai2kStopped([], AI2K_USD, now), null); assert.equal(ai2kStopped([t("2026-12-30T09:00Z", -30)], 2113, now), null);
  assert.match(ai2kStopped([t("2026-12-30T09:00Z", -20), t("2026-12-30T10:00Z", 30), t("2026-12-30T12:00Z", -20)], 2133, now)!, /daily/); assert.match(ai2kStopped([t("2026-12-30T09:00Z", -90)], 2053, now)!, /daily/);
  assert.match(ai2kStopped([t("2026-12-28T09:00Z", -90), t("2026-12-29T09:00Z", -90)], 1963, now)!, /weekly/); assert.equal(ai2kStopped([t("2026-12-24T09:00Z", -90), t("2026-12-25T09:00Z", -90)], 1963, now), null);
  assert.match(ai2kStopped([], 1600, now)!, /quarter/);
});
test("signals: the five gold rules of the public account, nothing else", () => {
  assert.equal(AI2K_RULES.length, 5); assert.deepEqual(ai2kSignals([{ strategy: "stairs", symbol: "GOLD", timeframe: "1h" }, { strategy: "turtle55", symbol: "GOLD", timeframe: "1h" }, { strategy: "flag", symbol: "GOLD", timeframe: "1h" }, { strategy: "flag", symbol: "BTC", timeframe: "1h" }]).map((x) => x.strategy), ["flag", "turtle55"]);
});
test("an unknown account name shows the public one", () => { assert.equal(accountOf(null).id, "elo"); assert.equal(accountOf("lab").id, "elo"); assert.equal(accountOf("ai2k").eur, 2000); });
