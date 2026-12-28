import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../lib/belepo";
import type { Trade } from "../lib/naplo";
const t = (id: string, open: string, pnl: number, o: Partial<Trade> = {}): Trade => ({ id, sym: "XAUUSD", side: "sell", lots: 1, open: `2026-12-28T${open}Z`, close: "2026-12-28T20:00:00Z", in: 1, out: 1, pnl, ...o });
test("ten clicks are one entry, also when closed in parts; another side or later is a new one", () => {
  const e = B.entries([t("1", "10:00:00", 50), t("2", "10:04:59", -10, { close: "2026-12-28T11:00:00Z" }), t("3", "10:05:01", 5), t("4", "10:01:00", 7, { side: "buy" })]);
  assert.deepEqual(e.map((x) => x.ids), [["1", "2"], ["4"], ["3"]]); assert.equal(e[0].net, 40); assert.equal(e[0].lots, 2); assert.equal(e[0].end, "2026-12-28T20:00:00Z");
  assert.equal(B.entries([t("1", "10:00:00", 50), t("2", "10:01:00", 0, { close: undefined })])[0].closed, false);
});
test("no verdict from few or noisy entries; a clear one is said both ways", () => {
  assert.equal(B.judge([100, 100, 100, 100]).verdict, "keves"); assert.equal(B.judge(Array(19).fill(0).map((_, i) => 100 + i)).verdict, "gyulik");
  const good = Array(20).fill(0).map((_, i) => (i % 4 ? 100 : -50)); assert.equal(B.judge(good).verdict, "hozza"); assert.equal(B.judge(good.map((x) => -x)).verdict, "viszi");
  const n = B.judge(Array(20).fill(0).map((_, i) => (i % 2 ? 130 : -100))); assert.equal(n.verdict, "nyitott"); assert.ok(n.need! > 20); assert.equal(B.judge(Array(20).fill(0).map((_, i) => (i % 2 ? 100 : -100))).need, null);
});
test("the table counts marked closed entries once and tells the marks made after the result", () => {
  const ts = [t("1", "10:00:00", 50), t("2", "10:01:00", 50), t("3", "12:00:00", -30), t("4", "14:00:00", 9)], r = B.table(B.entries(ts), { "2": { why: "Hír", whyAt: "2026-12-28T10:02:00Z" }, "3": { why: "Hír", whyAt: "2026-12-28T21:00:00Z" } });
  assert.equal(r.all, 3); assert.equal(r.marked, 2); assert.deepEqual(r.rows.map((x) => [x.k, x.n, x.wins, x.net, x.late]), [["Hír", 2, 1, 70, 1]]);
});
test("a new kind is added once and cleaned", () => { assert.deepEqual(B.added(["Hír"], "  Order   block "), ["Hír", "Order block"]); assert.equal(B.added(["Hír"], "hír"), null); assert.equal(B.added([], " "), null); });
