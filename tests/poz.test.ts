import assert from "node:assert/strict"; import { test } from "node:test";
import { ownOf, ownStart, ownStep, packs, planFrom, planId, readMine, rungs, stopAfter, takeOff, turnOf, turns, type Pos } from "../lib/poz"; import { play, runSteps, stopNow, stepText, stepsLine, type Coach } from "../lib/coach";
const id = () => "17987160000", P = (id: string, lots: number, entry: number, stop: number | null = null): Pos => ({ id, side: -1, lots, entry, stop, at: Number(id), src: "sajat" });
test("a position typed in by hand", () => {
  assert.deepEqual(readMine("short 2 lot 3560,15 stop 3570,5", id), [{ id: id(), side: -1, lots: 2, entry: 3560.15, stop: 3570.5 }]);
  assert.deepEqual(readMine("Vétel 0,5 3 560,2", id)![0], { id: id(), side: 1, lots: 0.5, entry: 3560.2 }); assert.equal(readMine("sell 1 3564.9; sell 2 3560 sl 3570", id)!.length, 2);
  for (const bad of ["3560 2 lot", "short 3560", "short 2", "short 2 3560 3550", "short 2 3560 stop 357", "", "szia"]) assert.equal(readMine(bad, id), null, bad);
});
test("the pack, its plan and what comes off first", () => {
  const k = packs([P("3", 2.5, 3554.27), P("1", 0.2, 3572.95), P("2", 1.5, 3563.97)])[0]; assert.equal(k.from.id, "1"); assert.ok(Math.abs(k.avg - 3558.623) < 0.01);
  assert.deepEqual(takeOff(k, 0.2), { lots: 0.84, from: [{ entry: 3554.27, lots: 0.84 }] }); assert.deepEqual(takeOff(k, 0.8).from.map((x) => x.entry), [3554.27, 3563.97]); assert.equal(takeOff(packs([P("1", 0.01, 3560)])[0], 0.2).lots, 0);
  const z = (lo: number, hi: number) => ({ lo, hi, n: 2, last: 0 }), s = rungs({ side: -1, entry: 3558.6, dist: 12, px: 3552 }, { above: [], below: [z(3550, 3552), z(3530, 3534), z(3527, 3529), z(3497, 3503)] }); assert.deepEqual(s, [3534, 3503, 3491, 3479]);
  const pid = planId(k, s, 1798716000); assert.ok(pid.length < 72); assert.deepEqual(planFrom(pid), { key: "ss", pid: "1", at: 1798716000, steps: s }); assert.equal(planFrom("near-x|1|2"), null);
  assert.equal(stopAfter(3558.6, s, 1), null); assert.equal(stopAfter(3558.6, s, 2), 3558.6); assert.equal(stopAfter(3558.6, s, 3), 3534); assert.equal(stopAfter(3558.6, s, 4), 3503);
  const o = ownOf(k, s, 0, { px: 3552, perDollar: 100, cur: "$", turn: 3573.8 }); assert.ok(o.lines.some((l) => /^Nincs stop: a pozíción\. A legközelebbi szerkezeti hely 3573,8/.test(l))); assert.ok(o.lines.some((l) => /^1\. cél: 3534,0, még 18,0 \$\. Ott 0,84 lot ki/.test(l)));
  assert.match(ownStep(k, s, 2), /2\. cél megvan: 3503,0.*\n.*\nA terv szerint most 1,05 lot ki, a legrosszabb belépőből \(3554,3: 1,05\), a stop az átlagos belépőre, 3558,6-ra/); assert.match(ownStep(k, s, 3), /nem zárunk belőle/); assert.match(ownStart(k, s), /stop még marad a helyén/);
  const st = ownOf(packs([P("1", 2, 3560, 3570)])[0], s, 2, { px: 3500, perDollar: 100, cur: "$", turn: 3520 }); assert.match(st.lines[0], /−2.?000 \$/); assert.ok(st.lines.some((l) => /^Teendő/.test(l))); assert.ok(!ownOf(packs([P("1", 2, 3560, 3550)])[0], s, 2, { px: 3500, perDollar: 100, cur: "$", turn: 3520 }).lines.some((l) => /^Teendő/.test(l)));
});
test("a running plan of a signal: late stop, the rest until the turn", () => {
  const c = { side: -1 as const, entry: 3600, stop: 3620, run: true, steps: runSteps({ side: -1, entry: 3600, stop: 3620 }, { above: [], below: [] }) }; assert.deepEqual(c.steps.map((s) => [s.price, s.share]), [[3580, 20], [3560, 20], [3540, 0], [3520, 0]]);
  const k = (time: number, open: number, high: number, low: number) => ({ time, open, high, low });
  assert.deepEqual(play(c, [k(0, 3600, 3601, 3579), k(900, 3580, 3619, 3578)]).out, null); assert.equal(stopNow(c, 1), 3620); assert.equal(stopNow(c, 2), 3600); assert.equal(stopNow(c, 4), 3560);
  const w = play(c, [k(0, 3600, 3601, 3559), k(900, 3560, 3565, 3519), k(1800, 3530, 3533, 3529)], [1800]); assert.equal(w.turn, true); assert.equal(w.out, 3530); assert.ok(Math.abs(w.sum - (0.2 * 1 + 0.2 * 2 + 0.6 * 3.5)) < 1e-9);
  const full = { ...c, rules: [{ rule: "turtle55", tf: "1h" }], loss: 100, cur: "EUR" } as never as Coach; assert.match(stepText(full, 0), /20 % ki, a stop még marad \(3620,0\)/); assert.match(stepText(full, 3), /fut, amíg nem fordul/); assert.match(stepsLine(full), /60 % fut/);
});
test("hourly turn", () => { const v = [10, 9, 8, 12, 9, 8, 7, 6, 5], b = v.map((x, i) => ({ time: i * 3600, open: x, high: x, low: x - 1, close: x, volume: 0 })); assert.equal(turnOf(b, -1), 12); assert.deepEqual(turns([...b, { time: 9 * 3600, open: 6, high: 14, low: 6, close: 13, volume: 0 }], -1, 0), [36000]); assert.deepEqual(turns(b, -1, 0), []); });
