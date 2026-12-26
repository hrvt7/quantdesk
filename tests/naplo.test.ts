import assert from "node:assert/strict";
import test from "node:test";
import * as J from "../lib/naplo";
const t = (id: string, open: string, close: string | undefined, pnl: number, o: Partial<J.Trade> = {}): J.Trade => ({ id, sym: "BTCUSD", side: "buy", lots: 0.5, open: `2026-12-28T${open}:00Z`, close: close && `2026-12-28T${close}:00Z`, in: 100, sl: 90, pnl, fee: -10, ...o });
const S = J.DEFAULTS;
test("journal: only hand trades opened after the start count", () => {
  const x = [t("1", "10:00", "11:00", 5), t("2", "10:00", "11:00", 5, { magic: 772500 }), { ...t("3", "10:00", "11:00", 5), open: "2026-12-26T18:00:00Z" }];
  assert.deepEqual(J.byHand(x).map((y) => y.id), ["1"]);
});
test("journal: habits come from the record, their total counts a trade once", () => {
  const x = [t("1", "10:00", "11:00", -300), t("2", "11:10", "12:00", -90, { lots: 0.75, sl: undefined }), t("3", "14:00", "15:00", 110), t("4", "16:00", undefined, 0), t("5", "16:30", undefined, 0, { in: 95 })];
  const f = J.flags(x, { "3": { plan: "nem" } }, S), g = (i: string) => [...f.get(i)!].sort();
  assert.deepEqual(g("1"), ["tul_nagy"]); assert.deepEqual(g("2"), ["bosszu", "lot_no", "nincs_stop"]); assert.deepEqual(g("3"), ["terv_ellen"]); assert.deepEqual(g("4"), []); assert.deepEqual(g("5"), ["ratoltes"]);
  const h = J.habits(x, { "3": { plan: "nem" } }, S), c = (k: J.Flag) => h.list.find((y) => y.k === k)!.cost;
  assert.equal(c("tul_nagy"), 110); assert.equal(c("bosszu"), 100); assert.equal(c("terv_ellen"), 0, "a won trade is no cost");
  assert.equal(h.total, 110, "110 over the limit, and the other two flagged trades cancel out");
});
test("journal: score and grade never look at the result", () => {
  const w = t("1", "10:00", "11:00", 500, { sl: undefined }), l = t("1", "10:00", "11:00", -50, { sl: undefined });
  assert.equal(J.coach(w, [w], {}, S).grade, J.coach(l, [l], {}, S).grade);
  const ok = t("1", "10:00", "11:00", -50); assert.equal(J.coach(ok, [ok], {}, S).grade, "A");
});
test("journal: numbers with costs, days and weeks in Budapest time", () => {
  const x = [t("1", "10:00", "11:00", 110), t("2", "12:00", "23:30", -40)], s = J.stats(x);
  assert.equal(s.net, 50); assert.equal(s.fees, -20); assert.equal(s.pf, 2); assert.equal(s.dd, 50);
  assert.deepEqual([...J.byDay(x).keys()], ["2026-12-28", "2026-12-29"]); assert.equal(J.weekdayOf("2026-12-27T22:59:00Z"), 6); assert.equal(J.weekdayOf("2026-12-27T23:00:00Z"), 0);
  assert.equal(J.weeks(x, {}, S)[0].week, "2026-12-28"); assert.equal(J.streak(x), -1);
});
test("journal: session clock and trend", () => {
  const s = J.sessions(Date.parse("2026-12-28T08:00:00Z")); assert.deepEqual(s.map((x) => x.on), [false, true, false, false]); assert.equal(s[1].left, 7200);
  assert.equal(J.sessions(Date.parse("2026-12-28T02:00:00Z"))[0].left, 3 * 3600);
  const up = Array.from({ length: 260 }, (_, i) => ({ time: i, close: i + 1 })); assert.equal(J.trend(up), 1); assert.equal(J.trend(up.slice(0, 199)), 0); const r = J.trendRecord(up); assert.ok(r.n > 5 && r.ok === r.n);
});
