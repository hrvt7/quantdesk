import assert from "node:assert/strict";
import test from "node:test";
import { marketOpen } from "../lib/hours";
import { onShow, shot } from "../lib/elo/plan";
const at = (s: string) => Date.parse(s) / 1000;
test("on Christmas Day the stream shows Bitcoin only", () => { for (let i = 0; i < 40; i++) { const s = shot(i, at("2026-12-25T12:00:00Z")); assert.ok(s.cells.every((c) => c.k === "BTC")); assert.equal(s.ms, 180e3); } });
test("on a normal afternoon every market has its turn, open ones for three minutes", () => { const k = new Set<string>(); for (let i = 0; i < 8; i++) { const s = shot(i, at("2026-12-29T16:00:00Z")); s.cells.forEach((c) => k.add(c.k)); assert.equal(s.ms, 180e3); } assert.deepEqual([...k].sort(), ["GOLD", "QQQ"]); assert.deepEqual(onShow(at("2026-12-29T16:00:00Z")), ["GOLD", "QQQ"]); assert.ok(onShow(at("2026-12-26T12:00:00Z")).includes("BTC")); });
test("in the morning a closed share gets one minute", () => { const t = at("2026-12-29T09:00:00Z"); assert.ok(!marketOpen("NVDA", t)); assert.equal(shot(3, t).ms, 60e3); });
