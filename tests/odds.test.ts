import assert from "node:assert/strict";
import { test } from "node:test";
import { AI2K_RULES } from "../lib/ai2k";
import { MID, ODDS, oddsEn, oddsHu, oddsView } from "../lib/odds";
test("every rule of the AI account has its past, and the shares add up", () => { for (const r of AI2K_RULES) { const o = ODDS[r.strategy]; assert.ok(o, r.strategy); assert.ok(Math.abs(o.target + o.stop + o.time - 100) <= 1); assert.ok(oddsView(r.strategy)); assert.match(oddsHu(r.strategy), /cél \d+% · stop \d+%/); assert.match(oddsEn(r.strategy), /target \d+%/); } });
test("an unknown rule gets nothing instead of a guess", () => { assert.equal(oddsView("x"), null); assert.equal(oddsHu("x"), ""); assert.equal(oddsEn("x"), ""); });
test("the better a trade stands, the more often it ended in profit", () => { for (const h of [2, 4, 8] as const) for (let i = 1; i < 4; i++) assert.ok(MID[h][i].profit > MID[h][i - 1].profit); });
