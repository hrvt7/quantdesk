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

test("briefing: lot after a loser, a day that turned, today's count", () => {
  const t = (id: string, open: string, close: string, pnl: number, lots = 1): J.Trade => ({ id, sym: "BTCUSD", side: "buy", lots, open, close, in: 100, out: 101, pnl });
  const ts = [t("1", "2027-01-04T09:00:00Z", "2027-01-04T10:00:00Z", 100), t("2", "2027-01-04T11:00:00Z", "2027-01-04T12:00:00Z", -250), t("3", "2027-01-04T13:00:00Z", "2027-01-04T14:00:00Z", -50, 2), t("4", "2027-01-05T09:00:00Z", "2027-01-05T10:00:00Z", 40)];
  const b = J.briefing(ts, Date.parse("2027-01-05T12:00:00Z"));
  assert.deepEqual(b.after, { n: 2, x: 1.25 });   // trade 3 doubled after a loser (2x), trade 4 halved after another (0.5x)
  assert.equal(b.turned, 1); assert.equal(b.back, 300);   // peak +100, end -200
  assert.equal(b.today, 1); assert.equal(b.usual, 3); assert.equal(b.last?.id, "4");
});

test("journal: robot trades are listed but have no habits", () => {
  const mk = (id: string, open: string, close: string, pnl: number, magic?: number): J.Trade => ({ id, sym: "BTCUSD", side: "buy", lots: 1, open, close, in: 100, out: 101, pnl, magic });
  const ts = [mk("1", "2027-01-04T09:00:00Z", "2027-01-04T10:00:00Z", -300, 77), mk("2", "2027-01-04T10:05:00Z", "2027-01-04T11:00:00Z", -50, 77), mk("3", "2027-01-04T12:00:00Z", "2027-01-04T13:00:00Z", 20)];
  assert.equal(J.fromStart(ts).length, 3); assert.equal(J.byHand(ts).length, 1);
  const f = J.flags(ts, {}, S); assert.equal(f.get("1"), undefined); assert.equal(f.get("2"), undefined);   // no revenge, no missing stop for the robot
  assert.equal(J.habits(ts, {}, S).list.every((h) => h.ids.every((id) => id === "3")), true);
  assert.equal(J.stats(ts).n, 3); assert.equal(J.discipline(ts, {}, S)?.n, 1);
});

test("sessions stay shut at the weekend and count down to the real opening", () => {
  const sun = J.sessions(Date.parse("2026-12-27T08:00:00Z")), h = 3600; assert.deepEqual(sun.map((x) => x.on), [false, false, false, false]);
  assert.deepEqual(sun.map((x) => x.left), [17 * h, 23 * h, 30.5 * h, 34.5 * h]);
  assert.equal(J.sessions(Date.parse("2026-12-26T02:00:00Z"))[0].on, false);
});
test("average and market of a symbol", () => {
  assert.deepEqual(J.average([1, 2, 3, 6].map((close, time) => ({ close, time })), 3), [{ time: 2, value: 2 }, { time: 3, value: 11 / 3 }]);
  assert.equal(J.marketOf("XAUUSD.x"), "GOLD"); assert.equal(J.marketOf("GER40"), null);
});

const at = (i: number, pnl: number, o: Partial<J.Trade> = {}): J.Trade => { const d = new Date(Date.parse("2027-01-04T09:00:00Z") + i * 7200e3); return { id: String(i), sym: "BTCUSD", side: "buy", lots: 1, open: d.toISOString(), close: new Date(+d + 600e3).toISOString(), in: 100, sl: 90, pnl, ...o }; };
test("price of a habit: only the shortfall against the other trades, never more than what was lost", () => {
  const cost = (bad: number[], rest: number) => J.habits([...Array.from({ length: 6 }, (_, i) => at(i, rest)), ...bad.map((x, i) => at(10 + i, x, { sl: undefined }))], {}, S).list.find((h) => h.k === "nincs_stop")!;
  assert.equal(cost([-50, -30], 10).cost, 80, "the rest won: the whole loss, not more");
  assert.equal(cost([-50, -30], -15).cost, 50, "the rest lost 15 a trade too: 80 - 2 x 15");
  assert.equal(cost([-10, -10], -15).cost, 0, "no worse than the rest"); assert.equal(cost([-50, 90], 10).cost, 0, "made money together"); assert.equal(cost([-50, -30], -15).other, -15);
});
test("where the money goes: slices add up, the leak needs 20 trades and both halves losing", () => {
  const good = Array.from({ length: 14 }, (_, i) => at(i, 20)), bad = Array.from({ length: 6 }, (_, i) => at(20 + i, -40, { side: "sell" }));
  for (const d of J.slices([...good, ...bad])) { assert.equal(d.rows.reduce((a, r) => a + r.n, 0), 20); assert.equal(d.rows.reduce((a, r) => a + r.net, 0), 40); }
  const k = J.leak([...good, ...bad])!; assert.equal(k.k, "Eladás"); assert.equal(k.all, 40); assert.equal(k.without, 280);
  assert.equal(J.leak(bad), null); assert.equal(J.leak([...good, ...bad.map((t, i) => (i < 3 ? t : { ...t, pnl: 10 }))])?.k, undefined);
});

test("leaving by hand against the own stop and target", () => {
  const x = (o: Partial<J.Trade> = {}): J.Trade => ({ id: "1", sym: "BTCUSD", side: "buy", lots: 1, open: "2027-01-04T09:00:00Z", close: "2027-01-04T10:00:30Z", in: 100, out: 110, sl: 95, tp: 130, pnl: 20, ...o }), z = Date.parse("2027-01-04T10:00:00Z") / 1000;
  const b = (i: number, low: number, high: number, close = high) => ({ time: z + i * 60, open: 108, high, low, close }), at0 = { time: z, open: 108, high: 108, low: 108, close: 108 }, now = (z + 3600) * 1000;   // the other venue is 2 lower
  assert.deepEqual(J.whatIf(x(), [at0, b(1, 105, 120), b(2, 115, 128)], now), { diff: 40, end: "cél", at: z + 120 });   // 2 € a point, 20 points more
  assert.deepEqual(J.whatIf(x(), [at0, b(1, 93, 129)], now), { diff: -30, end: "stop", at: z + 60 }, "both in one candle: the stop");
  assert.deepEqual(J.whatIf(x(), [at0, b(1, 105, 113)], now), { diff: 10, end: "fut", at: z + 60 }); assert.equal(J.whatIf(x(), [at0, b(1, 105, 113)], (z + 90000) * 1000)!.end, "idő");
  const s = x({ side: "sell", out: 90, sl: 105, tp: 70 }); assert.deepEqual(J.whatIf(s, [{ ...at0, open: 88, close: 88 }, { ...b(1, 60, 80) }], now), { diff: 40, end: "cél", at: z + 60 });
  assert.equal(J.exitKind(x({ sl: undefined })), "terv nélkül"); assert.equal(J.exitKind(x({ out: 94.9 })), "stop"); assert.equal(J.exitKind(x({ out: 130 })), "cél"); assert.equal(J.exitKind(x({ close: undefined })), "nyitott");
});

test("the leak is the kind that does worse than the rest, not the commonest one; the total is never below its dearest part", () => {
  const x = [...Array.from({ length: 30 }, (_, i) => at(i, -10)), ...Array.from({ length: 6 }, (_, i) => at(40 + i, -40, { side: "sell" }))];
  assert.equal(J.leak(x)!.k, "Eladás"); assert.equal(J.leak(Array.from({ length: 30 }, (_, i) => at(i, -10, { sym: i % 2 ? "A" : "B" }))), null, "all alike: nothing to single out");
  const h = J.habits([...Array.from({ length: 6 }, (_, i) => at(i, -60)), at(10, -300, { sl: undefined }), at(12, 260, { sl: undefined })], {}, S); assert.ok(h.total >= Math.max(...h.list.map((y) => y.cost)));
});
test("movement: against the same hours of the same market, only while it was open", () => {
  const h = Array.from({ length: 24 * 31 }, (_, i) => ({ time: i * 3600, high: 100 + (i % 24 < 12 ? 1 : 3), low: 100, close: 100 })), all = () => true, end = h.length - 1, quiet = h.map((x, i) => (i > end - 4 ? { ...x, high: 101.5 } : x)), wild = h.map((x, i) => (i > end - 4 ? { ...x, high: 109 } : x));
  assert.equal(J.moveWord(J.movement(quiet, all)), "átlag alatt"); const w = J.movement(wild, all)!; assert.equal(J.moveWord(w), "átlag fölött"); assert.ok(Math.abs(w.ratio - 3) < 1e-9); assert.equal(w.days, 30);
  assert.equal(J.movement(quiet, (t) => t < (end - 1) * 3600), null); assert.equal(J.movement(h.slice(-24 * 10), all), null); assert.ok(Math.abs(J.typicalDay([{ time: 0, high: 1, low: 1, close: 100 }, { time: 86400, high: 1, low: 1, close: 102 }]) - 2) < 1e-9);
});
test("the three limits of Jan 1: trades a day, weekly loss, a target nearer than twice the stop; nothing before they were made", () => {
  const T = (id: string, open: string, close: string | undefined, pnl: number, more: Partial<J.Trade> = {}): J.Trade => ({ id, sym: "XAUUSD", side: "buy", lots: 0.1, open, close, in: 100, sl: 99, pnl: close ? pnl : undefined, ...more }), s = { ...J.DEFAULTS, cool: 0, stop: 0, week: 300, maxDay: 2 };
  const ts = [T("old", "2026-12-30T10:00:00Z", "2026-12-30T11:00:00Z", -500, { tp: 100.5 }), T("a", "2027-01-04T09:00:00Z", "2027-01-04T09:30:00Z", -200, { tp: 103 }), T("b", "2027-01-04T10:00:00Z", "2027-01-04T10:30:00Z", -150, { tp: 101.5 }), T("c", "2027-01-04T12:00:00Z", undefined, 0), T("d", "2027-01-05T09:00:00Z", undefined, 0, { tp: 102 })];
  const f = J.flags(ts, {}, s), g = (id: string) => [...f.get(id)!].sort();
  assert.deepEqual(g("old"), ["tul_nagy"]); assert.deepEqual(g("a"), []); assert.deepEqual(g("b"), ["rossz_arany"]); assert.deepEqual(g("c"), ["heti_limit", "sok_kotes"]); assert.deepEqual(g("d"), ["heti_limit"]);
  assert.equal(J.weekLoss(ts, Date.parse("2026-12-30T12:00:00Z")), 0, "losses made before the rule do not count toward it"); assert.equal(J.weekOf("2027-01-05T09:00:00Z"), "2027-01-04"); assert.equal(J.weekLoss(ts, Date.parse("2027-01-05T09:00:00Z")), 350); assert.equal(J.openedOn(ts, Date.parse("2027-01-04T12:00:00Z")), 3); assert.equal(J.ratioOf(ts[2]), 1.5); assert.equal(J.ratioOf(ts[3]), null);
});
