import assert from "node:assert/strict";
import { test } from "node:test";
import raw from "../app/naplo/mintak.json";
import { draw, type Minta } from "../app/naplo/minta";
import { groupOf, pastOf, STRATS, stratsFor } from "../lib/strategiak";
const M = raw as unknown as Record<string, Minta>;

test("every rule has a drawn example that really reached its target, with as many numbers as steps shown", () => {
  for (const s of STRATS) {
    const m = M[s.key]; assert.ok(m, s.key); const x = m.c[m.z]; assert.ok(m.s > 0 ? x[1] >= m.tg - 0.2 : x[2] <= m.tg + 0.2, s.key);
    for (const w of [330, 860]) { const svg = draw(m, w, true); assert.ok(!svg.includes("NaN") && !svg.includes("undefined"), s.key); }
    assert.ok(Math.max(...m.m.map((q) => q[2])) <= s.steps.length, s.key);
  }
});
test("a market without a test is never called good", () => {
  assert.equal(groupOf(STRATS.find((s) => s.key === "flag")!, "NINCS"), "nincs"); assert.equal(groupOf(STRATS.find((s) => s.key === "donchian")!, "BTC"), "rossz");
  assert.ok(stratsFor("GOLD").filter((s) => groupOf(s, "GOLD") === "jo").length >= 10); assert.ok(!stratsFor("BTC").some((s) => s.key === "early_range")); assert.equal(pastOf(STRATS[0], "GOLD")!.n, 291);
});
